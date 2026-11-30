"""Public daily history from Yahoo's chart API. Used by the backtest and by mock signals.

Paper quotes for actual orders still come from Alpaca IEX. This module never
talks to a broker.
"""

from __future__ import annotations

import csv
import json
import time
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from zionx.strategies import Panel

CACHE_DIR = Path("data/cache")
YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}"


def fetch_bars(symbol: str, start: date, end: date, pause: float = 0.25) -> list[dict]:
    period1 = int(datetime(start.year, start.month, start.day, tzinfo=timezone.utc).timestamp())
    period2 = int(datetime(end.year, end.month, end.day, tzinfo=timezone.utc).timestamp()) + 86400
    url = (
        f"{YAHOO_CHART.format(symbol=symbol)}"
        f"?interval=1d&period1={period1}&period2={period2}&events=div%7Csplit"
    )
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=60) as response:
        payload = json.load(response)
    result = payload["chart"]["result"][0]
    timestamps = result.get("timestamp") or []
    quote = result["indicators"]["quote"][0]
    adjusted = result["indicators"].get("adjclose", [{}])[0].get("adjclose")
    closes = quote.get("close") or []
    rows = []
    for index, stamp in enumerate(timestamps):
        close = closes[index] if index < len(closes) else None
        adj = adjusted[index] if adjusted and index < len(adjusted) else None
        if close is None or adj is None:
            continue
        if close <= 0 or adj <= 0:
            continue
        rows.append(
            {
                "date": datetime.fromtimestamp(stamp, tz=timezone.utc).date().isoformat(),
                "close": float(close),
                "adj_close": float(adj),
            }
        )
    if pause:
        time.sleep(pause)
    return rows


def cache_path(symbol: str) -> Path:
    return CACHE_DIR / f"{symbol}.csv"


def write_cache(symbol: str, rows: list[dict]) -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path = cache_path(symbol)
    with path.open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=["date", "close", "adj_close"])
        writer.writeheader()
        writer.writerows(rows)


def read_cache(symbol: str) -> list[dict]:
    path = cache_path(symbol)
    if not path.exists():
        return []
    with path.open(newline="") as handle:
        return list(csv.DictReader(handle))


def load_symbol(symbol: str, start: date, end: date, refresh: bool = False) -> list[dict]:
    cached = [] if refresh else read_cache(symbol)
    if cached:
        first = date.fromisoformat(cached[0]["date"])
        last = date.fromisoformat(cached[-1]["date"])
        if first <= start + timedelta(days=7) and last >= end - timedelta(days=7):
            return [
                {"date": row["date"], "close": float(row["close"]), "adj_close": float(row["adj_close"])}
                for row in cached
            ]
    rows = fetch_bars(symbol, start, end)
    if not rows:
        raise RuntimeError(f"No daily bars returned for {symbol}")
    write_cache(symbol, rows)
    return rows


def load_panel(symbols: list[str], start: date, end: date, refresh: bool = False) -> Panel:
    series = {symbol: load_symbol(symbol, start, end, refresh=refresh) for symbol in symbols}
    common = None
    for rows in series.values():
        days = {row["date"] for row in rows}
        common = days if common is None else common & days
    if not common:
        raise RuntimeError("No overlapping dates across the universe.")
    dates = sorted(date.fromisoformat(day) for day in common)
    close: dict[str, list[float]] = {}
    adj: dict[str, list[float]] = {}
    for symbol, rows in series.items():
        by_day = {row["date"]: row for row in rows}
        close[symbol] = [float(by_day[day.isoformat()]["close"]) for day in dates]
        adj[symbol] = [float(by_day[day.isoformat()]["adj_close"]) for day in dates]
    return Panel(dates=dates, close=close, adj_close=adj)
