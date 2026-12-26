# Free Deployment Guide (Blocked; Not Performed)

No deployment was performed. The code is not yet safe to describe as a current-price demo, and the user has prohibited GitHub push/publication and any paid resource. Render deployment uses a Git-connected service, but this local repository has not been pushed and no account-level $0 spend controls can be inspected. Deployment is therefore stopped here.

## Why the $0 guarantee is not established

- Render documents free static hosting and free web services, but also documents shared bandwidth/build allowances and possible supplemental billing for build pipeline usage unless a spend limit is reached. Without an approved repository connection and an account dashboard, the actual spend limit and no-charge state cannot be verified. See [Render free services](https://render.com/docs/free) and [Render static hosting allowances](https://render.com/hosting/static-sites).
- Supabase Free is $0 within its quotas, but free projects can pause after a week of low activity. No project exists for this assignment and no live SQL run is available. See [Supabase pricing](https://supabase.com/pricing) and [free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing).
- Resend is not configured. Keep it disabled: no outbound email is needed for the local demo and usage beyond a free quota may be billable. See [Resend pricing](https://resend.com/pricing).
- User has not authorized publishing/pushing to GitHub, which is required by the suggested Render Git workflow.

No payment method, billing activation, paid upgrade, domain purchase, external API key or public service was added.

## Safe local preview

From the project root, run `npm run dev`, open the local frontend URL shown by Vite, and use the manual workload form. Do not enter real customer data. Without a configured LLM key, AI intake remains disabled. Without Supabase, report persistence, public report sharing, consent capture and persistent spend accounting are not live. Do not call an external LLM to demonstrate the spend cap.

## Requirements before any future deployment

1. Reconcile `shared/src/pricing.ts` with current exact model IDs and official rates; add regression tests for catalog/provider mappings.
2. Obtain separate permission to publish/push the repository and connect a hosting account.
3. Before creating anything, inspect provider account-level spend controls and confirm no payment method, paid workspace, automatic upgrade, or billable overage path is enabled. Stop if not provable.
4. If an allowed $0 setup is verified, use only provider subdomains, keep LLM/email keys absent, set Supabase secret server-side only, and record actual settings.
5. Run health, manual calculation, persistence/share/privacy checks and Lighthouse against the real URL. Add actual screenshots/results only after those checks.

No hosted URL, deployment, live database, Lighthouse score, screenshot evidence, or public demo is claimed.
