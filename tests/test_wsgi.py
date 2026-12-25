"""Checks on the production entrypoint. Run: python -m pytest tests (or python tests/test_wsgi.py)."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.pop("APPLICATIONINSIGHTS_CONNECTION_STRING", None)
os.environ.pop("APPINSIGHTS_RESOURCE_ID", None)
os.environ["ADMIN_SECRET"] = "test-secret"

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


def _limiter_status(headers, remote="10.0.0.1", on_app_service=True):
    """Spend one address's allowance, then return the status for `headers`."""
    from flask import Flask

    from lib.rate_limiter import rate_limit, rate_limiter

    app = Flask("limiter-check")

    @app.get("/")
    @rate_limit(max_requests=2, window_seconds=60)
    def limited():
        return "ok"

    if on_app_service:
        os.environ["WEBSITE_SITE_NAME"] = "check"
    rate_limiter.requests.clear()
    try:
        first = {"Client-Ip": "203.0.113.7:50000"} if on_app_service else {}
        for _ in range(2):
            app.test_client().get("/", headers=first, environ_base={"REMOTE_ADDR": "10.0.0.1"})
        return app.test_client().get("/", headers=headers, environ_base={"REMOTE_ADDR": remote}).status_code
    finally:
        os.environ.pop("WEBSITE_SITE_NAME", None)
        rate_limiter.requests.clear()


def test_forwarding_headers_do_not_create_a_new_rate_limit_bucket():
    # Same visitor on App Service: a new port or extra headers change nothing.
    for extra in ({"X-Forwarded-For": "198.51.100.1"}, {"X-Real-IP": "198.51.100.1"}, {"X-Client-IP": "198.51.100.1"}):
        assert _limiter_status({"Client-Ip": "203.0.113.7:50001", **extra}) == 429, extra
        assert _limiter_status(extra, on_app_service=False) == 429, extra
    # Off App Service nothing overwrites Client-Ip, so it is ignored too.
    assert _limiter_status({"Client-Ip": "198.51.100.1:1"}, on_app_service=False) == 429
    # Different visitors keep separate allowances.
    assert _limiter_status({"Client-Ip": "203.0.113.8:50000"}) == 200
    assert _limiter_status({}, remote="10.0.0.2", on_app_service=False) == 200


def test_client_address_parsing():
    from werkzeug.test import EnvironBuilder

    from lib.client_address import client_address, rate_limit_key

    def read(function, header):
        environ = EnvironBuilder(headers={"Client-Ip": header}, environ_base={"REMOTE_ADDR": "10.0.0.1"}).get_environ()
        return function(environ)

    os.environ["WEBSITE_SITE_NAME"] = "check"
    try:
        assert read(client_address, "203.0.113.7:50000") == "203.0.113.7"
        assert read(client_address, "203.0.113.7") == "203.0.113.7"
        assert read(client_address, "[2001:db8::1]:443") == "2001:db8::1"
        assert read(client_address, "2001:db8::1") == "2001:db8::1"
        # Anything else falls back to the socket address.
        for bad in ("", "nonsense", "203.0.113.7, 198.51.100.1", "[2001:db8::1"):
            assert read(client_address, bad) == "10.0.0.1", bad
        # One IPv6 network is one visitor.
        assert read(rate_limit_key, "[2001:db8::1]:1") == read(rate_limit_key, "[2001:db8::ffff]:1")
        assert read(rate_limit_key, "203.0.113.7:1") == "203.0.113.7"
    finally:
        os.environ.pop("WEBSITE_SITE_NAME", None)


ADMIN_PATHS = (
    "/api/admin/kpis",
    "/api/admin/trends",
    "/api/admin/breakdowns",
    "/api/admin/recent",
    "/api/admin/performance",
    "/api/admin/latency",
)


def test_admin_api_is_indistinguishable_from_missing_path():
    missing = client.get("/api/definitely-missing")
    assert missing.status_code == 404
    for path in ADMIN_PATHS:
        for headers in ({}, {"Authorization": "Bearer wrong"}, {"Authorization": "test-secret"}):
            r = client.get(path, headers=headers)
            assert r.status_code == 404, (path, headers, r.status_code)
            assert r.data == missing.data, path


def test_preflight_is_identical_for_every_path():
    reference = _preflight_path("/api/definitely-missing")
    for path in ADMIN_PATHS + ("/api/analytics/event",):
        r = _preflight_path(path)
        assert r.status_code == reference.status_code == 204
        assert sorted(r.headers.keys()) == sorted(reference.headers.keys()), path


def test_ip_hash_needs_the_server_secret():
    import hashlib
    from types import SimpleNamespace

    from lib.postgres_analytics import hash_ip

    request = SimpleNamespace(environ={"REMOTE_ADDR": "203.0.113.7"}, headers={}, remote_addr="203.0.113.7")
    plain = hashlib.sha256(b"203.0.113.7").hexdigest()
    try:
        # Without a secret nothing is stored.
        for unset in ("", "   "):
            os.environ["IP_HASH_SALT"] = unset
            assert hash_ip(request) is None
        os.environ["IP_HASH_SALT"] = "one"
        first = hash_ip(request)
        assert len(first) == 64 and first != plain and first == hash_ip(request)
        os.environ["IP_HASH_SALT"] = "two"
        assert hash_ip(request) != first
    finally:
        os.environ.pop("IP_HASH_SALT", None)
    assert hash_ip(request) is None


def _preflight_path(path):
    return client.options(
        path,
        headers={"Origin": "https://www.unfollowr.app", "Access-Control-Request-Method": "GET"},
    )


def test_admin_latency_with_secret_degrades_without_insights():
    r = client.get("/api/admin/latency", headers={"Authorization": "Bearer test-secret"})
    assert r.status_code == 200
    assert r.get_json()["available"] is False


class _CountingBody:
    """A request body that records how much of it was read."""

    def __init__(self, size):
        self.left, self.read_bytes = size, 0

    def read(self, size=-1):
        size = self.left if size is None or size < 0 else min(size, self.left)
        self.left -= size
        self.read_bytes += size
        return b" " * size

    readline = read


def _post_event(body, **environ):
    return client.post(
        "/api/analytics/event",
        content_type="application/json",
        headers={"Origin": "https://www.unfollowr.app"},
        environ_overrides={"wsgi.input": body, **environ},
    )


def test_oversized_body_is_refused_before_it_is_read():
    body = _CountingBody(5_000_000)
    r = _post_event(body, CONTENT_LENGTH="5000000")
    assert r.status_code == 413
    assert body.read_bytes == 0
    assert r.headers["Access-Control-Allow-Origin"] == "https://www.unfollowr.app"


def test_body_without_a_length_stops_at_the_cap():
    # Chunked upload: gunicorn sets wsgi.input_terminated and no length.
    body = _CountingBody(5_000_000)
    r = _post_event(body, CONTENT_LENGTH="", **{"wsgi.input_terminated": True})
    assert r.status_code == 400
    assert body.read_bytes <= wsgi.app.config["MAX_CONTENT_LENGTH"]


def test_oversized_body_is_refused_the_same_way_on_every_path():
    answers = {
        (r.status_code, r.data)
        for r in (client.post(path, data=b"x" * 20_000) for path in ADMIN_PATHS + ("/", "/api/definitely-missing"))
    }
    assert len(answers) == 1 and answers.pop()[0] == 413


def test_all_time_range_is_accepted():
    from lib.postgres_analytics import parse_range

    period = parse_range("all")
    assert period["label"] == "all time"
    assert period["bucket"] == "week"
    # No previous period to compare against.
    assert period["previous_start"] == period["previous_end"]
    r = client.get("/api/admin/latency?range=all", headers={"Authorization": "Bearer test-secret"})
    assert r.status_code == 200


def test_event_metadata_is_sanitized():
    from lib.admin_metrics import sanitize_event_metadata

    vitals = sanitize_event_metadata(
        "web_vitals",
        {"path": "/x", "lcp": 1234.5, "cls": "0.1", "inp": -5, "ttfb": float("nan"), "evil": "<script>"},
    )
    assert vitals == {"path": "/x", "lcp": 1234.5}

    err = sanitize_event_metadata("analysis_error", {"stage": "parse", "reason": "x" * 500, "file_count": 2})
    assert err["stage"] == "parse" and len(err["reason"]) == 64 and err["file_count"] == 2

    run = sanitize_event_metadata("analysis_run", {"parse_ms": "fast", "total_bytes": 5000, "export_format": "JSON"})
    assert run == {"parse_ms": None, "total_bytes": 5000, "export_format": "JSON"}


def _stored_event(event_type, metadata, user_agent=""):
    """Post an event and return (response, the metadata that would be stored)."""
    import analytics_api

    stored = []

    def fake_insert(request, event_type, metadata):
        stored.append(metadata)
        return True, "new-session", True

    original, analytics_api.insert_event = analytics_api.insert_event, fake_insert
    try:
        r = client.post(
            "/api/analytics/event",
            json={"event_type": event_type, "metadata": metadata},
            headers={"User-Agent": user_agent},
        )
    finally:
        analytics_api.insert_event = original
    assert r.status_code == 200
    return r, stored[0]


def test_events_keep_only_known_keys():
    junk = {"username": "someone", "nested": {"a": [1]}, "user_agent": "sent by the client"}
    _, page = _stored_event("page_view", {"path": "/x", "tz": "UTC", "lang": "en", **junk})
    assert page == {"path": "/x", "tz": "UTC", "lang": "en", "device": "Unknown", "browser": "Unknown", "os": "Unknown"}

    run = {
        "parse_ms": 120, "total_bytes": 5000, "file_count": 2, "accounts_count": 41, "non_followers": 30,
        "fans": 12, "mutuals": 11, "export_format": "HTML", "input": "zip", "ai_used": False,
    }
    assert _stored_event("analysis_run", {**run, **junk})[1] == run
    assert _stored_event("ai_classification", junk)[1] == {}


def test_event_values_are_bounded():
    _, page = _stored_event("page_view", {"path": "/" + "x" * 900, "tz": "z" * 900, "lang": ["en"]})
    assert len(page["path"]) == 200 and len(page["tz"]) == 64 and "lang" not in page
    _, run = _stored_event(
        "analysis_run", {"accounts_count": "many", "fans": 10**12, "export_format": "x" * 900, "ai_used": "yes"}
    )
    assert run["accounts_count"] is None and run["fans"] is None
    assert len(run["export_format"]) == 64 and "ai_used" not in run


def test_page_view_stores_families_not_the_raw_strings():
    from lib.admin_metrics import audience_breakdown

    ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36"
    _, page = _stored_event("page_view", {"path": "/", "referrer": "https://user:pw@search.example:8443/q?term=private"}, ua)
    assert page == {
        "path": "/", "referrer": "https://search.example", "device": "Desktop", "browser": "Chrome", "os": "macOS",
    }
    for bad in ("not a url", "https://[bad", "javascript:alert(1)"):
        assert "referrer" not in _stored_event("page_view", {"path": "/", "referrer": bad})[1], bad
    # The dashboard counts new rows and older rows with a full user agent alike.
    assert audience_breakdown([page, {"user_agent": ua}])["browsers"] == [{"label": "Chrome", "count": 2, "value": 100.0}]


def test_session_cookie_lasts_30_days():
    r, _ = _stored_event("page_view", {"path": "/"})
    assert "Max-Age=2592000" in r.headers["Set-Cookie"]


def test_user_agent_parsing():
    from lib.admin_metrics import parse_user_agent

    iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
    android = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Mobile Safari/537.36"
    mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36"
    assert parse_user_agent(iphone) == {"device": "Mobile", "browser": "Safari", "os": "iOS"}
    assert parse_user_agent(android) == {"device": "Mobile", "browser": "Chrome", "os": "Android"}
    assert parse_user_agent(mac) == {"device": "Desktop", "browser": "Chrome", "os": "macOS"}
    assert parse_user_agent("Googlebot/2.1")["device"] == "Bot"


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
