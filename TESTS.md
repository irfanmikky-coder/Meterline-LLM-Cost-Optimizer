# Automated Tests

Local verification (2026-12-26 after catalog migration) is recorded in `docs/COMPLETION_REPORT.md`. The root scripts cover shared engine, backend API and frontend UI suites. Tests use local fixtures/mocks and make no paid API calls.

Coverage includes: exact unique model IDs/rates across six providers; catalog source/date/currency; stale or invalid rates; context-limited candidate filtering; baseline token math; cache thresholds/read/write prices; no batch or committed discount; quality-gated routing; unknown model/provider rejection; share privacy and consent; rate limits; $5 cap, persistent-store fail-closed behavior and concurrency; frontend journey/form persistence.

The Supabase SQL has not been executed because no local PostgreSQL tooling or test project was available. Unit tests do not prove production SQL/RLS behavior. No deployed Lighthouse or remote CI result exists.

Run `npm run build`, `npm run lint`, `npm run typecheck`, and `npm test` from the project root.

Final catalog migration and verified local test results are recorded in `docs/COMPLETION_REPORT.md`. Earlier test counts above refer to the prior 34-test state and are historical; the current suite has 39 tests (15 shared, 19 backend, 5 frontend).
