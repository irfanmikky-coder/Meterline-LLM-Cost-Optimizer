# Automated Tests

All automated tests run via Vitest across the three workspaces (`@meterline/shared`, `@meterline/backend`, `@meterline/frontend`).

## Command to Run All Tests
```bash
npm run test
```

## Test Inventory (28 Tests Total)

### 1. Deterministic Cost Engine (`shared/src/costEngine.test.ts` — 10 tests)
Run individually: `npm run test --workspace=shared`
1. **Baseline input/output token & cost math**: Verifies `monthlyInputTokens`, `monthlyOutputTokens`, and baseline USD calculation.
2. **Model downgrade**: Verifies selection of cheapest model meeting `cheapest` quality tier.
3. **Frontier quality protection**: Verifies `frontier` requirement never downgrades to `mid`/`small` and disables small-model routing.
4. **Prompt caching threshold & TTL**: Verifies caching is 0 below `minTokens` (1,024) and positive above threshold.
5. **Batch pricing & unsupported providers**: Verifies 50% batch discount on eligible share and 0% on providers without batch API (Together AI).
6. **Routing & committed capacity**: Verifies 35% easy-request routing and 20% committed capacity discount.
7. **Double-count prevention**: Proves sequential lever order—caching is computed on the downgraded replacement model, not the original expensive model, and total lever savings never exceed baseline spend.
8. **Edge cases & errors**: Verifies zero-request handling, `CostEngineError` on unknown model IDs, and provider-model mismatches.
9. **Status flags**: Verifies `high_savings` (`> $1,000/mo`) and `already_efficient` (`< $50/mo`) business rules.
10. **Zero-input & extreme-volume edge cases**: Verifies output-only workloads and 1B-request enterprise volumes remain finite and accurate.

### 2. Backend API, AI Intake, Security & Privacy (`backend/src/app.test.ts` — 13 tests)
Run individually: `npm run test --workspace=backend`
10. **Health & 6-provider catalog**: Verifies `GET /api/health` and `GET /api/models` (6+ providers).
11. **AI intake valid structured JSON**: Verifies `POST /api/intake` parses valid LLM JSON and preserves `inferredFields`.
12. **AI intake malformed JSON fallback**: Verifies `502` + `fallbackToManual: true` + `INVALID_JSON`.
13. **AI intake schema validation fallback**: Verifies `502` + `fallbackToManual: true` + `SCHEMA_VALIDATION_FAILED` on missing fields.
14. **AI intake upstream failure fallback**: Verifies graceful fallback on `503` upstream error.
15. **Hard $5/day spend cap**: Verifies `429` + `DAILY_SPEND_CAP_REACHED` once `$5.00` daily spend is reached.
16. **Per-IP rate limiting**: Verifies `429` + `RATE_LIMITED` when exceeding window limit.
17. **Lead validation**: Verifies `POST /api/reports` rejects invalid emails and empty workloads with `400`.
18. **Report persistence & public privacy boundary**: Verifies `GET /api/reports/:id` strips `email`, `companyName`, `role`, and `spendBand`.
19. **Dynamic OG SVG & Twitter/OG share HTML**: Verifies `/api/reports/:id/og.svg` and `/share/:id` include dynamic savings and card tags without PII.
20. **Concurrent spend-cap race protection**: Fires 3 simultaneous `/api/intake` requests against a `$0.02` cap and verifies only 2 succeed while the 3rd is blocked with `429`.
21. **Malicious & oversized input rejection**: Verifies `>4000`-char intake descriptions and path/SQLi-style report IDs are rejected with `400`.
22. **Bounded retry without double-charging**: Verifies a transient `503` followed by `200` retries once and reconciles spend once.

### 3. Frontend UI & Persistence (`frontend/src/App.test.tsx` — 5 tests)
Run individually: `npm run test --workspace=frontend`
20. **Landing page rendering**: Verifies hero headline, Start Audit CTA, and clearly labelled mocked social proof.
21. **Inline form validation**: Verifies negative `requestsPerMonth` shows validation error before calculation.
22. **AI intake manual fallback UI**: Verifies `Manual Fallback Active` alert renders when `/api/intake` fails.
25. **Form state persistence**: Verifies workload edits persist in `localStorage` across remounts.
26. **End-to-end UI journey**: Walks through `AuditPage` → `ResultsPage` → Lead Capture → Shareable URL rendering.
