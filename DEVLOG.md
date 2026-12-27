# Development Log

This log records verifiable project work and distinguishes local engineering, public frontend hosting, and features that remain unconfigured. Applicant work hours are not inferred or invented.

## 2026-12-22 — Initial implementation

- Initialized the TypeScript monorepo with shared, backend, and frontend workspaces.
- Implemented the deterministic LLM cost engine and the initial React/Vite and Express application.
- Added provider pricing research, engineering documentation, and GitHub Actions CI.
- Recorded the initial test coverage and environment issues in `BUILD_LOG.md`.

## 2026-12-23 to 2026-12-25 — No applicant work hours recorded

- The original build log records these days as pending/zero hours. No interviews, Lighthouse results, or external service configuration are claimed for these dates.

## 2026-12-26 — Catalog and verification continuation

- Migrated the active pricing catalog to 17 exact model IDs across six providers, with official source references, USD rates, verification dates, context limits, and stale-rate safeguards.
- Disabled unverified batch, committed-capacity, and unsupported cache savings.
- Updated pricing, tier, architecture, test, prompt, and assignment documentation.
- Final local checks recorded in `docs/COMPLETION_REPORT.md`: build, lint, typecheck, and all 39 tests passed; offline npm audit reported zero vulnerabilities.
- Supabase SQL/RLS was reviewed but not executed against a database. No live LLM or email API calls were made.

## 2026-12-27 — Submission preparation and frontend deployment

- Recorded a local demo video and captured three screenshots; the video and screenshots are included in the public repository under `docs/`.
- Published the approved evidence files to the public GitHub repository. The GitHub Actions CI run for the evidence commit completed successfully.
- Deployed the React/Vite frontend to Vercel Hobby:
  - Public URL: https://meterline-llm-cost-optimizer-blond.vercel.app/
  - Project: https://vercel.com/irfan-f87a/meterline-llm-cost-optimizer
- The user reports that the deployed site opens in an incognito window and that the sample workload and Results Dashboard work.
- Render backend deployment was not completed because Render required payment information to create the service. No card was added and no paid plan was activated.
- This is a frontend deployment only. The Express backend, Supabase persistence/spend ledger, report sharing, LLM intake, and email integration are not confirmed live. Do not describe the full-stack service or those integrations as production-verified.
- No customer interviews, customer quotations, or deployed Lighthouse measurements are claimed.
- Credex Google Form submission remains the applicant's responsibility; no submission confirmation is claimed.

## Current status

- Frontend: deployed to Vercel Hobby; user-tested for the manual sample-workload and results-dashboard flow.
- Backend and external integrations: not deployed/configured.
- Local engineering verification: 39 tests passed as recorded on 2026-12-26.
- Pricing: last verified 2026-12-26; refresh official sources before relying on rates after the 30-day freshness window.
