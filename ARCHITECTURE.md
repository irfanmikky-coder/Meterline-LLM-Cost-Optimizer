# System Architecture

## System Diagram

```mermaid
flowchart LR
    User["Visitor Browser (React + Vite + Tailwind + Recharts)"] -->|Plain-English Text| Intake["POST /api/intake (Rate-Limited + $5/day Cap)"]
    Intake -->|JSON Schema Prompt| LLM["External LLM API (Server-Side Only)"]
    LLM -->|Structured JSON| Zod["Zod Validation + Catalog Normalizer"]
    Zod -->|Inferred Fields Badged| User
    User -->|Confirmed Workloads| Calc["POST /api/calculate"]
    Calc -->|Deterministic TS| Engine["@meterline/shared Cost Engine"]
    Engine -->|OptimizationReport| User
    User -->|Email + Optional Lead Info| Save["POST /api/reports (Rate-Limited)"]
    Save --> Engine
    Save --> DB[("Supabase PostgreSQL")]
    Save --> Email["Resend Transactional Email"]
    Crawler["Social / X / Slack Crawler"] -->|GET /share/:id| Share["Express OG Meta + /api/reports/:id/og.svg"]
    Share --> DB
```

## Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI):** Visitor types a workload description (max 4,000 chars) on `/audit`. `POST /api/intake` checks per-IP rate limits and the `$5.00/day` spend cap, then calls the server-side LLM with `response_format: { type: 'json_object' }`.
2. **Validation & Review:** The response is parsed and validated against `IntakeExtractionOutputSchema` (Zod). Unknown model aliases are normalized to `MODEL_CATALOG` and flagged in `inferredFields`. The UI renders **"AI Inferred"** badges so the user must review and edit before calculation. On any failure, timeout, or cap hit, the UI falls back to manual entry.
3. **Deterministic Calculation:** On submit, `POST /api/calculate` validates `WorkloadAuditRequestSchema` and runs `generateOptimizationReport()` in `@meterline/shared`:
   - `Downgrade` → `Prompt Caching` (accounting for min-token threshold & TTL hit rate) → `Batch Pricing` → `Routing` (35% easy-request split for non-frontier) → `Committed Capacity` (flat 20% off remaining spend).
4. **Lead Capture & Public Share:** After viewing results on `/results`, the user may enter their email (`POST /api/reports`). The backend recomputes the report deterministically, stores the full record in Supabase (`reports` table), sends the share link via Resend, and exposes `/api/reports/:id` (strictly stripping `email`, `companyName`, `role`, and `spendBand`) plus `/share/:id` and `/api/reports/:id/og.svg`.

## Stack Justification
- **TypeScript Monorepo (`shared`, `backend`, `frontend`):** Eliminates schema and pricing drift between client validation, API boundaries, and the cost engine.
- **React + Vite + Tailwind + Recharts:** Fast cold builds, responsive utility styling, accessible semantic HTML, and clean SVG bar charts for lever breakdowns.
- **Express + Zod + Helmet + Express-Rate-Limit:** Minimal, auditable REST backend with strict schema enforcement, security headers, and per-IP rate limiting.
- **Supabase PostgreSQL + Resend:** Free-tier managed Postgres with Row Level Security and simple transactional email API.

## LLM Cost & Latency Controls
- **Application-Level $5/Day Spend Cap (Atomic Reservation):** `DailySpendTracker` uses `tryReserve()` synchronously *before* any `fetch()` call to prevent concurrent requests from bypassing the cap (TOCTOU protection), then calls `reconcile()` with actual token usage afterward (refunding on pre-billing errors).
  - *Important Distinction:* This application-level tracker resets on server restart and is scoped to a single Node instance. For a guaranteed hard billing ceiling across restarts or multiple instances, you must also configure a hard monthly/daily usage limit directly in your LLM provider's billing dashboard (e.g., OpenAI / Anthropic / Google Cloud billing budgets).
- **Per-IP Rate Limiting & Input Bounds:** `/api/intake` is capped at 15 requests / 15 min per IP and 4,000 characters max; `max_tokens` is capped at 1,200.
- **Timeout & Retry:** `AbortController` enforces a 12-second timeout; transient `5xx` errors retry once; schema/JSON errors fail fast to manual fallback.

## Scaling to 10,000 Reports / Day
At 10,000 reports/day (~7 reports/min average, ~30–50/min peak):
1. **Persist `DailySpendTracker` & Rate Limits in Redis (Upstash):** Replace in-memory counters so multiple stateless API instances share the exact `$5/day` cap and IP limits.
2. **Cache `/api/models` & `/api/reports/:id/og.svg` at the CDN Edge:** Public reports and model pricing are immutable per version—set `Cache-Control: public, s-maxage=86400` on CDN/Cloudflare.
3. **Async Email Queue:** Offload Resend calls to a lightweight queue (e.g., Vercel Queues or BullMQ) so `POST /api/reports` responds in <50ms without waiting on external SMTP/HTTP delivery.
4. **Database Indexing & Read Replicas:** Add a B-tree index on `reports(created_at)` and partition/archive old anonymous reports if storage approaches Supabase free-tier limits.
