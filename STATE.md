# STATE — Unfollowr

## Now (2026-12-09)

Unfollowr has been on Azure since 2026-09-23: `www.unfollowr.app` and the
apex → Static Web App `unfollowr-web`, `api.unfollowr.app` → App Service
`unfollowr-api` on `tracktoolkit-plan` B1, data on Neon. Deploys now run from
GitHub Actions (`.github/workflows/frontend.yml`, `backend.yml`) via OIDC as
Entra app `unfollowr-github-deploy`. Finish plan:
`docs/plans/2026-12-09-azure-migration-finish.md`. History: `docs/log/2026-12.md`.

## Next

1. Backend fixes (plan step 4): drop `unfollowr.com` from CORS, make
   `GET /` return 200 so Always On pings stop logging as failures.
2. Cole: set `ADMIN_SECRET`, rotate the Neon password (plan step 5).
3. Decommission Render (approval gate, plan step 6).

## Decisions

Older decisions, equally binding: docs/decisions.md (7 entries)

## Landmines

- The deploy identity can only sign in from `refs/heads/main` of
  `cole-hackman/unfollowr`; PR runs build and check but never deploy. Roles:
  Website Contributor on `unfollowr-api`, Contributor on `unfollowr-web`.
- The backend package is only `wsgi.py`, `analytics_api.py`, `lib/`,
  `requirements.txt`. A new top-level module must be added to `backend.yml`.
- name.com edits once deleted the `www` and apex records (2026-09-23).
  Screenshot the record list before every DNS change.
- Keep the TXT `@` record `_iao23ob39tsqksos6eigswz49h8jqbn` at name.com:
  it validated the apex binding (Ready 2026-12-09) and may be needed again.
- Render services came back after the free-tier reset and serve a duplicate
  site on `*.onrender.com`. They are the only rollback target; do not delete
  without approval.
- `tracktoolkit-plan` is shared with tracktoolkit. Never resize or restart it
  for Unfollowr's sake; never touch `rg-tracktoolkit` resources.
- `ADMIN_SECRET` unset on `unfollowr-api` (admin KPIs 403). Neon password
  needs rotating. Both are Cole's to do; never paste values in chat.
- Always On pings `GET /`, which 404s about 9,000 times a month and inflates
  the failure rate in App Insights.

## Verify

`curl -sI https://www.unfollowr.app/` and `https://unfollowr.app/` → 200 with
a valid cert; `OPTIONS https://api.unfollowr.app/api/analytics/event` with
Origin `https://www.unfollowr.app` → 204; App Insights shows recent
`POST /api/analytics/event`.
