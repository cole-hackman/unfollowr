"""Checks on the production entrypoint. Run: python -m pytest tests (or python tests/test_wsgi.py)."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.pop("APPLICATIONINSIGHTS_CONNECTION_STRING", None)

import wsgi  # noqa: E402

client = wsgi.app.test_client()


def _preflight(origin):
    return client.options(
        "/api/analytics/event",
        headers={"Origin": origin, "Access-Control-Request-Method": "POST"},
    )


def test_root_returns_200_for_always_on():
    r = client.get("/")
    assert r.status_code == 200


def test_own_origins_allowed():
    for origin in ("https://www.unfollowr.app", "https://unfollowr.app"):
        assert _preflight(origin).headers.get("Access-Control-Allow-Origin") == origin


def test_foreign_origins_not_reflected():
    for origin in ("https://unfollowr.com", "https://www.unfollowr.com", "https://evil.example"):
        assert "Access-Control-Allow-Origin" not in _preflight(origin).headers


def test_legacy_routes_not_served():
    for path in ("/compare", "/faq", "/api/ai/chat"):
        assert client.get(path).status_code == 404


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
