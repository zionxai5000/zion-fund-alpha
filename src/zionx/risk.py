"""Risk checks. Pure functions: they decide, they do not send orders."""

from __future__ import annotations

from dataclasses import dataclass, replace
from datetime import date, datetime

from zionx.calendar import is_regular_session
from zionx.config import (
    ALLOWLIST,
    DAY_LOSS_LIMIT,
    DEFENSIVE_CHOICES,
    LIVE_TRADING_ENABLED,
    MAX_CONSECUTIVE_REJECTS,
    MAX_ORDERS_PER_DAY,
    PEAK_DRAWDOWN_LIMIT,
    STALE_QUOTE_SECONDS,
    WEEK_LOSS_LIMIT,
)
from zionx.orders import OrderIntent, limit_from_quote


@dataclass(frozen=True)
class Position:
    symbol: str
    qty: float
    avg_cost: float


@dataclass(frozen=True)
class AccountSnap:
    equity: float
    cash: float
    prior_close_equity: float | None
    equity_5_sessions_ago: float | None
    positions: dict[str, Position]


@dataclass(frozen=True)
class RiskState:
    peak_equity: float
    orders_today: int = 0
    orders_today_on: date | None = None
    consecutive_rejects: int = 0
    suspended: bool = False
    kill_switch: bool = False
    halt_reason: str | None = None


@dataclass(frozen=True)
class Decision:
    allowed: bool
    code: str
    detail: str


def roll_session(state: RiskState, session: date) -> RiskState:
    if state.orders_today_on != session:
        return replace(state, orders_today=0, orders_today_on=session)
    return state


def mark_equity(state: RiskState, equity: float) -> RiskState:
    peak = equity if state.peak_equity <= 0 else max(state.peak_equity, equity)
    updated = replace(state, peak_equity=peak)
    if peak > 0 and equity / peak - 1 <= PEAK_DRAWDOWN_LIMIT:
        return replace(updated, suspended=True, halt_reason="drawdown")
    return updated


def note_submitted(state: RiskState, count: int) -> RiskState:
    return replace(state, orders_today=state.orders_today + count, consecutive_rejects=0)


def note_reject(state: RiskState) -> RiskState:
    count = state.consecutive_rejects + 1
    if count >= MAX_CONSECUTIVE_REJECTS:
        return replace(state, consecutive_rejects=count, suspended=True, halt_reason="rejects")
    return replace(state, consecutive_rejects=count)


def engage_kill_switch(state: RiskState) -> RiskState:
    return replace(state, kill_switch=True, halt_reason="kill_switch")


def clear_kill_switch(state: RiskState, actor: str) -> RiskState:
    if actor != "alex":
        raise PermissionError("only Alex can clear the kill switch")
    reason = None if state.halt_reason == "kill_switch" else state.halt_reason
    return replace(state, kill_switch=False, halt_reason=reason)


def resume(state: RiskState, actor: str, equity: float) -> RiskState:
    """Human resume. Refused while the book is still 10% under its peak."""
    if actor != "alex":
        raise PermissionError("only Alex can resume the book")
    if state.kill_switch:
        raise PermissionError("clear the kill switch first")
    peak = state.peak_equity
    if peak > 0 and equity / peak - 1 <= PEAK_DRAWDOWN_LIMIT:
        raise PermissionError("still past the peak drawdown limit")
    return replace(state, suspended=False, halt_reason=None, consecutive_rejects=0)


def _is_flatten(account: AccountSnap, orders: list[OrderIntent]) -> bool:
    """A flatten sells only existing risky holdings and buys only the T-bill ETF."""
    if not orders:
        return False
    held_risky = {
        symbol
        for symbol, position in account.positions.items()
        if position.qty > 0 and symbol not in DEFENSIVE_CHOICES
    }
    for order in orders:
        if order.purpose != "flatten":
            return False
        if order.side == "buy":
            if order.symbol not in DEFENSIVE_CHOICES:
                return False
        elif order.side == "sell":
            if order.symbol not in held_risky and order.symbol not in DEFENSIVE_CHOICES:
                return False
        else:
            return False
    return True


def evaluate(
    state: RiskState,
    account: AccountSnap,
    orders: list[OrderIntent],
    now: datetime,
    mode: str,
) -> Decision:
    if mode == "live" or LIVE_TRADING_ENABLED:
        return Decision(False, "live_disabled", "Live trading is compiled off in this build.")
    if mode not in {"mock", "paper"}:
        return Decision(False, "live_disabled", f"Unknown mode {mode}.")
    if not orders:
        return Decision(False, "empty", "No orders.")
    if state.kill_switch:
        return Decision(False, "kill_switch", "Kill switch is on. No orders.")
    if state.halt_reason == "rejects" or state.consecutive_rejects >= MAX_CONSECUTIVE_REJECTS:
        return Decision(False, "reject_halt", "Halted after 3 rejected orders.")

    flatten = _is_flatten(account, orders)
    if state.suspended and not flatten:
        return Decision(False, "suspended", "Book is suspended. Only a flatten to T-bills can be proposed.")
    if state.orders_today + len(orders) > MAX_ORDERS_PER_DAY:
        return Decision(
            False,
            "order_cap",
            f"{state.orders_today} orders already today; this batch of {len(orders)} would pass {MAX_ORDERS_PER_DAY}.",
        )
    if not is_regular_session(now):
        return Decision(False, "outside_session", "Orders are sent only during the regular session. No market-on-open.")

    day_return = _ratio_return(account.equity, account.prior_close_equity)
    week_return = _ratio_return(account.equity, account.equity_5_sessions_ago)
    drawdown = _ratio_return(account.equity, state.peak_equity if state.peak_equity > 0 else None)

    for order in orders:
        structural = _check_order(order, account, now, mode)
        if structural is not None:
            return structural

    buys = [order for order in orders if order.side == "buy"]
    if buys and not flatten and day_return is not None and day_return <= DAY_LOSS_LIMIT:
        return Decision(False, "day_loss", f"Day return {day_return:.2%} blocks new buys.")
    if buys and not flatten and week_return is not None and week_return <= WEEK_LOSS_LIMIT:
        return Decision(False, "week_loss", f"Week return {week_return:.2%} blocks new buys.")
    if not flatten and drawdown is not None and drawdown <= PEAK_DRAWDOWN_LIMIT:
        return Decision(False, "drawdown", f"Drawdown {drawdown:.2%} from peak. Flatten and suspend.")

    projected = _project(account, orders)
    if projected is not None:
        return projected
    return Decision(True, "ok", "Allowed.")


def _ratio_return(current: float, base: float | None) -> float | None:
    if base is None or base <= 0:
        return None
    return current / base - 1.0


def _check_order(order: OrderIntent, account: AccountSnap, now: datetime, mode: str) -> Decision | None:
    if order.order_type != "limit":
        return Decision(False, "bad_order_type", "Only limit orders are allowed.")
    if order.time_in_force != "day":
        return Decision(False, "bad_tif", "Time in force must be DAY. Market-on-open is refused.")
    if order.symbol not in ALLOWLIST:
        return Decision(False, "symbol_not_allowed", f"{order.symbol} is outside the ETF allowlist.")
    if order.qty <= 0:
        return Decision(False, "bad_qty", "Quantity must be positive.")
    quote = order.quote
    if quote is None or quote.symbol != order.symbol:
        return Decision(False, "bad_quote", "Each order needs its own quote.")
    if mode == "paper" and quote.feed != "iex":
        return Decision(False, "bad_feed", "Paper orders require the free IEX feed.")
    if mode == "mock" and quote.feed not in {"mock", "iex"}:
        return Decision(False, "bad_feed", "Mock orders require a mock or IEX quote.")
    age = (now - quote.time).total_seconds()
    if age > STALE_QUOTE_SECONDS or age < -5:
        return Decision(False, "stale_quote", "Quote is older than 15 minutes or timestamped in the future.")
    try:
        expected = limit_from_quote(order.side, quote.bid, quote.ask)
    except ValueError as exc:
        return Decision(False, "bad_quote", str(exc))
    if abs(order.limit_price - expected) > 1e-9:
        return Decision(False, "bad_limit", "Limit must be the live quote, not an open-ended price.")
    position = account.positions.get(order.symbol)
    held = position.qty if position else 0.0
    if order.side == "sell" and order.qty - held > 1e-6:
        return Decision(False, "short", "Selling more than the position would open a short.")
    if (
        order.side == "buy"
        and order.symbol not in DEFENSIVE_CHOICES
        and position is not None
        and position.qty > 0
        and order.limit_price < position.avg_cost
    ):
        return Decision(False, "averaging_down", f"Adding to {order.symbol} below its average cost is refused.")
    return None


def _project(account: AccountSnap, orders: list[OrderIntent]) -> Decision | None:
    cash = account.cash
    qty = {symbol: position.qty for symbol, position in account.positions.items()}
    ordered = sorted(orders, key=lambda order: (0 if order.side == "sell" else 1, order.symbol))
    for order in ordered:
        if order.side == "sell":
            cash += order.qty * order.limit_price
            qty[order.symbol] = qty.get(order.symbol, 0.0) - order.qty
        else:
            cash -= order.qty * order.limit_price
            qty[order.symbol] = qty.get(order.symbol, 0.0) + order.qty
        if qty[order.symbol] < -1e-6:
            return Decision(False, "short", f"{order.symbol} would be short after this batch.")
    if cash < -0.01:
        return Decision(
            False,
            "leverage",
            "The batch would spend more cash than the book has. Margin and leverage are refused.",
        )
    return None
