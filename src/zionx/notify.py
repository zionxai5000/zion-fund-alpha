"""Expo push. No token, no network call."""

from __future__ import annotations

import json
import urllib.request

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"


def build_message(token: str, title: str, body: str) -> dict:
    return {"to": token, "title": title, "body": body, "sound": "default"}


def send_push(token: str | None, title: str, body: str, transport=None) -> dict:
    if not token:
        return {"sent": False, "reason": "no token"}
    payload = json.dumps(build_message(token, title, body)).encode()
    request = urllib.request.Request(
        EXPO_PUSH_URL,
        data=payload,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    opener = transport or urllib.request.urlopen
    with opener(request, timeout=20) as response:
        raw = response.read().decode()
    return {"sent": True, "response": raw}
