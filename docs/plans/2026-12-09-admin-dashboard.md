# Hidden, more detailed admin dashboard

Written 2026-12-09. Decided by Cole: hide `/admin` behind Static Web Apps
login (404 for everyone else), and add Web Vitals, analysis timing + errors,
API latency from App Insights, and devices + regions.

## Hiding

- `staticwebapp.config.json`: route `/admin*` allowed only for role `admin`.
  401 and 403 are rewritten to `/404.html` with status 404, so a visitor sees
  the same page as any missing URL.
- Cole gets role `admin` through an SWA invitation for GitHub user
  `cole-hackman` (`az staticwebapp users invite`). He opens the link once.
- Admin API: a missing or wrong secret returns Flask's plain 404, the same
  as any unknown path. CORS headers move to app level and every path answers
  `OPTIONS` with 204, so preflights don't reveal which routes exist.
- The dashboard no longer has an "Access denied" card. On first visit it
  shows a single secret field (only reachable after SWA login); the secret
  is kept in `localStorage`, never in the URL. `?secret=` still works once,
  then it is stored and removed from the address bar.
- `/admin` page views are no longer tracked as analytics.

## New data (all in `analytics_events.metadata`, no schema change)

| Data | How |
|---|---|
| Web Vitals | Next's `useReportWebVitals`; one `web_vitals` event per page view, sent when the tab is hidden: LCP, INP, CLS, FCP, TTFB |
| Analysis timing | `analysis_run` gains `parse_ms`, `total_bytes`, `file_count` |
| Analysis errors | new `analysis_error` event: `stage`, `reason`, `file_count`, `total_bytes` (an empty parse result counts) |
| Devices | browser, OS, mobile/desktop parsed from the existing `user_agent` at query time |
| Regions | `page_view` gains `tz` and `lang` from the browser; shown as time-zone regions (no GeoIP database, no new IP storage) |
| API latency | new `/api/admin/latency`: App Insights requests p50/p95/failure rate per endpoint, plus database call p50/p95, cached 5 minutes |

API latency needs a system-assigned managed identity on `unfollowr-api` with
**Monitoring Reader on `unfollowr-insights` only**. The query is
resource-scoped, so it sees only Unfollowr's telemetry; nothing in
`rg-tracktoolkit` gets a new role.

## Verify

- Signed out: `/admin`, `/admin/`, `/api/admin/kpis` all return 404, the
  same as `/nope` and `/api/nope`.
- Signed in as Cole: every dashboard section renders with real data, checked
  by eye.
- `tests/test_wsgi.py` pins the 404 behaviour.
