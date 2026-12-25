# Review prompt: `sweep/perf-first-load`

Review the diff of `sweep/perf-first-load` against `main` in this repository.
Read `REVIEW.md` first and follow it: start with a count of findings, cite a
file and line and a concrete way each one fails, at most 3 nits.

Goal of the change: make the home, results and blog pages load less, with no
change in what the pages do or how they look. Any difference in behavior,
layout, wording or stored data that a visitor could notice is a finding.

Check each of these yourself, do not take them from this file:

1. `next/components/ui/Button.tsx`, `results/UserCard.tsx`, `UploadCard.tsx`:
   framer-motion is replaced by CSS. Compare each effect with the old one:
   press scale on every `Button` (including disabled ones), the 2px hover lift
   on result cards (hover devices only), and the upload progress bar (fade in,
   grow from zero, ease to each new width). Check the `Button` prop type still
   accepts everything its callers pass.
2. `next/app/globals.css`: the `@import` of DM Sans is gone. Confirm
   `next/app/layout.tsx` still requests every weight the site uses and that
   nothing outside the admin dashboard uses weight 300.
3. `UploadCard.tsx`: rows saved to `sessionStorage` no longer carry
   `customTags` and `unfollowed`. Confirm `next/app/results/page.tsx` and
   everything else that reads `unfollowr-items`, `unfollowr-items-reverse` and
   `unfollowr-items-mutuals` uses only `username` and `followedAt`, and that
   the saved snapshot, keep list and marks in `localStorage` are untouched.
4. `next/components/BlogImage.tsx` and both posts: the `width` and `height`
   match the files in `next/public/blog/`, each WebP named in `srcSet` exists,
   `sizes` matches the article column, only the first image of a post loads
   eagerly, and the page looks the same once images have loaded.
5. Nothing in the diff touches CORS, CSP, analytics collection, workflows or
   `next/public/staticwebapp.config.json`.

Measurement to repeat: on `main` and on this branch run
`cd next && NEXT_PUBLIC_API_URL=https://api.unfollowr.app npm run build` and
compare "First Load JS" for `/` and `/results`; never serve that `out/`
folder. Report anything in the diff that the goal did not call for.
