# Review prompt: `sweep/slop-dead-code`

Review the diff of `sweep/slop-dead-code` against `main` in this repository.
Read `REVIEW.md` first and follow it: start with a count of findings, cite a
file and line and a concrete way each one fails, at most 3 nits.

Goal of the change: remove code that nothing reaches, with no change in what
the site or the API does. Nothing else was meant to change, so any difference
in behavior, markup, styling or the deploy package is a finding.

Check each of these yourself, do not take them from this file:

1. Every deleted file under `next/components/`, `next/lib/`, `next/reference/`
   and `docs/` has no remaining importer, dynamic import, config or script
   reference (`git grep` the file name and the exported names).
2. `next/app/results/page.tsx`: the removed ref, effect, `selectVisible`,
   `Stat`, the fragment and the `view` test were unreachable or always true.
   The JSX that was re-indented is otherwise identical (`git diff -w`).
3. `next/app/admin/head.tsx` is gone: confirm the built `out/admin.html` still
   carries `noindex` from the page's own metadata.
4. `lib/postgres_analytics.py`, `lib/input_validator.py` and
   `analytics_api.py`: the removed functions and imports have no caller in
   `wsgi.py`, `analytics_api.py`, `lib/`, `tests/`, `scripts/`, or the legacy
   `app.py`, `main.py`, `admin_analytics.py`, `ai_classifier.py`.
5. `next/public/unfollowr-logo-new.png` was a 45-byte text file: nothing
   links to it.
6. Run `bash scripts/check.sh` and report the last lines.

Report anything in the diff that the goal did not call for.
