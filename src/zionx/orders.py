"""Order identity, limit pricing, and rebalance planning.

Limits are taken from a live quote. Nothing in this module builds a market
order or a market-on-open order.
"""

from __future__ import annotations

import hashlib
import math
from dataclasses import dataclass
from datetime import datetime


def client_order_id(proposal_id: str, symbol: str, side: str) -> str:
    """Stable id so a retry hits the same broker order instead of a second fill.

    Alpaca allows 48 characters. The unhashed form fits for a 32-char hex id.
    """
    raw = f"zx-{proposal_id}-{symbol}-{side}"
    if len(raw) <= 48 and _alpaca_safe(raw):
        return raw
    digest = hashlib.sha256(raw.encode()).hexdigest()[:20]
    return f"zx-{digest}-{symbol}-{side}"[:48]


def _alpaca_safe(value: str) -> bool:
    return all(ch.isalnum() or ch == "-" for ch in value)


def limit_from_quote(side: str, bid: float, ask: float) -> float:
    """Buy at or below the ask. Sell at or above the bid. Both rounded to cents."""
    if bid <= 0 or ask <= 0 or ask + 1e-9 < bid:
        raise ValueError("quote is not usable")
    if side == "buy":
        price = math.floor(ask * 100 + 1e-9) / 100.0
    elif side == "sell":
        price = math.ceil(bid * 100 - 1e-9) / 100.0
    else:
        raise ValueError(f"unknown side {side}")
    if price <= 0:
        raise ValueError("limit rounded to zero")
    return price


@dataclass(frozen=True)
class Quote:
    symbol: str
    bid: float
    ask: float
    time: datetime
    feed: str


@dataclass(frozen=True)
class OrderIntent:
    symbol: str
    side: str
    qty: float
    limit_price: float
    client_order_id: str
    order_type: str = "limit"
    time_in_force: str = "day"
    quote: Quote | None = None
    purpose: str = "strategy"


def plan_rebalance(current: dict[str, float], target: dict[str, float]) -> list[dict]:
    """Weight-level orders. Sells are listed before buys. Dust under 0.1% is ignored."""
    symbols = sorted(set(current) | set(target))
    orders = []
    for symbol in symbols:
        now = float(current.get(symbol, 0.0))
        goal = float(target.get(symbol, 0.0))
        if abs(goal - now) < 0.001:
            continue
        orders.append(
            {
                "symbol": symbol,
                "side": "buy" if goal > now else "sell",
                "target_weight": goal,
            }
        )
    orders.sort(key=lambda row: (0 if row["side"] == "sell" else 1, row["symbol"]))
    return orders


def size_orders(
    planned: list[dict],
    prices: dict[str, float],
    equity: float,
    held_qty: dict[str, float],
    proposal_id: str,
    purpose: str = "strategy",
) -> list[OrderIntent]:
    """Turn target weights into share quantities at the given prices."""
    if equity <= 0:
        raise ValueError("equity must be positive")
    orders: list[OrderIntent] = []
    for row in planned:
        symbol = row["symbol"]
        price = prices[symbol]
        if price <= 0:
            raise ValueError(f"no price for {symbol}")
        target_qty = row["target_weight"] * equity / price
        delta = target_qty - held_qty.get(symbol, 0.0)
        if abs(delta) * price < 1.0:
            continue
        side = "buy" if delta > 0 else "sell"
        qty = round(abs(delta), 4)
        if qty <= 0:
            continue
        orders.append(
            OrderIntent(
                symbol=symbol,
                side=side,
                qty=qty,
                limit_price=0.0,
                client_order_id=client_order_id(proposal_id, symbol, side),
                purpose=purpose,
            )
        )
    orders.sort(key=lambda order: (0 if order.side == "sell" else 1, order.symbol))
    return orders
