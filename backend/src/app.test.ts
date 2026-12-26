import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { INTAKE_SYSTEM_PROMPT } from './services/llmIntake.js';
import { MODEL_CATALOG } from '@meterline/shared';
import { InMemoryReportStore } from './services/reportStore.js';
import { InMemoryPriceAlertStore } from './services/priceAlertStore.js';
import { DailySpendTracker, UnavailableSpendTracker } from './services/spendTracker.js';

const validWorkload = {
  id: 'w-test-1',
  label: 'Customer Support Bot',
  provider: 'openai',
  modelId: 'gpt-6.3-astra',
  requestsPerMonth: 40_000,
  avgInputTokens: 2500,
  avgOutputTokens: 600,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  repeatedPrefixPct: 60,
  batchEligiblePct: 0,
};

describe('Backend API, AI Intake, Security & Privacy', () => {
  it('returns health status and 6-provider model catalog', async () => {
    const app = createApp({ reportStore: new InMemoryReportStore() });
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.llmSpend.enforcement).toBe('unavailable');
    expect(health.body.integrations.llmIntake).toBe(false);

    const models = await request(app).get('/api/models');
    expect(models.status).toBe(200);
    const providers = new Set(models.body.models.map((m: { provider: string }) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);
    expect(models.body.models).toHaveLength(17);
    for (const model of MODEL_CATALOG) {
      expect(INTAKE_SYSTEM_PROMPT).toContain(`"${model.id}"`);
      expect(models.body.models.some((entry: { id: string; currency: string; pricingUrl: string; verifiedDate: string }) => entry.id === model.id && entry.currency === 'USD' && entry.pricingUrl.startsWith('https://') && entry.verifiedDate === '2026-12-26')).toBe(true);
    }
  });

  it('rejects retired or unknown catalog IDs rather than returning a priced recommendation', async () => {
    const app = createApp({ reportStore: new InMemoryReportStore() });
    const response = await request(app).post('/api/calculate').send({ workloads: [{ ...validWorkload, modelId: 'gpt-4o' }] });
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/Unsupported model ID/);
  });

  it('AI intake: parses valid structured JSON response and preserves inferredFields', async () => {
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  workloads: [
                    {
                      label: 'Support Bot',
                      provider: 'openai',
                      modelId: 'gpt-6.3-astra',
                      requestsPerMonth: 40000,
                      avgInputTokens: 2000,
                      avgOutputTokens: 500,
                      taskType: 'chat',
                      qualityRequirement: 'good_enough',
                      repeatedPrefixPct: 60,
                      batchEligiblePct: 0,
                      inferredFields: ['avgInputTokens', 'avgOutputTokens'],
                    },
                  ],
                  missingInfoWarnings: ['Estimated token counts from typical chat lengths.'],
                }),
              },
            },
          ],
          usage: { prompt_tokens: 450, completion_tokens: 180 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );

    const app = createApp({
      reportStore: new InMemoryReportStore(),
      spendTracker: new DailySpendTracker(5),
      fetchImpl: mockFetch as typeof fetch,
      llmConfiguredOverride: true,
    });

    const res = await request(app)
      .post('/api/intake')
      .send({ description: 'We run a support bot on GPT-4 with 40k chats/mo' });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.workloads).toHaveLength(1);
    expect(res.body.data.workloads[0].inferredFields).toContain('avgInputTokens');
  });

  it('AI intake: falls back to manual form on malformed JSON', async () => {
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'not valid json {{{' } }],
          usage: { prompt_tokens: 100, completion_tokens: 20 },
        }),
        { status: 200 }
      );

    const app = createApp({
      reportStore: new InMemoryReportStore(),
      spendTracker: new DailySpendTracker(5),
      fetchImpl: mockFetch as typeof fetch,
      llmConfiguredOverride: true,
    });

    const res = await request(app)
      .post('/api/intake')
      .send({ description: 'Some workload description' });

    expect(res.status).toBe(502);
    expect(res.body.ok).toBe(false);
    expect(res.body.fallbackToManual).toBe(true);
    expect(res.body.errorCode).toBe('INVALID_JSON');
  });

  it('AI intake: falls back to manual form when required schema fields are missing', async () => {
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  workloads: [{ label: 'Incomplete workload' }],
                }),
              },
            },
          ],
          usage: { prompt_tokens: 100, completion_tokens: 20 },
        }),
        { status: 200 }
      );

    const app = createApp({
      reportStore: new InMemoryReportStore(),
      spendTracker: new DailySpendTracker(5),
      fetchImpl: mockFetch as typeof fetch,
      llmConfiguredOverride: true,
    });

    const res = await request(app)
      .post('/api/intake')
      .send({ description: 'Some workload description' });

    expect(res.status).toBe(502);
    expect(res.body.fallbackToManual).toBe(true);
    expect(res.body.errorCode).toBe('SCHEMA_VALIDATION_FAILED');
  });

  it('AI intake: falls back gracefully on upstream API failure', async () => {
    const mockFetch = async () => new Response('Server Error', { status: 503 });

    const app = createApp({
      reportStore: new InMemoryReportStore(),
      spendTracker: new DailySpendTracker(5),
      fetchImpl: mockFetch as typeof fetch,
      llmConfiguredOverride: true,
    });

    const res = await request(app)
      .post('/api/intake')
      .send({ description: 'We run 10k summarisation jobs' });

    expect(res.status).toBe(502);
    expect(res.body.fallbackToManual).toBe(true);
    expect(res.body.errorCode).toBe('UPSTREAM_ERROR');
  });

  it('AI intake: enforces hard $5/day spend cap', async () => {
    const tracker = new DailySpendTracker(5.0);
    tracker.recordSpend(5.0);

    const app = createApp({
      reportStore: new InMemoryReportStore(),
      spendTracker: tracker,
      llmConfiguredOverride: true,
    });

    const res = await request(app)
      .post('/api/intake')
      .send({ description: 'We run 10k summarisation jobs' });

    expect(res.status).toBe(429);
    expect(res.body.fallbackToManual).toBe(true);
    expect(res.body.errorCode).toBe('DAILY_SPEND_CAP_REACHED');
  });

  it('clamps a configured in-memory tracker cap to the assignment maximum of $5/day', () => {
    expect(new DailySpendTracker(50).getStatus().capUsd).toBe(5);
  });

  it('fails closed without persistent spend tracking and makes no LLM request', async () => {
    let upstreamCalls = 0;
    const app = createApp({
      spendTracker: new UnavailableSpendTracker(),
      llmConfiguredOverride: true,
      fetchImpl: (async () => {
        upstreamCalls += 1;
        return new Response('{}', { status: 200 });
      }) as typeof fetch,
    });
    const response = await request(app).post('/api/intake').send({ description: 'A small chat workload' });
    expect(response.status).toBe(503);
    expect(response.body.fallbackToManual).toBe(true);
    expect(upstreamCalls).toBe(0);
  });

  it('AI intake: enforces per-IP rate limiting', async () => {
    const app = createApp({
      reportStore: new InMemoryReportStore(),
      intakeMaxPerWindow: 2,
      llmConfiguredOverride: false,
    });

    await request(app).post('/api/intake').send({ description: 'First' });
    await request(app).post('/api/intake').send({ description: 'Second' });
    const third = await request(app).post('/api/intake').send({ description: 'Third' });

    expect(third.status).toBe(429);
    expect(third.body.errorCode).toBe('RATE_LIMITED');
  });

  it('Lead capture: validates email and workload schema', async () => {
    const app = createApp({ reportStore: new InMemoryReportStore() });

    const invalidEmail = await request(app).post('/api/reports').send({
      email: 'not-an-email',
      companyName: 'Acme Corp',
      workloads: [validWorkload],
    });
    expect(invalidEmail.status).toBe(400);

    const emptyWorkloads = await request(app).post('/api/reports').send({
      email: 'founder@acme.io',
      workloads: [],
    });
    expect(emptyWorkloads.status).toBe(400);
  });

  it('persists an explicitly requested follow-up with the private report record', async () => {
    let storedFollowUp = false;
    const store = new class extends InMemoryReportStore {
      override async saveReport(input: Parameters<InMemoryReportStore['saveReport']>[0]) {
        storedFollowUp = input.requestFollowUp ?? false;
        return super.saveReport(input);
      }
    }();
    const app = createApp({ reportStore: store });
    const created = await request(app).post('/api/reports').send({
      email: 'founder@example.com',
      workloads: [validWorkload],
      requestFollowUp: true,
    });

    expect(created.status).toBe(201);
    expect(storedFollowUp).toBe(true);
  });

  it('Report persistence & privacy: public report strips email, companyName, role, and spendBand', async () => {
    const app = createApp({ reportStore: new InMemoryReportStore() });

    const createRes = await request(app).post('/api/reports').send({
      email: 'secret-founder@acme.io',
      companyName: 'Secret Acme Inc',
      role: 'CTO',
      spendBand: '10000_to_50000',
      workloads: [validWorkload],
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBeTruthy();
    expect(createRes.body.publicUrl).toContain(`/share/${createRes.body.id}`);

    const publicRes = await request(app).get(`/api/reports/${createRes.body.id}`);
    expect(publicRes.status).toBe(200);

    const serialized = JSON.stringify(publicRes.body);
    expect(serialized).not.toContain('secret-founder@acme.io');
    expect(serialized).not.toContain('Secret Acme Inc');
    expect(serialized).not.toContain('10000_to_50000');
    expect(publicRes.body.report.totalMonthlySavings).toBeGreaterThan(0);
    expect(publicRes.body.workloadSummaries).toHaveLength(1);
  });

  it('records price-alert interest only with explicit consent and deduplicates identical email/stacks', async () => {
    const store = new InMemoryPriceAlertStore();
    const app = createApp({ priceAlertStore: store });
    const input = { email: 'person@example.com', workloads: [validWorkload], consent: true };
    const first = await request(app).post('/api/price-alerts').send(input);
    const duplicate = await request(app).post('/api/price-alerts').send(input);
    const noConsent = await request(app).post('/api/price-alerts').send({ ...input, consent: false });

    expect(first.status).toBe(201);
    expect(first.body.created).toBe(true);
    expect(first.body.message).toContain('not active yet');
    expect(duplicate.status).toBe(201);
    expect(duplicate.body.created).toBe(false);
    expect(noConsent.status).toBe(400);
  });

  it('fails closed for price-alert interest when durable storage is not configured', async () => {
    const app = createApp({ priceAlertStore: null });
    const response = await request(app).post('/api/price-alerts').send({
      email: 'person@example.com', workloads: [validWorkload], consent: true,
    });
    expect(response.status).toBe(503);
    expect(response.body.errorCode).toBe('PRICE_ALERTS_UNAVAILABLE');
  });

  it('Shareable OG SVG and /share/:id HTML include dynamic savings and Twitter/OG tags without PII', async () => {
    const app = createApp({ reportStore: new InMemoryReportStore() });

    const createRes = await request(app).post('/api/reports').send({
      email: 'private@company.com',
      companyName: 'Private Co',
      workloads: [validWorkload],
    });
    const id = createRes.body.id;

    const ogRes = await request(app).get(`/api/reports/${id}/og.svg`);
    expect(ogRes.status).toBe(200);
    expect(ogRes.headers['content-type']).toContain('image/svg+xml');
    const svgText = ogRes.text ?? Buffer.from(ogRes.body).toString('utf8');
    expect(svgText).toContain('METERLINE');
    expect(svgText).not.toContain('private@company.com');
    expect(svgText).not.toContain('Private Co');

    const shareHtml = await request(app).get(`/share/${id}`);
    expect(shareHtml.status).toBe(200);
    expect(shareHtml.text).toContain('property="og:image"');
    expect(shareHtml.text).toContain('name="twitter:card"');
    expect(shareHtml.text).not.toContain('private@company.com');
  });

  it('AI intake: prevents concurrent requests from bypassing the daily spend cap', async () => {
    // The default small model reserves $0.01 for both bounded attempts -> max 2 allowed.
    const tracker = new DailySpendTracker(0.02);
    const mockFetch = async () => {
      await new Promise((r) => setTimeout(r, 20));
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  workloads: [
                    {
                      label: 'Bot',
                      provider: 'openai',
                      modelId: 'gpt-6.3-astra',
                      requestsPerMonth: 1000,
                      avgInputTokens: 500,
                      avgOutputTokens: 200,
                      taskType: 'chat',
                      qualityRequirement: 'good_enough',
                      repeatedPrefixPct: 0,
                      batchEligiblePct: 0,
                      inferredFields: [],
                    },
                  ],
                  missingInfoWarnings: [],
                }),
              },
            },
          ],
          usage: { prompt_tokens: 100, completion_tokens: 100 },
        }),
        { status: 200 }
      );
    };

    const app = createApp({
      reportStore: new InMemoryReportStore(),
      spendTracker: tracker,
      intakeMaxPerWindow: 100,
      fetchImpl: mockFetch as typeof fetch,
      llmConfiguredOverride: true,
    });

    const responses = await Promise.all([
      request(app).post('/api/intake').send({ description: 'Workload 1' }),
      request(app).post('/api/intake').send({ description: 'Workload 2' }),
      request(app).post('/api/intake').send({ description: 'Workload 3' }),
    ]);

    const okCount = responses.filter((r) => r.status === 200).length;
    const capCount = responses.filter((r) => r.status === 429).length;
    expect(okCount).toBe(2);
    expect(capCount).toBe(1);
  });

  it('Security: rejects oversized intake text and invalid report IDs', async () => {
    const app = createApp({ reportStore: new InMemoryReportStore() });

    const oversized = await request(app)
      .post('/api/intake')
      .send({ description: 'a'.repeat(4001) });
    expect(oversized.status).toBe(400);
    expect(oversized.body.errorCode).toBe('INPUT_TOO_LONG');

    const badId = await request(app).get('/api/reports/..;drop-table');
    expect(badId.status).toBe(400);
  });

  it('AI intake: retries once on transient 503 and reconciles spend without double-charging', async () => {
    const tracker = new DailySpendTracker(5.0);
    let calls = 0;
    const mockFetch = async () => {
      calls += 1;
      if (calls === 1) {
        return new Response('Temporary Unavailable', { status: 503 });
      }
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  workloads: [
                    {
                      label: 'Retry Bot',
                      provider: 'openai',
                      modelId: 'gpt-6.3-astra',
                      requestsPerMonth: 10000,
                      avgInputTokens: 1000,
                      avgOutputTokens: 250,
                      taskType: 'chat',
                      qualityRequirement: 'good_enough',
                      repeatedPrefixPct: 0,
                      batchEligiblePct: 0,
                      inferredFields: [],
                    },
                  ],
                  missingInfoWarnings: [],
                }),
              },
            },
          ],
          usage: { prompt_tokens: 400, completion_tokens: 150 },
        }),
        { status: 200 }
      );
    };

    const app = createApp({
      reportStore: new InMemoryReportStore(),
      spendTracker: tracker,
      fetchImpl: mockFetch as typeof fetch,
      llmConfiguredOverride: true,
    });

    const res = await request(app)
      .post('/api/intake')
      .send({ description: '10k chats on GPT-4o' });

    expect(res.status).toBe(200);
    expect(calls).toBe(2);
    expect(tracker.getStatus().requestCount).toBe(1);
    expect(tracker.getStatus().spentUsd).toBeLessThan(0.01);
  });
});
