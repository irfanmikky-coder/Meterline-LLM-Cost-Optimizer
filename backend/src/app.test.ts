import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { InMemoryReportStore } from './services/reportStore.js';
import { DailySpendTracker } from './services/spendTracker.js';

const validWorkload = {
  id: 'w-test-1',
  label: 'Customer Support Bot',
  provider: 'openai',
  modelId: 'gpt-4o',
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

    const models = await request(app).get('/api/models');
    expect(models.status).toBe(200);
    const providers = new Set(models.body.models.map((m: { provider: string }) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);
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
                      modelId: 'gpt-4o',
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

    const publicRes = await request(app).get(`/api/reports/${createRes.body.id}`);
    expect(publicRes.status).toBe(200);

    const serialized = JSON.stringify(publicRes.body);
    expect(serialized).not.toContain('secret-founder@acme.io');
    expect(serialized).not.toContain('Secret Acme Inc');
    expect(serialized).not.toContain('10000_to_50000');
    expect(publicRes.body.report.totalMonthlySavings).toBeGreaterThan(0);
    expect(publicRes.body.workloadSummaries).toHaveLength(1);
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
    // Cap = $0.02, each call reserves $0.01 -> max 2 concurrent calls allowed, 3rd must 429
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
                      modelId: 'gpt-4o',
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
                      modelId: 'gpt-4o',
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
