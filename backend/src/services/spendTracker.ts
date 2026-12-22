import { config } from '../config.js';

export class DailySpendTracker {
  private currentDateUtc: string;
  private spentUsd = 0;
  private requestCount = 0;
  private readonly capUsd: number;

  constructor(capUsd: number = config.llm.dailySpendCapUsd) {
    this.capUsd = capUsd;
    this.currentDateUtc = this.getUtcDateKey();
  }

  private getUtcDateKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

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

  /**
   * Atomically reserves estimated budget BEFORE an async LLM call to prevent
   * concurrent requests from bypassing the daily cap (TOCTOU protection).
   */
  public tryReserve(estimatedMaxCallUsd = 0.01): boolean {
    this.rolloverIfNewDay();
    if (this.spentUsd + estimatedMaxCallUsd > this.capUsd) {
      return false;
    }
    this.spentUsd += estimatedMaxCallUsd;
    this.requestCount += 1;
    return true;
  }

  /**
   * Reconciles a prior reservation with actual token-based spend (or 0 on failure).
   */
  public reconcile(reservedUsd: number, actualUsd: number): void {
    this.rolloverIfNewDay();
    const safeActual = Number.isFinite(actualUsd) && actualUsd > 0 ? actualUsd : 0;
    this.spentUsd = Math.max(0, this.spentUsd - reservedUsd + safeActual);
  }

  public recordSpend(usd: number): void {
    this.rolloverIfNewDay();
    if (Number.isFinite(usd) && usd > 0) {
      this.spentUsd += usd;
    }
    this.requestCount += 1;
  }

  public getStatus(): {
    dateUtc: string;
    spentUsd: number;
    capUsd: number;
    remainingUsd: number;
    requestCount: number;
    capReached: boolean;
  } {
    this.rolloverIfNewDay();
    return {
      dateUtc: this.currentDateUtc,
      spentUsd: Math.round(this.spentUsd * 10000) / 10000,
      capUsd: this.capUsd,
      remainingUsd: Math.max(0, Math.round((this.capUsd - this.spentUsd) * 10000) / 10000),
      requestCount: this.requestCount,
      capReached: this.spentUsd >= this.capUsd,
    };
  }

  public resetForTests(): void {
    this.spentUsd = 0;
    this.requestCount = 0;
    this.currentDateUtc = this.getUtcDateKey();
  }
}

export const dailySpendTracker = new DailySpendTracker();
