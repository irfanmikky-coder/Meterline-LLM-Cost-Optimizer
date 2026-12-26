# Demo, Screenshots & Lighthouse Checklist

This is a recording plan, not evidence that a demo or audit has happened. Capture screenshots and record only after the app is deployed and its external services have been configured safely.

## 90–120 Second Demo Script

1. **0:00–0:15 — Landing:** Explain the target user: engineering teams that want to check LLM spend without trusting opaque savings claims. Select **Start Free Spend Audit**.
2. **0:15–0:40 — Intake:** Enter: “We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.” If AI intake is intentionally disabled to avoid API charges, demonstrate the visible manual fallback and fill both lines manually. If an approved no-charge endpoint is configured, show inferred badges and review/edit the values before calculating.
3. **0:40–1:05 — Results:** Calculate and show current spend, optimized spend, annual savings, the lever chart, per-workload recommendation and top three model options. Explain that calculations are deterministic and levers are applied sequentially.
4. **1:05–1:30 — Save and share:** Use a test address only if you have authorization to store it. Explain that email delivery is disabled without a configured provider. Copy the generated `/share/:id` link and show the public report and Open Graph card. Confirm the public response omits lead details.
5. **1:30–1:45 — Consent and limits:** For an already-efficient sample, show the separate explicit consent for future price-alert interest and say that automated monitoring is not active. Show that AI intake stays disabled without persistent spend accounting.

## Screenshot Checklist

Save at least three genuine captures under `docs/screenshots/` only after the target is reachable at its deployed URL. Do not use mock URLs or claim local screenshots as deployed evidence.

- `01-landing-desktop.png` — hero and clearly labelled mocked social proof.
- `02-audit-review.png` — workload form, inferred values if AI is safely enabled, otherwise manual fallback.
- `03-results-dashboard.png` — KPIs, chart, workload recommendation and alternatives.
- `04-report-share.png` — saved report and actual `/share/:id` URL (use an authorized test identity).
- `05-public-report-mobile.png` — 390×844 public report, with no PII.

## Mobile Lighthouse

Run these commands only against the real deployed URL. `npx` may download a package, so first verify the package source and that no payment is involved; use an already-installed Lighthouse CLI if available. Store the resulting report and record the real scores.

```bash
lighthouse https://YOUR-DEPLOYED-URL/ --form-factor=mobile --only-categories=performance,accessibility,best-practices --output=html --output-path=./docs/lighthouse-home.html
lighthouse https://YOUR-DEPLOYED-URL/audit --form-factor=mobile --only-categories=performance,accessibility,best-practices --output=html --output-path=./docs/lighthouse-audit.html
```

Targets from the brief: Performance ≥85, Accessibility ≥90, Best Practices ≥90. The `/results` page requires an audit state; capture it through a real browser session and note the setup. No deployed Lighthouse run has been completed yet.
