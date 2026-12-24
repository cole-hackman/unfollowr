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


def _preflight_path(path):
    return client.options(
        path,
        headers={"Origin": "https://www.unfollowr.app", "Access-Control-Request-Method": "GET"},
    )


def test_admin_latency_with_secret_degrades_without_insights():
    r = client.get("/api/admin/latency", headers={"Authorization": "Bearer test-secret"})
    assert r.status_code == 200
    assert r.get_json()["available"] is False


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
