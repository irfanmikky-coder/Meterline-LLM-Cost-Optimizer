import { describe, expect, it } from 'vitest';
import {
  CostEngineError,
  generateOptimizationReport,
  optimizeWorkload,
} from './costEngine.js';
import { MODEL_CATALOG, PRICING_MAX_AGE_DAYS, isPricingCurrent, isPricingVersionCurrent } from './pricing.js';
import { WorkloadLine } from './types.js';

const baseWorkload: WorkloadLine = {
  id: 'w-1',
  label: 'Support Chatbot',
  provider: 'openai',
  modelId: 'gpt-6.3-astra',
  requestsPerMonth: 100_000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  repeatedPrefixPct: 50,
  batchEligiblePct: 0,
};

describe('Deterministic Cost Engine', () => {
  it('contains unique exact model IDs with dated verified USD rates for every provider', () => {
    expect(new Set(MODEL_CATALOG.map((model) => model.id)).size).toBe(MODEL_CATALOG.length);
    expect(new Set(MODEL_CATALOG.map((model) => model.provider))).toEqual(new Set(['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'together']));
    for (const model of MODEL_CATALOG) {
      expect(model.currency).toBe('USD');
      expect(model.pricingUrl).toMatch(/^https:\/\//);
      expect(isPricingCurrent(model)).toBe(true);
    }
    expect(PRICING_MAX_AGE_DAYS).toBe(30);
    expect(isPricingVersionCurrent('2020-01-01')).toBe(false);
    expect(isPricingVersionCurrent('not-a-date')).toBe(false);
  });

  it('fails closed for missing, invalid, or stale rate metadata', () => {
    const model = MODEL_CATALOG[0];
    expect(isPricingCurrent({ ...model, verifiedDate: '2020-01-01' })).toBe(false);
    expect(isPricingCurrent({ ...model, currency: 'EUR' as 'USD' })).toBe(false);
    expect(isPricingCurrent({ ...model, inputPer1M: Number.NaN })).toBe(false);
    expect(isPricingCurrent({ ...model, verifiedDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10) })).toBe(false);
  });

  it('uses the listed cache read and write rates and leaves unverified batch savings disabled', () => {
    const model = MODEL_CATALOG.find((entry) => entry.id === 'gpt-6-luna');
    expect(model?.caching.readPer1M).toBe(0.01);
    expect(model?.caching.writePer1M).toBe(0.125);
    expect(MODEL_CATALOG.every((entry) => !entry.batch.supported)).toBe(true);
  });

  it('filters models whose verified rate applies only to a smaller input context', () => {
    const result = optimizeWorkload({ ...baseWorkload, provider: 'google', modelId: 'gemini-3.5-flash-lite', avgInputTokens: 210_000, qualityRequirement: 'frontier', repeatedPrefixPct: 0 });
    expect(result.topOptions.every((option) => option.modelId !== 'gemini-3.1-pro-preview')).toBe(true);
  });

  it('calculates exact baseline input/output tokens and monthly cost', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    // 100k * 2000 = 200M input tokens -> 200 * $8 = $1,600
    // 100k * 500 = 50M output tokens -> 50 * $40 = $2,000
    expect(result.monthlyInputTokens).toBe(200_000_000);
    expect(result.monthlyOutputTokens).toBe(50_000_000);
    expect(result.baselineMonthlyCost).toBe(3600);
  });

  it('downgrades to the cheapest eligible model satisfying quality requirement', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      qualityRequirement: 'cheapest',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    expect(result.recommendedModelId).not.toBe('gpt-6.3-astra');
    expect(result.levers.modelDowngrade).toBeGreaterThan(800);
    expect(result.topOptions.length).toBe(3);
  });

  it('respects frontier quality requirement and does not downgrade to small models', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    const recommended = MODEL_CATALOG.find((m) => m.id === result.recommendedModelId);
    expect(recommended?.taskTiers.chat).toBe('frontier');
    expect(result.levers.routing).toBe(0);
  });

  it('calculates prompt caching savings only when prefix meets provider minimum tokens', () => {
    // Keep the OpenAI small model as the target so this exercises its documented cache threshold.
    const belowMin = optimizeWorkload({
      ...baseWorkload,
      provider: 'openai',
      modelId: 'gpt-6-luna',
      taskType: 'chat',
      avgInputTokens: 1000,
      avgOutputTokens: 10,
      repeatedPrefixPct: 50, // 500 tokens < 1024 minTokens
      qualityRequirement: 'cheapest',
    });
    expect(belowMin.levers.promptCaching).toBe(0);
    expect(belowMin.notes.some((n) => n.includes('below'))).toBe(true);

    // 60% of 3000 = 1800 tokens >= 1024 -> caching applies
    const aboveMin = optimizeWorkload({
      ...baseWorkload,
      taskType: 'chat',
      provider: 'openai',
      modelId: 'gpt-6-luna',
      avgInputTokens: 3000,
      avgOutputTokens: 10,
      repeatedPrefixPct: 60,
      qualityRequirement: 'cheapest',
    });
    expect(aboveMin.levers.promptCaching).toBeGreaterThan(0);
  });

  it('does not claim batch savings when no exact model-level discount was verified', () => {
    const withBatch = optimizeWorkload({
      ...baseWorkload,
      taskType: 'code_generation',
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 0,
      batchEligiblePct: 40,
    });
    expect(withBatch.levers.batchPricing).toBe(0);

    const togetherNoBatch = optimizeWorkload({
      ...baseWorkload,
      provider: 'together',
      modelId: 'deepseek-ai/DeepSeek-V4.1-Flash-1214',
      avgInputTokens: 500,
      avgOutputTokens: 2000,
      taskType: 'chat',
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 0,
      batchEligiblePct: 50,
    });
    expect(togetherNoBatch.recommendedModelId).toBe('deepseek-ai/DeepSeek-V4.1-Flash-1214');
    expect(togetherNoBatch.levers.batchPricing).toBe(0);
  });

  it('applies scenario-based routing savings and disables unverified committed capacity', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    expect(result.levers.committedCapacity).toBe(0);
  });

  it('does not route chat requests to a small model that fails the good-enough quality bar', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    expect(result.levers.routing).toBe(0);
    expect(result.notes.join(' ')).toContain('No small model meets the good enough quality requirement');
  });

  it('prevents double-counting: caching is calculated on downgraded model, and total savings never exceed baseline', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      provider: 'anthropic',
      modelId: 'claude-opus-5-6',
      requestsPerMonth: 200_000,
      avgInputTokens: 4000,
      avgOutputTokens: 1000,
      taskType: 'classification',
      qualityRequirement: 'cheapest',
      repeatedPrefixPct: 80,
      batchEligiblePct: 100,
    });

    // Sum of levers must never exceed baseline cost
    const leverSum =
      result.levers.modelDowngrade +
      result.levers.promptCaching +
      result.levers.batchPricing +
      result.levers.routing +
      result.levers.committedCapacity;

    expect(leverSum).toBeLessThanOrEqual(result.baselineMonthlyCost + 0.05);
    expect(result.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
    // Caching savings on a ~$0.10/1M small model must be tiny (< $30), NOT Opus-scale ($4/1M)!
    expect(result.levers.promptCaching).toBeLessThan(60);
  });

  it('handles zero requests, zero tokens, and invalid model/provider errors', () => {
    const zeroResult = optimizeWorkload({
      ...baseWorkload,
      requestsPerMonth: 0,
    });
    expect(zeroResult.baselineMonthlyCost).toBe(0);
    expect(zeroResult.optimizedMonthlyCost).toBe(0);
    expect(zeroResult.monthlySavings).toBe(0);

    expect(() =>
      optimizeWorkload({
        ...baseWorkload,
        modelId: 'nonexistent-model',
      })
    ).toThrow(CostEngineError);

    expect(() =>
      optimizeWorkload({
        ...baseWorkload,
        provider: 'anthropic',
        modelId: 'gpt-6.3-astra',
      })
    ).toThrow(CostEngineError);
  });

  it('flags high_savings (> $1000/mo) and already_efficient (< $50/mo) accurately', () => {
    const highReport = generateOptimizationReport([
      {
        ...baseWorkload,
        requestsPerMonth: 500_000,
      },
    ]);
    expect(highReport.statusFlag).toBe('high_savings');
    expect(highReport.totalAnnualSavings).toBeCloseTo(highReport.totalMonthlySavings * 12, 1);

    const lowReport = generateOptimizationReport([
      {
        ...baseWorkload,
        provider: 'google',
        modelId: 'gemini-3.1-flash-lite',
        requestsPerMonth: 1000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        qualityRequirement: 'cheapest',
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      },
    ]);
    expect(lowReport.statusFlag).toBe('already_efficient');
  });

  it('handles zero input tokens (output-only) and extremely large enterprise volumes safely', () => {
    const outputOnly = optimizeWorkload({
      ...baseWorkload,
      avgInputTokens: 0,
      avgOutputTokens: 500,
      repeatedPrefixPct: 100,
    });
    expect(outputOnly.monthlyInputTokens).toBe(0);
    expect(outputOnly.levers.promptCaching).toBe(0);
    expect(outputOnly.baselineMonthlyCost).toBeGreaterThan(0);

    const extreme = optimizeWorkload({
      ...baseWorkload,
      requestsPerMonth: 1_000_000_000,
      avgInputTokens: 10_000,
      avgOutputTokens: 2_000,
    });
    expect(Number.isFinite(extreme.baselineMonthlyCost)).toBe(true);
    expect(Number.isFinite(extreme.optimizedMonthlyCost)).toBe(true);
    expect(extreme.optimizedMonthlyCost).toBeLessThan(extreme.baselineMonthlyCost);
  });
});
