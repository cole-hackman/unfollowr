"""Admin-only metrics: page speed, analysis timing/errors, devices, regions.

Everything here reads analytics_events. Metadata is sanitised on the way in
(sanitize_event_metadata) so the numeric casts in these queries are safe.
"""

import re
from collections import Counter
from typing import Any, Dict, Iterable, List, Optional

from psycopg2.extras import RealDictCursor

from lib.postgres_analytics import ensure_schema, get_connection, parse_range


# Web Vitals: name -> (good_max, poor_min, max_accepted). Google's thresholds.
VITALS = {
    "lcp": (2500, 4000, 120_000),
    "inp": (200, 500, 60_000),
    "cls": (0.1, 0.25, 50),
    "fcp": (1800, 3000, 120_000),
    "ttfb": (800, 1800, 120_000),
}

_SHORT = 64
_PATH = 200


def _num(value: Any, max_value: float) -> Optional[float]:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    if value != value or value < 0 or value > max_value:  # NaN or out of range
        return None
    return round(float(value), 4)


def _text(value: Any, limit: int) -> Optional[str]:
    if not isinstance(value, str):
        return None
    value = value.strip()
    return value[:limit] or None


def _int(value: Any, max_value: int) -> Optional[int]:
    number = _num(value, max_value)
    return int(number) if number is not None else None


def sanitize_event_metadata(event_type: str, metadata: Dict[str, Any]) -> Dict[str, Any]:
    """Keep only known keys with bounded values for the new event fields."""
    clean = dict(metadata)

    if event_type == "web_vitals":
        clean = {"path": _text(metadata.get("path"), _PATH) or "/"}
        for name, (_, _, max_value) in VITALS.items():
            value = _num(metadata.get(name), max_value)
            if value is not None:
                clean[name] = value
        return clean

    if event_type == "analysis_error":
        return {
            "stage": _text(metadata.get("stage"), _SHORT) or "unknown",
            "reason": _text(metadata.get("reason"), _SHORT) or "unknown",
            "file_count": _int(metadata.get("file_count"), 1000),
            "total_bytes": _int(metadata.get("total_bytes"), 2_000_000_000),
        }

    if event_type == "page_view":
        for key in ("tz", "lang"):
            if key in clean:
                clean[key] = _text(clean.get(key), _SHORT)

    if event_type == "analysis_run":
        for key, limit in (("parse_ms", 3_600_000), ("total_bytes", 2_000_000_000), ("file_count", 1000)):
            if key in clean:
                clean[key] = _int(clean.get(key), limit)

    return clean


# ---------------------------------------------------------------- devices


_BOT = re.compile(r"bot|crawl|spider|slurp|headless|lighthouse|preview", re.I)


def parse_user_agent(ua: str) -> Dict[str, str]:
    ua = ua or ""
    if not ua:
        return {"device": "Unknown", "browser": "Unknown", "os": "Unknown"}
    if _BOT.search(ua):
        return {"device": "Bot", "browser": "Bot", "os": "Bot"}

    if "iPad" in ua or ("Android" in ua and "Mobile" not in ua):
        device = "Tablet"
    elif "Mobi" in ua or "iPhone" in ua or "Android" in ua:
        device = "Mobile"
    else:
        device = "Desktop"

    if "Edg/" in ua or "EdgA/" in ua or "EdgiOS/" in ua:
        browser = "Edge"
    elif "OPR/" in ua or "Opera" in ua:
        browser = "Opera"
    elif "SamsungBrowser/" in ua:
        browser = "Samsung Internet"
    elif "Instagram" in ua:
        browser = "Instagram in-app"
    elif "FBAN" in ua or "FBAV" in ua:
        browser = "Facebook in-app"
    elif "Firefox/" in ua or "FxiOS/" in ua:
        browser = "Firefox"
    elif "CriOS/" in ua or "Chrome/" in ua:
        browser = "Chrome"
    elif "Safari/" in ua:
        browser = "Safari"
    else:
        browser = "Other"

    if "iPhone" in ua or "iPad" in ua or "iPod" in ua:
        os_name = "iOS"
    elif "Android" in ua:
        os_name = "Android"
    elif "Windows" in ua:
        os_name = "Windows"
    elif "CrOS" in ua:
        os_name = "ChromeOS"
    elif "Mac OS X" in ua or "Macintosh" in ua:
        os_name = "macOS"
    elif "Linux" in ua:
        os_name = "Linux"
    else:
        os_name = "Other"

    return {"device": device, "browser": browser, "os": os_name}


def _share(counter: Counter, top: int = 6) -> List[Dict[str, Any]]:
    total = sum(counter.values())
    if not total:
        return []
    items = counter.most_common()
    head, tail = items[:top], items[top:]
    result = [{"label": label, "count": count, "value": round(count * 100 / total, 1)} for label, count in head]
    other = sum(count for _, count in tail)
    if other:
        result.append({"label": "Other", "count": other, "value": round(other * 100 / total, 1)})
    return result


def _region_label(tz: str) -> str:
    # "America/Los_Angeles" -> "Los Angeles"; "UTC" stays "UTC"
    return tz.split("/")[-1].replace("_", " ") or tz


def audience_breakdown(page_view_metadata: Iterable[Dict[str, Any]]) -> Dict[str, Any]:
    devices, browsers, systems, regions, languages = Counter(), Counter(), Counter(), Counter(), Counter()
    for metadata in page_view_metadata:
        parsed = parse_user_agent(str(metadata.get("user_agent") or ""))
        devices[parsed["device"]] += 1
        browsers[parsed["browser"]] += 1
        systems[parsed["os"]] += 1
        tz = metadata.get("tz")
        if isinstance(tz, str) and tz:
            regions[_region_label(tz)] += 1
        lang = metadata.get("lang")
        if isinstance(lang, str) and lang:
            languages[lang.split("-")[0].lower()] += 1
    return {
        "devices": _share(devices),
        "browsers": _share(browsers),
        "operating_systems": _share(systems),
        "regions": _share(regions, top=8),
        "languages": _share(languages),
        "region_coverage": sum(regions.values()),
    }


# ---------------------------------------------------------------- performance


def _rows(sql: str, params: tuple) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params)
            return list(cur.fetchall())


def _vital_summary(start, end) -> Dict[str, Any]:
    summary: Dict[str, Any] = {}
    for name, (good, poor, _) in VITALS.items():
        rows = _rows(
            f"""
            SELECT
              COUNT(*) AS n,
              percentile_cont(0.5)  WITHIN GROUP (ORDER BY (metadata->>'{name}')::float) AS p50,
              percentile_cont(0.75) WITHIN GROUP (ORDER BY (metadata->>'{name}')::float) AS p75,
              percentile_cont(0.95) WITHIN GROUP (ORDER BY (metadata->>'{name}')::float) AS p95,
              COUNT(*) FILTER (WHERE (metadata->>'{name}')::float <= %s) AS good,
              COUNT(*) FILTER (WHERE (metadata->>'{name}')::float > %s) AS poor
            FROM analytics_events
            WHERE event_type = 'web_vitals'
              AND metadata ? '{name}'
              AND created_at >= %s AND created_at < %s
            """,
            (good, poor, start, end),
        )
        row = rows[0] if rows else {}
        n = int(row.get("n") or 0)
        summary[name] = {
            "samples": n,
            "p50": _round(row.get("p50"), name),
            "p75": _round(row.get("p75"), name),
            "p95": _round(row.get("p95"), name),
            "good_pct": round(int(row.get("good") or 0) * 100 / n, 1) if n else None,
            "poor_pct": round(int(row.get("poor") or 0) * 100 / n, 1) if n else None,
            "good_max": good,
            "poor_min": poor,
        }
    return summary


def _round(value: Any, name: str) -> Optional[float]:
    if value is None:
        return None
    return round(float(value), 3) if name == "cls" else round(float(value))


def _slowest_pages(start, end) -> List[Dict[str, Any]]:
    rows = _rows(
        """
        SELECT metadata->>'path' AS path,
               COUNT(*) AS samples,
               percentile_cont(0.75) WITHIN GROUP (ORDER BY (metadata->>'lcp')::float) AS lcp_p75
        FROM analytics_events
        WHERE event_type = 'web_vitals'
          AND metadata ? 'lcp'
          AND created_at >= %s AND created_at < %s
        GROUP BY 1
        HAVING COUNT(*) >= 3
        ORDER BY lcp_p75 DESC
        LIMIT 6
        """,
        (start, end),
    )
    return [
        {"path": row["path"] or "/", "samples": int(row["samples"]), "lcp_p75": round(float(row["lcp_p75"]))}
        for row in rows
    ]


def _analysis_timing(start, end) -> Dict[str, Any]:
    rows = _rows(
        """
        SELECT
          COUNT(*) AS runs,
          COUNT(*) FILTER (WHERE metadata ? 'parse_ms') AS timed,
          percentile_cont(0.5)  WITHIN GROUP (ORDER BY (metadata->>'parse_ms')::float) AS p50,
          percentile_cont(0.95) WITHIN GROUP (ORDER BY (metadata->>'parse_ms')::float) AS p95,
          AVG((metadata->>'total_bytes')::float) AS avg_bytes,
          MAX((metadata->>'total_bytes')::float) AS max_bytes
        FROM analytics_events
        WHERE event_type = 'analysis_run'
          AND created_at >= %s AND created_at < %s
        """,
        (start, end),
    )
    row = rows[0] if rows else {}
    errors = _rows(
        """
        SELECT metadata->>'stage' AS stage, metadata->>'reason' AS reason, COUNT(*) AS n
        FROM analytics_events
        WHERE event_type = 'analysis_error'
          AND created_at >= %s AND created_at < %s
        GROUP BY 1, 2
        ORDER BY n DESC
        LIMIT 8
        """,
        (start, end),
    )
    runs = int(row.get("runs") or 0)
    error_total = sum(int(item["n"]) for item in errors)
    attempts = runs + error_total
    return {
        "runs": runs,
        "timed_runs": int(row.get("timed") or 0),
        "parse_ms_p50": round(float(row["p50"])) if row.get("p50") is not None else None,
        "parse_ms_p95": round(float(row["p95"])) if row.get("p95") is not None else None,
        "avg_bytes": round(float(row["avg_bytes"])) if row.get("avg_bytes") is not None else None,
        "max_bytes": round(float(row["max_bytes"])) if row.get("max_bytes") is not None else None,
        "errors": error_total,
        "error_rate": round(error_total * 100 / attempts, 1) if attempts else None,
        "error_reasons": [
            {"stage": item["stage"] or "unknown", "reason": item["reason"] or "unknown", "count": int(item["n"])}
            for item in errors
        ],
    }


def get_performance(range_value: str) -> Dict[str, Any]:
    period = parse_range(range_value)
    if not ensure_schema():
        return {"period": period["label"], "vitals": {}, "slowest_pages": [], "analysis": {}}
    start, end = period["current_start"], period["current_end"]
    return {
        "period": period["label"],
        "vitals": _vital_summary(start, end),
        "slowest_pages": _slowest_pages(start, end),
        "analysis": _analysis_timing(start, end),
    }
