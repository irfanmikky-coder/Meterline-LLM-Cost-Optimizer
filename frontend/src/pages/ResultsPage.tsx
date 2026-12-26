import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  Copy,
  ExternalLink,
  Mail,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { SPEND_BANDS, SpendBand, isPricingVersionCurrent } from '@meterline/shared';
import { useAudit } from '../context/AuditContext';
import { registerPriceAlert, saveLeadReport } from '../api/client';

const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_500: 'Under $500 / mo',
  '500_to_2000': '$500 – $2,000 / mo',
  '2000_to_10000': '$2,000 – $10,000 / mo',
  '10000_to_50000': '$10,000 – $50,000 / mo',
  over_50000: 'Over $50,000 / mo',
};

function fmtUsd(val: number): string {
  return `$${val.toLocaleString('en-US', {
    minimumFractionDigits: val < 10 && val > 0 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function ResultsPage() {
  const { workloads, report, savedReport, setSavedReport } = useAudit();

  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [spendBand, setSpendBand] = useState<SpendBand>('500_to_2000');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [requestFollowUp, setRequestFollowUp] = useState(false);
  const [alertConsent, setAlertConsent] = useState(false);
  const [alertSaving, setAlertSaving] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-white">No audit calculated yet</h1>
        <p className="mt-2 text-sm text-slate-400">
          Enter or extract at least one workload line to see your deterministic optimization report.
        </p>
        <Link
          to="/audit"
          className="mt-6 inline-flex items-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-500"
        >
          Go to Workload Audit
        </Link>
      </div>
    );
  }

  const leverData = [
    { name: 'Downgrade', savings: report.leverTotals.modelDowngrade },
    { name: 'Caching', savings: report.leverTotals.promptCaching },
    { name: 'Batch', savings: report.leverTotals.batchPricing },
    { name: 'Routing', savings: report.leverTotals.routing },
    { name: 'Committed', savings: report.leverTotals.committedCapacity },
  ];

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    try {
      const res = await saveLeadReport({
        email,
        companyName,
        role,
        spendBand,
        workloads,
        requestFollowUp,
      });
      setSavedReport(res);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save report.');
    } finally {
      setSaving(false);
    }
  };

  const handlePriceAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    setAlertMessage(null);
    setAlertSaving(true);
    try {
      const result = await registerPriceAlert({ email, workloads, consent: true });
      setAlertMessage(result.message);
    } catch (err) {
      setAlertError(err instanceof Error ? err.message : 'Price-alert signup failed.');
    } finally {
      setAlertSaving(false);
    }
  };

  const copyShareUrl = async () => {
    if (!savedReport) return;
    await navigator.clipboard.writeText(savedReport.publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Optimization Report</h1>
          <p className="mt-1 text-xs text-slate-400">
            USD list-price estimate · Catalog v{report.pricingVersion} · Inputs and routing assumptions affect results
          </p>
        </div>
        <Link
          to="/audit"
          className="self-start rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          Edit Workloads
        </Link>
      </div>

      {!isPricingVersionCurrent(report.pricingVersion) && (
        <div role="alert" className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm text-amber-200">
          This saved estimate uses an older pricing catalog ({report.pricingVersion}). Recalculate before relying on or sharing its amounts.
        </div>
      )}

      {/* Headline KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs font-medium text-slate-400">Current Monthly Spend</p>
          <p className="mt-2 text-3xl font-extrabold text-white font-mono">
            {fmtUsd(report.totalBaselineMonthlyCost)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs font-medium text-slate-400">Optimized Monthly Spend</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400 font-mono">
            {fmtUsd(report.totalOptimizedMonthlyCost)}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <p className="text-xs font-medium text-emerald-300">Projected Annual Savings</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-300 font-mono">
            {fmtUsd(report.totalAnnualSavings)}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-500/30 bg-brand-500/10 p-5">
          <p className="text-xs font-medium text-brand-300">Total Spend Reduction</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-300 font-mono">
            {report.totalSavingsPct}%
          </p>
        </div>
      </div>

      {/* Special Business Rule: > $1,000/mo savings */}
      {report.statusFlag === 'high_savings' && (
        <div className="rounded-2xl border border-brand-500/40 bg-gradient-to-r from-brand-950/90 to-slate-900 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              High-Impact Savings Opportunity ({fmtUsd(report.totalMonthlySavings)}/mo)
            </div>
            <h2 className="text-xl font-bold text-white">
              Ask Meterline to follow up about this savings opportunity
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Save the report and optionally ask Meterline to contact you. This form records a follow-up request; it does not book or confirm a meeting. Committed-capacity discounts are not included in this estimate.
            </p>
          </div>
          <a
            href="#save-report"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-500 shrink-0"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Request a follow-up
          </a>
        </div>
      )}

      {/* Special Business Rule: < $50/mo savings */}
      {report.statusFlag === 'already_efficient' && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-6">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h2>Your current LLM setup is already lean</h2>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            Estimated savings are under $50/month ({fmtUsd(report.totalMonthlySavings)}/mo). Future price-alert interest is opt-in only. Meterline does not currently monitor provider prices or send automated price-change notices.
          </p>
        </div>
      )}

      {/* Lever Contribution Chart */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <div className="flex items-center gap-2 mb-4">
          <TrendingDown className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-white">
            Monthly Savings by Optimization Lever
          </h2>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leverData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  color: '#f8fafc',
                }}
                formatter={(value: number) => [`$${value.toFixed(2)}/mo`, 'Monthly Savings']}
              />
              <Bar dataKey="savings" fill="#10b981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-4 space-y-1 text-xs text-slate-400">
          {report.methodologyNotes.map((note, i) => (
            <li key={i}>• {note}</li>
          ))}
        </ul>
      </section>

      {/* Per-Workload Breakdown + Top 3 Alternatives */}
      <section className="space-y-6">
        <h2 className="text-xl font-bold text-white">Per-Workload Breakdown</h2>
        {report.workloads.map((w) => (
          <div
            key={w.workloadId}
            className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-5"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{w.label}</h3>
                <p className="mt-1 text-sm text-slate-300">{w.recommendationReason}</p>
              </div>
              <div className="flex items-center gap-4 text-sm shrink-0">
                <div>
                  <span className="block text-xs text-slate-400">Current ({w.currentModelName})</span>
                  <span className="font-mono font-bold text-white">
                    {fmtUsd(w.baselineMonthlyCost)}/mo
                  </span>
                </div>
                <span className="text-slate-500">→</span>
                <div>
                  <span className="block text-xs text-emerald-400">
                    Optimized ({w.recommendedModelName})
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {fmtUsd(w.optimizedMonthlyCost)}/mo
                  </span>
                </div>
              </div>
            </div>

            {w.notes.length > 0 && (
              <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-400 space-y-1">
                {w.notes.map((n, i) => (
                  <p key={i}>Note: {n}</p>
                ))}
              </div>
            )}

            {/* Top 3 Model Options */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Top 3 Model Options for This Workload
              </h4>
              <div className="grid gap-3 md:grid-cols-3">
                {w.topOptions.map((opt, idx) => (
                  <div
                    key={opt.modelId}
                    className={`rounded-xl border p-4 ${
                      idx === 0
                        ? 'border-emerald-500/40 bg-emerald-500/5'
                        : 'border-slate-800 bg-slate-950/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {opt.displayName}
                      </span>
                      <span className="text-[11px] uppercase font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {opt.taskTier}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{opt.providerName}</p>
                    <p className="mt-2 font-mono text-base font-bold text-emerald-400">
                      {fmtUsd(opt.estimatedMonthlyCost)}/mo
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      {opt.tradeOff}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Lead Capture & Shareable Report (after viewing results) */}
      <section
        id="save-report"
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8"
      >
        <div className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-brand-400" aria-hidden="true" />
          <h2 className="text-xl font-bold text-white">
            {report.statusFlag === 'already_efficient'
              ? 'Register interest in price-drop alerts'
              : 'Save & Share Your Optimization Report'}
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-slate-400">
          {report.statusFlag === 'already_efficient'
            ? 'Join the private interest list for future price alerts. Automated monitoring and notifications are not active yet.'
            : 'Receive a permanent link by email and generate a public share URL. Your email and company name are never shown on the public link.'}
        </p>

        {report.statusFlag === 'already_efficient' ? (
          alertMessage ? (
            <p className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200" role="status">{alertMessage}</p>
          ) : (
            <form onSubmit={handlePriceAlert} className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="alert-email" className="block text-xs font-medium text-slate-300 mb-1.5">Email for future updates *</label>
                <input id="alert-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-brand-500 focus:outline-none" />
              </div>
              <label className="sm:col-span-2 flex items-start gap-2 text-xs text-slate-300">
                <input type="checkbox" required checked={alertConsent} onChange={(e) => setAlertConsent(e.target.checked)} className="mt-0.5" />
                <span>I agree to store this email and workload profile as interest in future price-drop updates. I understand automated monitoring and alerts are not active yet.</span>
              </label>
              {alertError && <p className="sm:col-span-2 text-sm text-rose-400" role="alert">{alertError}</p>}
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" disabled={alertSaving || !alertConsent} className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-500 disabled:opacity-60 transition-colors">
                  {alertSaving ? 'Recording interest...' : 'Join the price-alert interest list'}
                </button>
              </div>
            </form>
          )
        ) : !savedReport ? (
          <form onSubmit={handleSaveReport} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Work or Personal Email *
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-company" className="block text-xs font-medium text-slate-300 mb-1.5">
                Company Name (optional, kept private)
              </label>
              <input
                id="lead-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-role" className="block text-xs font-medium text-slate-300 mb-1.5">
                Role (optional)
              </label>
              <input
                id="lead-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Staff Engineer / Founder"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-brand-500 focus:outline-none"
              />
            </div>

            {report.statusFlag === 'high_savings' && (
              <label className="sm:col-span-2 flex items-start gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={requestFollowUp} onChange={(e) => setRequestFollowUp(e.target.checked)} className="mt-0.5" />
                <span>Share my contact details with Meterline and ask them to follow up about this opportunity. This request does not book a meeting.</span>
              </label>
            )}

            <div>
              <label htmlFor="lead-spend" className="block text-xs font-medium text-slate-300 mb-1.5">
                Monthly LLM Spend Band (optional)
              </label>
              <select
                id="lead-spend"
                value={spendBand}
                onChange={(e) => setSpendBand(e.target.value as SpendBand)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-brand-500 focus:outline-none"
              >
                {SPEND_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {SPEND_BAND_LABELS[b]}
                  </option>
                ))}
              </select>
            </div>

            {saveError && (
              <div className="sm:col-span-2 text-sm text-rose-400" role="alert">
                {saveError}
              </div>
            )}

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-500 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Saving Report...' : 'Save & Generate Shareable Link'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-3">
            <p className="text-sm font-semibold text-emerald-300">
              {savedReport.emailStatusMessage}
            </p>
            {report.statusFlag === 'high_savings' && requestFollowUp && (
              <p className="text-xs text-emerald-200" role="status">Your request for Meterline follow-up is saved with this report. This is not a booked meeting.</p>
            )}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                readOnly
                value={savedReport.publicUrl}
                aria-label="Shareable public report URL"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-200"
              />
              <button
                type="button"
                onClick={copyShareUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
              <Link
                to={`/report/${savedReport.id}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500"
              >
                Open Public Report
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
