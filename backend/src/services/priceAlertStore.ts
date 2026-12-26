import crypto from 'node:crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CreatePriceAlertInput, WorkloadLine } from '@meterline/shared';
import { config, isSupabaseConfigured } from '../config.js';

export interface PriceAlertStore {
  save(input: CreatePriceAlertInput): Promise<{ created: boolean }>;
}

function stackFingerprint(workloads: WorkloadLine[]): string {
  const normalized = workloads.map((w) => ({
    provider: w.provider,
    modelId: w.modelId,
    requestsPerMonth: w.requestsPerMonth,
    avgInputTokens: w.avgInputTokens,
    avgOutputTokens: w.avgOutputTokens,
    taskType: w.taskType,
    qualityRequirement: w.qualityRequirement,
    repeatedPrefixPct: w.repeatedPrefixPct,
    batchEligiblePct: w.batchEligiblePct,
  })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return crypto.createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}

export class InMemoryPriceAlertStore implements PriceAlertStore {
  private readonly entries = new Set<string>();

  async save(input: CreatePriceAlertInput): Promise<{ created: boolean }> {
    const key = `${input.email.trim().toLowerCase()}:${stackFingerprint(input.workloads)}`;
    if (this.entries.has(key)) return { created: false };
    this.entries.add(key);
    return { created: true };
  }
}

export class SupabasePriceAlertStore implements PriceAlertStore {
  private readonly client: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.client = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  }

  async save(input: CreatePriceAlertInput): Promise<{ created: boolean }> {
    const email = input.email.trim();
    const { error } = await this.client.from('price_alerts').insert({
      id: crypto.randomUUID(),
      email,
      email_normalized: email.toLowerCase(),
      stack_hash: stackFingerprint(input.workloads),
      workloads: input.workloads,
    });
    if (error?.code === '23505') return { created: false };
    if (error) throw new Error(`Price-alert signup could not be saved: ${error.message}`);
    return { created: true };
  }
}

export function createDefaultPriceAlertStore(): PriceAlertStore | null {
  if (!isSupabaseConfigured()) return null;
  return new SupabasePriceAlertStore(config.supabase.url, config.supabase.serviceRoleKey);
}
