#!/bin/bash
# Every pre-PR check. Runs locally and on Ubuntu from a fresh clone.
# Needs Node 22 and Python 3.12, the versions the deploy workflows use.
cd "$(dirname "$0")/.." || exit 1
fail=()
export NEXT_TELEMETRY_DISABLED=1

echo "== state file length"
[ "$(wc -l < STATE.md)" -le 60 ] || fail+=("STATE.md is over 60 lines")

# Install frontend dependencies only when missing or older than the lockfile.
if [ ! -f next/node_modules/.package-lock.json ] ||
  [ next/package-lock.json -nt next/node_modules/.package-lock.json ]; then
  echo "== npm ci"
  (cd next && npm ci --no-audit --no-fund) || fail+=("npm ci")
fi

echo "== frontend tests (vitest)"
(cd next && npm test) || fail+=("frontend tests")

echo "== frontend build"
(
  cd next || exit 1
  NEXT_PUBLIC_API_URL=https://api.unfollowr.app npm run build &&
    test -f out/index.html &&
    test -f out/staticwebapp.config.json &&
    grep -rq "https://api.unfollowr.app" out/_next/static/chunks/ &&
    ! grep -rq "onrender.com" out/
) || fail+=("frontend build")

echo "== backend dependencies"
py="$(command -v python3.12 || command -v python3)"
(
  if ! cmp -s requirements.txt .venv-check/requirements.stamp; then
    rm -rf .venv-check
    "$py" -m venv .venv-check &&
      .venv-check/bin/pip install -q -r requirements.txt &&
      cp requirements.txt .venv-check/requirements.stamp
  fi
) || fail+=("pip install")

echo "== backend tests"
.venv-check/bin/python tests/test_wsgi.py || fail+=("backend tests")

# Same package and import check as backend.yml, so a module missing from the
# deploy package fails here first.
echo "== backend package import"
(
  pkg="$(mktemp -d)" || exit 1
  trap 'rm -rf "$pkg"' EXIT
  cp -r wsgi.py analytics_api.py lib requirements.txt "$pkg/" &&
    venv="$PWD/.venv-check" &&
    cd "$pkg" &&
    "$venv/bin/python" -c "import wsgi; assert '/api/analytics/event' in {r.rule for r in wsgi.app.url_map.iter_rules()}"
) || fail+=("backend package import")

if [ "${#fail[@]}" -gt 0 ]; then
  echo "FAILED:"
  printf '  - %s\n' "${fail[@]}"
  exit 1
fi
echo "check.sh: all checks passed"
