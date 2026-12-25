# Product principles

Sources: `README.md`, `docs/decisions.md`,
`docs/plans/2026-12-09-growth-plan.md`. "(assumed 2026-12-24)" marks a default
those do not settle; Cole can change it.

- **Who it is for, and the one job it does:** people who want to see which
  Instagram accounts do not follow them back, without giving a password to
  anyone. It reads the data export Instagram gives them.
- **What a great session looks like:** drop the export ZIP (or the followers
  and following files), land on the results, work through the list (search,
  keep, mark as unfollowed, export), and on a later visit see who unfollowed
  since last time.
- **Tradeoffs already made:**
  - Parsing in the browser over server processing: the privacy claim matters
    more than better classification (`README.md`, "Tradeoffs").
  - The official export as the only input: no account risk, at the cost of
    waiting for Instagram to prepare it (`README.md`).
  - A small server over a full one: production serves analytics and the admin
    API only (decision 7).
  - Free and cheap to run: the database stays on Neon (decision 1).
- **Non-goals:** logging in to Instagram, scraping, automation, unfollowing
  for the user, accounts and server-side history (`README.md`).
- **Metrics that matter, with targets:** the admin dashboard records page
  views, visitors, analyses, parse errors and Web Vitals.
  Targets (assumed 2026-12-24): analyses per 28 days stay at or above 278, the
  August 2026 figure in `README.md`; under 5% of analyses fail; 75th-percentile
  LCP is under 2.5 s, the "good" limit in `lib/admin_metrics.py`.
- **Money:** free, with no ads and no paid tier (assumed 2026-12-24).
- **License:** none chosen. The code is public to read, with no license to reuse
  it (assumed 2026-12-24).
- **Next platform:** TikTok, then Threads, once there are real exports to build
  fixtures from (assumed 2026-12-24, from `STATE.md` "Next" and
  `docs/plans/2026-12-09-growth-plan.md`).
