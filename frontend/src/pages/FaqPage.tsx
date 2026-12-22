import { Link } from 'react-router-dom';

const FAQS = [
  {
    q: 'Is my data stored?',
    a: 'During your audit, your workload inputs are saved only in your browser localStorage so you do not lose work on refresh. Nothing is stored on our servers unless you explicitly click "Save & Email Report" after viewing your results. Even then, public shareable report URLs (/report/:id) strip your email address, company name, and role.',
  },
  {
    q: 'How accurate is this?',
    a: 'All token math, model downgrades, prompt caching, batch discounts, routing, and committed capacity calculations are 100% deterministic TypeScript using published per-token prices verified against official provider pricing pages (see PRICING_SOURCES.md). We never let an LLM compute financial numbers, and we apply levers sequentially so savings are never double-counted.',
  },
  {
    q: 'Where is AI used in this tool?',
    a: 'AI is used exclusively for the optional Plain-English Intake feature, which converts an unstructured description into structured workload fields. Every AI-inferred field is visibly badged so you can review and edit it before any cost is calculated. If the AI endpoint is unavailable or hits its $5/day cap, manual entry remains 100% functional.',
  },
  {
    q: 'Why do you apply optimization levers in a specific order?',
    a: 'Levers interact. For example, if you downgrade a workload from a $4/1M model to a $0.10/1M model, prompt caching savings must be calculated on the $0.10/1M replacement model—not the old $4/1M model. Our engine applies: (1) Model Downgrade → (2) Prompt Caching → (3) Batch Pricing → (4) Easy-Request Routing → (5) Committed Capacity.',
  },
  {
    q: 'What if my setup is already cost-efficient?',
    a: 'We tell you honestly. If your estimated savings are under $50/month, we do not invent artificial savings—instead, we offer an optional price-drop notification signup so you hear when providers cut rates for your stack.',
  },
];

export function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-bold text-white">Frequently Asked Questions</h1>
      <p className="mt-2 text-sm text-slate-400">
        How Meterline calculates savings, handles your data, and prevents double-counting.
      </p>

      <div className="mt-8 space-y-4">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6"
          >
            <h2 className="text-lg font-semibold text-white">{item.q}</h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="mt-10">
        <Link
          to="/audit"
          className="inline-flex items-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-500 transition-colors"
        >
          Start Your Free Audit
        </Link>
      </div>
    </div>
  );
}
