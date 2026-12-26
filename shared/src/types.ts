import { z } from 'zod';

export const PROVIDER_IDS = [
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'together',
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export const TASK_TYPES = [
  'chat',
  'classification',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic',
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  'frontier',
  'good_enough',
  'cheapest',
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export type ModelTier = 'frontier' | 'mid' | 'small';

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  providerName: string;
  displayName: string;
  tier: ModelTier;
  /** USD per 1M input tokens */
  inputPer1M: number;
  /** USD per 1M output tokens */
  outputPer1M: number;
  currency: 'USD';
  /** Maximum input size supported by the exact verified rate in this catalog. */
  contextWindowTokens: number;
  /** Prompt caching support & rates */
  caching: {
    supported: boolean;
    /** USD per 1M cached input read tokens (null if unsupported) */
    readPer1M: number | null;
    /** USD per 1M cache write tokens (null if no extra write fee or unsupported) */
    writePer1M: number | null;
    /** Minimum prefix tokens required for caching to trigger */
    minTokens: number;
    /** Cache TTL in minutes (used to estimate write frequency) */
    ttlMinutes: number;
    note: string;
  };
  /** Batch API support (24h async) */
  batch: {
    supported: boolean;
    /** Discount fraction (e.g., 0.5 means 50% off standard input & output) */
    discountFraction: number;
    note: string;
  };
  /** Task-specific quality tier overrides (defaults to `tier` if not overridden) */
  taskTiers: Record<TaskType, ModelTier>;
  pricingUrl: string;
  verifiedDate: string;
}

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1, 'Workload name is required').max(120),
  provider: z.enum(PROVIDER_IDS),
  modelId: z.string().min(1, 'Model is required').max(120),
  requestsPerMonth: z
    .number({ invalid_type_error: 'Requests per month must be a number' })
    .finite()
    .min(0, 'Requests per month cannot be negative')
    .max(10_000_000_000, 'Requests per month exceeds maximum supported limit'),
  avgInputTokens: z
    .number({ invalid_type_error: 'Average input tokens must be a number' })
    .finite()
    .min(0, 'Average input tokens cannot be negative')
    .max(2_000_000, 'Average input tokens exceeds 2M context limit'),
  avgOutputTokens: z
    .number({ invalid_type_error: 'Average output tokens must be a number' })
    .finite()
    .min(0, 'Average output tokens cannot be negative')
    .max(500_000, 'Average output tokens exceeds 500k limit'),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPct: z
    .number({ invalid_type_error: 'Repeated prefix % must be a number' })
    .finite()
    .min(0, 'Repeated prefix % must be between 0 and 100')
    .max(100, 'Repeated prefix % must be between 0 and 100'),
  batchEligiblePct: z
    .number({ invalid_type_error: 'Batch-eligible % must be a number' })
    .finite()
    .min(0, 'Batch-eligible % must be between 0 and 100')
    .max(100, 'Batch-eligible % must be between 0 and 100'),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadAuditRequestSchema = z.object({
  workloads: z
    .array(WorkloadLineSchema)
    .min(1, 'At least one workload line is required')
    .max(25, 'Maximum 25 workload lines per audit'),
});

export type WorkloadAuditRequest = z.infer<typeof WorkloadAuditRequestSchema>;

export const ExtractedWorkloadSchema = z.object({
  label: z.string().min(1).max(120),
  provider: z.enum(PROVIDER_IDS),
  modelId: z.string().min(1).max(120),
  requestsPerMonth: z.number().finite().min(0).max(10_000_000_000),
  avgInputTokens: z.number().finite().min(0).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchEligiblePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.string()).default([]),
  assumptionsNote: z.string().max(400).optional(),
});

export const IntakeExtractionOutputSchema = z.object({
  workloads: z.array(ExtractedWorkloadSchema).min(1).max(15),
  missingInfoWarnings: z.array(z.string()).default([]),
});

export type ExtractedWorkload = z.infer<typeof ExtractedWorkloadSchema>;
export type IntakeExtractionOutput = z.infer<typeof IntakeExtractionOutputSchema>;

export interface ModelOptionComparison {
  modelId: string;
  provider: ProviderId;
  providerName: string;
  displayName: string;
  tier: ModelTier;
  taskTier: ModelTier;
  estimatedMonthlyCost: number;
  monthlySavingsVsCurrent: number;
  tradeOff: string;
}

export interface LeverBreakdown {
  modelDowngrade: number;
  promptCaching: number;
  batchPricing: number;
  routing: number;
  committedCapacity: number;
}

export interface WorkloadOptimizationResult {
  workloadId: string;
  label: string;
  currentProvider: ProviderId;
  currentModelId: string;
  currentModelName: string;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  baselineMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  savingsPct: number;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProvider: ProviderId;
  recommendationReason: string;
  levers: LeverBreakdown;
  topOptions: ModelOptionComparison[];
  notes: string[];
}

export interface OptimizationReport {
  generatedAt: string;
  pricingVersion: string;
  totalBaselineMonthlyCost: number;
  totalOptimizedMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPct: number;
  leverTotals: LeverBreakdown;
  workloads: WorkloadOptimizationResult[];
  statusFlag: 'high_savings' | 'standard' | 'already_efficient';
  methodologyNotes: string[];
}

export const SPEND_BANDS = [
  'under_500',
  '500_to_2000',
  '2000_to_10000',
  '10000_to_50000',
  'over_50000',
] as const;

export type SpendBand = (typeof SPEND_BANDS)[number];

export const CreateLeadReportSchema = z.object({
  email: z.string().trim().email('Please enter a valid work or personal email').max(254),
  companyName: z.string().trim().max(120).optional().or(z.literal('')),
  role: z.string().trim().max(100).optional().or(z.literal('')),
  spendBand: z.enum(SPEND_BANDS).optional(),
  workloads: z.array(WorkloadLineSchema).min(1).max(25),
  requestFollowUp: z.boolean().optional(),
});

export type CreateLeadReportInput = z.infer<typeof CreateLeadReportSchema>;

export const CreatePriceAlertSchema = z.object({
  email: z.string().trim().email('Please enter a valid email').max(254),
  workloads: z.array(WorkloadLineSchema).min(1).max(25),
  consent: z.literal(true),
});

export type CreatePriceAlertInput = z.infer<typeof CreatePriceAlertSchema>;

export interface PublicReportDTO {
  id: string;
  createdAt: string;
  report: OptimizationReport;
  workloadSummaries: Array<{
    id: string;
    label: string;
    provider: ProviderId;
    modelId: string;
    requestsPerMonth: number;
    avgInputTokens: number;
    avgOutputTokens: number;
    taskType: TaskType;
    qualityRequirement: QualityRequirement;
  }>;
}
