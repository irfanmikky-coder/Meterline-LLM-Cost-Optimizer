import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Cpu,
  Layers,
  Lock,
  Sparkles,
  TrendingDown,
} from 'lucide-react';

export function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-slate-900/60 to-slate-950">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3.5 py-1 text-xs font-medium text-brand-300 mb-6">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Free LLM Spend Audit · 6 Providers · Zero Login Required</span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
              Cut your LLM API bill without sacrificing quality.
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-slate-300 leading-relaxed max-w-2xl">
              Audit your prompts, models, caching, and batch eligibility in 60 seconds—deterministic math, zero login required.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <Link
                to="/audit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-brand-600/20 hover:bg-brand-500 transition-colors"
              >
                Start Free Spend Audit
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                to="/models"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 text-base font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Compare 18 Model Prices
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Together AI
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Public reports strip email &amp; company
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Statement */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Why teams overpay 40–80% on LLM APIs
          </h2>
          <p className="mt-3 text-slate-400">
            Most engineering teams pick one flagship model at launch and never revisit it—even as traffic scales and cheaper task-fit models ship.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Cpu,
              title: 'Flagship lock-in',
              desc: 'Simple classification, extraction, and tagging jobs still run on expensive frontier endpoints.',
            },
            {
              icon: Layers,
              title: 'Uncached prefixes',
              desc: 'Long system prompts and RAG instructions are re-billed at full input rates on every call.',
            },
            {
              icon: TrendingDown,
              title: 'Synchronous batch jobs',
              desc: 'Nightly summaries and offline pipelines pay 2x instead of using 50%-off 24h Batch APIs.',
            },
            {
              icon: Calculator,
              title: 'No request routing',
              desc: 'Routine 35% of user queries hit the same heavy model as complex multi-step reasoning.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6"
            >
              <item.icon className="h-6 w-6 text-brand-400 mb-4" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-800/80 bg-slate-900/30 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            How Meterline calculates your savings
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Describe in plain English or enter manually',
                desc: 'Paste a 2-sentence description like "40k GPT-4 chats/mo + 200k nightly ticket tags" or fill in exact token counts. AI-inferred fields are visibly tagged for review.',
              },
              {
                step: '02',
                title: 'Deterministic, non-overlapping math',
              desc: 'The TypeScript engine uses dated token prices and explicit cache/routing assumptions. Batch and committed-capacity discounts are disabled until exact rates are verified.',
              },
              {
                step: '03',
                title: 'Save & share with your team',
                desc: 'Get a per-workload breakdown, top-3 model alternatives, and a shareable public URL with an auto-generated savings preview card.',
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-slate-800 bg-slate-950 p-6"
              >
                <span className="font-mono text-xs font-bold text-brand-400">
                  STEP {s.step}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clearly Labelled Mock Social Proof */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-8">
          <h2 className="text-2xl font-bold text-white">
            What engineering teams uncover
          </h2>
          <span className="inline-flex items-center rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
            Mocked Preview Examples (for assignment demonstration)
          </span>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              quote:
                '"Moving our nightly ticket tagger from frontier chat to Flash-Lite + Batch API cut $1,480/mo in 20 minutes."',
              author: 'Mocked Example — VP Engineering, B2B SaaS',
            },
            {
              quote:
                '"We didn’t realize our 2,400-token system prompt wasn’t being cached. Prompt caching alone saved 38%."',
              author: 'Mocked Example — Founding Engineer, DevTools',
            },
            {
              quote:
                '"Having a shareable report with zero company PII made it easy to get CFO sign-off for model routing."',
              author: 'Mocked Example — CTO, AI Support Startup',
            },
          ].map((item, idx) => (
            <blockquote
              key={idx}
              className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 flex flex-col justify-between"
            >
              <p className="text-sm text-slate-200 leading-relaxed">{item.quote}</p>
              <footer className="mt-4 text-xs font-medium text-slate-400">
                {item.author}
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-8">
        <div className="rounded-2xl border border-brand-500/30 bg-gradient-to-r from-brand-950/80 to-slate-900 p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Ready to see your real LLM savings?
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              No signup required. Takes less than 60 seconds.
            </p>
          </div>
          <Link
            to="/audit"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-500 transition-colors shrink-0"
          >
            Run Cost Audit Now
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
