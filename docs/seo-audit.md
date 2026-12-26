# SEO audit

Tool: SEOmator 8.1.0 ([seo-skills/seo-audit-skill](https://github.com/seo-skills/seo-audit-skill)),
398 rules, 10 pages, each rendered in Chrome. Repeat it from the repo root:

```bash
seomator audit https://www.unfollowr.app --crawl -m 30 --cwv --format json -o report.json
```

The March 2026 report (`seo-reports/own-unfollowr.txt`: score 94, 7 pages, 55
failures) came from an older version with different rules, so its numbers
cannot be compared with these.

## Result

A failure is one rule failing on one page.

| Measured 2026-12-25 | Score | Failures | Failing rules | Warnings |
|---|--:|--:|--:|--:|
| Live site, before the quality sweep | 94 | 78 | 13 | 357 |
| Live site, after the sweep (what is live now) | 95 | 37 | 7 | 380 |
| `main`, local build | | 37 | 7 | 367 |
| This branch, local build | | 29 | 5 | 231 |

The sweep (`docs/log/sweep-2026-12-25.md`, #40 to #55) landed while this audit
was open and fixed much of the first run. This branch covers what was left.

**The branch has not been measured live**, because it is not deployed. The last
two rows build each version, serve it from one local server with the
production routes and headers, and audit it. They leave out 5 failing and 6 warning
rules that only react to a local http address (TLS, `localhost`, Brotli and
the like), so compare them with each other and not with the live rows.

## Failing rules

| Rule | Before | Live now | Branch | Pages (live now, or before if fixed) | File | Fix | State |
|---|--:|--:|--:|---|---|---|---|
| `security-csp-xss` | 10 | 10 | 10 | all 10 pages | `next/public/staticwebapp.config.json` | `script-src` allows `'unsafe-inline'`. A static Next.js export writes inline scripts, so removing it needs a hash per script on every build | Needs Cole (CSP) |
| `a11y-axe-other` | 10 | 10 | 10 | all 10 pages | `next/app/globals.css` tokens | AAA contrast (7:1), beyond the AA target in `docs/DESIGN.md`. Advisory: not scored | Left |
| `a11y-color-contrast` | 8 | 8 | 0 | `/`, `/blog`, `/blog/…impact`, `/blog/…securely`, `/guides`, `/guides/download…`, `/guides/how-to…`, `/guides/…tools-safe` | `next/components/SEOIntro.tsx`, `UploadCard.tsx`, `next/app/guides/**`, `next/app/blog/**` | White on `#2f6bff` and pale grey text replaced with colors that pass 4.5:1 | Fixed on this branch |
| `content-text-html-ratio` | 8 | 4 | 5 | `/`, `/blog`, `/guides`, `/terms` | Next.js payload in every page | None worth making: the page data React needs is counted as markup. On the branch the download guide also fails (9.5%, limit 10%) because of its new file tree | Left |
| `content-word-count` | 2 | 2 | 2 | `/blog`, `/terms` | `next/app/blog/page.tsx`, `next/app/terms/page.tsx` | More words, which only Cole should write. The threshold is 100 | Needs Cole |
| `mobile-horizontal-scroll` | 2 | 2 | 2 | `/blog/…impact`, `/blog/…securely` | `next/components/BlogImage.tsx` | None: false alarm. The rule reads `width="1280"` and does not see the CSS. Measured in Chrome at 375 px: 0 px of overflow on both posts | Left |
| `content-description-pixel-width` | 1 | 1 | 0 | `/` | `next/lib/pageMeta.ts` (`HOME_DESCRIPTION`) | Shortened from 1128 px to under 920 px | Fixed on this branch |
| `perf-unused-js` | 10 | 0 | 0 | all 10 pages | `next/components/ui/Button.tsx` and others | framer-motion removed; React and Next remain | Fixed by #41, live (now a warning) |
| `schema-present` | 10 | 0 | 0 | all 10 pages | `next/app/layout.tsx`, each `page.tsx` | JSON-LD as a plain `<script>` tag | Fixed by #45, live |
| `social-og-url-canonical` | 9 | 0 | 0 | `/blog`, `/blog/…impact`, `/blog/…securely`, `/guides`, `/guides/download…`, `/guides/how-to…`, `/guides/…tools-safe`, `/privacy`, `/terms` | each `page.tsx`, `next/lib/pageMeta.ts` | Per-page share tags | Fixed by #45, live |
| `a11y-main-landmark` | 6 | 0 | 0 | `/`, `/blog/…impact`, `/blog/…securely`, `/guides/download…`, `/guides/how-to…`, `/guides/…tools-safe` | `next/app/page.tsx`, guides, posts | One `<main>` per page | Fixed by #45, live |
| `perf-response-time` | 1 | 0 | 0 | `/terms` | none | One slow response from the host | Did not recur |
| `geo-content-structure` | 1 | 0 | 0 | `/` | `next/app/page.tsx` | Same `<main>` fix | Fixed by #45, live |

Pages are paths on `https://www.unfollowr.app`. Shortened ones: `/blog/…securely` is `/blog/instagram-data-analysis-track-unfollows-securely`, `/blog/…impact` is `/blog/instagram-celebrity-followers-value-myths-impact`, `/guides/how-to…` is `/guides/how-to-see-who-doesnt-follow-you-instagram`, `/guides/…tools-safe` is `/guides/instagram-unfollower-tools-safe`, `/guides/download…` is `/guides/download-instagram-followers-data`.

## Warnings closed on this branch

| Rule | Live now | Branch | Change |
|---|--:|--:|---|
| `core-description-length` | 8 | 0 | Descriptions of 120 to 160 characters on every page |
| `core-title-length` | 2 | 0 | Longer titles for Privacy and Terms |
| `content-title-pattern` | 3 | 2 | Blog index title ends in "Unfollowr" like the rest; the two posts drop it on purpose (#45) |
| `crawl-sitemap-lastmod` | 10 | 0 | Real last-changed dates in `next/app/sitemap.ts`, from git history |
| `schema-breadcrumb` | 9 | 0 | `breadcrumbSchema()` in `next/lib/pageMeta.ts` |
| `schema-entity-dangling` | 10 | 0 | Organization and WebSite declared once on the home page |
| `schema-entity-id` | 10 | 0 | Same |
| `schema-article` | 2 | 0 | Posts carry a description and the date the text changed |
| `geo-schema-drift` | 6 | 0 | WebApplication data moved from every page to the home page it describes |
| `a11y-skip-link` | 10 | 0 | "Skip to content" link in `next/components/AppChrome.tsx` |
| `a11y-table-caption` | 2 | 0 | Captions on the three post tables |
| `a11y-table-headers` | 2 | 0 | `scope="col"` on their headers |
| `geo-llms-txt` | 10 | 0 | `llms.txt` linked from the page head |
| `perf-lcp-hints` | 10 | 0 | `fetchpriority="high"` on the header logo |
| `perf-asset-cache-policy` | 10 | 2 | `/brand/*` cached for a day; post images still use the default 30 s |
| `security-coop` | 10 | 0 | `Cross-Origin-Opener-Policy: same-origin` |
| `security-permissions-policy` | 10 | 0 | `Permissions-Policy` turns off camera, microphone, location, payment and USB |

Titles, canonicals, `robots.txt` and image alt text have no failing rule. Every
image has an alt text.

## Core Web Vitals

Lab numbers from one run per page, slowest and fastest of the 10 pages.

| Metric | Live, before | Live now | Good |
|---|---|---|---|
| LCP | 0.31 to 2.92 s | 0.52 to 1.73 s | under 2.5 s |
| FCP | 0.31 to 2.92 s | 0.52 to 1.73 s | under 1.8 s |
| TTFB | 0.09 to 0.58 s | 0.23 to 0.86 s | under 0.8 s |
| CLS | 0.000 to 0.006 | 0.000 to 0.006 | under 0.1 |

INP needs a real visitor and was not measured. The branch's own timings were
taken on a heavily loaded machine, so they are not reported. The home page's
First Load JS goes from 103 kB on `main` to 105 kB with the landing
components.

## Needs Cole

**Copy only you can write**
- Guides say "Updated December 2024", but git shows they were first published
  2025-12-23. They need a review and a true date.
- Terms prints the build date as "Last updated", so it changes on every
  deploy. The wording last changed 2025-09-22.
- An About page: who runs Unfollowr (`eeat-about-page`, all pages).
- An intro on `/blog` and a little more on `/terms` to pass 100 words.
- Links between the guides and posts: each post has one link pointing to it.

**Settings and accounts**
- Search Console: resubmit `https://www.unfollowr.app/sitemap.xml` after the
  deploy, and check that the new structured data is picked up. Access to it
  was not available here, so indexing and search traffic were not measured.
- DNS or Azure: `https://unfollowr.app` serves a second copy of the site.
  Canonicals cover it; a redirect to `www` would be cleaner.

**Decisions**
- CSP: whether to add a build step that hashes inline scripts, so
  `'unsafe-inline'` can go.
- Fonts: serving DM Sans from the site would remove a render-blocking request
  to Google, and the privacy policy's Google Fonts sentence would change.
- Social profile links (`social-profiles`): only if the accounts exist.

## Not worth doing

`geo-markdown-*`, `geo-agents-md` and `geo-well-known` ask for files meant for
AI agents; `security-trusted-types` and `security-sri` do not work with Next.js
inline scripts and Google Fonts; `perf-legacy-javascript` and
`perf-render-blocking` point at a polyfill that current browsers skip
(`nomodule`); `links-anchor-text` misses the logo's `aria-label`.
