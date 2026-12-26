import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

function parseNumber(val: string | undefined, fallback: number): number {
  const parsed = Number(val);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const config = {
  port: parseNumber(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  publicAppUrl: process.env.PUBLIC_APP_URL ?? 'http://localhost:5173',
  publicApiUrl: process.env.PUBLIC_API_URL ?? `http://localhost:${parseNumber(process.env.PORT, 4000)}`,
  llm: {
    provider: process.env.LLM_PROVIDER ?? 'openai',
    apiKey: process.env.LLM_API_KEY ?? '',
    model: process.env.LLM_MODEL ?? 'gpt-4o-mini',
    baseUrl: (process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, ''),
    dailySpendCapUsd: parseNumber(process.env.LLM_DAILY_SPEND_CAP_USD, 5.0),
    timeoutMs: parseNumber(process.env.LLM_TIMEOUT_MS, 12000),
  },
  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY ?? '',
    from: process.env.EMAIL_FROM ?? 'Meterline Optimizer <onboarding@resend.dev>',
  },
};

export function isLlmConfigured(): boolean {
  const key = config.llm.apiKey.trim();
  return Boolean(key && !key.startsWith('your_'));
}

export function isSupabaseConfigured(): boolean {
  const url = config.supabase.url.trim();
  const key = config.supabase.serviceRoleKey.trim();
  return Boolean(url && key && !url.includes('your-project') && !key.startsWith('your_'));
}

export function isResendConfigured(): boolean {
  const key = config.resend.apiKey.trim();
  return Boolean(key && !key.startsWith('re_your_'));
}
