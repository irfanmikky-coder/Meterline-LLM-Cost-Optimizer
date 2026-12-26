import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PRICING_VERSION, PublicReportDTO, isPricingVersionCurrent } from '@meterline/shared';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Lock } from 'lucide-react';
import { fetchPublicReport } from '../api/client';

export function PublicReportPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<PublicReportDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchPublicReport(id)
      .then((dto) => {
        setData(dto);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Report not found');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-slate-400">
        Loading shared optimization report...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-white">Report Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">{error ?? 'This report link is invalid.'}</p>
        <Link
          to="/audit"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white"
        >
          Run Your Own Free Audit
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const { report } = data;
  const leverData = [
    { name: 'Downgrade', savings: report.leverTotals.modelDowngrade },
    { name: 'Caching', savings: report.leverTotals.promptCaching },
    { name: 'Batch', savings: report.leverTotals.batchPricing },
    { name: 'Routing', savings: report.leverTotals.routing },
    { name: 'Committed', savings: report.leverTotals.committedCapacity },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 mb-2">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Public Shareable Report · Email &amp; Company Stripped</span>
          </div>
          <h1 className="text-3xl font-bold text-white">
            LLM Cost Optimization Summary
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Report ID: <span className="font-mono">{data.id}</span> · Generated{' '}
            {new Date(data.createdAt).toLocaleDateString()}
          </p>
        </div>
        <Link
          to="/audit"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-500 shrink-0"
        >
          Audit Your Own Stack
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {!isPricingVersionCurrent(report.pricingVersion) && (
        <div role="alert" className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm text-amber-200">
          Historical estimate: this report uses pricing catalog {report.pricingVersion}, not the current catalog {PRICING_VERSION}. Treat its amounts as outdated and recalculate before using them.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs text-slate-400">Baseline Monthly Spend</p>
          <p className="mt-2 text-3xl font-extrabold text-white font-mono">
            ${report.totalBaselineMonthlyCost.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs text-slate-400">Optimized Monthly Spend</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400 font-mono">
            ${report.totalOptimizedMonthlyCost.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <p className="text-xs text-emerald-300">Annual Savings ({report.totalSavingsPct}%)</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-300 font-mono">
            ${report.totalAnnualSavings.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <h2 className="text-base font-semibold text-white mb-4">
          Savings by Optimization Lever ($/mo)
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leverData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                }}
              />
              <Bar dataKey="savings" fill="#10b981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white">Audited Workloads</h2>
        {report.workloads.map((w) => (
          <div
            key={w.workloadId}
            className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h3 className="font-semibold text-white">{w.label}</h3>
              <p className="mt-1 text-xs text-slate-400">{w.recommendationReason}</p>
            </div>
            <div className="font-mono text-sm text-emerald-400 shrink-0">
              Save ${w.monthlySavings.toLocaleString()}/mo ({w.savingsPct}%)
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
