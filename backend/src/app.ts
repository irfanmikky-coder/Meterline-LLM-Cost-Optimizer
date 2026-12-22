import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import {
  CostEngineError,
  CreateLeadReportSchema,
  MODEL_CATALOG,
  PRICING_VERSION,
  WorkloadAuditRequestSchema,
  generateOptimizationReport,
} from '@meterline/shared';
import { config, isLlmConfigured, isResendConfigured, isSupabaseConfigured } from './config.js';
import { DailySpendTracker, dailySpendTracker } from './services/spendTracker.js';
import { extractWorkloadsFromText, MAX_INTAKE_TEXT_LENGTH } from './services/llmIntake.js';
import { ReportStore, createDefaultReportStore } from './services/reportStore.js';
import { sendReportEmail } from './services/emailService.js';
import { generateOgSvg } from './services/ogImage.js';

export interface AppDependencies {
  reportStore?: ReportStore;
  spendTracker?: DailySpendTracker;
  intakeMaxPerWindow?: number;
  leadMaxPerWindow?: number;
  fetchImpl?: typeof fetch;
  llmConfiguredOverride?: boolean;
}

export function createApp(deps: AppDependencies = {}) {
  const app = express();
  const reportStore = deps.reportStore ?? createDefaultReportStore();
  const spendTracker = deps.spendTracker ?? dailySpendTracker;

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS restricted to configured frontend origin (and localhost in dev)
  const allowedOrigins = config.frontendUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin) || config.nodeEnv === 'development') {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
    })
  );

  // Body size limit
  app.use(express.json({ limit: '100kb' }));

  // Minimal structured request logging (no PII)
  app.use((req, _res, next) => {
    if (config.nodeEnv !== 'test') {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    }
    next();
  });

  const intakeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: deps.intakeMaxPerWindow ?? 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      ok: false,
      fallbackToManual: true,
      errorCode: 'RATE_LIMITED',
      message: 'Too many AI extraction requests from this IP. Please use the manual form or try again in 15 minutes.',
    },
  });

  const leadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: deps.leadMaxPerWindow ?? 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many report save requests from this IP. Please try again later.',
    },
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'meterline-llm-cost-optimizer',
      pricingVersion: PRICING_VERSION,
      integrations: {
        llmIntake: isLlmConfigured(),
        database: isSupabaseConfigured() ? 'supabase' : 'in-memory-fallback',
        email: isResendConfigured() ? 'resend' : 'disabled',
      },
      llmSpend: spendTracker.getStatus(),
    });
  });

  // Model catalog & pricing metadata
  app.get('/api/models', (_req, res) => {
    res.json({
      pricingVersion: PRICING_VERSION,
      models: MODEL_CATALOG,
    });
  });

  // Deterministic cost calculation
  app.post('/api/calculate', (req, res, next) => {
    try {
      const parsed = WorkloadAuditRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Invalid workload input',
          details: parsed.error.flatten(),
        });
      }
      const report = generateOptimizationReport(parsed.data.workloads);
      return res.json(report);
    } catch (err) {
      if (err instanceof CostEngineError) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    }
  });

  // Plain-English AI intake (rate-limited + spend-capped + strict schema + manual fallback)
  app.post('/api/intake', intakeLimiter, async (req, res, next) => {
    try {
      const text = typeof req.body?.description === 'string' ? req.body.description : '';
      if (!text.trim()) {
        return res.status(400).json({
          ok: false,
          fallbackToManual: true,
          errorCode: 'INPUT_TOO_LONG',
          message: `Please enter a workload description (1 to ${MAX_INTAKE_TEXT_LENGTH} characters).`,
        });
      }

      const result = await extractWorkloadsFromText(text, {
        tracker: spendTracker,
        fetchImpl: deps.fetchImpl,
        llmConfiguredOverride: deps.llmConfiguredOverride,
      });

      if (!result.ok) {
        return res.status(result.statusCode).json(result);
      }
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  // Lead capture & report persistence + transactional email
  app.post('/api/reports', leadLimiter, async (req, res, next) => {
    try {
      const parsed = CreateLeadReportSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Invalid report or lead details',
          details: parsed.error.flatten(),
        });
      }

      const { email, companyName, role, spendBand, workloads } = parsed.data;
      const report = generateOptimizationReport(workloads);
      const saved = await reportStore.saveReport({
        email,
        companyName,
        role,
        spendBand,
        workloads,
        report,
      });

      const publicUrl = `${config.publicAppUrl.replace(/\/$/, '')}/report/${saved.id}`;
      const emailResult = await sendReportEmail({
        to: email,
        reportId: saved.id,
        publicUrl,
        report,
      });

      return res.status(201).json({
        id: saved.id,
        publicUrl,
        emailSent: emailResult.sent,
        emailStatusMessage: emailResult.message,
        report,
      });
    } catch (err) {
      if (err instanceof CostEngineError) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    }
  });

  // Public report API (strictly strips email, companyName, role, spendBand)
  app.get('/api/reports/:id', async (req, res, next) => {
    try {
      const id = String(req.params.id ?? '').trim();
      if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) {
        return res.status(400).json({ error: 'Invalid report ID format' });
      }
      const dto = await reportStore.getPublicReportById(id);
      if (!dto) {
        return res.status(404).json({ error: 'Report not found' });
      }
      return res.json(dto);
    } catch (err) {
      return next(err);
    }
  });

  // Dynamic Open Graph SVG image for social previews
  app.get('/api/reports/:id/og.svg', async (req, res, next) => {
    try {
      const id = String(req.params.id ?? '').trim();
      if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) {
        return res.status(400).send('Invalid report ID');
      }
      const dto = await reportStore.getPublicReportById(id);
      if (!dto) {
        return res.status(404).send('Report not found');
      }
      const svg = generateOgSvg(dto);
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(svg);
    } catch (err) {
      return next(err);
    }
  });

  // Crawler-friendly HTML share endpoint with dynamic OG + Twitter/X Card tags
  app.get('/share/:id', async (req, res, next) => {
    try {
      const id = String(req.params.id ?? '').trim();
      if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) {
        return res.status(400).send('Invalid report ID');
      }
      const dto = await reportStore.getPublicReportById(id);
      if (!dto) {
        return res.status(404).send('Report not found');
      }

      const targetUrl = `${config.publicAppUrl.replace(/\/$/, '')}/report/${id}`;
      const baseOrigin = `${req.protocol}://${req.get('host')}`;
      const ogImageUrl = `${baseOrigin}/api/reports/${id}/og.svg`;
      const title = `Save $${dto.report.totalMonthlySavings.toLocaleString()}/mo ($${dto.report.totalAnnualSavings.toLocaleString()}/yr) on LLM APIs — Meterline`;
      const description = `${dto.report.totalSavingsPct}% potential reduction across ${dto.report.workloads.length} LLM workload(s). Audited deterministically with Meterline Cost Optimizer.`;

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${ogImageUrl}" />
  <meta property="og:url" content="${targetUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${ogImageUrl}" />
  <meta http-equiv="refresh" content="0;url=${targetUrl}" />
</head>
<body>
  <p>Redirecting to <a href="${targetUrl}">Meterline Optimization Report</a>...</p>
</body>
</html>`);
    } catch (err) {
      return next(err);
    }
  });

  // Centralized error handler (never leaks stack traces in production)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (config.nodeEnv !== 'test') {
      console.error('[Meterline API Error]', err.message);
    }
    res.status(500).json({
      error:
        config.nodeEnv === 'production'
          ? 'Internal server error'
          : err.message || 'Internal server error',
    });
  });

  return app;
}
