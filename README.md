# Meterline — LLM Cost Optimizer

Meterline is a local-first LLM spend scenario calculator. It combines user-entered workload assumptions with a dated, official USD token-price catalog to estimate baseline cost and selected model/cache/routing scenarios. It does not verify invoices, provider quality equivalence or realized savings. Batch and committed-capacity discounts are disabled; routing uses an explicit 35% easy-request scenario. Review the assumptions before acting.

- **Live frontend:** https://meterline-llm-cost-optimizer-blond.vercel.app/ (Vercel Hobby; user-tested in an incognito browser).
- **Deployment scope:** Frontend only. The Express backend and external integrations are not deployed/configured; see [Development Log](DEVLOG.md).
- **Demo recording:** [Watch the local demo video](docs/demo-local.mp4) (see [demo plan](docs/DEMO_AND_LIGHTHOUSE.md)).
- **Screenshots (captured from local running app):**
  - [Landing page](docs/screenshots/01-landing-desktop.png)
  - [Workload audit & AI intake](docs/screenshots/02-audit-review.png)
  - [Optimization results dashboard](docs/screenshots/03-results-dashboard.png)
- **Price catalog:** 17 exact model entries across six providers, checked 2026-12-26. Per-entry source/date/limits are on [Pricing Sources](PRICING_SOURCES.md); calculations fail closed when rates are invalid, unsupported, outside their stated context, or older than 30 days.
- **Current project status:** See [development log](DEVLOG.md), [completion report](docs/COMPLETION_REPORT.md), [free deployment notes](docs/FREE_DEPLOYMENT.md), [demo plan](docs/DEMO_AND_LIGHTHOUSE.md), and [final checklist](docs/FINAL_SUBMISSION_CHECKLIST.md).

## Local Quick Start

Requires Node.js 20+ and npm. Do not add paid keys for a local preview.

```sh
npm ci
npm run dev
```

The frontend supports the manual workload form without an LLM key. Use synthetic sample input only. Reports, consent records and spend reservations require a configured Supabase database; local in-memory storage is not durable. Without persistent spend enforcement, AI intake fails closed. The deployed Vercel URL currently hosts the frontend only; backend-dependent persistence and integrations are not live.

## Engineering Checks

```sh
npm run build
npm run lint
npm run typecheck
npm test
```

The final local verification recorded on 2026-12-26 passed build, lint, typecheck, and 39 tests (15 shared, 19 backend, 5 frontend). See [completion report](docs/COMPLETION_REPORT.md).

## Calculation Scope

Baseline and candidate token estimates use exact catalog input/output rates. Cache savings use listed cache-read rates and a simplified repeated-prefix/TTL estimate; separate Google cache-storage fees are excluded by disabling its caching lever. Batch and committed-capacity savings are disabled. Easy-request routing assumes 35% of requests are easy. Tier labels are product heuristics, not benchmarks or assurances of comparable output quality.

## Assignment Evidence

The repository contains a local demo recording and three screenshots under `docs/`. The GitHub Actions CI run for the evidence commit completed successfully. Three exploratory student chats were not qualifying interviews with paying LLM API users; no customer quotations or validated customer demand are claimed. No Lighthouse measurements or live database/API integration tests are claimed.

## Deployment

The frontend is deployed on Vercel Hobby at https://meterline-llm-cost-optimizer-blond.vercel.app/. The user reports that the incognito page, sample workloads, and Results Dashboard work. The Express backend is not deployed: Render required payment information for service creation, and no payment method was added. Supabase, Resend, and external LLM credentials remain unconfigured. Therefore this URL should be described as a live frontend demo, not a fully deployed full-stack production service. No paid plan, custom domain, or paid API has been enabled.
