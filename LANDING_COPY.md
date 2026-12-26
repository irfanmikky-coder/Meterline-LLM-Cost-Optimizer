# Landing Page Copy

## Hero Section
- **Hero Headline (8 words):**
  `Cut your LLM API bill without sacrificing quality.`
- **Subheadline (16 words):**
  `Audit your prompts, models, caching, and batch eligibility in 60 seconds—deterministic math, zero login required.`
- **Primary CTA:**
  `Start Free Spend Audit`

## Social Proof Block *(Clearly Labelled as Mocked)*
> **Mocked Preview Examples (for assignment demonstration):**
> - *"Moving our nightly ticket tagger from frontier chat to Flash-Lite + Batch API cut \$1,480/mo in 20 minutes."* — Mocked Example, VP Engineering, B2B SaaS
> - *"We didn’t realize our 2,400-token system prompt wasn’t being cached. Prompt caching alone saved 38%."* — Mocked Example, Founding Engineer, DevTools
> - *"Having a shareable report with zero company PII made it easy to get CFO sign-off for model routing."* — Mocked Example, CTO, AI Support Startup

## FAQ (5 Real Questions)

1. **Is my data stored?**
   Draft workload inputs stay in browser `localStorage`. If you save a report, the email, workload, and optional lead fields are stored privately on the backend; an email is sent only if a provider is configured. The separate price-alert interest form stores your email and workload only after explicit consent. Public report routes omit lead details. Automated price monitoring and notifications are not active.
2. **How accurate is this?**
   All token math, model downgrades, prompt caching, batch discounts, routing, and committed capacity calculations are deterministic TypeScript using the dated published prices listed in `PRICING_SOURCES.md`. We never let an LLM compute financial numbers, and levers are applied sequentially to avoid double-counting. Prices and quality assumptions can change, so check the source dates and rerun your own workload before acting.
3. **Where is AI used in this tool?**
   AI is used only by optional Plain-English Intake. Every inferred field is badged for review before calculation. AI intake requires persistent spend tracking and fails closed without it. It is disabled by default unless a server key and database are configured; manual entry remains functional.
4. **Why do you apply optimization levers in a specific order?**
   Levers interact. If you downgrade a workload from a \$4/1M model to a \$0.10/1M model, prompt caching savings must be calculated on the \$0.10/1M replacement model—not the replaced model. Our engine applies: Downgrade → Prompt Caching → Batch Pricing → Routing → Committed Capacity.
5. **What if my setup is already cost-efficient?**
   We tell you honestly. If estimated savings are under \$50/month, we do not invent artificial savings. You can optionally register interest in future price updates for your stack. Monitoring and alerts are not active yet.
