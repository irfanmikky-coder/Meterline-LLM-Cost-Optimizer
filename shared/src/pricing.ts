import { ModelPricing, ProviderId, TaskType } from './types.js';

export const PRICING_VERSION = '2026-12-26';
export const VERIFIED_DATE = '2026-12-26';
export const PRICING_MAX_AGE_DAYS = 30;

const DEFAULT_TASK_TIERS = (
  base: 'frontier' | 'mid' | 'small',
  overrides: Partial<Record<TaskType, 'frontier' | 'mid' | 'small'>> = {}
): Record<TaskType, 'frontier' | 'mid' | 'small'> => ({
  chat: overrides.chat ?? base,
  classification: overrides.classification ?? base,
  summarisation: overrides.summarisation ?? base,
  code_generation: overrides.code_generation ?? base,
  rag_qa: overrides.rag_qa ?? base,
  agentic: overrides.agentic ?? base,
});

const noBatch = { supported: false, discountFraction: 0, note: 'Batch savings are not included until the exact model discount and eligibility are verified.' };

export const MODEL_CATALOG: ModelPricing[] = [
  // All standard rates are USD per 1M tokens. Tiers are routing heuristics, not quality guarantees.
  {
    id: 'gpt-6.3-astra', provider: 'openai', providerName: 'OpenAI', displayName: 'GPT-6.3 Astra', tier: 'frontier',
    inputPer1M: 8, outputPer1M: 40, currency: 'USD', contextWindowTokens: 272_000,
    caching: { supported: true, readPer1M: 0.4, writePer1M: 10, minTokens: 1024, ttlMinutes: 30, note: 'Official short-context standard rates: cached read $0.40, 30-minute write $10 per 1M.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('frontier'), pricingUrl: 'https://developers.openai.com/api/docs/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gpt-6.2-sol', provider: 'openai', providerName: 'OpenAI', displayName: 'GPT-6.2 Sol', tier: 'mid',
    inputPer1M: 2, outputPer1M: 10, currency: 'USD', contextWindowTokens: 272_000,
    caching: { supported: true, readPer1M: 0.1, writePer1M: 2.5, minTokens: 1024, ttlMinutes: 30, note: 'Official short-context standard rates: cached read $0.10, 30-minute write $2.50 per 1M.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('mid', { code_generation: 'frontier', agentic: 'frontier', rag_qa: 'frontier' }), pricingUrl: 'https://developers.openai.com/api/docs/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gpt-6-luna', provider: 'openai', providerName: 'OpenAI', displayName: 'GPT-6 Luna', tier: 'small',
    inputPer1M: 0.1, outputPer1M: 0.5, currency: 'USD', contextWindowTokens: 272_000,
    caching: { supported: true, readPer1M: 0.01, writePer1M: 0.125, minTokens: 1024, ttlMinutes: 30, note: 'Official short-context standard rates: cached read $0.01, 30-minute write $0.125 per 1M.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('small', { classification: 'mid', summarisation: 'mid' }), pricingUrl: 'https://developers.openai.com/api/docs/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'claude-opus-5-6', provider: 'anthropic', providerName: 'Anthropic', displayName: 'Claude Opus 5.6', tier: 'frontier',
    inputPer1M: 4, outputPer1M: 20, currency: 'USD', contextWindowTokens: 200_000,
    caching: { supported: true, readPer1M: 0.2, writePer1M: 5, minTokens: 1024, ttlMinutes: 5, note: '5-minute cache write is 1.25x base input; cache read $0.20 per 1M.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('frontier'), pricingUrl: 'https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'claude-sonnet-5-6', provider: 'anthropic', providerName: 'Anthropic', displayName: 'Claude Sonnet 5.6', tier: 'mid',
    inputPer1M: 2, outputPer1M: 10, currency: 'USD', contextWindowTokens: 200_000,
    caching: { supported: true, readPer1M: 0.1, writePer1M: 2.5, minTokens: 1024, ttlMinutes: 5, note: '5-minute cache write is 1.25x base input; cache read $0.10 per 1M.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('mid', { code_generation: 'frontier', agentic: 'frontier', rag_qa: 'frontier' }), pricingUrl: 'https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'claude-haiku-5-5', provider: 'anthropic', providerName: 'Anthropic', displayName: 'Claude Haiku 5.5 (≤100k prompt)', tier: 'small',
    inputPer1M: 0.1, outputPer1M: 0.5, currency: 'USD', contextWindowTokens: 100_000,
    caching: { supported: true, readPer1M: 0.01, writePer1M: 0.125, minTokens: 1024, ttlMinutes: 5, note: 'Prices apply only to prompts up to 100k tokens; 5-minute cache write $0.125 and read $0.01 per 1M.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('small', { classification: 'mid', summarisation: 'mid' }), pricingUrl: 'https://www.anthropic.com/claude-haiku-5-5', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gemini-3.1-pro-preview', provider: 'google', providerName: 'Google Gemini', displayName: 'Gemini 3.1 Pro Preview (≤200k prompt)', tier: 'frontier',
    inputPer1M: 2, outputPer1M: 12, currency: 'USD', contextWindowTokens: 200_000,
    caching: { supported: false, readPer1M: null, writePer1M: null, minTokens: 0, ttlMinutes: 0, note: 'Context caching storage is separately billed and not included; caching savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('frontier'), pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gemini-3.5-flash-lite', provider: 'google', providerName: 'Google Gemini', displayName: 'Gemini 3.5 Flash-Lite', tier: 'mid',
    inputPer1M: 0.3, outputPer1M: 2.5, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: null, writePer1M: null, minTokens: 0, ttlMinutes: 0, note: 'Context caching storage is separately billed and not included; caching savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('mid', { classification: 'frontier', summarisation: 'frontier', rag_qa: 'frontier' }), pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gemini-3.1-flash-lite', provider: 'google', providerName: 'Google Gemini', displayName: 'Gemini 3.1 Flash-Lite', tier: 'small',
    inputPer1M: 0.25, outputPer1M: 1.5, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: null, writePer1M: null, minTokens: 0, ttlMinutes: 0, note: 'Context caching storage is separately billed and not included; caching savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('small', { classification: 'mid' }), pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'mistral-large-4', provider: 'mistral', providerName: 'Mistral', displayName: 'Mistral Large 4', tier: 'frontier',
    inputPer1M: 0.7, outputPer1M: 2.1, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: 0.07, writePer1M: null, minTokens: 1024, ttlMinutes: 0, note: 'Official cached-input rate is $0.07 per 1M; cache write price and storage behavior are not fully verified, so savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('frontier'), pricingUrl: 'https://docs.mistral.ai/inference/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'mistral-small-4', provider: 'mistral', providerName: 'Mistral', displayName: 'Mistral Small 4', tier: 'mid',
    inputPer1M: 0.15, outputPer1M: 0.6, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: null, writePer1M: null, minTokens: 0, ttlMinutes: 0, note: 'No separate cached-input price listed in the cited pricing table.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('mid'), pricingUrl: 'https://docs.mistral.ai/inference/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'ministral-3-8b', provider: 'mistral', providerName: 'Mistral', displayName: 'Ministral 3 8B', tier: 'small',
    inputPer1M: 0.15, outputPer1M: 0.15, currency: 'USD', contextWindowTokens: 256_000,
    caching: { supported: false, readPer1M: null, writePer1M: null, minTokens: 0, ttlMinutes: 0, note: 'No separate cached-input price listed in the cited pricing table.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('small'), pricingUrl: 'https://docs.mistral.ai/inference/pricing', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'deepseek-v4-pro', provider: 'deepseek', providerName: 'DeepSeek', displayName: 'DeepSeek V4 Pro (peak rates)', tier: 'frontier',
    inputPer1M: 1.32, outputPer1M: 3.96, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: 0.044, writePer1M: null, minTokens: 512, ttlMinutes: 0, note: 'Peak cache-hit rate is listed; cache write/TTL mechanics are not modeled, so savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('frontier'), pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing/', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'deepseek-flash', provider: 'deepseek', providerName: 'DeepSeek', displayName: 'DeepSeek V4.1 Flash 1214 (peak rates)', tier: 'mid',
    inputPer1M: 0.3, outputPer1M: 1.2, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: 0.006, writePer1M: null, minTokens: 512, ttlMinutes: 0, note: 'Peak cache-hit rate is listed; cache write/TTL mechanics are not modeled, so savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('mid', { classification: 'frontier' }), pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing/', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'deepseek-ai/DeepSeek-V4.1-Flash-1214', provider: 'together', providerName: 'Together AI', displayName: 'DeepSeek V4.1 Flash 1214 (Together)', tier: 'mid',
    inputPer1M: 0.24, outputPer1M: 0.96, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: 0.0048, writePer1M: null, minTokens: 512, ttlMinutes: 0, note: 'Together cached-input rate is listed; cache-write/TTL behavior is not modeled, so savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('mid'), pricingUrl: 'https://docs.together.ai/docs/serverless/models', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'zai-org/GLM-5.3-Flash', provider: 'together', providerName: 'Together AI', displayName: 'GLM 5.3 Flash (Together)', tier: 'small',
    inputPer1M: 0.15, outputPer1M: 0.5, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: 0.03, writePer1M: null, minTokens: 512, ttlMinutes: 0, note: 'Together cached-input rate is listed; cache-write/TTL behavior is not modeled, so savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('small'), pricingUrl: 'https://docs.together.ai/docs/serverless/models', verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'MiniMaxAI/MiniMax-M3.1-Flash', provider: 'together', providerName: 'Together AI', displayName: 'MiniMax M3.1 Flash (Together)', tier: 'small',
    inputPer1M: 0.15, outputPer1M: 0.6, currency: 'USD', contextWindowTokens: 1_000_000,
    caching: { supported: false, readPer1M: 0.015, writePer1M: null, minTokens: 512, ttlMinutes: 0, note: 'Together cached-input rate is listed; cache-write/TTL behavior is not modeled, so savings are disabled.' },
    batch: noBatch, taskTiers: DEFAULT_TASK_TIERS('small'), pricingUrl: 'https://docs.together.ai/docs/serverless/models', verifiedDate: VERIFIED_DATE,
  },
];

export const PROVIDER_NAMES: Record<ProviderId, string> = {
  openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google Gemini', mistral: 'Mistral', deepseek: 'DeepSeek', together: 'Together AI',
};

export function isPricingCurrent(model: ModelPricing, now = new Date()): boolean {
  if (model.currency !== 'USD' || !model.pricingUrl.startsWith('https://') || !Number.isSafeInteger(model.contextWindowTokens) || model.contextWindowTokens <= 0 || !Number.isFinite(model.inputPer1M) || model.inputPer1M <= 0 || !Number.isFinite(model.outputPer1M) || model.outputPer1M <= 0) return false;
  if (model.caching.supported && (model.caching.readPer1M === null || model.caching.readPer1M <= 0 || model.caching.writePer1M === null || model.caching.writePer1M <= 0)) return false;
  return isPricingVersionCurrent(model.verifiedDate, now);
}

export function isPricingVersionCurrent(version: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(version)) return false;
  const verifiedAt = Date.parse(`${version}T00:00:00.000Z`);
  return Number.isFinite(verifiedAt) && verifiedAt <= now.getTime() && now.getTime() - verifiedAt <= PRICING_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}

export function getModelById(modelId: string): ModelPricing | undefined {
  return MODEL_CATALOG.find((m) => m.id === modelId);
}

export function getModelsByProvider(provider: ProviderId): ModelPricing[] {
  return MODEL_CATALOG.filter((m) => m.provider === provider);
}
