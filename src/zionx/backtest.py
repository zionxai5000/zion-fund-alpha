"""Walk-forward backtest. Rules are applied forward; they are not fit on the window."""

from __future__ import annotations

import math
import statistics
from dataclasses import dataclass
from datetime import date

from zionx.config import DEFAULT_COST_BPS_PER_SIDE, DEFAULT_DEFENSIVE
from zionx.strategies import (
    Panel,
    is_month_end,
    spy_buy_hold_weights,
    strategy_a_target,
    strategy_a_weights,
    strategy_b_weights,
)


def turnover_cost(old: dict[str, float], new: dict[str, float], bps_per_side: float) -> float:
    symbols = set(old) | set(new)
    traded = sum(abs(new.get(symbol, 0.0) - old.get(symbol, 0.0)) for symbol in symbols)
    return traded * (bps_per_side / 10_000.0)


def _different(old: dict[str, float], new: dict[str, float]) -> bool:
    symbols = set(old) | set(new)
    return any(abs(new.get(symbol, 0.0) - old.get(symbol, 0.0)) > 1e-9 for symbol in symbols)


def _legs(old: dict[str, float], new: dict[str, float]) -> int:
    symbols = set(old) | set(new)
    return sum(1 for symbol in symbols if abs(new.get(symbol, 0.0) - old.get(symbol, 0.0)) > 1e-9)


def _risky_weight(weights: dict[str, float], defensive: str) -> float:
    return sum(weight for symbol, weight in weights.items() if symbol != defensive and weight > 0)


@dataclass
class BookResult:
    name: str
    entry_date: date
    end_date: date
    years: float
    final_equity: float
    total_return: float
    cagr: float
    max_drawdown: float
    volatility: float
    sharpe_rf0: float
    sharpe_excess_bil: float
    rebalances: int
    legs: int
    time_in_risky: float
    yearly: list[dict]
    equity_curve: list[tuple[date, float]]


def build_execution_maps(
    panel: Panel,
    defensive: str = DEFAULT_DEFENSIVE,
) -> tuple[dict[int, dict[str, float]], dict[int, dict[str, float]]]:
    """Signal at a month-end close. Trade at the next session's close."""
    strategy_a: dict[int, dict[str, float]] = {}
    strategy_b: dict[int, dict[str, float]] = {}
    last = len(panel.dates) - 1
    for index, _day in enumerate(panel.dates):
        if not is_month_end(panel.dates, index):
            continue
        target_a = strategy_a_target(panel, index, defensive)
        target_b = strategy_b_weights(panel, index, defensive)
        if target_a is None or target_b is None:
            continue
        if index + 1 > last:
            continue
        strategy_a[index + 1] = strategy_a_weights(target_a, defensive)
        strategy_b[index + 1] = target_b
    return strategy_a, strategy_b


def run_backtest(
    panel: Panel,
    cost_bps: float = DEFAULT_COST_BPS_PER_SIDE,
    defensive: str = DEFAULT_DEFENSIVE,
) -> dict[str, BookResult]:
    strategy_a, strategy_b = build_execution_maps(panel, defensive)
    if not strategy_a or not strategy_b:
        raise RuntimeError("Not enough history to form both signals.")
    common = sorted(set(strategy_a) & set(strategy_b))
    if not common:
        raise RuntimeError("Strategy A and B have no common execution date.")
    first = common[0]
    executions = {
        "A": {index: strategy_a[index] for index in common},
        "B": {index: strategy_b[index] for index in common},
        "SPY": {first: spy_buy_hold_weights()},
    }
    return {
        name: simulate(panel, orders, first, cost_bps, defensive, name)
        for name, orders in executions.items()
    }


def simulate(
    panel: Panel,
    executions: dict[int, dict[str, float]],
    first_exec: int,
    cost_bps: float,
    defensive: str,
    name: str,
) -> BookResult:
    equity = 1.0
    held: dict[str, float] = {}
    started = False
    peak = 1.0
    max_dd = 0.0
    daily: list[float] = []
    excess: list[float] = []
    curve: list[tuple[date, float]] = []
    legs = 0
    rebalances = 0
    risky_days = 0
    held_days = 0

    for index in range(first_exec, len(panel.dates)):
        day = panel.dates[index]
        if not started:
            target = executions[first_exec]
            cost = turnover_cost({}, target, cost_bps)
            equity *= 1.0 - cost
            held = dict(target)
            started = True
            legs += _legs({}, target)
            rebalances += 1
            peak = equity
            max_dd = min(max_dd, equity / peak - 1.0)
            held_days += 1
            if _risky_weight(held, defensive) > 0:
                risky_days += 1
            curve.append((day, equity))
            continue

        day_return = _portfolio_return(panel, held, index)
        equity *= 1.0 + day_return
        daily.append(day_return)
        bill_return = _asset_return(panel, defensive, index)
        excess.append(day_return - bill_return)
        if index in executions and _different(held, executions[index]):
            target = executions[index]
            cost = turnover_cost(held, target, cost_bps)
            equity *= 1.0 - cost
            legs += _legs(held, target)
            rebalances += 1
            held = dict(target)
        peak = max(peak, equity)
        max_dd = min(max_dd, equity / peak - 1.0)
        held_days += 1
        if _risky_weight(held, defensive) > 0:
            risky_days += 1
        curve.append((day, equity))

    entry = panel.dates[first_exec]
    end = panel.dates[-1]
    years = max((end - entry).days / 365.25, 1 / 365.25)
    cagr = equity ** (1.0 / years) - 1.0 if equity > 0 else -1.0
    volatility, sharpe = _sharpe(daily)
    _, excess_sharpe = _sharpe(excess)
    return BookResult(
        name=name,
        entry_date=entry,
        end_date=end,
        years=years,
        final_equity=equity,
        total_return=equity - 1.0,
        cagr=cagr,
        max_drawdown=max_dd,
        volatility=volatility,
        sharpe_rf0=sharpe,
        sharpe_excess_bil=excess_sharpe,
        rebalances=rebalances,
        legs=legs,
        time_in_risky=(risky_days / held_days) if held_days else 0.0,
        yearly=_yearly(curve),
        equity_curve=curve,
    )


def _asset_return(panel: Panel, symbol: str, index: int) -> float:
    previous = panel.adj_close[symbol][index - 1]
    current = panel.adj_close[symbol][index]
    if previous <= 0:
        return 0.0
    return current / previous - 1.0


def _portfolio_return(panel: Panel, weights: dict[str, float], index: int) -> float:
    total = 0.0
    for symbol, weight in weights.items():
        if weight == 0:
            continue
        total += weight * _asset_return(panel, symbol, index)
    return total


def _sharpe(values: list[float]) -> tuple[float, float]:
    if len(values) < 2:
        return 0.0, 0.0
    spread = statistics.pstdev(values)
    if spread == 0:
        return 0.0, 0.0
    mean = statistics.fmean(values)
    scale = math.sqrt(252.0)
    return spread * scale, (mean / spread) * scale


def _yearly(curve: list[tuple[date, float]]) -> list[dict]:
    if not curve:
        return []
    by_year: dict[int, list[tuple[date, float]]] = {}
    for day, equity in curve:
        by_year.setdefault(day.year, []).append((day, equity))
    rows = []
    previous_close = None
    for year in sorted(by_year):
        end_equity = by_year[year][-1][1]
        start_equity = previous_close if previous_close is not None else by_year[year][0][1]
        # First point is already after entry cost, so the first year measures
        # from that equity to year-end. Later years measure year-end to year-end.
        if previous_close is None:
            change = end_equity / start_equity - 1.0
        else:
            change = end_equity / previous_close - 1.0
        rows.append({"year": year, "return": change})
        previous_close = end_equity
    return rows


def result_to_dict(result: BookResult, include_curve: bool = False) -> dict:
    payload = {
        "name": result.name,
        "entry_date": result.entry_date.isoformat(),
        "end_date": result.end_date.isoformat(),
        "years": result.years,
        "final_equity": result.final_equity,
        "total_return": result.total_return,
        "cagr": result.cagr,
        "max_drawdown": result.max_drawdown,
        "volatility": result.volatility,
        "sharpe_rf0": result.sharpe_rf0,
        "sharpe_excess_bil": result.sharpe_excess_bil,
        "rebalances": result.rebalances,
        "legs": result.legs,
        "time_in_risky": result.time_in_risky,
        "yearly": result.yearly,
    }
    if include_curve:
        payload["equity_curve"] = [
            {"date": day.isoformat(), "equity": equity} for day, equity in result.equity_curve
        ]
    return payload
