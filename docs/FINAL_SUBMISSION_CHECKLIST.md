# Final Submission Checklist

## Locally verified

- [x] Existing repository reviewed at `d116b66`; history preserved.
- [x] Local build, lint, typecheck and 34 unit/UI tests pass from the existing project.
- [x] Daily spend ledger and atomic reservation SQL reviewed; application reservations enforce the $5 maximum and fail closed when durable accounting is unavailable.
- [x] Share-route, public DTO privacy, alert-interest consent and routing regression coverage are present.
- [x] Demo/Lighthouse instructions, screenshot checklist, free deployment blocker, interview guide/templates and retrospective personal-answer markers are present.
- [x] Current provider pricing was checked against official pages and citations updated in `PRICING_SOURCES.md`.

## Blocked or requiring applicant evidence

- [ ] Catalog migration is not complete: `shared/src/pricing.ts` still has legacy/deprecated model IDs and rates. Do not submit estimates as current until those entries are migrated and tests rerun.
- [ ] No local PostgreSQL, psql, Docker, Supabase credentials or free project was available; SQL was reviewed but not executed. Run `backend/supabase_schema.sql` and verify durable reservation/reconciliation before claiming database enforcement.
- [ ] No deployment: GitHub publication is not authorized, no provider account spend controls are available to verify, and a strict $0 ceiling cannot be established for the connected deployment path. Do not create a resource until the no-charge state is provable and publication is separately approved.
- [ ] Three genuine customer conversations are still required. `CUSTOMER_CONVERSATIONS.md` has three blank evidence sections; fill them only after real interviews and permission to retain notes/quotes.
- [ ] Applicant must personally validate first-person retrospective statements and enter five self-ratings in `RETRO.md`.
- [ ] Capture real screenshots and run Lighthouse only after a real target is deployed; record actual scores. No screenshots, demo recording, public URL or Lighthouse result exists.
- [ ] Review all final materials and submit the assignment yourself. No form was submitted.
- [ ] A remote CI check has not run because nothing was pushed.

## History

Commit `d116b66` remains in genuine local history and has not been amended or pushed. Existing history spans two calendar dates; do not manufacture commit dates to suggest additional days of work.
