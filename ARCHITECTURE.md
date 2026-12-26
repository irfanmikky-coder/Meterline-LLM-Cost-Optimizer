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
    Save --> Email["Optional email (disabled without key)"]
    User -->|Consent required| Alerts["POST /api/price-alerts"]
    Alerts --> DB
    Intake --> Ledger[("Supabase daily spend ledger")]
    Crawler["Social / X / Slack Crawler"] -->|GET /share/:id| Share["Express OG Meta + /api/reports/:id/og.svg"]
    Share --> DB
```

## Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI):** Visitor types a workload description (max 4,000 chars) on `/audit`. `POST /api/intake` checks per-IP rate limits and atomically reserves a conservative amount for up to two attempts in the Supabase daily ledger before calling the configured server-side LLM with JSON output.
2. **Validation & Review:** The response is parsed and validated against `IntakeExtractionOutputSchema` (Zod). Unknown model aliases are normalized to `MODEL_CATALOG` and flagged in `inferredFields`. The UI renders **"AI Inferred"** badges so the user must review and edit before calculation. On any failure, timeout, or cap hit, the UI falls back to manual entry.
3. **Deterministic Calculation:** On submit, `POST /api/calculate` validates `WorkloadAuditRequestSchema` and runs `generateOptimizationReport()` in `@meterline/shared`:
   - `Downgrade` → `Prompt Caching` (accounting for min-token threshold & TTL hit rate) → `Batch Pricing` → `Routing` (35% easy-request split for non-frontier) → `Committed Capacity` (flat 20% off remaining spend).
4. **Lead Capture & Public Share:** After viewing results on `/results`, the user may enter their email (`POST /api/reports`). The backend recomputes the report deterministically, stores the full record in Supabase (`reports` table), attempts email only if a provider key is explicitly configured, and exposes `/api/reports/:id` (stripping all lead fields) plus `/share/:id` and `/api/reports/:id/og.svg`.
5. **Price Alert Interest:** On already-efficient results, email and workload data are stored only after required explicit consent. No automated monitoring or email alerts are implemented.

## Stack Justification
- **TypeScript Monorepo (`shared`, `backend`, `frontend`):** Eliminates schema and pricing drift between client validation, API boundaries, and the cost engine.
- **React + Vite + Tailwind + Recharts:** Fast cold builds, responsive utility styling, accessible semantic HTML, and clean SVG bar charts for lever breakdowns.
- **Express + Zod + Helmet + Express-Rate-Limit:** Minimal, auditable REST backend with strict schema enforcement, security headers, and per-IP rate limiting.
- **Supabase PostgreSQL + optional email provider:** The schema applies RLS and exposes only service-role access. Email is disabled by default; verify current no-charge limits and overage settings before configuring a provider.

## LLM Cost & Latency Controls
- **Application-Level $5/Day Spend Cap (Persistent Atomic Reservation):** With Supabase configured, `SupabaseDailySpendTracker` invokes an atomic conditional SQL update before any LLM request; the ledger survives restarts and coordinates instances. The reservation uses the configured catalog model's published rates, maximum prompt byte size, 1,200-token output cap, a margin, and two attempts. Provider-reported usage reconciles the reservation. Without Supabase, intake fails closed. This was not integration-tested against a live database or LLM provider; provider pricing/usage mismatches still need provider-side billing controls, which must not be activated without separate authorization.
- **Per-IP Rate Limiting & Input Bounds:** `/api/intake` is capped at 15 requests / 15 min per IP and 4,000 characters max; `max_tokens` is capped at 1,200.
- **Timeout & Retry:** `AbortController` enforces a 12-second timeout; transient `5xx` errors retry once; schema/JSON errors fail fast to manual fallback.

## Scaling to 10,000 Reports / Day
At 10,000 reports/day (~7 reports/min average, ~30–50/min peak):
The ideas below are future design work, not enabled services. Several may require paid capacity; any such change needs a separate cost review and authorization. The current app has not been load-tested at this scale.
1. **Retain shared persistent accounting:** The Supabase SQL ledger already coordinates spend across instances. Rate limiting currently uses Express's in-memory limiter, so a multi-instance design needs a shared limiter on an explicitly approved no-charge plan.
2. **Cache `/api/models` & `/api/reports/:id/og.svg` at the CDN Edge:** Public reports and model pricing are immutable per version—set `Cache-Control: public, s-maxage=86400` on CDN/Cloudflare.
3. **Async Email Queue:** Offload Resend calls to a lightweight queue (e.g., Vercel Queues or BullMQ) so `POST /api/reports` responds in <50ms without waiting on external SMTP/HTTP delivery.
4. **Database Indexing & Read Replicas:** Add a B-tree index on `reports(created_at)` and partition/archive old anonymous reports if storage approaches Supabase free-tier limits.
