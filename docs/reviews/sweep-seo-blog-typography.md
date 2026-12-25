# Review prompt: `sweep/seo-blog-typography`

Review the diff of `sweep/seo-blog-typography` against `main` in this
repository. Read `REVIEW.md` and `docs/DESIGN.md` first. Start with a count
of findings; cite a file and line and a concrete way each one fails.

Goal of the change: both blog posts are written with Tailwind typography
classes (`prose`, `prose-h2:…`, `not-prose`), but the plugin was never
installed, so headings, paragraph spacing and list numbers do not render.
This installs `@tailwindcss/typography` and enables it. The three guides
carried `prose prose-slate` too but were styled by hand; those two classes
are removed there so the guides keep their current look.

Check each of these yourself:

1. Both posts: headings, paragraphs, lists, block quotes, tables, images and
   the `not-prose` blocks render sensibly at desktop width and 375px, with no
   sideways scroll.
2. The three guides and every other page look exactly as on `main`: no rule
   from the plugin reaches them.
3. `next/package-lock.json` only adds the plugin and what it needs; no other
   package changes version.
4. CSS size before and after from `npm run build` in `next/`.

Report anything in the diff that the goal did not call for.
