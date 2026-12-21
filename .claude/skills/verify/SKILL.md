---
name: verify
description: Check an Unfollowr change before saying done. Use after any change to next/, wsgi.py, analytics_api.py or lib/.
---

Cloud or local, test data only:
1. `bash scripts/check.sh` and show the last lines of output.
2. For a UI change in `next/`: `cd next && npm run dev`, open the touched page on
   http://localhost:3001 with the sample files
   `next/public/instagram_followers_sample.html` and
   `next/public/instagram_following_sample.html`, and show a screenshot. Also try
   an input that should fail (an empty file, a wrong ZIP).
3. For an API change: `.venv-check/bin/python tests/test_wsgi.py` and show the
   output. Try a request that should be refused (an admin path with no token
   must return 404).

Live check, only after the PR is merged and the deploy workflow finished (needs
unfollowr.app and api.unfollowr.app reachable):
- `curl -sI https://www.unfollowr.app/` and `https://unfollowr.app/` return 200.
- `curl -s -o /dev/null -w '%{http_code}' https://www.unfollowr.app/not-a-real-page`
  returns 404.
- `curl -s -o /dev/null -w '%{http_code}' -X OPTIONS -H 'Origin: https://www.unfollowr.app' -H 'Access-Control-Request-Method: POST' https://api.unfollowr.app/api/analytics/event`
  returns 204.

Report each result as "verified live" or "not checked live".
