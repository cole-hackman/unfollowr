"""Server latency for the admin dashboard, read from Application Insights.

Uses the app's system-assigned managed identity, which holds Monitoring
Reader on the unfollowr-insights component only. The query is scoped to that
resource, so it sees Unfollowr's telemetry and nothing else in the shared
Log Analytics workspace. Results are cached for five minutes per range.
"""

import logging
import os
import threading
import time
from datetime import timedelta
from typing import Any, Dict, List

_CACHE: Dict[str, Any] = {}
_LOCK = threading.Lock()
_TTL_SECONDS = 300

# "all" is capped at the workspace retention (30 days on tracktoolkit-logs).
_RANGES = {"24h": timedelta(hours=24), "7d": timedelta(days=7), "28d": timedelta(days=28), "all": timedelta(days=30)}

# Always On pings and scanner probes are excluded: they are not user traffic.
_REQUESTS_QUERY = """
requests
| where name !in ("GET /", "OPTIONS /")
| where resultCode != "404"
| summarize count_ = count(),
            failed = countif(success == false),
            p50 = percentile(duration, 50),
            p95 = percentile(duration, 95)
            by name
| order by count_ desc
| take 8
"""

_DB_QUERY = """
dependencies
| summarize count_ = count(),
            failed = countif(success == false),
            p50 = percentile(duration, 50),
            p95 = percentile(duration, 95)
            by type
| order by count_ desc
| take 4
"""

_TREND_QUERY = """
requests
| where name == "POST /api/analytics/event"
| summarize p50 = percentile(duration, 50), p95 = percentile(duration, 95) by bin(timestamp, {bin})
| order by timestamp asc
"""


def _resource_id() -> str:
    return os.environ.get("APPINSIGHTS_RESOURCE_ID", "").strip()


def _client():
    from azure.identity import ManagedIdentityCredential
    from azure.monitor.query import LogsQueryClient

    return LogsQueryClient(ManagedIdentityCredential())


def _table(response) -> List[Dict[str, Any]]:
    tables = getattr(response, "tables", None) or []
    if not tables:
        return []
    table = tables[0]
    columns = [getattr(col, "name", col) for col in table.columns]
    return [dict(zip(columns, row)) for row in table.rows]


def _stat_rows(rows: List[Dict[str, Any]], key: str) -> List[Dict[str, Any]]:
    result = []
    for row in rows:
        count = int(row.get("count_") or 0)
        failed = int(row.get("failed") or 0)
        result.append(
            {
                "name": row.get(key) or "unknown",
                "count": count,
                "failure_pct": round(failed * 100 / count, 2) if count else 0,
                "p50_ms": round(float(row.get("p50") or 0)),
                "p95_ms": round(float(row.get("p95") or 0)),
            }
        )
    return result


def _query(range_value: str) -> Dict[str, Any]:
    resource_id = _resource_id()
    span = _RANGES.get(range_value, _RANGES["7d"])
    client = _client()

    requests = _table(client.query_resource(resource_id, _REQUESTS_QUERY, timespan=span))
    dependencies = _table(client.query_resource(resource_id, _DB_QUERY, timespan=span))
    trend_bin = "1h" if range_value == "24h" else "1d"
    trend = _table(client.query_resource(resource_id, _TREND_QUERY.format(bin=trend_bin), timespan=span))

    return {
        "available": True,
        "endpoints": _stat_rows(requests, "name"),
        "dependencies": _stat_rows(dependencies, "type"),
        "event_latency_trend": [
            {
                "date": row["timestamp"].isoformat() if hasattr(row.get("timestamp"), "isoformat") else str(row.get("timestamp")),
                "p50_ms": round(float(row.get("p50") or 0)),
                "p95_ms": round(float(row.get("p95") or 0)),
            }
            for row in trend
        ],
    }


def get_latency(range_value: str) -> Dict[str, Any]:
    if not _resource_id():
        return {"available": False, "reason": "APPINSIGHTS_RESOURCE_ID is not set"}

    key = range_value if range_value in _RANGES else "7d"
    with _LOCK:
        cached = _CACHE.get(key)
        if cached and time.time() - cached[0] < _TTL_SECONDS:
            return cached[1]

    try:
        data = _query(key)
    except Exception as exc:  # telemetry is optional; never break the dashboard
        logging.error("App Insights latency query failed: %s", exc)
        return {"available": False, "reason": "query failed"}

    with _LOCK:
        _CACHE[key] = (time.time(), data)
    return data
