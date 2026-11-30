from datetime import date, timedelta

from zionx.config import SMA_WINDOW
from zionx.strategies import Panel, is_month_end, strategy_a_target, strategy_b_weights


def business_days(start: date, count: int) -> list[date]:
    days = []
    cursor = start
    while len(days) < count:
        if cursor.weekday() < 5:
            days.append(cursor)
        cursor += timedelta(days=1)
    return days


def panel(dates, close, adj=None) -> Panel:
    adjusted = close if adj is None else adj
    return Panel(dates=dates, close=close, adj_close=adjusted)


def test_strategy_a_uses_two_hundred_trading_days_and_stays_defensive_on_a_tie():
    dates = business_days(date(2020, 1, 2), SMA_WINDOW)
    flat = [100.0] * SMA_WINDOW
    book = panel(dates, {"SPY": flat, "BIL": flat})
    assert strategy_a_target(book, SMA_WINDOW - 2) is None
    assert strategy_a_target(book, SMA_WINDOW - 1) == "BIL"


def test_strategy_a_holds_spy_only_above_the_average():
    dates = business_days(date(2020, 1, 2), SMA_WINDOW)
    above = [100.0] * (SMA_WINDOW - 1) + [101.0]
    below = [100.0] * (SMA_WINDOW - 1) + [99.0]
    assert strategy_a_target(panel(dates, {"SPY": above, "BIL": above}), SMA_WINDOW - 1) == "SPY"
    assert strategy_a_target(panel(dates, {"SPY": below, "BIL": below}), SMA_WINDOW - 1) == "BIL"


def test_strategy_a_signal_ignores_dividends_and_future_bars():
    dates = business_days(date(2020, 1, 2), SMA_WINDOW + 5)
    close = [100.0] * len(dates)
    adjusted = [100.0 + index for index in range(len(dates))]
    book = panel(dates, {"SPY": close, "BIL": close}, {"SPY": adjusted, "BIL": adjusted})
    assert strategy_a_target(book, SMA_WINDOW - 1) == "BIL"
    tampered_close = close.copy()
    tampered_close[-1] = 1.0
    tampered = panel(dates, {"SPY": tampered_close, "BIL": close}, {"SPY": adjusted, "BIL": adjusted})
    assert strategy_a_target(book, SMA_WINDOW - 1) == strategy_a_target(tampered, SMA_WINDOW - 1)


def test_month_end_is_the_last_session_of_the_month_not_the_file_edge():
    dates = [date(2024, 1, 30), date(2024, 1, 31), date(2024, 2, 1)]
    assert is_month_end(dates, 0) is False
    assert is_month_end(dates, 1) is True
    assert is_month_end(dates, 2) is False


def _momentum_panel(growth: dict[str, float]) -> tuple[Panel, int]:
    dates = business_days(date(2010, 1, 4), 520)
    close = {}
    adjusted = {}
    for symbol in ("SPY", "QQQ", "IWM", "EFA", "TLT", "GLD", "BIL"):
        rate = growth.get(symbol, 0.0)
        values = [100.0 * ((1.0 + rate) ** (index / 252.0)) for index in range(len(dates))]
        close[symbol] = values
        adjusted[symbol] = values
    book = panel(dates, close, adjusted)
    signal_at = None
    for index, day in enumerate(dates):
        if index > 400 and is_month_end(dates, index):
            signal_at = index
            break
    assert signal_at is not None
    return book, signal_at


def test_strategy_b_takes_the_top_two_that_beat_tbills():
    book, index = _momentum_panel(
        {"SPY": 0.50, "QQQ": 0.40, "IWM": 0.10, "EFA": 0.05, "TLT": 0.01, "GLD": 0.0, "BIL": 0.02}
    )
    weights = strategy_b_weights(book, index)
    assert weights is not None
    assert abs(weights["SPY"] - 0.5) < 1e-9
    assert abs(weights["QQQ"] - 0.5) < 1e-9
    assert weights["BIL"] == 0.0
    assert abs(sum(weights.values()) - 1.0) < 1e-9


def test_strategy_b_hides_in_tbills_when_nothing_beats_them():
    book, index = _momentum_panel(
        {"SPY": -0.10, "QQQ": -0.05, "IWM": -0.02, "EFA": 0.0, "TLT": 0.01, "GLD": -0.04, "BIL": 0.03}
    )
    weights = strategy_b_weights(book, index)
    assert weights is not None
    assert weights["BIL"] == 1.0
    assert all(weights[symbol] == 0.0 for symbol in ("SPY", "QQQ", "IWM", "EFA", "TLT", "GLD"))


def test_strategy_b_leaves_the_empty_slot_in_tbills_and_breaks_ties_by_symbol():
    one, index = _momentum_panel(
        {"SPY": 0.20, "QQQ": 0.0, "IWM": 0.0, "EFA": 0.0, "TLT": 0.0, "GLD": 0.0, "BIL": 0.02}
    )
    single = strategy_b_weights(one, index)
    assert abs(single["SPY"] - 0.5) < 1e-9
    assert abs(single["BIL"] - 0.5) < 1e-9

    tied, tied_index = _momentum_panel(
        {"SPY": 0.10, "QQQ": 0.10, "IWM": 0.0, "EFA": 0.0, "TLT": 0.0, "GLD": 0.10, "BIL": 0.01}
    )
    weights = strategy_b_weights(tied, tied_index)
    assert weights["GLD"] == 0.5
    assert weights["QQQ"] == 0.5
    assert weights["SPY"] == 0.0
