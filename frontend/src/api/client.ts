import {
  CreateLeadReportInput,
  IntakeExtractionOutput,
  ModelPricing,
  OptimizationReport,
  PublicReportDTO,
  WorkloadLine,
} from '@meterline/shared';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export interface IntakeApiResponse {
  ok: boolean;
  data?: IntakeExtractionOutput;
  modelUsed?: string;
  fallbackToManual?: boolean;
  errorCode?: string;
  message?: string;
}

export interface SaveReportResponse {
  id: string;
  publicUrl: string;
  emailSent: boolean;
  emailStatusMessage: string;
  report: OptimizationReport;
}

export async function fetchModels(): Promise<{
  pricingVersion: string;
  models: ModelPricing[];
}> {
  const res = await fetch(apiUrl('/api/models'));
  if (!res.ok) {
    throw new Error('Failed to load model pricing catalog');
  }
  return res.json();
}

export async function extractWorkloadsWithAI(
  description: string
): Promise<IntakeApiResponse> {
  const res = await fetch(apiUrl('/api/intake'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  });
  return res.json();
}

export async function calculateOptimization(
  workloads: WorkloadLine[]
): Promise<OptimizationReport> {
  const res = await fetch(apiUrl('/api/calculate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workloads }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? 'Failed to calculate optimization report');
  }
  return res.json();
}

export async function saveLeadReport(
  payload: CreateLeadReportInput
): Promise<SaveReportResponse> {
  const res = await fetch(apiUrl('/api/reports'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? 'Failed to save report');
  }
  return res.json();
}

export async function fetchPublicReport(id: string): Promise<PublicReportDTO> {
  const res = await fetch(apiUrl(`/api/reports/${encodeURIComponent(id)}`));
  if (!res.ok) {
    throw new Error(res.status === 404 ? 'Report not found' : 'Failed to load report');
  }
  return res.json();
}
