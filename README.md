# Meterline — LLM Cost Optimizer

Meterline is a local-first LLM spend scenario calculator. It combines user-entered workload assumptions with a dated, official USD token-price catalog to estimate baseline cost and selected model/cache/routing scenarios. It does not verify invoices, provider quality equivalence or realized savings. Batch and committed-capacity discounts are disabled; routing uses an explicit 35% easy-request scenario. Review the assumptions before acting.

- **Public URL:** Not deployed.
- **Demo recording:** [Watch the local demo video](docs/demo-local.mp4) (see [demo plan](docs/DEMO_AND_LIGHTHOUSE.md)).
- **Screenshots (captured from local running app):**
  - [Landing page](docs/screenshots/01-landing-desktop.png)
  - [Workload audit & AI intake](docs/screenshots/02-audit-review.png)
  - [Optimization results dashboard](docs/screenshots/03-results-dashboard.png)
- **Price catalog:** 17 exact model entries across six providers, checked 2026-12-26. Per-entry source/date/limits are on [Pricing Sources](PRICING_SOURCES.md); calculations fail closed when rates are invalid, unsupported, outside their stated context, or older than 30 days.
- **Current project status:** See [completion report](docs/COMPLETION_REPORT.md), [free deployment blocker](docs/FREE_DEPLOYMENT.md), [demo plan](docs/DEMO_AND_LIGHTHOUSE.md), and [final checklist](docs/FINAL_SUBMISSION_CHECKLIST.md).

## Local Quick Start

Requires Node.js 20+ and npm. Do not add paid keys for a local preview.

```sh
npm ci
npm run dev
```

The frontend uses the manual form without an LLM key. Use synthetic sample input only. Reports, consent records and spend reservations require a configured Supabase database; local in-memory storage is not durable. Without persistent spend enforcement, AI intake fails closed. No public deployment is configured.

## Engineering Checks

```sh
npm run build
npm run lint
npm run typecheck
npm test
```

## Calculation Scope

Baseline and candidate token estimates use exact catalog input/output rates. Cache savings use listed cache-read rates and a simplified repeated-prefix/TTL estimate; separate Google cache-storage fees are excluded by disabling its caching lever. Batch and committed-capacity savings are disabled. Easy-request routing assumes 35% of requests are easy. Tier labels are product heuristics, not benchmarks or assurances of comparable output quality.

## Assignment Evidence

`CUSTOMER_CONVERSATIONS.md` is a guide with three empty real-interview records. `RETRO.md` flags applicant-only first-person claims and five self-ratings. The demo/screenshot guide is preparation only. No interviews, customer quotes, deployment, screenshot, demo recording, Lighthouse result, CI run or form submission is claimed.

## Deployment

Deployment is stopped under the current ₹0-only rule because no verified account-level no-charge controls are available and repository publication is prohibited without separate approval. See [Free Deployment Guide](docs/FREE_DEPLOYMENT.md). Do not add a payment method, enable billing, upgrade or push this repository.
