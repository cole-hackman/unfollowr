# Review prompt: `sweep/seo-metadata`

Review the diff of `sweep/seo-metadata` against `main` in this repository.
Read `REVIEW.md` first and follow it: start with a count of findings, cite a
file and line and a concrete way each one fails, at most 3 nits.

Goal of the change: every indexable page passes a technical SEO check, with
no change to what a visitor sees on any page. Intended changes:

- structured data is a plain `<script type="application/ld+json">` in the
  exported HTML instead of being added by JavaScript
- WebApplication stays site-wide; WebPage and FAQPage move to the home page;
  the HowTo block is removed
- the home FAQ has one source (`next/lib/faq.ts`) for the visible list and
  the FAQPage data
- each page has its own share title, description and URL (`next/lib/pageMeta.ts`);
  posts use the article type and their top image
- `/results` is `noindex, follow`
- BlogPosting has an absolute image URL, an Organization author and a publisher
- home, guides and posts are wrapped in `<main>`; the home feature cards use
  `h3` instead of `h4` with the same classes
- `/favicon.ico` exists
- post titles drop the " | Unfollowr" suffix

Check each of these yourself:

1. Build (`cd next && NEXT_PUBLIC_API_URL=https://api.unfollowr.app npm run build`,
   never serve `out/`) and read the exported HTML of all 10 sitemap pages plus
   `results.html` and `admin.html`: one canonical each (none on results),
   `og:url` equal to the page's own URL, valid JSON in every ld+json tag, the
   right robots tag, exactly one `<main>` and one `<h1>` per page.
2. Visible text and layout are unchanged on every page: compare the rendered
   body text of each exported page with `main`.
3. `next/lib/publicClaims.test.ts` still fails if the FAQ shown on the page
   and the FAQ in the structured data could differ, and still scans every
   file that holds public copy.
4. Nothing in the diff touches CSP, CORS, analytics collection, workflows or
   `next/public/staticwebapp.config.json`, and no page wording changed.

Report anything in the diff that the goal did not call for.
