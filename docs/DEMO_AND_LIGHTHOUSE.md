# Demo Script, Screenshot Checklist & Lighthouse Procedure

## 1. Screenshot Checklist (Capture from Deployed URL)
Save at least 3+ genuine screenshots in `docs/screenshots/` and link them in `README.md`:
1. `01-landing-desktop.png` — Landing page hero, problem section, and mocked social proof label.
2. `02-ai-intake-review.png` — Plain-English intake with `AI Inferred` badges on extracted fields.
3. `03-results-dashboard.png` — Results KPIs, Recharts lever chart, and top-3 model options.
4. `04-lead-capture-and-share.png` — Post-result email capture and generated shareable URL.
5. `05-public-report-mobile.png` — Mobile (`390x844`) view of `/report/:id` showing zero PII.

## 2. Concise Demo Video Script (90–120 Seconds)
- **0:00–0:15 (Problem & Landing):** Open deployed homepage. Briefly state who Meterline LLM Cost Optimizer is for (startups/teams overpaying on LLM APIs) and click **Start Free Spend Audit**.
- **0:15–0:40 (Plain-English AI Intake + Review):** Paste `"We run a support bot on GPT-4-class models, 40k chats/month with a long system prompt, plus a nightly job tagging 200k tickets."` Click **Extract Workloads with AI** (or demonstrate manual fallback if AI key is off). Point out the **AI Inferred** badges and adjust a token count to show review-before-calculation.
- **0:40–1:05 (Deterministic Results Dashboard):** Click **Calculate Optimization Report**. Show current vs. optimized monthly spend, annual savings, the Recharts lever chart (Downgrade, Caching, Batch, Routing, Committed Capacity), and top-3 model alternatives.
- **1:05–1:30 (Lead Capture & Privacy-Safe Public Report):** Enter email + optional company name, submit, and open the generated `/report/:id` URL. Show that email and company name are stripped, and show `/api/reports/:id/og.svg`.

## 3. Mobile Lighthouse Audit Procedure
Run against the **live deployed Vercel URL** (targets: `Performance >= 85`, `Accessibility >= 90`, `Best Practices >= 90`):

```bash
npx lighthouse https://YOUR-DEPLOYED-URL.vercel.app \
  --form-factor=mobile \
  --only-categories=performance,accessibility,best-practices \
  --output=html --output-path=./docs/lighthouse-mobile.html
```

Also run on `/audit` and `/results` to confirm responsive layout and accessibility across interactive pages.
