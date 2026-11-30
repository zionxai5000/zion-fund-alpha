"""Close, verify, and execute.

The model is not an actor in this module. Execution consumes a ticket only
after a device signature has already moved it to approved.
"""

from __future__ import annotations

from datetime import datetime

from zionx.orders import OrderIntent, Quote, limit_from_quote, plan_rebalance, size_orders
from zionx.reconcile import ReconcileResult, reconcile
from zionx.risk import (
    AccountSnap,
    Decision,
    Position,
    RiskState,
    evaluate,
    note_reject,
    note_submitted,
)
from zionx.store import SqliteStore


def current_weights(account: AccountSnap, prices: dict[str, float]) -> dict[str, float]:
    if account.equity <= 0:
        return {}
    weights = {}
    for symbol, position in account.positions.items():
        price = prices.get(symbol)
        if price is None or price <= 0 or position.qty <= 0:
            continue
        weights[symbol] = position.qty * price / account.equity
    return weights


def build_proposal_payload(
    strategy: str,
    purpose: str,
    current: dict[str, float],
    targets: dict[str, float],
    rationale: str,
) -> dict | None:
    orders = plan_rebalance(current, targets)
    if not orders:
        return None
    clean_targets = {symbol: float(weight) for symbol, weight in targets.items()}
    return {
        "strategy": strategy,
        "purpose": purpose,
        "rationale": rationale,
        "targets": clean_targets,
        "orders": orders,
    }


def materialize(
    proposal_payload: dict,
    proposal_id: str,
    account: AccountSnap,
    quotes: dict[str, Quote],
) -> list[OrderIntent]:
    targets = {symbol: float(weight) for symbol, weight in proposal_payload["targets"].items()}
    prices = {}
    for symbol in set(targets) | set(account.positions):
        quote = quotes.get(symbol)
        if quote is None:
            continue
        prices[symbol] = (quote.bid + quote.ask) / 2.0
    missing = [symbol for symbol, weight in targets.items() if weight > 0 and symbol not in prices]
    if missing:
        raise ValueError(f"missing quotes for {', '.join(missing)}")
    held = {symbol: position.qty for symbol, position in account.positions.items()}
    current = current_weights(account, prices)
    planned = plan_rebalance(current, targets)
    purpose = proposal_payload.get("purpose", "strategy")
    sized = size_orders(planned, prices, account.equity, held, proposal_id, purpose)
    priced: list[OrderIntent] = []
    for order in sized:
        quote = quotes[order.symbol]
        limit = limit_from_quote(order.side, quote.bid, quote.ask)
        priced.append(
            OrderIntent(
                symbol=order.symbol,
                side=order.side,
                qty=order.qty,
                limit_price=limit,
                client_order_id=order.client_order_id,
                purpose=purpose,
                quote=quote,
            )
        )
    return priced


def execute_ticket(
    store: SqliteStore,
    broker,
    proposal_id: str,
    payload: dict,
    state: RiskState,
    account: AccountSnap,
    quotes: dict[str, Quote],
    now: datetime,
    mode: str,
) -> tuple[RiskState, Decision]:
    """Consume only after the risk engine accepts the batch, then submit limits."""
    orders = materialize(payload, proposal_id, account, quotes)
    if not orders:
        store.consume_atomic(proposal_id, now, actor="runner")
        return state, Decision(True, "already_aligned", "Book already matches the approved targets.")
    decision = evaluate(state, account, orders, now, mode)
    if not decision.allowed:
        return state, decision
    store.consume_atomic(proposal_id, now, actor="runner")
    submitted = 0
    for order in orders:
        try:
            result = broker.submit_limit(order)
        except Exception as exc:
            state = note_reject(state)
            store.record_fill(
                proposal_id,
                {
                    "client_order_id": order.client_order_id,
                    "symbol": order.symbol,
                    "side": order.side,
                    "qty": order.qty,
                    "limit_price": order.limit_price,
                    "status": "rejected",
                    "broker_order_id": None,
                    "fill_price": None,
                },
                now,
            )
            store.audit("runner", "order_rejected", {"id": proposal_id, "error": str(exc)}, now)
            continue
        submitted += 1
        store.record_fill(
            proposal_id,
            {
                "client_order_id": result.client_order_id,
                "broker_order_id": result.broker_order_id,
                "symbol": result.symbol,
                "side": result.side,
                "qty": result.qty,
                "limit_price": result.limit_price,
                "fill_price": result.fill_price,
                "status": result.status,
            },
            now,
        )
    if submitted:
        state = note_submitted(state, submitted)
    _sync_positions(store, broker, now)
    return state, decision


def _sync_positions(store: SqliteStore, broker, now: datetime) -> None:
    quantities = {}
    raw = broker.quantities()
    positions = getattr(broker, "positions", {})
    for symbol, qty in raw.items():
        avg = 0.0
        if isinstance(positions, dict) and symbol in positions:
            avg = float(positions[symbol].get("avg_cost", 0.0))
        quantities[symbol] = (qty, avg)
    store.upsert_positions(quantities, now)


def nightly_reconcile(local_qty: dict[str, float], broker_qty: dict[str, float]) -> ReconcileResult:
    return reconcile(local_qty, broker_qty)


def latest_signal(panel, defensive: str = "BIL") -> dict | None:
    """Strategy A target from the most recent completed month-end in the panel."""
    from zionx.strategies import is_month_end, strategy_a_target, strategy_a_weights

    chosen = None
    for index in range(len(panel.dates)):
        if not is_month_end(panel.dates, index):
            continue
        symbol = strategy_a_target(panel, index, defensive)
        if symbol is None:
            continue
        chosen = {
            "signal_date": panel.dates[index],
            "symbol": symbol,
            "targets": strategy_a_weights(symbol, defensive),
            "close": panel.close["SPY"][index],
        }
    return chosen


def file_strategy_proposal(
    store: SqliteStore,
    account: AccountSnap,
    prices: dict[str, float],
    signal: dict,
    now: datetime,
    defensive: str = "BIL",
) -> str | None:
    """Create a pending ticket. Does not submit anything to a broker."""
    current = current_weights(account, prices)
    rationale = (
        f"Strategy A month-end {signal['signal_date'].isoformat()}: "
        f"SPY close {signal['close']:.2f} -> hold {signal['symbol']}."
    )
    payload = build_proposal_payload("A", "strategy", current, signal["targets"], rationale)
    if payload is None:
        return None
    proposal = store.create_proposal(payload, "A", rationale, now, actor="runner")
    return proposal.id
