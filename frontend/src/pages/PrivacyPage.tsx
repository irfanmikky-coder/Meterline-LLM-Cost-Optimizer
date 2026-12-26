import { ShieldCheck, Lock, EyeOff } from 'lucide-react';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-bold text-white">Privacy &amp; Data Handling</h1>
      <p className="mt-2 text-sm text-slate-400">
        Designed for engineering teams who want instant cost clarity without exposing company secrets.
      </p>

      <div className="mt-8 space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <div className="flex items-center gap-2.5 text-white font-semibold">
            <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h2>No Login &amp; Browser-Local Drafts</h2>
          </div>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            You can audit workloads, compare models, and view full optimization results without creating an account or entering an email address. Draft workload lines are stored locally in your browser via <code className="font-mono text-xs bg-slate-800 px-1.5 py-0.5 rounded">localStorage</code>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <div className="flex items-center gap-2.5 text-white font-semibold">
            <EyeOff className="h-5 w-5 text-brand-400" aria-hidden="true" />
            <h2>Public Report Privacy Boundary</h2>
          </div>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            When you save a report, your email address, workload, company name, role, and spend band are stored privately on the backend. Email is sent only when an email provider is configured. Public report endpoints (<code className="font-mono text-xs bg-slate-800 px-1.5 py-0.5 rounded">/api/reports/:id</code> and <code className="font-mono text-xs bg-slate-800 px-1.5 py-0.5 rounded">/report/:id</code>) omit lead details and expose model names, workload summaries, and savings figures. If you explicitly opt in on an already-efficient result, your email and workload are saved as interest in possible future price updates; automated monitoring and alerts are not active.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <div className="flex items-center gap-2.5 text-white font-semibold">
            <Lock className="h-5 w-5 text-purple-400" aria-hidden="true" />
            <h2>AI Intake Safety</h2>
          </div>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Plain-English descriptions sent to the AI intake endpoint are capped at 4,000 characters, rate-limited per IP, and processed server-side without exposing API keys to the browser. The persistent daily spend guard requires a configured database and catalog-priced model; intake fails closed if spend cannot be checked. Never paste production API keys, customer PII, or confidential prompt payloads into the description box.
          </p>
        </div>
      </div>
    </div>
  );
}
