# Free Deployment Guide (Manual, Not Yet Performed)

This guide is for a later deployment after you separately approve publishing the repository and creating provider accounts. It does not authorize or perform deployment. Use provider-owned temporary subdomains; do not buy a domain, upgrade a plan, add a payment method, or enable overages.

## Cost Gate

Free-plan features, quotas and overage settings can change. Before creating each resource, open its official plan page and confirm that the exact resource is $0, that no card or paid workspace is required, and that exceeding a quota suspends service rather than billing. Stop if any of those points are unclear. Official references: [Render free services](https://render.com/docs/free), [Supabase pricing](https://supabase.com/pricing), and [Resend pricing](https://resend.com/pricing). Render documents that free web services sleep and that free Postgres expires after 30 days; the app therefore uses Supabase for durable storage. Supabase Free projects can pause after inactivity. Resend documents usage beyond its free quota as billable, so leave email disabled for a strict $0 deployment.

## Suggested $0 Preview Setup

1. **Repository:** If separately approved, publish the existing project with its genuine history to a public GitHub repository. Do not commit `.env` files or keys. The current branch has local uncommitted work until the local commit in this continuation; a public push is still separate.
2. **Database:** Create one Supabase Free project only after checking the current cost gate. In SQL Editor, run `backend/supabase_schema.sql`. Save its project URL and service-role key as backend secrets; never use the service-role key in Vite variables or browser code. If the provider asks for billing details or presents paid usage, stop.
3. **Backend on Render:** Create a Web Service from the repository root using the existing `render.yaml` blueprint. Confirm the selected service says **Free**. Keep the included-use/overage controls at $0; if Render cannot guarantee no charge for build or bandwidth overages, do not continue. Set `NODE_ENV=production`, `FRONTEND_URL`, `PUBLIC_APP_URL` (frontend origin), `PUBLIC_API_URL` (backend origin), `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`. Leave `LLM_API_KEY` and all `RESEND_*` values unset to avoid API costs. Without the LLM key, manual calculations continue to work; without email, users can copy the share link.
4. **Frontend static site:** Create a static site from the same repository root. Build command: `npm ci --include=dev && npm run build --workspace=shared && npm run build --workspace=frontend`. Publish directory: `frontend/dist`. Set `VITE_API_BASE_URL` to the backend origin and `VITE_PUBLIC_APP_URL` to the frontend origin. Confirm the site plan is $0 and has no billable overage path before creating it.
5. **Wire origins:** Set backend `FRONTEND_URL` and `PUBLIC_APP_URL` to the static-site URL and `PUBLIC_API_URL` to the backend URL. Use only provider subdomains. Redeploy after setting these values.
6. **Verify:** Open `/api/health`, then run a manual audit, save a test report with an address you control, open the generated `/share/:id`, inspect the OG SVG and confirm public JSON contains no email/company/role/spend band. Do not test an email provider or external LLM unless you separately approve the provider and its billing behavior. Delete test data through the database console when done.

## No-Charge Boundaries

- Do not configure Resend: the app's integration can send email and provider overages may charge. Report saving and manual link copying remain available.
- Do not configure a paid LLM key. The spend ledger is application-side protection based on the selected catalog price and observed usage; it is not a substitute for a provider billing ceiling.
- Price-alert consent only records interest. It does not trigger monitoring or emails.
- Do not activate paid plans, add-ons, custom domains, automatic upgrades, usage overages or billing alerts that incur charges.

If an account requires a payment method, the provider does not expose a zero-spend control, or the free quota is exhausted, stop and leave the service undeployed. A working assignment submission also requires an actual public URL, so this is a user-side blocker under the current no-charge and no-deployment authorization.
