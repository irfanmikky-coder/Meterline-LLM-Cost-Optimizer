# Build Log

> Note: Entries reflect actual work completed on each calendar day. Upcoming days in the 6-day window are recorded honestly as pending/0 hours until worked.

## Day 1 — 2026-12-22
**Hours worked:** 4.5
**Shipped today:**
- Initialized TypeScript monorepo (`shared`, `backend`, `frontend`) with Vite, Tailwind CSS, Express, Zod, Vitest, and Git.
- Verified current official pricing across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI) and documented sources in `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
- Implemented the deterministic cost engine (`shared/src/costEngine.ts`) with sequential anti-double-counting lever order and 9 passing unit tests.
- Built the Express backend (`backend/src/app.ts`) with `/api/intake` (rate-limited, $5/day spend cap, Zod validation, manual fallback), `/api/calculate`, `/api/reports`, privacy-safe `/api/reports/:id`, `/api/reports/:id/og.svg`, `/share/:id`, and 10 passing Supertest tests.
- Built the React SaaS UI (`LandingPage`, `AuditPage`, `ResultsPage`, `PublicReportPage`, `ModelsPage`, `FaqPage`, `PrivacyPage`) with `localStorage` persistence and 4 passing React Testing Library tests.
- Added GitHub Actions CI (`.github/workflows/ci.yml`) and all engineering/entrepreneurial documentation drafts.
**Learned:**
- Groq moved Llama 3.1 8B and 3.3 70B to Enterprise ("Contact Sales"), so Together AI was a better open-weight provider choice with transparent public pricing.
- Node 26 defines a global `localStorage` getter that overrides jsdom unless `--localstorage-file` is set; stubbing `localStorage` in `frontend/src/test/setup.ts` fixed all 4 frontend tests cleanly.
**Stuck on:**
- External credentials (Supabase, Resend, LLM API key) and real customer interviews are not yet supplied by the user, so deployment and live interviews remain pending.
**Tomorrow:**
- Configure Supabase, Resend, and LLM API keys, deploy frontend + backend to public URLs, run Lighthouse mobile audit, and conduct/record the 3 real customer conversations.

## Day 2 — 2026-12-23
**Hours worked:** 0
**Shipped today:** Pending — scheduled for external service configuration (Supabase/Resend/LLM key) and initial deployment.
**Learned:** N/A
**Stuck on:** N/A
**Tomorrow:** Complete public deployment and run live browser end-to-end verification.

## Day 3 — 2026-12-24
**Hours worked:** 0
**Shipped today:** Pending — scheduled for real customer conversations (3 interviews) and product refinements from feedback.
**Learned:** N/A
**Stuck on:** N/A
**Tomorrow:** Update `CUSTOMER_CONVERSATIONS.md` and refine UI copy/defaults based on interview findings.

## Day 4 — 2026-12-25
**Hours worked:** 0
**Shipped today:** Pending — scheduled for Lighthouse mobile performance/accessibility audit and fixes.
**Learned:** N/A
**Stuck on:** N/A
**Tomorrow:** Capture screenshots and record demo video.

## Day 5 — 2026-12-26
**Hours worked:** 0
**Shipped today:** Pending — scheduled for final QA across all 6 user journeys and documentation polish.
**Learned:** N/A
**Stuck on:** N/A
**Tomorrow:** Final submission check.

## Continuation Note — 2026-12-26 (Recorded Separately)
**Hours worked:** Not tracked by the assistant; no applicant hours are claimed.
**Shipped today:** Continued the saved project without resetting it; corrected async spend reservation/reconciliation; added the persistent Supabase daily ledger functions; wired opt-in follow-up and price-alert interest; corrected test startup and share-route expectations; updated privacy, free-deployment, demo, interview-preparation and submission-checklist documentation.
**Learned:** A single fixed reservation is not sufficient across differently priced configured catalog models, so the app now reserves against catalog rates and bounded request size before up to two attempts.
**Stuck on:** No external credentials or approval to deploy, publish, contact interviewees, or submit. Live Supabase/LLM/email integration, deployed Lighthouse and customer evidence remain unverified.
**Tomorrow:** No continuation date is claimed; the user must complete only the external and personal checklist items when ready.

## Day 6 — 2026-12-27
**Hours worked:** 0
**Shipped today:** Pending — scheduled for final verification, CI green check, and Google Form submission.
**Learned:** N/A
**Stuck on:** N/A
**Tomorrow:** Submission complete.

## Continuation review — 2026-12-26

Rechecked official provider pages during the continuation. The old note above described the earlier verification snapshot; it is not proof that the shipped catalog remains current. `PRICING_SOURCES.md` now records fresh official reference prices and exact discovered stale entries. The shipped catalog still needs a migration before live-current savings can be claimed. No customer conversations, live provider requests, database run, deployment, screenshots, or Lighthouse measurements were produced.

## Catalog migration — 2026-12-26

Migrated the active catalog to 17 exact IDs: OpenAI `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6-luna`; Anthropic `claude-opus-5-6`, `claude-sonnet-5-6`, `claude-haiku-5-5`; Google `gemini-3.1-pro-preview`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`; Mistral `mistral-large-4`, `mistral-small-4`, `ministral-3-8b`; DeepSeek `deepseek-v4-pro`, `deepseek-flash`; Together `deepseek-ai/DeepSeek-V4.1-Flash-1214`, `zai-org/GLM-5.3-Flash`, `MiniMaxAI/MiniMax-M3.1-Flash`.

Removed old OpenAI GPT-4o/o3-mini entries, generic Claude aliases, Gemini 2.5 IDs, old Mistral aliases, the non-API DeepSeek off-peak pseudo-ID, and retired/unverified Together Llama entries. Exact rates, official sources, contexts, cache scope and exclusions are recorded in `PRICING_SOURCES.md`. All entries state USD and verification date 2026-12-26; calculation blocks invalid/stale (>30 days) rates. Batch and committed capacity savings are disabled; Google/Mistral/DeepSeek/Together cache savings are disabled where write/TTL/storage terms are incomplete. No API calls were made.
