# Threat model

Sources: `wsgi.py`, `analytics_api.py`, `lib/`, `next/lib/`,
`next/public/staticwebapp.config.json`, `docs/decisions.md`. This describes
intent and what the code was read to do; it is not an audit. The root
`SECURITY.md` is the public policy and says how to report a problem.

- **Data we hold, and how sensitive:**
  - In the visitor's browser only: the parsed lists (`sessionStorage`), and
    the follower snapshot, keep list and marks (`localStorage`). These are
    other people's usernames, so treat them as personal data.
  - On the server (Postgres on Neon): usage events. The app sends counts,
    timings, page path, referring site, time zone and language; the server adds the
    browser, OS and device type on page views, a random session ID (a 30-day
    cookie) and a hash of the IP address. A hashed IP is pseudonymous, not
    anonymous.
  - Secrets: `DATABASE_URL`, `ADMIN_SECRET`, `IP_HASH_SALT`,
    `APPLICATIONINSIGHTS_CONNECTION_STRING`, set on the App Service. None
    belong in the repo. `IP_HASH_SALT` keys the IP hash: without it no hash is
    stored, and rows from before it was added keep their unkeyed hash.
- **Trust boundaries:**
  - The export file is untrusted input, parsed in the browser.
  - Everything sent to the API is untrusted; anyone can post an event.
  - The admin API is separated from the public one by a bearer secret, and
    the admin page by Static Web Apps login.
  - Third parties in the path: Azure (hosting, monitoring), Neon (database),
    Google Fonts.
- **Realistic attackers and what they want:**
  - Someone after the admin numbers or the database.
  - Someone sending junk events to distort the numbers or fill the database.
  - A crafted export file, or a lookalike site asking for a password.
- **Must always hold:**
  - Export files and the usernames in them are not sent anywhere by the app.
    No upload endpoint. A username reaches Instagram only when the user opens
    that profile.
  - No Instagram login, cookie or API.
  - Production serves only the analytics blueprint and `/` (`wsgi.py`,
    decision 7).
  - A missing or wrong admin secret gets the same 404 as an unknown path, and
    preflights look the same for every path (decision 9,
    `tests/test_wsgi.py`).
  - CORS allows only the listed origins.
  - SQL values are passed as parameters.
  - Production headers come from `staticwebapp.config.json`, not
    `next.config.mjs`.
- **Accepted risks / out of scope, and why:**
  - Usage numbers are indicative: events are unauthenticated by design.
  - No user accounts, so no per-user access rules.
  - Anyone with access to the visitor's browser profile can read the saved
    lists. The results page can delete the snapshot.
  - Nothing else is accepted. A new risk goes to Cole first (assumed
    2026-12-24).
- **Changes that always need Cole:** anything that sends list contents off the
  device, a new served route, CORS or CSP changes, what analytics collects,
  database schema or data, `.github/workflows/`, DNS, Azure or Render
  resources, `.claude/settings.json`.
