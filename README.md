# Meterline — LLM Cost Optimizer

Meterline LLM Cost Optimizer is a free, zero-login web application built for startup founders, engineering leads, and AI developers who want to audit and reduce their monthly LLM API spend. Users can describe their workloads in plain English or enter them manually, then receive a deterministic optimization breakdown across model downgrades, prompt caching, batch pricing, routing, and committed capacity—complete with a shareable public report URL.

- **Deployed URL:** *Pending external deployment (Vercel frontend + Render/Fly.io backend — see Deployment section below)*
- **Demo Video:** *Pending screen recording after deployment*
- **Screenshots:** *Pending capture from deployed URL (3+ mobile/desktop screenshots to be added in `docs/screenshots/`)*

Deployment remains a user-approved external task. See the [manual $0 deployment guide](docs/FREE_DEPLOYMENT.md), [demo and screenshot plan](docs/DEMO_AND_LIGHTHOUSE.md), and [final submission checklist](docs/FINAL_SUBMISSION_CHECKLIST.md). These are preparation documents, not claims of a deployment, demo, screenshots, or audit.

## Quick Start

### 1. Prerequisites
- Node.js `>= 20.0.0` and npm `>= 10`

### 2. Install & Run Locally
```bash
git clone <your-repo-url>
cd Meterline-LLM-Cost-Optimizer
cp .env.example .env
npm install
npm run build --workspace=shared
npm run dev
```
- Frontend runs at `http://localhost:5173` (proxying `/api/*` to `http://localhost:4000`).
- Backend runs at `http://localhost:4000` (`GET /api/health`).

### 3. Required Environment Variables
See `.env.example` for all variables:
- `PORT` (default `4000`), `FRONTEND_URL`, `PUBLIC_APP_URL`, `PUBLIC_API_URL` (the backend origin used in share links)
- `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `LLM_DAILY_SPEND_CAP_USD=5.00`, `LLM_TIMEOUT_MS=12000` *(optional: if omitted, AI intake falls back cleanly to manual entry)*
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` *(optional in local dev: falls back to in-memory store with warning; run `backend/supabase_schema.sql` in Supabase before production)*
- `RESEND_API_KEY`, `EMAIL_FROM` *(optional: if omitted, reports save in DB and email status honestly reports not sent)*
- `VITE_API_BASE_URL`, `VITE_PUBLIC_APP_URL`

The app has no required paid service. AI intake, durable report storage, and transactional email remain disabled or use the documented local fallback until you provide credentials. Persistent AI spend-cap enforcement requires the SQL ledger and RPC functions in `backend/supabase_schema.sql`; without Supabase, the AI endpoint fails closed. Keep any configured LLM key within its provider's billing controls as well.

### 4. Deployment
- **Frontend (Vercel / Netlify):** Root directory `frontend`, build command `npm run build --workspace=shared && npm run build --workspace=frontend`, output `frontend/dist`. Set `VITE_API_BASE_URL` to your deployed backend URL.
- **Backend (Render / Fly.io / Railway):** Build `npm run build --workspace=shared && npm run build --workspace=backend`, start `npm run start --workspace=backend`. Set `FRONTEND_URL`, `PUBLIC_APP_URL`, `SUPABASE_*`, `RESEND_API_KEY`, and `LLM_API_KEY`.

### 5. Run Tests & Type-Checks
```bash
npm run build
npm run lint
npm run typecheck
npm run test
```

## Decisions (5 Engineering Trade-offs)

1. **Shared TypeScript Workspace (`@meterline/shared`) vs. Duplicated Frontend/Backend Types:** Keeping Zod schemas, `MODEL_CATALOG`, and `costEngine.ts` in a shared workspace guarantees that frontend validation, backend API validation, and cost math never drift out of sync, at the cost of building `shared` before `backend`/`frontend` in CI.
2. **React + Vite SPA vs. Next.js SSR + Server-Rendered `/share/:id`:** A Vite SPA keeps the frontend fast, lightweight, and deployable anywhere (Vercel/Netlify), while the Express backend serves `/share/:id` HTML with dynamic Open Graph and Twitter/X meta tags plus `/api/reports/:id/og.svg` so social crawlers get rich previews without needing full SSR.
3. **Sequential Lever Order vs. Independent Lever Sums:** Applying levers in strict order (`Downgrade → Caching → Batch → Routing → Committed Capacity`) prevents double-counting savings (e.g., never calculating caching savings on an expensive model that was already replaced). The trade-off is slightly lower headline savings numbers, which builds higher trust with engineers.
4. **Together AI vs. Groq for Hosted Open-Weight Pricing:** During verification on 2026-12-22, Groq's public pricing table listed Llama 3.1 8B and Llama 3.3 70B as "Contact Sales" (Enterprise). We chose Together AI because it publishes transparent self-serve per-token rates for Llama 3.3 70B, Llama 4 Maverick, and Llama 3.1 8B.
5. **Graceful Manual Fallback + In-Memory Dev Store vs. Hard-Requiring External Keys:** If `LLM_API_KEY`, `SUPABASE_URL`, or `RESEND_API_KEY` are absent or fail, the app degrades transparently (never pretending an AI call or email succeeded) so evaluators and local developers can test every calculation path immediately.
