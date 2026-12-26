import { useState } from 'react';
import { MODEL_CATALOG, PRICING_VERSION, PROVIDER_NAMES, ProviderId, isPricingCurrent } from '@meterline/shared';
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
            Official Model Rates &amp; Routing Tiers
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            USD list prices per 1M tokens from official sources, verified {PRICING_VERSION}. Estimates are capped at each listed context limit; tier labels are routing heuristics, not quality guarantees.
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
              <th className="px-4 py-3.5 text-right">Cache Write / 1M</th>
              <th className="px-4 py-3.5">Input Price Limit</th>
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
                  {m.currency} ${m.inputPer1M.toFixed(3)}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-200">
                  {m.currency} ${m.outputPer1M.toFixed(3)}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                  {m.caching.readPer1M !== null
                    ? `$${m.caching.readPer1M.toFixed(3)}`
                    : '—'}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                  {m.caching.supported && m.caching.writePer1M !== null ? `$${m.caching.writePer1M.toFixed(3)}` : 'Not priced'}
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-300">
                  {m.contextWindowTokens.toLocaleString()} tokens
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
                  <div className={`mt-1 text-[10px] ${isPricingCurrent(m) ? 'text-slate-500' : 'text-rose-300'}`}>{isPricingCurrent(m) ? `Verified ${m.verifiedDate}; no batch discount assumed` : `Stale since ${m.verifiedDate}; calculations blocked`}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-slate-500">A published cached-input price does not by itself guarantee a usable discount. Cache savings are enabled only where read, write and TTL assumptions are verified; separate storage fees are excluded where noted. Batch savings are disabled. Review the provider source and test model quality before changing production traffic.</p>
    </div>
  );
}
