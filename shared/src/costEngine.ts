import { MODEL_CATALOG, PRICING_VERSION, getModelById, isPricingCurrent } from './pricing.js';
import {
  LeverBreakdown,
  ModelOptionComparison,
  ModelPricing,
  ModelTier,
  OptimizationReport,
  QualityRequirement,
  TaskType,
  WorkloadLine,
  WorkloadOptimizationResult,
} from './types.js';

export const ROUTING_EASY_REQUEST_SHARE = 0.35;
const MINUTES_PER_MONTH = 43_200; // 30 days * 24h * 60m

export class CostEngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CostEngineError';
  }
}

export function roundUsd(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 100) / 100;
}

export function tierSatisfiesRequirement(
  modelTier: ModelTier,
  requirement: QualityRequirement
): boolean {
  if (requirement === 'frontier') {
    return modelTier === 'frontier';
  }
  if (requirement === 'good_enough') {
    return modelTier === 'frontier' || modelTier === 'mid';
  }
  return true; // 'cheapest' accepts frontier, mid, or small
}

export function calculateBaseMonthlyCost(
  model: ModelPricing,
  monthlyInputTokens: number,
  monthlyOutputTokens: number
): number {
  if (!isPricingCurrent(model)) {
    throw new CostEngineError(`Pricing for "${model.id}" is unavailable or stale; no estimate was calculated.`);
  }
  const inputCost = (monthlyInputTokens / 1_000_000) * model.inputPer1M;
  const outputCost = (monthlyOutputTokens / 1_000_000) * model.outputPer1M;
  return inputCost + outputCost;
}

function buildTradeOffNote(
  candidate: ModelPricing,
  current: ModelPricing,
  taskType: TaskType
): string {
  const taskTier = candidate.taskTiers[taskType];
  if (candidate.id === current.id) {
    return 'Current model baseline — no migration required.';
  }
  const tierLabel =
    taskTier === 'frontier'
      ? 'Frontier quality'
      : taskTier === 'mid'
        ? 'Mid-tier quality'
        : 'Small/fast tier';
  const cacheLabel = candidate.caching.supported ? 'supports caching' : 'no caching';
  const batchLabel = candidate.batch.supported ? 'verified batch pricing' : 'batch discount not modeled';
  return `${tierLabel} for ${taskType.replace('_', ' ')}; ${cacheLabel}, ${batchLabel}.`;
}

export function optimizeWorkload(workload: WorkloadLine): WorkloadOptimizationResult {
  const currentModel = getModelById(workload.modelId);
  if (!currentModel) {
    throw new CostEngineError(`Unsupported model ID: "${workload.modelId}"`);
  }
  if (currentModel.provider !== workload.provider) {
    throw new CostEngineError(
      `Model "${workload.modelId}" belongs to "${currentModel.provider}", not "${workload.provider}".`
    );
  }
  if (workload.avgInputTokens > currentModel.contextWindowTokens) {
    throw new CostEngineError(`Input size for "${currentModel.displayName}" exceeds the verified pricing context limit of ${currentModel.contextWindowTokens.toLocaleString()} tokens.`);
  }

  const monthlyInputTokens = workload.requestsPerMonth * workload.avgInputTokens;
  const monthlyOutputTokens = workload.requestsPerMonth * workload.avgOutputTokens;
  const baselineCost = calculateBaseMonthlyCost(
    currentModel,
    monthlyInputTokens,
    monthlyOutputTokens
  );

  const notes: string[] = [];

  // Handle zero-traffic workloads cleanly
  if (workload.requestsPerMonth === 0 || (workload.avgInputTokens === 0 && workload.avgOutputTokens === 0)) {
    notes.push('Zero monthly token volume — no spend or savings calculated.');
    return {
      workloadId: workload.id,
      label: workload.label,
      currentProvider: currentModel.provider,
      currentModelId: currentModel.id,
      currentModelName: currentModel.displayName,
      monthlyInputTokens: 0,
      monthlyOutputTokens: 0,
      baselineMonthlyCost: 0,
      optimizedMonthlyCost: 0,
      monthlySavings: 0,
      savingsPct: 0,
      recommendedModelId: currentModel.id,
      recommendedModelName: currentModel.displayName,
      recommendedProvider: currentModel.provider,
      recommendationReason: 'No active token volume on this workload line.',
      levers: {
        modelDowngrade: 0,
        promptCaching: 0,
        batchPricing: 0,
        routing: 0,
        committedCapacity: 0,
      },
      topOptions: [
        {
          modelId: currentModel.id,
          provider: currentModel.provider,
          providerName: currentModel.providerName,
          displayName: currentModel.displayName,
          tier: currentModel.tier,
          taskTier: currentModel.taskTiers[workload.taskType],
          estimatedMonthlyCost: 0,
          monthlySavingsVsCurrent: 0,
          tradeOff: 'Current model.',
        },
      ],
      notes,
    };
  }

  // Step 1: Model Downgrade
  const eligibleModels = MODEL_CATALOG.filter((m) =>
    isPricingCurrent(m) && workload.avgInputTokens <= m.contextWindowTokens &&
    tierSatisfiesRequirement(m.taskTiers[workload.taskType], workload.qualityRequirement)
  );

  const scoredOptions = eligibleModels
    .map((m) => ({
      model: m,
      cost: calculateBaseMonthlyCost(m, monthlyInputTokens, monthlyOutputTokens),
    }))
    .sort((a, b) => a.cost - b.cost);

  const cheapestEligible = scoredOptions[0]?.model ?? currentModel;
  const cheapestEligibleCost = scoredOptions[0]?.cost ?? baselineCost;

  // Never downgrade to a more expensive model
  const targetModel = cheapestEligibleCost < baselineCost ? cheapestEligible : currentModel;
  const postDowngradeCost = Math.min(baselineCost, cheapestEligibleCost);
  const modelDowngradeSavings = Math.max(0, baselineCost - postDowngradeCost);

  // Top 3 model options for comparison table
  const topOptions: ModelOptionComparison[] = scoredOptions.slice(0, 3).map((opt) => ({
    modelId: opt.model.id,
    provider: opt.model.provider,
    providerName: opt.model.providerName,
    displayName: opt.model.displayName,
    tier: opt.model.tier,
    taskTier: opt.model.taskTiers[workload.taskType],
    estimatedMonthlyCost: roundUsd(opt.cost),
    monthlySavingsVsCurrent: roundUsd(Math.max(0, baselineCost - opt.cost)),
    tradeOff: buildTradeOffNote(opt.model, currentModel, workload.taskType),
  }));

  // Step 2: Prompt Caching (on targetModel — never on the replaced model)
  let promptCachingSavings = 0;
  const prefixTokensPerReq = workload.avgInputTokens * (workload.repeatedPrefixPct / 100);
  if (
    targetModel.caching.supported &&
    targetModel.caching.readPer1M !== null &&
    workload.repeatedPrefixPct > 0
  ) {
    if (prefixTokensPerReq < targetModel.caching.minTokens) {
      notes.push(
        `Repeated prefix (~${Math.round(prefixTokensPerReq)} tokens) is below ${targetModel.displayName}'s ${targetModel.caching.minTokens}-token minimum for prompt caching.`
      );
    } else {
      const ttlWindowsPerMonth = MINUTES_PER_MONTH / Math.max(1, targetModel.caching.ttlMinutes);
      const hitRate = Math.min(
        0.95,
        workload.requestsPerMonth / (workload.requestsPerMonth + ttlWindowsPerMonth)
      );
      const totalPrefixTokens = monthlyInputTokens * (workload.repeatedPrefixPct / 100);
      const normalPrefixCost = (totalPrefixTokens / 1_000_000) * targetModel.inputPer1M;
      const writeRate = targetModel.caching.writePer1M ?? targetModel.inputPer1M;
      const cachedPrefixCost =
        ((totalPrefixTokens * hitRate) / 1_000_000) * targetModel.caching.readPer1M +
        ((totalPrefixTokens * (1 - hitRate)) / 1_000_000) * writeRate;
      promptCachingSavings = Math.max(0, normalPrefixCost - cachedPrefixCost);
    }
  }
  const postCachingCost = Math.max(0, postDowngradeCost - promptCachingSavings);

  // Step 3: Batch Pricing (applied to remaining post-caching cost for batch-eligible traffic)
  let batchSavings = 0;
  if (workload.batchEligiblePct > 0) {
    if (targetModel.batch.supported) {
      batchSavings =
        postCachingCost * (workload.batchEligiblePct / 100) * targetModel.batch.discountFraction;
    } else {
      notes.push(`No verified batch discount is modeled for ${targetModel.displayName}; batch eligibility does not reduce this estimate.`);
    }
  }
  const postBatchCost = Math.max(0, postCachingCost - batchSavings);

  // Step 4: Routing (35% of easy requests routed to cheapest small model when quality allows)
  let routingSavings = 0;
  if (
    workload.qualityRequirement !== 'frontier' &&
    targetModel.taskTiers[workload.taskType] !== 'small'
  ) {
    const smallModels = MODEL_CATALOG.filter(
      (m) => isPricingCurrent(m) && m.tier === 'small' && workload.avgInputTokens <= m.contextWindowTokens && tierSatisfiesRequirement(m.taskTiers[workload.taskType], workload.qualityRequirement)
    )
      .map((m) => ({
        model: m,
        cost: calculateBaseMonthlyCost(m, monthlyInputTokens, monthlyOutputTokens),
      }))
      .sort((a, b) => a.cost - b.cost);

    const bestSmall = smallModels[0];
    if (bestSmall) {
      const currentSliceCost = postBatchCost * ROUTING_EASY_REQUEST_SHARE;
      const smallSliceCost = bestSmall.cost * ROUTING_EASY_REQUEST_SHARE;
      routingSavings = Math.max(0, currentSliceCost - smallSliceCost);
    } else {
      notes.push(`No small model meets the ${workload.qualityRequirement.replace('_', ' ')} quality requirement for ${workload.taskType.replace('_', ' ')}; routing was skipped.`);
    }
  }
  const postRoutingCost = Math.max(0, postBatchCost - routingSavings);

  // Step 5: No committed-capacity discount is modeled without a verified offer.
  const committedCapacitySavings = 0;
  const finalCostRaw = Math.max(0, postRoutingCost - committedCapacitySavings);

  const baselineRounded = roundUsd(baselineCost);
  const optimizedRounded = roundUsd(finalCostRaw);
  const monthlySavingsRounded = roundUsd(Math.max(0, baselineRounded - optimizedRounded));
  const savingsPct =
    baselineRounded > 0 ? Math.round((monthlySavingsRounded / baselineRounded) * 1000) / 10 : 0;

  let recommendationReason = '';
  if (targetModel.id !== currentModel.id) {
    recommendationReason = `Switching from ${currentModel.displayName} to ${targetModel.displayName} satisfies your "${workload.qualityRequirement.replace('_', ' ')}" quality bar for ${workload.taskType.replace('_', ' ')} at significantly lower token rates.`;
  } else if (monthlySavingsRounded > 0) {
    recommendationReason = `${currentModel.displayName} is already optimal for the selected routing tier; any displayed savings come from the explicitly modeled cache or routing assumptions.`;
  } else {
    recommendationReason = `${currentModel.displayName} is already cost-optimal for this workload.`;
  }

  return {
    workloadId: workload.id,
    label: workload.label,
    currentProvider: currentModel.provider,
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    monthlyInputTokens,
    monthlyOutputTokens,
    baselineMonthlyCost: baselineRounded,
    optimizedMonthlyCost: optimizedRounded,
    monthlySavings: monthlySavingsRounded,
    savingsPct,
    recommendedModelId: targetModel.id,
    recommendedModelName: targetModel.displayName,
    recommendedProvider: targetModel.provider,
    recommendationReason,
    levers: {
      modelDowngrade: roundUsd(modelDowngradeSavings),
      promptCaching: roundUsd(promptCachingSavings),
      batchPricing: roundUsd(batchSavings),
      routing: roundUsd(routingSavings),
      committedCapacity: roundUsd(committedCapacitySavings),
    },
    topOptions,
    notes,
  };
}

export function generateOptimizationReport(workloads: WorkloadLine[]): OptimizationReport {
  const results = workloads.map(optimizeWorkload);

  const totalBaseline = roundUsd(
    results.reduce((sum, r) => sum + r.baselineMonthlyCost, 0)
  );
  const totalOptimized = roundUsd(
    results.reduce((sum, r) => sum + r.optimizedMonthlyCost, 0)
  );
  const totalMonthlySavings = roundUsd(Math.max(0, totalBaseline - totalOptimized));
  const totalAnnualSavings = roundUsd(totalMonthlySavings * 12);
  const totalSavingsPct =
    totalBaseline > 0 ? Math.round((totalMonthlySavings / totalBaseline) * 1000) / 10 : 0;

  const leverTotals: LeverBreakdown = {
    modelDowngrade: roundUsd(results.reduce((sum, r) => sum + r.levers.modelDowngrade, 0)),
    promptCaching: roundUsd(results.reduce((sum, r) => sum + r.levers.promptCaching, 0)),
    batchPricing: roundUsd(results.reduce((sum, r) => sum + r.levers.batchPricing, 0)),
    routing: roundUsd(results.reduce((sum, r) => sum + r.levers.routing, 0)),
    committedCapacity: roundUsd(
      results.reduce((sum, r) => sum + r.levers.committedCapacity, 0)
    ),
  };

  let statusFlag: OptimizationReport['statusFlag'] = 'standard';
  if (totalMonthlySavings > 1000) {
    statusFlag = 'high_savings';
  } else if (totalMonthlySavings < 50) {
    statusFlag = 'already_efficient';
  }

  return {
    generatedAt: new Date().toISOString(),
    pricingVersion: PRICING_VERSION,
    totalBaselineMonthlyCost: totalBaseline,
    totalOptimizedMonthlyCost: totalOptimized,
    totalMonthlySavings,
    totalAnnualSavings,
    totalSavingsPct,
    leverTotals,
    workloads: results,
    statusFlag,
    methodologyNotes: [
      'Token prices are USD list-price estimates from the dated official sources in the model catalog. Prices older than 30 days, unsupported IDs, and inputs outside a verified price context fail closed.',
      'Task quality tiers are heuristics, not benchmark results or guarantees that models are interchangeable. Review candidate models before migration.',
      'Batch and committed-capacity savings are disabled because an exact current discount was not verified. Provider-specific tools and separate cache storage charges are excluded.',
      'Routing assumes 35% easy-request traffic and is a scenario estimate, not a measured workload result.',
      'Eligible model prices and cache/routing scenarios are applied in order without double-counting. Unverified batch and committed-capacity discounts are disabled.',
      'Prompt caching accounts for provider minimum prefix thresholds and cache TTL write overhead.',
      'Routing assumes 35% of requests are easy and uses a small model only when its task-specific tier meets the selected quality requirement; otherwise routing is skipped.',
    ],
  };
}
