import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MODEL_CATALOG,
  PROVIDER_IDS,
  PROVIDER_NAMES,
  ProviderId,
  QUALITY_REQUIREMENTS,
  QualityRequirement,
  TASK_TYPES,
  TaskType,
  WorkloadAuditRequestSchema,
  WorkloadLine,
  getModelsByProvider,
  getModelById,
  isPricingCurrent,
} from '@meterline/shared';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAudit } from '../context/AuditContext';
import { calculateOptimization, extractWorkloadsWithAI } from '../api/client';

const TASK_LABELS: Record<TaskType, string> = {
  chat: 'Chat / Assistant',
  classification: 'Classification / Extraction',
  summarisation: 'Summarisation',
  code_generation: 'Code Generation',
  rag_qa: 'RAG / Q&A',
  agentic: 'Agentic / Multi-step',
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest: 'Cheapest that works',
};

const EXAMPLE_PROMPT =
  'We run a customer support bot on GPT-4-class models, about 40k chats a month with a long 1,500-token system prompt, plus a nightly job that tags 200k support tickets.';

function createEmptyWorkload(): WorkloadLine {
  return {
    id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: 'New LLM Workload',
    provider: 'openai',
    modelId: 'gpt-6.3-astra',
    requestsPerMonth: 50_000,
    avgInputTokens: 1500,
    avgOutputTokens: 400,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 40,
    batchEligiblePct: 0,
  };
}

export function AuditPage() {
  const navigate = useNavigate();
  const { workloads, setWorkloads, setReport, loadSamples } = useAudit();

  const [plainText, setPlainText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [aiSuccessNotes, setAiSuccessNotes] = useState<string[]>([]);
  const [needsReviewConfirm, setNeedsReviewConfirm] = useState(false);

  const [calcLoading, setCalcLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleAiExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plainText.trim()) {
      setAiWarning('Please describe your workload in plain English first, or use the manual form below.');
      return;
    }

    setAiLoading(true);
    setAiWarning(null);
    setAiSuccessNotes([]);

    try {
      const res = await extractWorkloadsWithAI(plainText);
      if (!res.ok || !res.data) {
        setAiWarning(
          res.message ??
            'AI extraction failed. Falling back to manual workload entry below.'
        );
        return;
      }

      const extracted: WorkloadLine[] = res.data.workloads.map((w, idx) => ({
        id: `ai-${Date.now()}-${idx}`,
        label: w.label,
        provider: w.provider,
        modelId: w.modelId,
        requestsPerMonth: w.requestsPerMonth,
        avgInputTokens: w.avgInputTokens,
        avgOutputTokens: w.avgOutputTokens,
        taskType: w.taskType,
        qualityRequirement: w.qualityRequirement,
        repeatedPrefixPct: w.repeatedPrefixPct,
        batchEligiblePct: w.batchEligiblePct,
        inferredFields: w.inferredFields,
      }));

      setWorkloads(extracted);
      setAiSuccessNotes(res.data.missingInfoWarnings ?? []);
      setNeedsReviewConfirm(true);
      setValidationErrors({});
    } catch {
      setAiWarning(
        'Could not reach the AI extraction endpoint. You can continue using the manual workload form below.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const updateLine = (id: string, patch: Partial<WorkloadLine>) => {
    setWorkloads((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const next: WorkloadLine = { ...w, ...patch };
        // If provider changed, ensure modelId belongs to that provider
        if (patch.provider && patch.provider !== w.provider) {
          const providerModels = getModelsByProvider(patch.provider).filter((model) => isPricingCurrent(model));
          next.modelId = providerModels[0]?.id ?? MODEL_CATALOG[0].id;
        }
        // Clear inferred flag on any field the user explicitly edits
        if (w.inferredFields && w.inferredFields.length > 0) {
          const editedKeys = Object.keys(patch);
          next.inferredFields = w.inferredFields.filter((f) => !editedKeys.includes(f));
        }
        return next;
      })
    );
  };

  const addLine = () => {
    setWorkloads((prev) => [...prev, createEmptyWorkload()]);
  };

  const removeLine = (id: string) => {
    setWorkloads((prev) => (prev.length > 1 ? prev.filter((w) => w.id !== id) : prev));
  };

  const handleCalculate = async () => {
    setSubmitError(null);
    const parsed = WorkloadAuditRequestSchema.safeParse({ workloads });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.');
        errs[key] = issue.message;
      }
      setValidationErrors(errs);
      setSubmitError('Please fix the highlighted validation errors before calculating.');
      return;
    }

    const unsupported = parsed.data.workloads.find((line) => {
      const model = getModelById(line.modelId);
      return !model || !isPricingCurrent(model) || model.provider !== line.provider || line.avgInputTokens > model.contextWindowTokens;
    });
    if (unsupported) {
      setSubmitError(`Choose a current catalog model and stay within its verified input-price context for "${unsupported.label}". Legacy or stale saved model selections are blocked.`);
      return;
    }

    setValidationErrors({});
    setCalcLoading(true);
    try {
      const report = await calculateOptimization(parsed.data.workloads);
      setReport(report);
      navigate('/results');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to calculate optimization report.'
      );
    } finally {
      setCalcLoading(false);
    }
  };

  const isInferred = (w: WorkloadLine, field: string) =>
    Boolean(w.inferredFields?.includes(field));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">LLM Workload Audit</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Describe workloads or enter them manually. Estimates use dated USD token rates; review inferred values and model assumptions before relying on savings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            loadSamples();
            setNeedsReviewConfirm(false);
            setAiWarning(null);
            setAiSuccessNotes([]);
          }}
          className="self-start rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
        >
          Load Sample Workloads
        </button>
      </div>

      {/* Plain-English AI Intake */}
      <section className="mt-8 rounded-2xl border border-brand-500/30 bg-slate-900/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-white">
              Option 1: Plain-English AI Intake
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setPlainText(EXAMPLE_PROMPT)}
            className="text-xs font-medium text-brand-400 hover:text-brand-300 underline underline-offset-2"
          >
            Insert example description
          </button>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          AI extracts structured workload lines for you to review and edit. All cost math remains 100% deterministic.
        </p>

        <form onSubmit={handleAiExtract} className="mt-4 space-y-3">
          <label htmlFor="plain-english-input" className="sr-only">
            Describe your LLM workloads in plain English
          </label>
          <textarea
            id="plain-english-input"
            rows={3}
            maxLength={4000}
            value={plainText}
            onChange={(e) => setPlainText(e.target.value)}
            placeholder={EXAMPLE_PROMPT}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {plainText.length} / 4000 characters
            </span>
            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-500 disabled:opacity-60 transition-colors"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Extracting Workloads...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Extract Workloads with AI
                </>
              )}
            </button>
          </div>
        </form>

        {aiWarning && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200"
          >
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-amber-300">Manual Fallback Active</p>
              <p className="mt-0.5 text-xs text-amber-200/90">{aiWarning}</p>
            </div>
          </div>
        )}

        {needsReviewConfirm && (
          <div
            role="status"
            className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-emerald-300">
                Workloads extracted — review &amp; edit before calculating
              </p>
              <p className="mt-0.5 text-xs text-emerald-200/90">
                Fields marked with an <span className="font-semibold text-amber-300">AI Inferred</span> badge were estimated from your description. Please verify them below.
              </p>
              {aiSuccessNotes.length > 0 && (
                <ul className="mt-2 list-disc list-inside text-xs text-emerald-200/80 space-y-0.5">
                  {aiSuccessNotes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Manual Workload Builder & Review Editor */}
      <section className="mt-8 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            Option 2: Workload Lines ({workloads.length})
          </h2>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Workload Line
          </button>
        </div>

        {workloads.map((w, index) => {
                const providerModels = getModelsByProvider(w.provider).filter((model) => isPricingCurrent(model));
          return (
            <div
              key={w.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex-1">
                  <label
                    htmlFor={`label-${w.id}`}
                    className="block text-xs font-medium text-slate-400 mb-1"
                  >
                    Workload #{index + 1} Name
                  </label>
                  <input
                    id={`label-${w.id}`}
                    type="text"
                    value={w.label}
                    onChange={(e) => updateLine(w.id, { label: e.target.value })}
                    className="w-full max-w-md rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-semibold text-white focus:border-brand-500 focus:outline-none"
                  />
                  {validationErrors[`workloads.${index}.label`] && (
                    <p className="mt-1 text-xs text-rose-400">
                      {validationErrors[`workloads.${index}.label`]}
                    </p>
                  )}
                </div>

                {workloads.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(w.id)}
                    aria-label={`Delete workload ${w.label}`}
                    className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {/* Provider */}
                <div>
                  <label
                    htmlFor={`provider-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Current Provider</span>
                    {isInferred(w, 'provider') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <select
                    id={`provider-${w.id}`}
                    value={w.provider}
                    onChange={(e) =>
                      updateLine(w.id, { provider: e.target.value as ProviderId })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-brand-500 focus:outline-none"
                  >
                    {PROVIDER_IDS.map((pid) => (
                      <option key={pid} value={pid}>
                        {PROVIDER_NAMES[pid]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Model */}
                <div>
                  <label
                    htmlFor={`model-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Current Model</span>
                    {isInferred(w, 'modelId') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <select
                    id={`model-${w.id}`}
                    value={w.modelId}
                    onChange={(e) => updateLine(w.id, { modelId: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-brand-500 focus:outline-none"
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName} (${m.inputPer1M}/${m.outputPer1M} USD per 1M; verified {m.verifiedDate})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Task Type */}
                <div>
                  <label
                    htmlFor={`task-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Task Type</span>
                    {isInferred(w, 'taskType') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <select
                    id={`task-${w.id}`}
                    value={w.taskType}
                    onChange={(e) =>
                      updateLine(w.id, { taskType: e.target.value as TaskType })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-brand-500 focus:outline-none"
                  >
                    {TASK_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {TASK_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Requests / month */}
                <div>
                  <label
                    htmlFor={`req-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Requests / Month</span>
                    {isInferred(w, 'requestsPerMonth') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`req-${w.id}`}
                    type="number"
                    min={0}
                    value={w.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(w.id, { requestsPerMonth: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white focus:border-brand-500 focus:outline-none"
                  />
                  {validationErrors[`workloads.${index}.requestsPerMonth`] && (
                    <p className="mt-1 text-xs text-rose-400">
                      {validationErrors[`workloads.${index}.requestsPerMonth`]}
                    </p>
                  )}
                </div>

                {/* Avg Input Tokens */}
                <div>
                  <label
                    htmlFor={`in-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Avg Input Tokens / Req</span>
                    {isInferred(w, 'avgInputTokens') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`in-${w.id}`}
                    type="number"
                    min={0}
                    value={w.avgInputTokens}
                    onChange={(e) =>
                      updateLine(w.id, { avgInputTokens: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white focus:border-brand-500 focus:outline-none"
                  />
                  {validationErrors[`workloads.${index}.avgInputTokens`] && (
                    <p className="mt-1 text-xs text-rose-400">
                      {validationErrors[`workloads.${index}.avgInputTokens`]}
                    </p>
                  )}
                </div>

                {/* Avg Output Tokens */}
                <div>
                  <label
                    htmlFor={`out-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Avg Output Tokens / Req</span>
                    {isInferred(w, 'avgOutputTokens') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`out-${w.id}`}
                    type="number"
                    min={0}
                    value={w.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(w.id, { avgOutputTokens: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white focus:border-brand-500 focus:outline-none"
                  />
                  {validationErrors[`workloads.${index}.avgOutputTokens`] && (
                    <p className="mt-1 text-xs text-rose-400">
                      {validationErrors[`workloads.${index}.avgOutputTokens`]}
                    </p>
                  )}
                </div>

                {/* Quality Requirement */}
                <div>
                  <label
                    htmlFor={`qual-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Quality Requirement</span>
                    {isInferred(w, 'qualityRequirement') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <select
                    id={`qual-${w.id}`}
                    value={w.qualityRequirement}
                    onChange={(e) =>
                      updateLine(w.id, {
                        qualityRequirement: e.target.value as QualityRequirement,
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-brand-500 focus:outline-none"
                  >
                    {QUALITY_REQUIREMENTS.map((q) => (
                      <option key={q} value={q}>
                        {QUALITY_LABELS[q]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Repeated Prefix % */}
                <div>
                  <label
                    htmlFor={`prefix-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Repeated Input Prefix (%)</span>
                    {isInferred(w, 'repeatedPrefixPct') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`prefix-${w.id}`}
                    type="number"
                    min={0}
                    max={100}
                    value={w.repeatedPrefixPct}
                    onChange={(e) =>
                      updateLine(w.id, { repeatedPrefixPct: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white focus:border-brand-500 focus:outline-none"
                  />
                  {validationErrors[`workloads.${index}.repeatedPrefixPct`] && (
                    <p className="mt-1 text-xs text-rose-400">
                      {validationErrors[`workloads.${index}.repeatedPrefixPct`]}
                    </p>
                  )}
                </div>

                {/* Batch Eligible % */}
                <div>
                  <label
                    htmlFor={`batch-${w.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-1.5"
                  >
                    <span>Batch eligible (pricing not verified)</span>
                    {isInferred(w, 'batchEligiblePct') && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        AI Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`batch-${w.id}`}
                    type="number"
                    min={0}
                    max={100}
                    value={w.batchEligiblePct}
                    onChange={(e) =>
                      updateLine(w.id, { batchEligiblePct: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-white focus:border-brand-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[10px] text-slate-500">Batch discounts are disabled, so this value does not reduce the estimate.</p>
                  {validationErrors[`workloads.${index}.batchEligiblePct`] && (
                    <p className="mt-1 text-xs text-rose-400">
                      {validationErrors[`workloads.${index}.batchEligiblePct`]}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {submitError && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300"
        >
          {submitError}
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-6">
        <p className="text-xs text-slate-400">
          {needsReviewConfirm
            ? 'Confirmed your extracted values? Run the deterministic cost engine.'
            : 'All calculations run deterministically in TypeScript—zero LLM math.'}
        </p>
        <button
          type="button"
          onClick={handleCalculate}
          disabled={calcLoading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors"
        >
          {calcLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Calculating...
            </>
          ) : (
            <>
              Calculate Optimization Report
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
