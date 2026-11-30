"""Optional write-through to Supabase. No credentials, no network call."""

from __future__ import annotations

import json
import os
import urllib.request


def service_config() -> tuple[str, str] | None:
    url = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key:
        return None
    return url, key


def build_upsert(table: str, row: dict) -> urllib.request.Request | None:
    """The phone never calls this. The service role stays on the runner."""
    config = service_config()
    if config is None:
        return None
    url, key = config
    return urllib.request.Request(
        f"{url}/rest/v1/{table}",
        data=json.dumps(row).encode(),
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates",
        },
        method="POST",
    )


def sync_row(table: str, row: dict, transport=None) -> dict:
    request = build_upsert(table, row)
    if request is None:
        return {"sent": False, "reason": "supabase is not configured"}
    opener = transport or urllib.request.urlopen
    with opener(request, timeout=20) as response:
        body = response.read().decode()
    return {"sent": True, "response": body}
