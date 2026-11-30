"""US equity regular session, used for approvals and order timing.

Holidays cover the full closures a personal book actually hits. Early closes
(the day after Thanksgiving, Christmas Eve when applicable) are treated as
full sessions; a DAY limit that misses an early close shows up as a broker
reject and counts toward the halt.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

ET = ZoneInfo("America/New_York")


def _nth_weekday(year: int, month: int, weekday: int, n: int) -> date:
    first = date(year, month, 1)
    shift = (weekday - first.weekday()) % 7
    return first + timedelta(days=shift + 7 * (n - 1))


def _last_weekday(year: int, month: int, weekday: int) -> date:
    if month == 12:
        cursor = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        cursor = date(year, month + 1, 1) - timedelta(days=1)
    while cursor.weekday() != weekday:
        cursor -= timedelta(days=1)
    return cursor


def _easter(year: int) -> date:
    a = year % 19
    b = year // 100
    c = year % 100
    d = b // 4
    e = b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i = c // 4
    k = c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    month = (h + l - 7 * m + 114) // 31
    day = ((h + l - 7 * m + 114) % 31) + 1
    return date(year, month, day)


def _observed(day: date) -> date:
    if day.weekday() == 5:
        return day - timedelta(days=1)
    if day.weekday() == 6:
        return day + timedelta(days=1)
    return day


def nyse_holidays(year: int) -> set[date]:
    holidays = {
        _observed(date(year, 1, 1)),
        _nth_weekday(year, 1, 0, 3),
        _nth_weekday(year, 2, 0, 3),
        _easter(year) - timedelta(days=2),
        _last_weekday(year, 5, 0),
        _observed(date(year, 7, 4)),
        _nth_weekday(year, 9, 0, 1),
        _nth_weekday(year, 11, 3, 4),
        _observed(date(year, 12, 25)),
    }
    if year >= 2022:
        holidays.add(_observed(date(year, 6, 19)))
    return holidays


def as_et(moment: datetime) -> datetime:
    if moment.tzinfo is None:
        raise ValueError("datetime must be timezone-aware")
    return moment.astimezone(ET)


def is_trading_day(day: date) -> bool:
    return day.weekday() < 5 and day not in nyse_holidays(day.year)


def is_regular_session(moment: datetime) -> bool:
    local = as_et(moment)
    if not is_trading_day(local.date()):
        return False
    open_ = local.replace(hour=9, minute=30, second=0, microsecond=0)
    close = local.replace(hour=16, minute=0, second=0, microsecond=0)
    return open_ <= local < close


def next_session_close(moment: datetime) -> datetime:
    """16:00 America/New_York on the soonest session whose close is still ahead."""
    local = as_et(moment)
    day = local.date()
    for _ in range(14):
        if is_trading_day(day):
            close = datetime(day.year, day.month, day.day, 16, 0, tzinfo=ET)
            if close > local:
                return close
        day += timedelta(days=1)
    raise RuntimeError("no upcoming NYSE session")


def approval_deadline(created_at: datetime) -> datetime:
    """Earlier of the next session close and 24 hours after creation.

    A Friday-evening ticket therefore dies on Saturday rather than living
    until Monday. The Monday run files a fresh ticket if the target still
    differs from the book. That ticket still needs a signature.
    """
    from datetime import timedelta as _td

    session_end = next_session_close(created_at)
    cap = created_at + _td(hours=24)
    return min(session_end, cap)
