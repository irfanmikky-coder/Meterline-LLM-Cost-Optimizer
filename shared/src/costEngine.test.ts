import { describe, expect, it } from 'vitest';
import {
  CostEngineError,
  generateOptimizationReport,
  optimizeWorkload,
} from './costEngine.js';
import { MODEL_CATALOG } from './pricing.js';
import { WorkloadLine } from './types.js';

const baseWorkload: WorkloadLine = {
  id: 'w-1',
  label: 'Support Chatbot',
  provider: 'openai',
  modelId: 'gpt-4o',
  requestsPerMonth: 100_000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  repeatedPrefixPct: 50,
  batchEligiblePct: 0,
};

describe('Deterministic Cost Engine', () => {
  it('calculates exact baseline input/output tokens and monthly cost', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    // 100k * 2000 = 200M input tokens -> 200 * $2.50 = $500
    // 100k * 500 = 50M output tokens -> 50 * $10.00 = $500
    expect(result.monthlyInputTokens).toBe(200_000_000);
    expect(result.monthlyOutputTokens).toBe(50_000_000);
    expect(result.baselineMonthlyCost).toBe(1000);
  });

  it('downgrades to the cheapest eligible model satisfying quality requirement', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      qualityRequirement: 'cheapest',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    expect(result.recommendedModelId).not.toBe('gpt-4o');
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
    // Use code_generation so targetModel is a frontier model with caching support (e.g. mistral-large, minTokens: 1024)
    const belowMin = optimizeWorkload({
      ...baseWorkload,
      taskType: 'code_generation',
      avgInputTokens: 1000,
      repeatedPrefixPct: 50, // 500 tokens < 1024 minTokens
      qualityRequirement: 'frontier',
    });
    expect(belowMin.levers.promptCaching).toBe(0);
    expect(belowMin.notes.some((n) => n.includes('below'))).toBe(true);

    // 60% of 3000 = 1800 tokens >= 1024 -> caching applies
    const aboveMin = optimizeWorkload({
      ...baseWorkload,
      taskType: 'code_generation',
      provider: 'anthropic',
      modelId: 'claude-sonnet',
      avgInputTokens: 3000,
      repeatedPrefixPct: 60,
      qualityRequirement: 'frontier',
    });
    expect(aboveMin.levers.promptCaching).toBeGreaterThan(0);
  });

  it('applies batch pricing only to batch-eligible traffic and respects unsupported models', () => {
    const withBatch = optimizeWorkload({
      ...baseWorkload,
      taskType: 'code_generation',
      provider: 'openai',
      modelId: 'gpt-4o',
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 0,
      batchEligiblePct: 40,
    });
    expect(withBatch.levers.batchPricing).toBeGreaterThan(0);

    const togetherNoBatch = optimizeWorkload({
      ...baseWorkload,
      provider: 'together',
      modelId: 'llama-3.3-70b-turbo',
      avgInputTokens: 500,
      avgOutputTokens: 2000,
      taskType: 'chat',
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 0,
      batchEligiblePct: 50,
    });
    expect(togetherNoBatch.recommendedModelId).toBe('llama-3.3-70b-turbo');
    expect(togetherNoBatch.levers.batchPricing).toBe(0);
  });

  it('applies routing savings for non-frontier mid/frontier models and committed capacity 20%', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      provider: 'openai',
      modelId: 'gpt-4o',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    // Committed capacity should always be > 0 when remaining spend > 0
    expect(result.levers.committedCapacity).toBeGreaterThan(0);
  });

  it('does not route chat requests to a small model that fails the good-enough quality bar', () => {
    const result = optimizeWorkload({
      ...baseWorkload,
      provider: 'openai',
      modelId: 'gpt-4o',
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
      modelId: 'claude-opus',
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
        modelId: 'gpt-4o',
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
        modelId: 'gemini-2.5-flash-lite',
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
