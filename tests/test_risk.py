from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from zionx.config import LIVE_TRADING_ENABLED, STALE_QUOTE_SECONDS
from zionx.orders import OrderIntent, Quote, limit_from_quote
from zionx.risk import AccountSnap, Position, RiskState, evaluate, note_reject

ET = ZoneInfo("America/New_York")
NOW = datetime(2026, 12, 1, 15, 0, tzinfo=ET)


def quote(symbol="SPY", bid=100.0, ask=100.1, age=60, feed="mock") -> Quote:
    return Quote(symbol, bid, ask, NOW - timedelta(seconds=age), feed)


def order(symbol="SPY", side="buy", qty=1, bid=100.0, ask=100.1, purpose="strategy", feed="mock", age=60):
    live = quote(symbol, bid, ask, age, feed)
    return OrderIntent(
        symbol=symbol,
        side=side,
        qty=qty,
        limit_price=limit_from_quote(side, bid, ask),
        client_order_id=f"zx-test-{symbol}-{side}",
        purpose=purpose,
        quote=live,
    )


def account(equity=100_000, cash=100_000, prior=100_000, week=100_000, positions=None) -> AccountSnap:
    return AccountSnap(equity, cash, prior, week, positions or {})


def state(peak=100_000, orders_today=0, rejects=0, suspended=False, kill=False, halt=None) -> RiskState:
    return RiskState(peak, orders_today, NOW.date(), rejects, suspended, kill, halt)


def test_day_and_week_loss_block_buys_and_still_allow_sells():
    blocked = evaluate(state(), account(equity=98_000, prior=100_000), [order()], NOW, "mock")
    assert blocked.code == "day_loss"
    allowed = evaluate(state(), account(equity=98_200, prior=100_000), [order()], NOW, "mock")
    assert allowed.allowed

    exact = evaluate(state(), account(equity=98_000, prior=100_000), [order(side="sell", qty=1)], NOW, "mock")
    # No position yet, so the sell is a short, which is its own refusal.
    held = account(
        equity=98_000,
        cash=0,
        prior=100_000,
        positions={"SPY": Position("SPY", 10, 100)},
    )
    sell = evaluate(state(), held, [order(side="sell", qty=1, bid=98, ask=98.1)], NOW, "mock")
    assert sell.allowed

    week = evaluate(
        state(),
        account(equity=96_000, prior=96_500, week=100_000),
        [order(bid=96, ask=96.1)],
        NOW,
        "mock",
    )
    assert week.code == "week_loss"


def test_drawdown_suspends_new_risk_and_allows_a_flatten():
    snap = account(
        equity=89_000,
        cash=89_000,
        prior=89_500,
        week=90_000,
        positions={"SPY": Position("SPY", 10, 80)},
    )
    blocked = evaluate(
        state(peak=100_000),
        snap,
        [order(symbol="QQQ", side="buy", qty=1, bid=89, ask=89.1)],
        NOW,
        "mock",
    )
    assert blocked.code == "drawdown"

    flatten = [
        order(symbol="SPY", side="sell", qty=10, bid=89, ask=89.05, purpose="flatten"),
        order(symbol="BIL", side="buy", qty=8, bid=99.9, ask=100.0, purpose="flatten"),
    ]
    # Selling 10 * 89 adds cash; buying 8 * 100 spends 800 of that cash.
    decision = evaluate(state(peak=100_000, suspended=True, halt="drawdown"), snap, flatten, NOW, "mock")
    assert decision.allowed, decision.detail


def test_order_cap_stale_quote_and_session():
    capped = evaluate(state(orders_today=6), account(), [order()], NOW, "mock")
    assert capped.code == "order_cap"
    batch = evaluate(state(orders_today=5), account(), [order(), order(symbol="BIL", bid=99, ask=99.2)], NOW, "mock")
    assert batch.code == "order_cap"
    fresh = evaluate(state(orders_today=5), account(), [order()], NOW, "mock")
    assert fresh.allowed

    stale = evaluate(state(), account(), [order(age=STALE_QUOTE_SECONDS + 1)], NOW, "mock")
    assert stale.code == "stale_quote"
    edge = evaluate(state(), account(), [order(age=STALE_QUOTE_SECONDS)], NOW, "mock")
    assert edge.allowed

    closed = NOW.replace(hour=16, minute=0)
    assert evaluate(state(), account(), [order()], closed, "mock").code == "outside_session"
    saturday = datetime(2026, 12, 5, 15, 0, tzinfo=ET)
    assert evaluate(state(), account(), [order()], saturday, "mock").code == "outside_session"


def test_three_rejects_halt_and_kill_switch():
    halted = state(rejects=3, halt="rejects", suspended=True)
    assert evaluate(halted, account(), [order()], NOW, "mock").code == "reject_halt"
    stepped = note_reject(note_reject(note_reject(state())))
    assert stepped.suspended
    assert stepped.halt_reason == "rejects"
    assert evaluate(state(kill=True), account(), [order()], NOW, "mock").code == "kill_switch"


def test_no_averaging_down_shorting_leverage_or_banned_instruments():
    held = account(
        positions={"SPY": Position("SPY", 2, 100.0)},
        cash=50_000,
        equity=50_200,
        prior=50_200,
        week=50_200,
    )
    down = evaluate(state(), held, [order(bid=99.0, ask=99.4)], NOW, "mock")
    assert down.code == "averaging_down"
    up = evaluate(state(peak=50_200), held, [order(bid=101.0, ask=101.4)], NOW, "mock")
    assert up.allowed
    bills = account(positions={"BIL": Position("BIL", 2, 100.0)}, cash=50_000)
    assert evaluate(state(), bills, [order(symbol="BIL", bid=99.0, ask=99.4)], NOW, "mock").allowed

    short = evaluate(state(), held, [order(side="sell", qty=3, bid=101, ask=101.2)], NOW, "mock")
    assert short.code == "short"
    naked = evaluate(state(), account(), [order(symbol="QQQ", side="sell", qty=1, bid=10, ask=10.1)], NOW, "mock")
    assert naked.code == "short"

    poor = account(equity=100, cash=50, prior=100, week=100)
    levered = evaluate(state(peak=100), poor, [order(qty=1, bid=100, ask=100.2)], NOW, "mock")
    assert levered.code == "leverage"

    for symbol in ("AAPL", "BTC/USD", "SPY240119C00400000"):
        banned = evaluate(state(), account(), [order(symbol=symbol)], NOW, "mock")
        assert banned.code == "symbol_not_allowed"


def test_limit_orders_during_the_session_only_and_live_mode_is_off():
    market = order()
    market = OrderIntent(
        symbol="SPY",
        side="buy",
        qty=1,
        limit_price=market.limit_price,
        client_order_id="zx-test",
        order_type="market",
        quote=market.quote,
    )
    assert evaluate(state(), account(), [market], NOW, "mock").code == "bad_order_type"
    opening = OrderIntent(
        symbol="SPY",
        side="buy",
        qty=1,
        limit_price=order().limit_price,
        client_order_id="zx-test",
        time_in_force="opg",
        quote=order().quote,
    )
    assert evaluate(state(), account(), [opening], NOW, "mock").code == "bad_tif"
    iex = order(feed="iex")
    assert evaluate(state(), account(), [iex], NOW, "paper").allowed
    assert evaluate(state(), account(), [order(feed="mock")], NOW, "paper").code == "bad_feed"
    assert evaluate(state(), account(), [order()], NOW, "live").code == "live_disabled"
    assert LIVE_TRADING_ENABLED is False
