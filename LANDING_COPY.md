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
   During your audit, workload inputs are saved only in your browser `localStorage`. Nothing is stored on our servers unless you explicitly save and email your report after viewing results. Even then, public shareable report URLs strip your email address, company name, and role.
2. **How accurate is this?**
   All token math, model downgrades, prompt caching, batch discounts, routing, and committed capacity calculations are 100% deterministic TypeScript using published per-token prices verified against official provider pricing pages (`PRICING_SOURCES.md`). We never let an LLM compute financial numbers, and levers are applied sequentially so savings are never double-counted.
3. **Where is AI used in this tool?**
   AI is used exclusively for the optional Plain-English Intake feature, which converts an unstructured description into structured workload fields. Every AI-inferred field is visibly badged for review before calculation. If AI is unavailable or hits its \$5/day cap, manual entry remains 100% functional.
4. **Why do you apply optimization levers in a specific order?**
   Levers interact. If you downgrade a workload from a \$4/1M model to a \$0.10/1M model, prompt caching savings must be calculated on the \$0.10/1M replacement model—not the replaced model. Our engine applies: Downgrade → Prompt Caching → Batch Pricing → Routing → Committed Capacity.
5. **What if my setup is already cost-efficient?**
   We tell you honestly. If estimated savings are under \$50/month, we do not invent artificial savings—instead, we offer an optional price-drop notification signup so you hear when providers cut rates for your stack.
