import { ModelPricing, ProviderId, TaskType } from './types.js';

export const PRICING_VERSION = '2026-12-22';
export const VERIFIED_DATE = '2026-12-22';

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

export const MODEL_CATALOG: ModelPricing[] = [
  // ========================
  // 1. OpenAI
  // ========================
  {
    id: 'gpt-4o',
    provider: 'openai',
    providerName: 'OpenAI',
    displayName: 'GPT-4o',
    tier: 'frontier',
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    caching: {
      supported: true,
      readPer1M: 1.25,
      writePer1M: null,
      minTokens: 1024,
      ttlMinutes: 10,
      note: 'OpenAI automatic prompt caching: 50% off cached input tokens for prefixes >= 1,024 tokens, no write surcharge.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'OpenAI Batch API: flat 50% off input and output for 24h async jobs.',
    },
    taskTiers: DEFAULT_TASK_TIERS('frontier'),
    pricingUrl: 'https://openai.com/api/pricing/',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'o3-mini',
    provider: 'openai',
    providerName: 'OpenAI',
    displayName: 'o3-mini',
    tier: 'mid',
    inputPer1M: 1.1,
    outputPer1M: 4.4,
    caching: {
      supported: true,
      readPer1M: 0.55,
      writePer1M: null,
      minTokens: 1024,
      ttlMinutes: 10,
      note: 'OpenAI automatic prompt caching: 50% off cached input tokens for prefixes >= 1,024 tokens.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'OpenAI Batch API: flat 50% off input and output for 24h async jobs.',
    },
    taskTiers: DEFAULT_TASK_TIERS('mid', {
      code_generation: 'frontier',
      agentic: 'frontier',
    }),
    pricingUrl: 'https://openai.com/api/pricing/',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gpt-4o-mini',
    provider: 'openai',
    providerName: 'OpenAI',
    displayName: 'GPT-4o mini',
    tier: 'small',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    caching: {
      supported: true,
      readPer1M: 0.075,
      writePer1M: null,
      minTokens: 1024,
      ttlMinutes: 10,
      note: 'OpenAI automatic prompt caching: 50% off cached input tokens for prefixes >= 1,024 tokens.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'OpenAI Batch API: flat 50% off input and output for 24h async jobs.',
    },
    taskTiers: DEFAULT_TASK_TIERS('small', {
      classification: 'mid',
      summarisation: 'mid',
    }),
    pricingUrl: 'https://openai.com/api/pricing/',
    verifiedDate: VERIFIED_DATE,
  },

  // ========================
  // 2. Anthropic
  // ========================
  {
    id: 'claude-opus',
    provider: 'anthropic',
    providerName: 'Anthropic',
    displayName: 'Claude Opus',
    tier: 'frontier',
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    caching: {
      supported: true,
      readPer1M: 0.2,
      writePer1M: 5.0,
      minTokens: 1024,
      ttlMinutes: 5,
      note: 'Anthropic Prompt Caching: 1.25x base input for 5-min cache writes ($5.00/1M), $0.20/1M for cache reads.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Anthropic Message Batches API: flat 50% off input, output, and cache rates.',
    },
    taskTiers: DEFAULT_TASK_TIERS('frontier'),
    pricingUrl: 'https://www.anthropic.com/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'claude-sonnet',
    provider: 'anthropic',
    providerName: 'Anthropic',
    displayName: 'Claude Sonnet',
    tier: 'mid',
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    caching: {
      supported: true,
      readPer1M: 0.1,
      writePer1M: 2.5,
      minTokens: 1024,
      ttlMinutes: 5,
      note: 'Anthropic Prompt Caching: 1.25x base input for 5-min cache writes ($2.50/1M), $0.10/1M for cache reads.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Anthropic Message Batches API: flat 50% off input, output, and cache rates.',
    },
    taskTiers: DEFAULT_TASK_TIERS('mid', {
      code_generation: 'frontier',
      agentic: 'frontier',
      rag_qa: 'frontier',
    }),
    pricingUrl: 'https://www.anthropic.com/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'claude-haiku',
    provider: 'anthropic',
    providerName: 'Anthropic',
    displayName: 'Claude Haiku',
    tier: 'small',
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    caching: {
      supported: true,
      readPer1M: 0.01,
      writePer1M: 0.125,
      minTokens: 1024,
      ttlMinutes: 5,
      note: 'Anthropic Prompt Caching: 1.25x base input for 5-min cache writes ($0.125/1M), $0.01/1M for cache reads.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Anthropic Message Batches API: flat 50% off input, output, and cache rates.',
    },
    taskTiers: DEFAULT_TASK_TIERS('small', {
      classification: 'mid',
      summarisation: 'mid',
    }),
    pricingUrl: 'https://www.anthropic.com/pricing',
    verifiedDate: VERIFIED_DATE,
  },

  // ========================
  // 3. Google Gemini
  // ========================
  {
    id: 'gemini-2.5-pro',
    provider: 'google',
    providerName: 'Google Gemini',
    displayName: 'Gemini 2.5 Pro',
    tier: 'frontier',
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    caching: {
      supported: true,
      readPer1M: 0.125,
      writePer1M: null,
      minTokens: 2048,
      ttlMinutes: 60,
      note: 'Gemini implicit/explicit context caching: ~90% off cached input tokens ($0.125/1M).',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Gemini Batch API: 50% off standard input and output rates.',
    },
    taskTiers: DEFAULT_TASK_TIERS('frontier'),
    pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gemini-2.5-flash',
    provider: 'google',
    providerName: 'Google Gemini',
    displayName: 'Gemini 2.5 Flash',
    tier: 'mid',
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    caching: {
      supported: true,
      readPer1M: 0.03,
      writePer1M: null,
      minTokens: 1024,
      ttlMinutes: 60,
      note: 'Gemini context caching: 90% off cached input tokens ($0.03/1M).',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Gemini Batch API: 50% off standard rates ($0.15 / $1.25 per 1M).',
    },
    taskTiers: DEFAULT_TASK_TIERS('mid', {
      classification: 'frontier',
      summarisation: 'frontier',
      rag_qa: 'frontier',
    }),
    pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'gemini-2.5-flash-lite',
    provider: 'google',
    providerName: 'Google Gemini',
    displayName: 'Gemini 2.5 Flash-Lite',
    tier: 'small',
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    caching: {
      supported: true,
      readPer1M: 0.01,
      writePer1M: null,
      minTokens: 1024,
      ttlMinutes: 60,
      note: 'Gemini context caching: 90% off cached input tokens ($0.01/1M).',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Gemini Batch API: 50% off standard rates.',
    },
    taskTiers: DEFAULT_TASK_TIERS('small', {
      classification: 'mid',
    }),
    pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verifiedDate: VERIFIED_DATE,
  },

  // ========================
  // 4. Mistral
  // ========================
  {
    id: 'mistral-large',
    provider: 'mistral',
    providerName: 'Mistral',
    displayName: 'Mistral Large',
    tier: 'frontier',
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    caching: {
      supported: true,
      readPer1M: 0.07,
      writePer1M: null,
      minTokens: 1024,
      ttlMinutes: 15,
      note: 'Mistral prompt caching: up to 90% off qualifying cached prefix tokens.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Mistral Batch API: 50% off standard input and output rates.',
    },
    taskTiers: DEFAULT_TASK_TIERS('frontier'),
    pricingUrl: 'https://mistral.ai/technology/#pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'mistral-small',
    provider: 'mistral',
    providerName: 'Mistral',
    displayName: 'Mistral Small',
    tier: 'mid',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    caching: {
      supported: false,
      readPer1M: null,
      writePer1M: null,
      minTokens: 0,
      ttlMinutes: 0,
      note: 'Standard serverless pricing without separate cache rate.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Mistral Batch API: 50% off standard rates ($0.075 / $0.30 per 1M).',
    },
    taskTiers: DEFAULT_TASK_TIERS('mid'),
    pricingUrl: 'https://mistral.ai/technology/#pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'ministral-8b',
    provider: 'mistral',
    providerName: 'Mistral',
    displayName: 'Ministral 8B',
    tier: 'small',
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    caching: {
      supported: false,
      readPer1M: null,
      writePer1M: null,
      minTokens: 0,
      ttlMinutes: 0,
      note: 'Prompt caching not applicable at this tier.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'Mistral Batch API: 50% off standard rates ($0.05 / $0.05 per 1M).',
    },
    taskTiers: DEFAULT_TASK_TIERS('small'),
    pricingUrl: 'https://mistral.ai/technology/#pricing',
    verifiedDate: VERIFIED_DATE,
  },

  // ========================
  // 5. DeepSeek
  // ========================
  {
    id: 'deepseek-v4-pro',
    provider: 'deepseek',
    providerName: 'DeepSeek',
    displayName: 'DeepSeek V4 Pro',
    tier: 'frontier',
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    caching: {
      supported: true,
      readPer1M: 0.044,
      writePer1M: null,
      minTokens: 512,
      ttlMinutes: 30,
      note: 'DeepSeek context caching: $0.044/1M peak cache hit rate (no write surcharge).',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'DeepSeek off-peak scheduling (50% discount outside peak UTC hours) modeled as async 24h batch equivalent.',
    },
    taskTiers: DEFAULT_TASK_TIERS('frontier'),
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'deepseek-flash',
    provider: 'deepseek',
    providerName: 'DeepSeek',
    displayName: 'DeepSeek Flash (Peak)',
    tier: 'mid',
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    caching: {
      supported: true,
      readPer1M: 0.006,
      writePer1M: null,
      minTokens: 512,
      ttlMinutes: 30,
      note: 'DeepSeek context caching: $0.006/1M peak cache hit rate.',
    },
    batch: {
      supported: true,
      discountFraction: 0.5,
      note: 'DeepSeek off-peak scheduling (50% off peak rates) modeled as async 24h batch equivalent.',
    },
    taskTiers: DEFAULT_TASK_TIERS('mid', {
      code_generation: 'mid',
      classification: 'frontier',
    }),
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'deepseek-flash-offpeak',
    provider: 'deepseek',
    providerName: 'DeepSeek',
    displayName: 'DeepSeek Flash (Off-Peak)',
    tier: 'small',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    caching: {
      supported: true,
      readPer1M: 0.003,
      writePer1M: null,
      minTokens: 512,
      ttlMinutes: 30,
      note: 'DeepSeek off-peak cache hit rate: $0.003/1M.',
    },
    batch: {
      supported: false,
      discountFraction: 0,
      note: 'Already priced at off-peak 50% discounted window; no additional batch discount.',
    },
    taskTiers: DEFAULT_TASK_TIERS('small', {
      classification: 'mid',
      summarisation: 'mid',
    }),
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    verifiedDate: VERIFIED_DATE,
  },

  // ========================
  // 6. Together AI (Hosted Open-Weight)
  // ========================
  {
    id: 'llama-3.3-70b-turbo',
    provider: 'together',
    providerName: 'Together AI (Open-Weight)',
    displayName: 'Llama 3.3 70B Instruct Turbo',
    tier: 'frontier',
    inputPer1M: 0.88,
    outputPer1M: 0.88,
    caching: {
      supported: false,
      readPer1M: null,
      writePer1M: null,
      minTokens: 0,
      ttlMinutes: 0,
      note: 'Together AI serverless endpoints do not offer discounted prompt caching.',
    },
    batch: {
      supported: false,
      discountFraction: 0,
      note: 'No published async batch discount on Together AI serverless.',
    },
    taskTiers: DEFAULT_TASK_TIERS('mid', {
      chat: 'frontier',
      summarisation: 'frontier',
      rag_qa: 'frontier',
    }),
    pricingUrl: 'https://www.together.ai/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'llama-4-maverick',
    provider: 'together',
    providerName: 'Together AI (Open-Weight)',
    displayName: 'Llama 4 Maverick 17B-128E',
    tier: 'mid',
    inputPer1M: 0.27,
    outputPer1M: 0.85,
    caching: {
      supported: false,
      readPer1M: null,
      writePer1M: null,
      minTokens: 0,
      ttlMinutes: 0,
      note: 'Together AI serverless endpoints do not offer discounted prompt caching.',
    },
    batch: {
      supported: false,
      discountFraction: 0,
      note: 'No published async batch discount on Together AI serverless.',
    },
    taskTiers: DEFAULT_TASK_TIERS('mid'),
    pricingUrl: 'https://www.together.ai/pricing',
    verifiedDate: VERIFIED_DATE,
  },
  {
    id: 'llama-3.1-8b-turbo',
    provider: 'together',
    providerName: 'Together AI (Open-Weight)',
    displayName: 'Llama 3.1 8B Instruct Turbo',
    tier: 'small',
    inputPer1M: 0.18,
    outputPer1M: 0.18,
    caching: {
      supported: false,
      readPer1M: null,
      writePer1M: null,
      minTokens: 0,
      ttlMinutes: 0,
      note: 'Together AI serverless endpoints do not offer discounted prompt caching.',
    },
    batch: {
      supported: false,
      discountFraction: 0,
      note: 'No published async batch discount on Together AI serverless.',
    },
    taskTiers: DEFAULT_TASK_TIERS('small'),
    pricingUrl: 'https://www.together.ai/pricing',
    verifiedDate: VERIFIED_DATE,
  },
];

export const PROVIDER_NAMES: Record<ProviderId, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google Gemini',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  together: 'Together AI (Open-Weight)',
};

export function getModelById(modelId: string): ModelPricing | undefined {
  return MODEL_CATALOG.find((m) => m.id === modelId);
}

export function getModelsByProvider(provider: ProviderId): ModelPricing[] {
  return MODEL_CATALOG.filter((m) => m.provider === provider);
}
