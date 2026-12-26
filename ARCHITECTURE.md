# System Architecture

## Current local data flow

```mermaid
flowchart LR
  Browser[React + Vite] --> API[Express API]
  API --> Cost[Shared deterministic cost engine]
  Cost --> Catalog[17 dated official price entries]
  Browser -->|Optional, consented| ReportAPI[Report and alert-interest endpoints]
  ReportAPI --> Supabase[(Supabase, not configured here)]
  API -->|Optional server-side only| LLM[Configured LLM, disabled in this work]
  API --> Spend[(Persistent UTC daily spend ledger)]
```

1. Manual input is the default safe path. Optional intake validates model IDs against the catalog and uses server-side rate limiting and spend reservation before an external call. No provider call was made during this continuation.
2. The shared engine rejects unsupported IDs, provider mismatch, stale/invalid pricing and input above the verified rate context. Candidate routing considers only current catalog entries that satisfy the task-tier heuristic and context limit.
3. Calculations use dated USD list rates and labelled assumptions. Batch and committed-capacity savings are disabled. Google cache savings are disabled because separate storage rates are not modeled. Easy-request routing is an unmeasured 35% scenario.
4. Saving and public sharing require configured storage. Public report DTOs omit lead fields. Consent interest does not run price monitoring or send automatic alerts.

## Security and spend controls

- The Supabase service key stays server-side; RLS and grants in `backend/supabase_schema.sql` block direct anon/authenticated access.
- Persistent daily LLM spend reservation is capped at $5 in application configuration and SQL. It is reserved before a call and reconciled after. Without durable accounting, intake fails closed. The SQL was not executed against PostgreSQL/Supabase in this environment.
- AI intake is rate-limited, input-bounded, has a fixed output-token limit, timeout and one bounded retry.
- Report, consent and public-read behavior have local unit/API coverage. There is no live database test or external-provider billing test.

## Limits

The model catalog’s verification dates are fixed and expire after 30 days in the calculation path; this requires a fresh manual verification/update. Pricing excludes taxes and unmodeled tool, regional, storage, and provider fees. Task tiers are heuristics, not quality benchmarks. The app has not been load-tested, deployed or subjected to a live penetration test.
