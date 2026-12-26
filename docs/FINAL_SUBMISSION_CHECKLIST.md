# Final Submission Checklist

## Completed locally

- [x] Continued the existing repository and preserved `d116b66` and `51b14ab` history.
- [x] Migrated the shipped catalog to 17 exact provider IDs with USD input/output, available cache-read/write metadata, context limits, official source URLs and 2026-12-26 verification dates.
- [x] Removed legacy/retired IDs and disabled unverified batch, committed-capacity and cache savings.
- [x] Added stale/invalid rate checks, context filtering, model routing and UI warnings, plus current-catalog regression coverage.
- [x] Updated README, pricing, tier, architecture, build log, tests, prompt, business assumption and assignment-preparation documents.
- [x] Prepared demo script, screenshot and Lighthouse checklist, free-deployment gate, personal retrospective prompts and three empty interview records.

## Not completed or not independently verifiable

- [ ] Run the final commands recorded in `docs/COMPLETION_REPORT.md`; update this checklist with their actual result/count.
- [ ] Supabase SQL/RLS and persistent daily spend have not been executed against a local or hosted PostgreSQL instance. No `psql`, Postgres, Docker, project or credentials were available.
- [ ] No deployment. Do not deploy unless a no-payment-method, no-billing, no-overage ₹0 state is verified and public repo access is separately approved. No provider keys were added.
- [ ] Conduct three genuine interviews and fill the interview records only with real notes and permission.
- [ ] Personally verify first-person retrospective statements and provide all five self-ratings.
- [ ] Capture genuine screenshots, record a demo and run Lighthouse only against an approved real target. No results are currently claimed.
- [ ] Check remote CI after any separately approved push; no push occurred.
- [ ] Review the packet and submit the assignment yourself; no form was submitted.

See `docs/COMPLETION_REPORT.md` for the final verification state. The catalog verification expires after 30 days; recheck official pages before later submission or use.

## Final verification recorded

- [x] `npm run build` passed.
- [x] `npm run lint` passed.
- [x] `npm run typecheck` passed.
- [x] `npm test` passed: 39 tests (15 shared, 19 backend, 5 frontend).
- [x] `git diff --check` passed.
- [ ] SQL/database integration still requires PostgreSQL/Supabase; not run here.
- [x] Offline `npm audit --offline --audit-level=moderate` passed: 0 reported vulnerabilities (the offline registry advisory snapshot was used).
