# STATE — Unfollowr

## Now (2026-12-25)

Unfollowr has been on Azure since 2026-09-23: `www.unfollowr.app` and the
apex → Static Web App `unfollowr-web`, `api.unfollowr.app` → App Service
`unfollowr-api` on `tracktoolkit-plan` B1, data on Neon. Deploys now run from
GitHub Actions (`.github/workflows/frontend.yml`, `backend.yml`) via OIDC as
Entra app `unfollowr-github-deploy`. Finish plan:
`docs/plans/2026-12-09-azure-migration-finish.md`. History: `docs/log/2026-12.md`.

## Next

1. Cole: rotate the Neon password (plan step 5), and accept the SWA admin
   invitation (GitHub login, expires 2026-12-16) to open `/admin`.
2. Cole: check the Azure sponsorship balance and expiry (plan step 7).
3. Cole: open questions: `docs/log/sweep-2026-12-25.md` ("Held for Cole") and
   `docs/seo-audit.md` ("Needs Cole"; branch `seo-and-polish`, not deployed).
4. Growth plan: `docs/plans/2026-12-09-growth-plan.md`. Live 2026-12-09:
   #17, #22, #24, #26 (parser, results fixes, snapshot diff, extra lists).
   Next: TikTok/Threads, blocked on Cole's real exports (plan question 4).

## Decisions
Older decisions, equally binding: docs/decisions.md (9 entries)

## Landmines
- Admin dashboard (`docs/plans/2026-12-09-admin-dashboard.md`): `/admin` needs
  SWA role `admin`; dashboard key = `ADMIN_SECRET`, kept in localStorage. API
  latency uses the app's managed identity (Monitoring Reader on
  `unfollowr-insights` only) via `APPINSIGHTS_RESOURCE_ID`.
- The deploy identity can only sign in from `refs/heads/main` of
  `cole-hackman/unfollowr`; PR runs build and check but never deploy. Roles:
  Website Contributor on `unfollowr-api`, Contributor on `unfollowr-web`.
- The backend package is only `wsgi.py`, `analytics_api.py`, `lib/`,
  `requirements.txt`. A new top-level module must be added to `backend.yml`.
- name.com edits once deleted the `www` and apex records (2026-09-23).
  Screenshot the record list before every DNS change.
- Keep the TXT `@` record `_iao23ob39tsqksos6eigswz49h8jqbn` at name.com:
  it validated the apex binding (Ready 2026-12-09) and may be needed again.
- Render services `unfollowr-backend` / `unfollowr-frontend` are **suspended**
  (2026-12-09), not deleted. They still auto-deploy on commit if resumed.
  Resume = rollback path: Render dashboard → service → Settings → Resume.
- `tracktoolkit-plan` is shared with tracktoolkit. Never resize or restart it
  for Unfollowr's sake; never touch `rg-tracktoolkit` resources.
- `ADMIN_SECRET` unset on `unfollowr-api` (admin KPIs 403). Neon password
  needs rotating. Both are Cole's to do; never paste values in chat.
- Export parsing lives in `next/lib/parse/instagram.ts`; its fixture tests
  (`npm test`, vitest) run in `frontend.yml` before the build; add a fixture
  per export shape. JSON checked on a real export (2026-12-09); HTML is not.
  Marks, keep list, snapshot: localStorage (`lib/savedLists.ts`,
  `lib/snapshot.ts`); samples never save.
- `tests/test_wsgi.py` runs in `backend.yml`; keep it passing. It pins the
  CORS allowlist, the `/` route and that legacy routes stay unserved.

## Verify

`curl -sI https://www.unfollowr.app/` and `https://unfollowr.app/` → 200 with
a valid cert; `OPTIONS https://api.unfollowr.app/api/analytics/event` with
Origin `https://www.unfollowr.app` → 204; App Insights shows recent
`POST /api/analytics/event`.
