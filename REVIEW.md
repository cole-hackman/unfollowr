# Review rules

- In this repo, failure looks like: a wrong "doesn't follow you back" list;
  usernames or file contents leaving the browser; a saved snapshot or keep
  list lost or overwritten by sample data; an upload that ends with no
  message; the admin API becoming discoverable; a broken deploy package.
- Every finding cites a file and line and a concrete way it fails.
- At most 3 nits. Skip `package-lock.json`, `uv.lock`, `requirements.txt`,
  `next/public/`, `docs/brand/`, and the legacy `app.py`, `main.py` and
  `templates/`.
- Flag every instance of a bug class, not only the first.
- Start with a count of findings. If there are none, say so.
- A new top-level Python module must be added to `backend.yml`.
- A parser change needs a fixture in `next/lib/parse/__fixtures__/`.
- This repo is public: describe an unfixed security weakness to Cole, not in a
  PR comment or a file.
- Always escalate to Cole: `.github/workflows/`, `.claude/settings.json`,
  CORS, CSP, admin auth, analytics collection, database schema or data.
