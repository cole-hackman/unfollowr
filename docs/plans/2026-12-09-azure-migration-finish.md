# Finish the Unfollowr Azure migration

Written 2026-12-09. Supersedes the "Next action" section of `STATE.md`.
The full original spec is `docs/azure-migration-plan.md` (§0 overrides it).

## Where Unfollowr runs today (checked 2026-12-09)

The move to Azure happened on 2026-09-23. DNS (name.com, `ns*.name.com`) shows:

| Host | DNS | Serves | Status |
|---|---|---|---|
| `www.unfollowr.app` | CNAME → `lemon-smoke-00821241e.2.azurestaticapps.net` | SWA `unfollowr-web` (Free, westus2) | **200**, valid cert to 2027-03-23, 404s correct |
| `api.unfollowr.app` | CNAME → `unfollowr-api.azurewebsites.net` | App Service on `tracktoolkit-plan` B1 | **200/204**, valid cert to 2027-03-23 |
| `unfollowr.app` (apex) | ANAME, flattened to `20.82.22.191` (SWA) | SWA, but **no custom domain bound** | broken on 2026-12-09 morning; **fixed same day** (see step 1) |
| `unfollowr-frontend.onrender.com` / `-backend` | not referenced by DNS | Render, **resumed** after the free-tier reset | 200, idle duplicate of the site |

Analytics are healthy: 8,517 `POST /api/analytics/event` in the last 30 days,
latest 2026-12-09 10:43 UTC, 1 failure. Database is Neon and stays there
(Decision #1).

So the migration is done for `www` and `api`. What is left is the apex, the
loose ends below, and Phase 6 (decommission Render).

## Remaining work, in order

### 1. Fix the apex (`https://unfollowr.app`) — DONE 2026-12-09

Binding Ready 12:54 UTC; cert `CN=unfollowr.app` (GeoTrust, to 2027-06-09),
200 with HSTS/CSP, 404s correct. TXT `@` = `_iao23ob39tsqksos6eigswz49h8jqbn`
stays in place. Original steps kept below for the record.

The SWA binding for `unfollowr.app` was created 2026-09-24 and is `Failed`
("unknown error"). An apex on SWA has to be validated with a TXT token, and
no TXT record exists at `@`. The old token (`_mzugsq…`) is 2.5 months old;
get a fresh one.

```sh
az staticwebapp hostname delete -n unfollowr-web -g rg-unfollowr --hostname unfollowr.app --yes
az staticwebapp hostname set -n unfollowr-web -g rg-unfollowr --hostname unfollowr.app --validation-method dns-txt-token --no-wait
az staticwebapp hostname show -n unfollowr-web -g rg-unfollowr --hostname unfollowr.app --query validationToken -o tsv
```

Then at name.com add **TXT `@` = <token>**, TTL 300. Leave the ANAME alone.
**Before saving, screenshot the record list:** the 2026-09-23 edit there
deleted the `www` and apex records. Done when `hostname show` says `Ready`
and `curl -sI https://unfollowr.app/` returns 200 with `ssl_verify_result 0`.

### 2. Get the deployed code onto GitHub — DONE 2026-12-09 (PR #4)

Local `main` is **10 commits ahead** of `origin/main` (Phases 0–5, including
`wsgi.py`, `next/public/staticwebapp.config.json`, the pinned
`requirements.txt`) and 3 behind (README commits). What is running in Azure
exists only on this laptop. Merge `origin/main` in, open one PR, merge it.
The repo has no `CLAUDE.md` and no ship policy; proposed policy below.

### 3. CI/CD — DONE 2026-12-09 (see STATE.md for verification)

Deploys are manual from this machine. Add the two path-filtered workflows
from plan §7 (`frontend.yml` → SWA, `backend.yml` → `unfollowr-api`) with
OIDC login, no stored secrets. Needs an Entra app registration with a
federated credential for `repo:cole-hackman/unfollowr:ref:refs/heads/main`,
scoped to `rg-unfollowr` only (the backend deploy touches only the web app,
not `tracktoolkit-plan`). Done when a no-op commit to each path deploys and
the live site still passes the checks above.

### 4. Small backend fixes — DONE 2026-12-09

- Remove `https://unfollowr.com` / `https://www.unfollowr.com` from
  `ALLOWED_ORIGINS` (`analytics_api.py:26-27`). Not Cole's domain.
- Add `GET /` returning 200 (or set `healthCheckPath`). Always On pings `/`
  about 9,000 times a month and each one logs as a failed 404 request, which
  hides the real failure rate in App Insights.

### 5. Secrets — Cole

- `ADMIN_SECRET` is still unset on `unfollowr-api` (admin KPIs return 403).
  Set it yourself; do not paste it into chat.
- Rotate the Neon `neondb_owner` password (it was in a transcript in
  September), then update `DATABASE_URL` on `unfollowr-api` in the same sitting.

### 6. Decommission Render — SUSPENDED 2026-12-09, deletion pending Cole

Both services suspended in the dashboard; `*.onrender.com` returns 503
`x-render-routing: suspend-by-user`. They had still been auto-deploying from
`main` until then. Original steps kept below.

Render came back on its own at the billing reset and now is the only rollback
target. Keep it until the apex is fixed and CI has shipped once. Then: final
`pg_dump` of Neon (the data does not live on Render, this is just a fresh
backup), delete both Render services, confirm `*.onrender.com` returns 404.

### 7. Sponsorship check — Cole

Still the biggest unknown (plan open question #1): balance and expiry at
microsoftazuresponsorships.com. With the database on Neon, running out of
credit costs hosting, not data.

## Proposed ship policy (for a new `CLAUDE.md`)

- May without asking: open PRs, merge docs-only and CI-green PRs to `main`,
  deploy to `unfollowr-api` / `unfollowr-web`, verify on the live URLs.
- Ask first: DNS changes, deleting any Azure or Render resource, touching
  anything in `rg-tracktoolkit`, writing to the Neon database.
