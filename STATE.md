# STATE — Unfollowr

## Now (2026-12-09)

Unfollowr has been on Azure since 2026-09-23: `www.unfollowr.app` → Static
Web App `unfollowr-web`, `api.unfollowr.app` → App Service `unfollowr-api` on
`tracktoolkit-plan` B1, data on Neon. The finish plan is
`docs/plans/2026-12-09-azure-migration-finish.md` (branch `docs/azure-finish`,
worktree `../unfollowr-azure-finish`, not pushed). Full September history:
`docs/log/2026-12.md`.

## Next

1. Fix the apex `https://unfollowr.app` (TLS mismatch): re-request the SWA
   binding with a TXT token, then Cole adds TXT `@` at name.com. Plan step 1.
2. Push local `main` (10 commits of live Azure config exist only locally)
   through a PR, after Cole approves a ship policy. Plan step 2.
3. CI/CD with OIDC (plan step 3), then decommission Render (approval gate).

## Decisions

Older decisions, equally binding: docs/decisions.md (7 entries)

## Landmines

- Local `main` is 10 ahead / 3 behind `origin/main`. The code deployed to
  Azure (`wsgi.py`, `next/public/staticwebapp.config.json`, pinned
  `requirements.txt`) is not on GitHub.
- No CI. Deploys are manual from this laptop.
- name.com edits once deleted the `www` and apex records (2026-09-23).
  Screenshot the record list before every DNS change.
- SWA binding for `unfollowr.app` is `Failed`. Deleting/re-adding it was
  blocked for Claude by auto mode; Cole runs it or allows it.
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
