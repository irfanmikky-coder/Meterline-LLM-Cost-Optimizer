import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config, isSupabaseConfigured } from '../config.js';

export interface SpendReservation { dateUtc: string; amountUsd: number }
export interface SpendStatus {
  dateUtc: string;
  spentUsd: number;
  capUsd: number;
  remainingUsd: number;
  requestCount: number;
  capReached: boolean;
  enforcement: 'in-memory-test' | 'persistent-database' | 'unavailable';
}
export interface SpendTracker {
  reserve(amountUsd: number): Promise<SpendReservation | null>;
  reconcile(reservation: SpendReservation, actualUsd: number): Promise<void>;
  getStatus(): SpendStatus | Promise<SpendStatus>;
}

export class DailySpendTracker implements SpendTracker {
  private currentDateUtc: string;
  private spentUsd = 0;
  private requestCount = 0;
  private readonly capUsd: number;

  constructor(capUsd: number = config.llm.dailySpendCapUsd) {
    this.capUsd = Math.min(5, capUsd);
    this.currentDateUtc = this.getUtcDateKey();
  }

  private getUtcDateKey(): string { return new Date().toISOString().slice(0, 10); }
  private rolloverIfNewDay(): void {
    const today = this.getUtcDateKey();
    if (today !== this.currentDateUtc) {
      this.currentDateUtc = today;
      this.spentUsd = 0;
      this.requestCount = 0;
    }
  }

  public canSpend(estimatedNextCallUsd = 0.01): boolean {
    this.rolloverIfNewDay();
    return this.spentUsd + estimatedNextCallUsd <= this.capUsd;
  }

  public tryReserve(estimatedMaxCallUsd = 0.01): boolean {
    this.rolloverIfNewDay();
    if (this.spentUsd + estimatedMaxCallUsd > this.capUsd) return false;
    this.spentUsd += estimatedMaxCallUsd;
    this.requestCount += 1;
    return true;
  }

  public async reserve(amountUsd: number): Promise<SpendReservation | null> {
    return this.tryReserve(amountUsd) ? { dateUtc: this.currentDateUtc, amountUsd } : null;
  }

  public reconcileReservation(reservation: SpendReservation, actualUsd: number): void {
    this.rolloverIfNewDay();
    if (reservation.dateUtc !== this.currentDateUtc) return;
    const safeActual = Number.isFinite(actualUsd) && actualUsd > 0 ? actualUsd : 0;
    this.spentUsd = Math.max(0, this.spentUsd - reservation.amountUsd + safeActual);
  }

  public async reconcile(reservation: SpendReservation, actualUsd: number): Promise<void> {
    this.reconcileReservation(reservation, actualUsd);
  }

  public recordSpend(usd: number): void {
    this.rolloverIfNewDay();
    if (Number.isFinite(usd) && usd > 0) this.spentUsd += usd;
    this.requestCount += 1;
  }

  public getStatus(): SpendStatus {
    this.rolloverIfNewDay();
    return {
      dateUtc: this.currentDateUtc,
      spentUsd: Math.round(this.spentUsd * 10000) / 10000,
      capUsd: this.capUsd,
      remainingUsd: Math.max(0, Math.round((this.capUsd - this.spentUsd) * 10000) / 10000),
      requestCount: this.requestCount,
      capReached: this.spentUsd >= this.capUsd,
      enforcement: 'in-memory-test',
    };
  }

  public resetForTests(): void {
    this.spentUsd = 0;
    this.requestCount = 0;
    this.currentDateUtc = this.getUtcDateKey();
  }
}

export class SupabaseDailySpendTracker implements SpendTracker {
  private readonly client: SupabaseClient;
  private readonly capUsd: number;

  constructor(url: string, serviceRoleKey: string, capUsd = config.llm.dailySpendCapUsd) {
    this.client = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
    this.capUsd = Math.min(5, capUsd);
  }

  async reserve(amountUsd: number): Promise<SpendReservation | null> {
    const dateUtc = new Date().toISOString().slice(0, 10);
    const { data, error } = await this.client.rpc('reserve_daily_llm_spend', {
      p_day_utc: dateUtc,
      p_amount_usd: amountUsd,
      p_cap_usd: this.capUsd,
    });
    if (error) throw new Error(`Persistent LLM spend reservation failed: ${error.message}`);
    return data === true ? { dateUtc, amountUsd } : null;
  }

  async reconcile(reservation: SpendReservation, actualUsd: number): Promise<void> {
    const safeActual = Number.isFinite(actualUsd) && actualUsd > 0 ? actualUsd : 0;
    const { error } = await this.client.rpc('reconcile_daily_llm_spend', {
      p_day_utc: reservation.dateUtc,
      p_reserved_usd: reservation.amountUsd,
      p_actual_usd: safeActual,
    });
    if (error) throw new Error(`Persistent LLM spend reconciliation failed: ${error.message}`);
  }

  async getStatus(): Promise<SpendStatus> {
    const dateUtc = new Date().toISOString().slice(0, 10);
    const { data, error } = await this.client.from('daily_llm_spend')
      .select('spent_usd, request_count').eq('day_utc', dateUtc).maybeSingle();
    if (error) throw new Error(`Persistent LLM spend status unavailable: ${error.message}`);
    const spentUsd = Number(data?.spent_usd ?? 0);
    return {
      dateUtc, spentUsd, capUsd: this.capUsd,
      remainingUsd: Math.max(0, this.capUsd - spentUsd),
      requestCount: Number(data?.request_count ?? 0),
      capReached: spentUsd >= this.capUsd,
      enforcement: 'persistent-database',
    };
  }
}

export class UnavailableSpendTracker implements SpendTracker {
  async reserve(): Promise<null> {
    throw new Error('Persistent LLM spend storage is not configured; AI intake is disabled to protect the daily cap.');
  }
  async reconcile(): Promise<void> { throw new Error('Persistent LLM spend storage is unavailable.'); }
  getStatus(): SpendStatus {
    return { dateUtc: new Date().toISOString().slice(0, 10), spentUsd: 0, capUsd: 5, remainingUsd: 0, requestCount: 0, capReached: true, enforcement: 'unavailable' };
  }
}

export function createDefaultSpendTracker(): SpendTracker {
  if (!isSupabaseConfigured()) return new UnavailableSpendTracker();
  return new SupabaseDailySpendTracker(config.supabase.url, config.supabase.serviceRoleKey);
}

export const dailySpendTracker: SpendTracker = createDefaultSpendTracker();
