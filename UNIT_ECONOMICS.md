# Unit Economics

## Hypothetical Scenario Only — Not Actual Unit Economics

No customer interviews, contracts, revenue, API usage, CAC, churn, or conversion data have been collected or verified. The figures below are assignment scenario assumptions, not Meterline results or a pricing offer. They must not be used as actual business claims.

## Customer Value & Contract Assumptions (Unvalidated)
- **Target Customer:** Series A/B startup spending **\$5,000/month** gross on LLM APIs before optimization.
- **Meterline Contract:** Meterline commits capacity and routes traffic, delivering a **20% net discount** to the customer (\$4,000/mo customer bill) while procuring wholesale committed capacity at **30% below list** (\$3,500/mo COGS).
- **Monthly Revenue per Customer:** \$4,000/mo
- **Monthly Gross Profit per Customer:** \$4,000 − \$3,500 = **\$500/mo** (12.5% gross margin on pass-through API spend, or \$6,000 gross profit/year).
- **Average Customer Lifetime:** **24 months** (assuming 4.1% monthly logo churn or net expansion offsetting churn).
- **LTV (Gross Profit Basis):** \$500/mo × 24 months = **\$12,000 LTV**.
- **Gross ARR per Converted Customer (Pass-Through Revenue):** \$4,000 × 12 = **\$48,000 ARR** (Net Revenue / Gross Profit ARR = **\$6,000/yr**).

## Customer Acquisition Cost (CAC) by GTM Channel
1. **Organic (`Show HN`, X teardowns, Engineering Slacks):**
   - Direct ad spend: \$0
   - Founder/engineer time: ~20 hours/month @ \$75/hr = \$1,500/mo
   - Yields ~150 audits/mo → 30 saved leads → 4 calls → 1 customer ⇒ **Blended Organic CAC ≈ \$1,500** (LTV:CAC = **8:1**).
2. **Meterline Outbound / Prospect Link Channel:**
   - Marginal tool cost per lead: ~\$0.02 (LLM intake + Resend email + Supabase row).
   - Sales AE follow-up time: ~2 hours per closed deal @ \$100/hr = \$200 + \$300 SDR prep = **\$500 CAC** (LTV:CAC = **24:1**).

## Funnel Conversion Math (Report → Call → Customer)
To acquire **1 paying customer** from organic traffic:
- **100 completed reports**
  - **25% save report with email** → 25 leads
  - **20% of leads qualify (>\$1,000/mo savings) & book a call** → 5 calls booked
  - **20% of calls close into a Meterline contract** → **1 paying customer**
- **Net Report-to-Customer Conversion:** `0.25 × 0.20 × 0.20 = 1.0%` (1 customer per 100 completed reports).
- At \$12,000 LTV and \$1,500 CAC, payback period is **3 months** (`$1,500 / $500 monthly gross profit`).

## Path to \$1M ARR in 18 Months
- **Target:** \$1,000,000 gross ARR (or \$1M net gross-profit ARR—we show both):
  - **Gross ARR Basis (\$48,000/customer/yr):** Requires `1,000,000 / 48,000 ≈ 21 active customers` at Month 18.
    - At 1% report-to-customer conversion, that requires **2,100 completed reports** over 18 months (~117 reports/month, or ~4 reports/day)—achievable purely through organic developer content and shareable report loops.
  - **Net Gross-Profit ARR Basis (\$6,000/customer/yr):** Requires `1,000,000 / 6,000 ≈ 167 active customers` at Month 18.
    - At 1% conversion, that requires **16,700 completed reports** over 18 months (~930 reports/month). To hit 930 reports/month, the shareable public report loop (`/share/:id` with dynamic OG savings cards) must generate a **viral coefficient k ≥ 0.35**, paired with 2–3 recurring integrations (e.g., OpenAI/Anthropic CSV usage import and weekly price-drop alerts).
