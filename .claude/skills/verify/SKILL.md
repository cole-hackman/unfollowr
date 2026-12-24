---
name: verify
description: Check an Unfollowr change before saying done. Use after any change to next/, wsgi.py, analytics_api.py or lib/.
---

Cloud or local, test data only:
1. `bash scripts/check.sh` and show the last lines of output.
2. For a change to `next/`, start the app:
   `cd next && NEXT_PUBLIC_API_URL= npm run dev` (http://localhost:3001; add
   `-- -p <port>` if it is taken). Press "Try sample files", then "Analyze",
   exercise the changed page at desktop and 375px widths, and show a
   screenshot. Also try inputs that should fail: an empty file, a ZIP without
   the lists, a damaged ZIP.
3. For a change to `wsgi.py`, `analytics_api.py` or `lib/`: run
   `.venv-check/bin/python tests/test_wsgi.py`, then the real API on an empty
   local database with `.venv-check/bin/python scripts/local_api.py` (port
   4321; wait for "Running on"; stop it with Ctrl-C or `kill`). It needs the
   Postgres server binaries (`PG_BIN` if not on PATH).
   - `curl -s -X POST -H 'Content-Type: application/json' -d
     '{"event_type":"page_view","metadata":{"path":"/check"}}'
     http://localhost:4321/api/analytics/event` returns `{"ok":true}`.
   - `curl -s -H 'Authorization: Bearer local-verify-only'
     http://localhost:4321/api/admin/kpis` counts it. The unit tests run no
     SQL, so call every admin route you touched.
   - The same path with no token returns 404.
4. To check events end to end, keep the API running and start the frontend
   with `NEXT_PUBLIC_API_URL=http://localhost:4321 npm run dev -- -p 4320`
   (the script allows that origin; set `WEB_PORT` for another). Run the sample
   analysis and read the rows with the `psql` command the script prints.
5. Report the exact commands, what you saw, and what was not tested.

Never as part of verifying: connect to the Neon database or set
`DATABASE_URL`; send requests that write to `api.unfollowr.app`; serve
`next/out` after `check.sh` (that build points at the production API, so
using it records real analytics); upload a real person's export; log in to
Instagram.

Live check, only after the PR is merged and the deploy workflow finished (needs
unfollowr.app and api.unfollowr.app reachable):
- `curl -sI https://www.unfollowr.app/` and `https://unfollowr.app/` return 200.
- `curl -s -o /dev/null -w '%{http_code}' https://www.unfollowr.app/not-a-real-page`
  returns 404.
- `curl -s -o /dev/null -w '%{http_code}' -X OPTIONS -H 'Origin: https://www.unfollowr.app' -H 'Access-Control-Request-Method: POST' https://api.unfollowr.app/api/analytics/event`
  returns 204.

Report each result as "verified live" or "not checked live".
