"""Strategy A, Strategy B, and the shared month-end calendar.

Parameters are fixed. Nothing here searches for a better window.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from zionx.config import (
    DEFAULT_DEFENSIVE,
    MOMENTUM_MONTHS,
    RISKY_UNIVERSE,
    SMA_WINDOW,
    TOP_N,
)


@dataclass(frozen=True)
class Panel:
    """Aligned daily bars. `close` is split-adjusted price. `adj_close` is total return."""

    dates: list[date]
    close: dict[str, list[float]]
    adj_close: dict[str, list[float]]

    def __post_init__(self) -> None:
        n = len(self.dates)
        for name, book in (("close", self.close), ("adj_close", self.adj_close)):
            for symbol, values in book.items():
                if len(values) != n:
                    raise ValueError(f"{name}[{symbol}] length {len(values)} != {n}")


def is_month_end(dates: list[date], index: int) -> bool:
    """True when the next observation falls in a later month.

    The final row of a file is not treated as month-end, so a partial month
    cannot trade early.
    """
    if index < 0 or index + 1 >= len(dates):
        return False
    current = dates[index]
    nxt = dates[index + 1]
    return (nxt.year, nxt.month) != (current.year, current.month)


def add_months(day: date, months: int) -> date:
    month_index = day.month - 1 + months
    year = day.year + month_index // 12
    month = month_index % 12 + 1
    # Clamp to the last real day of the target month.
    if month == 12:
        last = date(year + 1, 1, 1)
    else:
        last = date(year, month + 1, 1)
    from datetime import timedelta

    last_day = (last - timedelta(days=1)).day
    return date(year, month, min(day.day, last_day))


def _last_on_or_before(dates: list[date], target: date, end: int) -> int | None:
    lo = 0
    hi = end
    found = None
    while lo <= hi:
        mid = (lo + hi) // 2
        if dates[mid] <= target:
            found = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return found


def trailing_total_return(
    dates: list[date],
    values: list[float],
    index: int,
    months: int = MOMENTUM_MONTHS,
) -> float | None:
    """Total return from the session on or just before the date `months` earlier.

    The anchor must be strictly before `index` and within a week of the
    calendar date, so a missing history does not silently become a short window.
    """
    if index <= 0:
        return None
    anchor_target = add_months(dates[index], -months)
    anchor = _last_on_or_before(dates, anchor_target, index - 1)
    if anchor is None:
        return None
    if (anchor_target - dates[anchor]).days > 7:
        return None
    base = values[anchor]
    if base <= 0:
        return None
    return values[index] / base - 1.0


def strategy_a_target(panel: Panel, index: int, defensive: str = DEFAULT_DEFENSIVE) -> str | None:
    """SPY when its split-adjusted close is above the 200-day average, else the T-bill ETF.

    The average uses `close` (split-adjusted price), not the dividend-adjusted
    series. Performance elsewhere uses `adj_close` for every book, so dividends
    are not a hidden edge against the benchmark. Equality stays defensive.
    """
    closes = panel.close["SPY"]
    if index + 1 < SMA_WINDOW:
        return None
    window = closes[index + 1 - SMA_WINDOW : index + 1]
    if any(price <= 0 for price in window):
        return None
    average = sum(window) / SMA_WINDOW
    return "SPY" if closes[index] > average else defensive


def strategy_a_weights(symbol: str, defensive: str = DEFAULT_DEFENSIVE) -> dict[str, float]:
    if symbol == defensive:
        return {defensive: 1.0}
    return {symbol: 1.0, defensive: 0.0}


def strategy_b_weights(panel: Panel, index: int, defensive: str = DEFAULT_DEFENSIVE) -> dict[str, float] | None:
    """Dual momentum: top 2 of the risky universe that beat the T-bill over 12 months.

    Each selected name gets one half. A slot that nobody qualifies for stays in
    the T-bill ETF, including the case where only one name passes. Returns are
    total returns. Ties break on the symbol so the result is stable.
    """
    returns: dict[str, float] = {}
    for symbol in RISKY_UNIVERSE:
        value = trailing_total_return(panel.dates, panel.adj_close[symbol], index)
        if value is None:
            return None
        returns[symbol] = value
    bill = trailing_total_return(panel.dates, panel.adj_close[defensive], index)
    if bill is None:
        return None
    eligible = [symbol for symbol in RISKY_UNIVERSE if returns[symbol] > bill]
    eligible.sort(key=lambda symbol: (-returns[symbol], symbol))
    picked = eligible[:TOP_N]
    weights = {symbol: 0.0 for symbol in RISKY_UNIVERSE}
    weights[defensive] = 1.0
    for symbol in picked:
        weights[symbol] = 1.0 / TOP_N
        weights[defensive] -= 1.0 / TOP_N
    return weights


def spy_buy_hold_weights() -> dict[str, float]:
    return {"SPY": 1.0}
