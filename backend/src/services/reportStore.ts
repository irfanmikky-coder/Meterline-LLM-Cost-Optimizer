import crypto from 'node:crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  OptimizationReport,
  PublicReportDTO,
  SpendBand,
  WorkloadLine,
} from '@meterline/shared';
import { config, isSupabaseConfigured } from '../config.js';

export interface StoredReportRecord {
  id: string;
  createdAt: string;
  email: string;
  companyName: string | null;
  role: string | null;
  spendBand: SpendBand | null;
  requestFollowUp: boolean;
  workloads: WorkloadLine[];
  report: OptimizationReport;
}

export interface SaveReportInput {
  email: string;
  companyName?: string;
  role?: string;
  spendBand?: SpendBand;
  requestFollowUp?: boolean;
  workloads: WorkloadLine[];
  report: OptimizationReport;
}

export interface ReportStore {
  saveReport(input: SaveReportInput): Promise<StoredReportRecord>;
  getPublicReportById(id: string): Promise<PublicReportDTO | null>;
}

/**
 * Explicitly strips all private lead fields (email, companyName, role, spendBand)
 * before returning any report to a public route.
 */
export function toPublicReportDTO(record: StoredReportRecord): PublicReportDTO {
  return {
    id: record.id,
    createdAt: record.createdAt,
    report: record.report,
    workloadSummaries: record.workloads.map((w) => ({
      id: w.id,
      label: w.label,
      provider: w.provider,
      modelId: w.modelId,
      requestsPerMonth: w.requestsPerMonth,
      avgInputTokens: w.avgInputTokens,
      avgOutputTokens: w.avgOutputTokens,
      taskType: w.taskType,
      qualityRequirement: w.qualityRequirement,
    })),
  };
}

export class InMemoryReportStore implements ReportStore {
  private readonly records = new Map<string, StoredReportRecord>();

  async saveReport(input: SaveReportInput): Promise<StoredReportRecord> {
    const id = crypto.randomUUID().slice(0, 12);
    const record: StoredReportRecord = {
      id,
      createdAt: new Date().toISOString(),
      email: input.email,
      companyName: input.companyName?.trim() || null,
      role: input.role?.trim() || null,
      spendBand: input.spendBand ?? null,
      requestFollowUp: input.requestFollowUp ?? false,
      workloads: input.workloads,
      report: input.report,
    };
    this.records.set(id, record);
    return record;
  }

  async getPublicReportById(id: string): Promise<PublicReportDTO | null> {
    const found = this.records.get(id);
    if (!found) return null;
    return toPublicReportDTO(found);
  }
}

export class SupabaseReportStore implements ReportStore {
  private readonly client: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false },
    });
  }

  async saveReport(input: SaveReportInput): Promise<StoredReportRecord> {
    const id = crypto.randomUUID().slice(0, 12);
    const createdAt = new Date().toISOString();

    const { error } = await this.client.from('reports').insert({
      id,
      created_at: createdAt,
      email: input.email,
      company_name: input.companyName?.trim() || null,
      role: input.role?.trim() || null,
      spend_band: input.spendBand ?? null,
      request_follow_up: input.requestFollowUp ?? false,
      workloads: input.workloads,
      report: input.report,
    });

    if (error) {
      throw new Error(`Supabase insert failed: ${error.message}`);
    }

    return {
      id,
      createdAt,
      email: input.email,
      companyName: input.companyName?.trim() || null,
      role: input.role?.trim() || null,
      spendBand: input.spendBand ?? null,
      requestFollowUp: input.requestFollowUp ?? false,
      workloads: input.workloads,
      report: input.report,
    };
  }

  async getPublicReportById(id: string): Promise<PublicReportDTO | null> {
    // Select ONLY public columns; never even fetch email/company_name from DB for public routes.
    const { data, error } = await this.client
      .from('reports')
      .select('id, created_at, workloads, report')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }
    if (!data) return null;

    const workloads = data.workloads as WorkloadLine[];
    return {
      id: data.id as string,
      createdAt: data.created_at as string,
      report: data.report as OptimizationReport,
      workloadSummaries: workloads.map((w) => ({
        id: w.id,
        label: w.label,
        provider: w.provider,
        modelId: w.modelId,
        requestsPerMonth: w.requestsPerMonth,
        avgInputTokens: w.avgInputTokens,
        avgOutputTokens: w.avgOutputTokens,
        taskType: w.taskType,
        qualityRequirement: w.qualityRequirement,
      })),
    };
  }
}

export function createDefaultReportStore(): ReportStore {
  if (isSupabaseConfigured()) {
    return new SupabaseReportStore(
      config.supabase.url,
      config.supabase.serviceRoleKey
    );
  }
  if (config.nodeEnv !== 'test') {
    console.warn(
      '[Meterline] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured — using in-memory fallback store.'
    );
  }
  return new InMemoryReportStore();
}
