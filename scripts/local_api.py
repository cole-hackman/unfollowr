"""Run the production API (wsgi.py) against a throwaway local Postgres.

Usage, from the repo root, after scripts/check.sh has built .venv-check:

    .venv-check/bin/python scripts/local_api.py

For local verification only. It never reads DATABASE_URL or .env: it creates an
empty database in a temporary folder, reachable only over a Unix socket, and
deletes it on exit (Ctrl-C or SIGTERM). Needs the Postgres server binaries;
set PG_BIN to their folder if `postgres` is not on PATH.

PORT is the API (default 4321), WEB_PORT the frontend allowed by CORS (4320).
"""

import os
import shutil
import signal
import subprocess
import sys
import tempfile

PORT = int(os.environ.get("PORT", "4321"))
WEB_PORT = int(os.environ.get("WEB_PORT", "4320"))
ADMIN_SECRET = "local-verify-only"

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def pg_bin():
    folder = os.environ.get("PG_BIN")
    if not folder:
        server = shutil.which("postgres")
        folder = os.path.dirname(os.path.realpath(server)) if server else ""
    if not os.path.isfile(os.path.join(folder, "initdb")):
        sys.exit("local_api: Postgres server binaries not found; set PG_BIN")
    return folder


def main():
    binaries = pg_bin()
    tmp = tempfile.mkdtemp(prefix="unf-pg-")
    data = os.path.join(tmp, "data")
    pg_ctl = os.path.join(binaries, "pg_ctl")

    # Drop anything that could point the app at a real service.
    for name in list(os.environ):
        if name.startswith(("PG", "APPINSIGHTS_", "APPLICATIONINSIGHTS_")):
            del os.environ[name]

    # Without a locale, Postgres on macOS refuses to start.
    os.environ["LC_ALL"] = "C"

    for number in (signal.SIGTERM, signal.SIGINT):
        signal.signal(number, lambda *_: sys.exit(0))
    try:
        subprocess.run(
            [os.path.join(binaries, "initdb"), "-D", data, "-U", "postgres", "-A", "trust", "--no-sync"],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        log = os.path.join(tmp, "postgres.log")
        started = subprocess.run(
            [pg_ctl, "-D", data, "-l", log, "-w",
             "-o", f"-c listen_addresses='' -k {tmp}", "start"],
            stdout=subprocess.DEVNULL,
        )
        if started.returncode:
            with open(log) as handle:
                sys.exit("local_api: Postgres did not start:\n" + handle.read())

        os.environ["DATABASE_URL"] = f"host={tmp} user=postgres dbname=postgres"
        os.environ["ADMIN_SECRET"] = ADMIN_SECRET
        os.environ["FLASK_ENV"] = "development"  # session cookie over plain http

        sys.path.insert(0, ROOT)
        import analytics_api
        import wsgi

        analytics_api.ALLOWED_ORIGINS.add(f"http://localhost:{WEB_PORT}")

        print(f"local_api: database in {tmp}", flush=True)
        print(f"local_api: psql -h {tmp} -U postgres postgres", flush=True)
        print(f"local_api: admin secret is {ADMIN_SECRET}", flush=True)
        wsgi.app.run(host="127.0.0.1", port=PORT)
    finally:
        if os.path.exists(os.path.join(data, "postmaster.pid")):
            subprocess.run([pg_ctl, "-D", data, "-m", "immediate", "-w", "stop"], stdout=subprocess.DEVNULL)
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
