# Final Submission Checklist

This checklist separates locally verified work from evidence and external tasks that remain. Do not mark an item complete until it has actually happened.

## Local Work (this continuation)

- [x] Existing repository and saved working tree reviewed; existing history preserved.
- [x] Persistent spend reservation SQL and service integration added; no live Supabase credentials were available.
- [x] Quality-safe model routing regression test and cost-engine tests present.
- [x] Share URL uses `/share/:id`; public DTO excludes lead fields.
- [x] Price-alert interest requires explicit consent; no monitoring/email automation is claimed.
- [x] Follow-up request is opt-in and saved privately.
- [x] `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (34 tests), and `git diff --check` passed locally.
- [x] Local commit created and verified (`fix: harden spend cap and finish local submission prep`). It remains local and has not been pushed.

## You Must Complete Before Submission

- [ ] Read and personally approve the retrospective's first-person statements; supply your five self-ratings. The continuation could not author personal judgments.
- [ ] Conduct three real 10–15 minute conversations with people who pay for LLM APIs, with permission to take notes and quote. Complete the existing templates honestly; currently 0/3 are done.
- [ ] Decide whether an external deployment is acceptable under the $0 rule. Follow `FREE_DEPLOYMENT.md` only after verifying current service terms, no payment method/paid plan/overage, and no unexpected billing route. Stop if uncertain.
- [ ] If using Supabase, run `backend/supabase_schema.sql` in a verified free project and test persistent reports, consent capture and the daily spend ledger. No live database credentials or integration test are available locally.
- [ ] Keep LLM and email keys unset for a strict no-charge deployment. This leaves AI intake and transactional email unavailable; manual audit and public report links work when database storage is configured.
- [ ] Verify current provider prices and quality-tier sources against the official links in `PRICING_SOURCES.md` and `MODEL_TIERS.md` before presenting recommendations as current.
- [ ] After deployment, run Lighthouse and capture at least three genuine screenshots from the deployed URL. Record actual scores and add actual assets under `docs/screenshots/`.
- [ ] Record a real demo and add its link; do not use the sample script as evidence.
- [ ] Check CI on the actual commit after an approved push. The current changes have not been pushed, and a green remote check cannot be claimed yet.
- [ ] Submit the Google Form only after separately approving the final materials.

## Known Git-History Constraint

The saved history inspected before this continuation contains commits on two distinct calendar dates (2026-12-22 and 2026-12-23). A genuine local commit adds the current work but cannot honestly recreate the five distinct historical commit days required by the brief. Do not rewrite dates or manufacture commits to hide this gap.
