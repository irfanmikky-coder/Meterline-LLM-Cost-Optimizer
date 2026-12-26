# Product & Growth Metrics

> **Status:** These are proposed definitions and thresholds only. No analytics have been implemented and no observed data or conversion result is claimed.

## Proposed North Star Metric
**Qualified High-Savings Leads Captured per Week** (number of unique users who complete an audit showing `> $1,000/mo` in savings and submit their email to save/share the report).

**Why not DAU?** An LLM cost auditor is an occasional-use utility—an engineering team runs it once a quarter or after a pricing/traffic shock, not every day. Measuring Daily Active Users would incentivize noisy gimmicks instead of accurate, high-intent lead generation for Meterline.

## 3 Input Metrics That Drive the North Star
1. **Audit Completion Rate (`completed_calculations / audit_page_visits`):** Measures whether visitors can get past token estimation (via Plain-English AI Intake or manual entry) without dropping off.
2. **Post-Result Lead Capture Rate (`saved_reports / completed_calculations`):** Measures whether the results dashboard, lever chart, and model comparison build enough trust that engineers want to save and share the report.
3. **Share-to-New-Audit Viral Rate (`new_audits_from_share_cta / public_report_views`):** Measures the growth loop—how often a shared `/report/:id` link convinces a teammate or founder on X/Slack to run their own audit.

## What We Would Instrument First
Track 5 privacy-safe funnel events (no prompt text or PII):
1. `audit_started` (landing CTA click or `/audit` load)
2. `ai_intake_attempted` (with `status: success | fallback`)
3. `calculation_completed` (with `statusFlag: high_savings | standard | already_efficient` and `workloadCount`)
4. `report_saved` (email capture submitted)
5. `public_report_cta_clicked` (growth loop conversion from `/report/:id`)

## Direction-Change Threshold
If after **200 completed calculations** with `> $500/mo` savings:
- **Post-Result Lead Capture Rate is below 8%** (meaning users see their numbers and leave without saving/sharing), OR
- **AI Intake Fallback Rate exceeds 25%** due to user frustration with token estimation,
we would pivot the intake UX to **OpenAI/Anthropic CSV usage import** (eliminating manual token guessing) and gate the full top-3 model comparison behind a one-click email save.
