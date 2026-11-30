"""Brokers. Mock is the default. Alpaca is paper + IEX only. Live is a closed door."""

from __future__ import annotations

import os
from dataclasses import dataclass

from zionx.config import LIVE_TRADING_ENABLED, PAPER_BASE_URL
from zionx.orders import OrderIntent, Quote


class LiveTradingDisabled(RuntimeError):
    """Raised for any attempt to leave the paper/mock path."""


class BrokerError(RuntimeError):
    pass


class OrderRejected(BrokerError):
    pass


@dataclass
class BrokerOrder:
    client_order_id: str
    symbol: str
    side: str
    qty: float
    limit_price: float
    status: str
    broker_order_id: str | None = None
    fill_price: float | None = None


class MockBroker:
    """Fills limit orders against a local book. Used when no Alpaca keys are set."""

    paper = True
    base_url = "mock://local"
    feed = "mock"

    def __init__(self, cash: float = 100_000.0) -> None:
        self.cash = cash
        self.positions: dict[str, dict] = {}
        self.orders: dict[str, BrokerOrder] = {}
        self.marks: dict[str, float] = {}
        self.forced_rejects = 0
        self.submit_count = 0

    def set_mark(self, symbol: str, price: float) -> None:
        self.marks[symbol] = price

    def latest_quote(self, symbol: str) -> Quote:
        raise BrokerError("mock quotes are supplied by the caller; the mock broker does not invent a market")

    def get_by_client_id(self, client_order_id: str) -> BrokerOrder | None:
        return self.orders.get(client_order_id)

    def submit_limit(self, order: OrderIntent) -> BrokerOrder:
        if order.order_type != "limit" or order.time_in_force != "day":
            raise OrderRejected("mock broker accepts DAY limit orders only")
        existing = self.orders.get(order.client_order_id)
        if existing is not None:
            return existing
        self.submit_count += 1
        if self.forced_rejects > 0:
            self.forced_rejects -= 1
            rejected = BrokerOrder(
                client_order_id=order.client_order_id,
                symbol=order.symbol,
                side=order.side,
                qty=order.qty,
                limit_price=order.limit_price,
                status="rejected",
            )
            self.orders[order.client_order_id] = rejected
            raise OrderRejected(f"forced reject for {order.symbol}")
        self._fill(order)
        filled = BrokerOrder(
            client_order_id=order.client_order_id,
            symbol=order.symbol,
            side=order.side,
            qty=order.qty,
            limit_price=order.limit_price,
            status="filled",
            broker_order_id=f"mock-{order.client_order_id}",
            fill_price=order.limit_price,
        )
        self.orders[order.client_order_id] = filled
        return filled

    def _fill(self, order: OrderIntent) -> None:
        position = self.positions.get(order.symbol, {"qty": 0.0, "avg_cost": 0.0})
        if order.side == "buy":
            cost = order.qty * order.limit_price
            if cost - self.cash > 0.01:
                raise OrderRejected("insufficient cash")
            new_qty = position["qty"] + order.qty
            position["avg_cost"] = (
                (position["qty"] * position["avg_cost"] + cost) / new_qty if new_qty else 0.0
            )
            position["qty"] = new_qty
            self.cash -= cost
        elif order.side == "sell":
            if order.qty - position["qty"] > 1e-6:
                raise OrderRejected("mock broker will not short")
            position["qty"] -= order.qty
            self.cash += order.qty * order.limit_price
            if position["qty"] <= 1e-8:
                position["qty"] = 0.0
                position["avg_cost"] = 0.0
        else:
            raise OrderRejected("bad side")
        self.positions[order.symbol] = position
        self.marks[order.symbol] = order.limit_price

    def quantities(self) -> dict[str, float]:
        return {
            symbol: row["qty"]
            for symbol, row in self.positions.items()
            if abs(row["qty"]) > 1e-8
        }

    def equity(self) -> float:
        market = 0.0
        for symbol, row in self.positions.items():
            price = self.marks.get(symbol, row["avg_cost"])
            market += row["qty"] * price
        return self.cash + market

    def snapshot(self) -> tuple[float, float, dict[str, tuple[float, float]]]:
        positions = {
            symbol: (row["qty"], row["avg_cost"])
            for symbol, row in self.positions.items()
            if row["qty"] > 0
        }
        return self.equity(), self.cash, positions


class AlpacaPaperBroker:
    """Alpaca paper trading on the free IEX feed. There is no live client here."""

    paper = True
    base_url = PAPER_BASE_URL
    feed = "iex"

    def __init__(self, key: str, secret: str) -> None:
        if LIVE_TRADING_ENABLED:
            raise LiveTradingDisabled("Live trading is compiled off.")
        from alpaca.trading.client import TradingClient

        self._key = key
        self._secret = secret
        self._trading = TradingClient(key, secret, paper=True)
        self._data = None

    def latest_quote(self, symbol: str) -> Quote:
        from alpaca.data.enums import DataFeed
        from alpaca.data.historical import StockHistoricalDataClient
        from alpaca.data.requests import StockLatestQuoteRequest

        if self._data is None:
            self._data = StockHistoricalDataClient(self._key, self._secret)
        request = StockLatestQuoteRequest(symbol_or_symbols=symbol, feed=DataFeed.IEX)
        quotes = self._data.get_stock_latest_quote(request)
        quote = quotes[symbol]
        return Quote(
            symbol=symbol,
            bid=float(quote.bid_price),
            ask=float(quote.ask_price),
            time=quote.timestamp,
            feed="iex",
        )

    def get_by_client_id(self, client_order_id: str) -> BrokerOrder | None:
        try:
            found = self._trading.get_order_by_client_id(client_order_id)
        except Exception:
            return None
        return _from_alpaca(found)

    def submit_limit(self, order: OrderIntent) -> BrokerOrder:
        from alpaca.trading.enums import OrderSide, TimeInForce
        from alpaca.trading.requests import LimitOrderRequest

        if order.order_type != "limit" or order.time_in_force != "day":
            raise OrderRejected("paper broker accepts DAY limit orders only")
        existing = self.get_by_client_id(order.client_order_id)
        if existing is not None:
            return existing
        self._refuse_margin_account()
        self._refuse_disallowed_configuration()
        request = LimitOrderRequest(
            symbol=order.symbol,
            qty=order.qty,
            side=OrderSide.BUY if order.side == "buy" else OrderSide.SELL,
            time_in_force=TimeInForce.DAY,
            limit_price=order.limit_price,
            client_order_id=order.client_order_id,
            extended_hours=False,
        )
        try:
            submitted = self._trading.submit_order(request)
        except Exception as exc:
            again = self.get_by_client_id(order.client_order_id)
            if again is not None:
                return again
            raise OrderRejected(str(exc)) from exc
        return _from_alpaca(submitted)

    def quantities(self) -> dict[str, float]:
        rows = self._trading.get_all_positions()
        return {row.symbol: float(row.qty) for row in rows}

    def equity(self) -> float:
        account = self._trading.get_account()
        return float(account.equity)

    def cash(self) -> float:
        account = self._trading.get_account()
        return float(account.cash)

    def _refuse_margin_account(self) -> None:
        account = self._trading.get_account()
        multiplier = str(getattr(account, "multiplier", "1") or "1")
        if multiplier not in {"1", "1.0"}:
            raise OrderRejected("This account has margin enabled. The book only trades cash.")
        if getattr(account, "shorting_enabled", False):
            raise OrderRejected("This account can short. The book does not.")

    def _refuse_disallowed_configuration(self) -> None:
        """Read Alpaca account configuration. Do not submit if margin, shorts, or options are on."""
        config = self._trading.get_account_configurations()
        multiplier = str(getattr(config, "max_margin_multiplier", "1") or "1")
        if multiplier not in {"1", "1.0"}:
            raise OrderRejected(
                f"max_margin_multiplier is {multiplier}. This book requires 1."
            )
        if not bool(getattr(config, "no_shorting", False)):
            raise OrderRejected("no_shorting is off. This book is long-only.")
        options_level = int(getattr(config, "max_options_trading_level", 0) or 0)
        if options_level != 0:
            raise OrderRejected(
                f"max_options_trading_level is {options_level}. Options stay off."
            )

    def daily_closes(self, symbols: list[str], start) -> dict[str, list[tuple]]:
        """IEX daily closes for a paper signal. No other feed is substituted."""
        from datetime import datetime, timezone

        from alpaca.data.enums import DataFeed
        from alpaca.data.historical import StockHistoricalDataClient
        from alpaca.data.requests import StockBarsRequest
        from alpaca.data.timeframe import TimeFrame

        if self._data is None:
            self._data = StockHistoricalDataClient(self._key, self._secret)
        request = StockBarsRequest(
            symbol_or_symbols=symbols,
            timeframe=TimeFrame.Day,
            start=datetime(start.year, start.month, start.day, tzinfo=timezone.utc),
            feed=DataFeed.IEX,
        )
        result = self._data.get_stock_bars(request)
        series: dict[str, list[tuple]] = {}
        for symbol in symbols:
            rows = []
            for bar in result.data.get(symbol, []):
                rows.append((bar.timestamp.date(), float(bar.close)))
            if len(rows) < 200 and symbol == "SPY":
                raise BrokerError(
                    "IEX returned fewer than 200 daily SPY closes. "
                    "The paper book will not fill that gap from another feed."
                )
            series[symbol] = rows
        return series

    def snapshot(self) -> tuple[float, float, dict[str, tuple[float, float]]]:
        account = self._trading.get_account()
        positions = {}
        for row in self._trading.get_all_positions():
            qty = float(row.qty)
            if qty > 0:
                positions[row.symbol] = (qty, float(row.avg_entry_price))
        return float(account.equity), float(account.cash), positions


def _from_alpaca(order) -> BrokerOrder:
    status = str(getattr(order, "status", "accepted"))
    if hasattr(status, "value"):
        status = status.value
    filled = getattr(order, "filled_avg_price", None)
    return BrokerOrder(
        client_order_id=order.client_order_id,
        symbol=order.symbol,
        side=str(getattr(order.side, "value", order.side)),
        qty=float(order.qty),
        limit_price=float(order.limit_price) if order.limit_price is not None else 0.0,
        status=str(status),
        broker_order_id=str(order.id),
        fill_price=float(filled) if filled not in (None, "") else None,
    )


def live_order_path() -> None:
    """The live path exists so a review can see it, and it always stops here."""
    raise LiveTradingDisabled(
        "Live trading is compiled off. This build has no live endpoint and the app cannot enable one."
    )


def build_broker(mode: str | None = None):
    requested = (mode or os.environ.get("ZIONX_MODE") or "mock").strip().lower()
    if requested == "live" or LIVE_TRADING_ENABLED:
        live_order_path()
    if requested == "paper":
        key = os.environ.get("ALPACA_API_KEY", "").strip()
        secret = os.environ.get("ALPACA_API_SECRET", "").strip()
        if not key or not secret:
            raise BrokerError(
                "Paper mode needs ALPACA_API_KEY and ALPACA_API_SECRET. "
                "Leave ZIONX_MODE=mock until those exist."
            )
        return AlpacaPaperBroker(key, secret)
    if requested == "mock":
        return MockBroker()
    raise BrokerError(f"Unknown mode {requested}. Use mock or paper.")
