import { useState } from 'react';
import { MODEL_CATALOG, PRICING_VERSION, PROVIDER_NAMES, ProviderId } from '@meterline/shared';
import { ExternalLink } from 'lucide-react';

export function ModelsPage() {
  const [selectedProvider, setSelectedProvider] = useState<ProviderId | 'all'>('all');

  const filtered =
    selectedProvider === 'all'
      ? MODEL_CATALOG
      : MODEL_CATALOG.filter((m) => m.provider === selectedProvider);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Verified Model Pricing &amp; Quality Tiers
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Centralized pricing catalog (verified {PRICING_VERSION}) across 6 providers: flagship, mid-tier, and smallest models.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedProvider('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedProvider === 'all'
                ? 'bg-brand-600 border-brand-500 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            All Providers ({MODEL_CATALOG.length})
          </button>
          {(Object.keys(PROVIDER_NAMES) as ProviderId[]).map((pid) => (
            <button
              key={pid}
              type="button"
              onClick={() => setSelectedProvider(pid)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selectedProvider === pid
                  ? 'bg-brand-600 border-brand-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {PROVIDER_NAMES[pid]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/40">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3.5">Provider</th>
              <th className="px-4 py-3.5">Model</th>
              <th className="px-4 py-3.5">Tier</th>
              <th className="px-4 py-3.5 text-right">Input / 1M</th>
              <th className="px-4 py-3.5 text-right">Output / 1M</th>
              <th className="px-4 py-3.5 text-right">Cache Read / 1M</th>
              <th className="px-4 py-3.5 text-right">Batch Discount</th>
              <th className="px-4 py-3.5">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filtered.map((m) => (
              <tr key={m.id} className="hover:bg-slate-900/60">
                <td className="px-4 py-3.5 font-medium text-slate-300">
                  {m.providerName}
                </td>
                <td className="px-4 py-3.5">
                  <div className="font-semibold text-white">{m.displayName}</div>
                  <div className="font-mono text-xs text-slate-500">{m.id}</div>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      m.tier === 'frontier'
                        ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                        : m.tier === 'mid'
                          ? 'bg-brand-500/15 text-brand-300 border border-brand-500/30'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {m.tier}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-200">
                  ${m.inputPer1M.toFixed(3)}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-200">
                  ${m.outputPer1M.toFixed(3)}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                  {m.caching.supported && m.caching.readPer1M !== null
                    ? `$${m.caching.readPer1M.toFixed(3)}`
                    : '—'}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                  {m.batch.supported ? `${Math.round(m.batch.discountFraction * 100)}%` : '—'}
                </td>
                <td className="px-4 py-3.5">
                  <a
                    href={m.pricingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300"
                  >
                    Official
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
