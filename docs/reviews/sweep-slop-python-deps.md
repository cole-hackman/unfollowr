# Review prompt: `sweep/slop-python-deps`

Review the diff of `sweep/slop-python-deps` against `main` in this
repository. Read `REVIEW.md` and decision 6 in `docs/decisions.md` first.
Start with a count of findings; cite a file and line and a concrete way each
one fails.

Goal of the change: remove five Python packages that no file imports
(`email-validator`, `flask-sqlalchemy`, `google-generativeai`, `requests` as a
direct dependency, `trafilatura`) and whatever only they pulled in. The
method of decision 6 is kept: `uv lock`, then
`uv export --frozen --no-dev --no-hashes --no-emit-project -o requirements.txt`.

Check each of these yourself:

1. No file imports the five packages, directly or lazily: `wsgi.py`,
   `analytics_api.py`, `lib/`, `tests/`, `scripts/`, and the legacy `app.py`,
   `main.py`, `admin_analytics.py`, `ai_classifier.py`.
2. `requirements.txt` only loses lines: no remaining pin changed version and
   nothing was added. `uv.lock` matches it.
3. Every package the served app imports at runtime, including the lazy
   imports in `wsgi.py` and `lib/app_insights.py`, is still pinned. The legacy
   app's `beautifulsoup4` and `google-genai` are still pinned.
4. In a fresh virtualenv built from the new `requirements.txt`,
   `python tests/test_wsgi.py` passes and the package import check at the end
   of `scripts/check.sh` succeeds.

Report anything in the diff that the goal did not call for.
