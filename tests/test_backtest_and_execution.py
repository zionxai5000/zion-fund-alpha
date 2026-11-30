from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from zionx.backtest import run_backtest, simulate, turnover_cost
from zionx.broker import LiveTradingDisabled, MockBroker, build_broker
from zionx.config import LIVE_TRADING_ENABLED
from zionx.orders import Quote, client_order_id, limit_from_quote
from zionx.reconcile import reconcile
from zionx.risk import AccountSnap, Position, RiskState
from zionx.runner import execute_ticket, file_strategy_proposal
from zionx.store import SqliteStore
from zionx.strategies import Panel

ET = ZoneInfo("America/New_York")


def business_days(start: date, count: int) -> list[date]:
    days = []
    cursor = start
    while len(days) < count:
        if cursor.weekday() < 5:
            days.append(cursor)
        cursor += timedelta(days=1)
    return days


def test_benchmark_matches_adjusted_close_and_costs_are_per_side():
    dates = business_days(date(2019, 1, 2), 40)
    spy_adj = [100.0 * (1.002**index) for index in range(len(dates))]
    bil_adj = [50.0 * (1.0001**index) for index in range(len(dates))]
    close = {"SPY": [100.0] * len(dates), "BIL": [50.0] * len(dates)}
    adjusted = {"SPY": spy_adj, "BIL": bil_adj}
    book = Panel(dates, close, adjusted)
    result = simulate(book, {5: {"SPY": 1.0}}, 5, 10.0, "BIL", "SPY")
    expected = (1.0 - 0.001) * spy_adj[-1] / spy_adj[5]
    assert result.final_equity == pytest.approx(expected)
    assert result.final_equity != pytest.approx(close["SPY"][-1] / close["SPY"][5])

    cheap = simulate(book, {5: {"SPY": 1.0}}, 5, 0.0, "BIL", "SPY")
    costly = simulate(book, {5: {"SPY": 1.0}}, 5, 50.0, "BIL", "SPY")
    assert costly.final_equity < cheap.final_equity
    assert turnover_cost({}, {"SPY": 1.0}, 10) == pytest.approx(0.001)
    assert turnover_cost({"SPY": 1.0}, {"BIL": 1.0}, 10) == pytest.approx(0.002)


def test_walk_forward_trades_the_session_after_the_signal():
    dates = business_days(date(2018, 1, 2), 420)
    close = {}
    adjusted = {}
    for symbol in ("SPY", "QQQ", "IWM", "EFA", "TLT", "GLD", "BIL"):
        values = [100.0 + index * 0.05 for index in range(len(dates))]
        close[symbol] = values
        adjusted[symbol] = [value * 1.01 for value in values]
    # Push SPY's price through the average late, and leave the total-return path smooth.
    for index in range(260, len(dates)):
        close["SPY"][index] = 160.0
    book = Panel(dates, close, adjusted)
    results = run_backtest(book, cost_bps=10)
    assert results["A"].entry_date == results["B"].entry_date == results["SPY"].entry_date
    assert results["SPY"].rebalances == 1
    assert results["A"].entry_date > dates[250]


def test_client_order_ids_are_stable_and_replay_does_not_fill_twice():
    first = client_order_id("a" * 32, "SPY", "buy")
    assert first == client_order_id("a" * 32, "SPY", "buy")
    assert first != client_order_id("b" * 32, "SPY", "buy")
    assert len(first) <= 48

    broker = MockBroker(cash=10_000)
    from zionx.orders import OrderIntent

    quote = Quote("SPY", 100.0, 100.1, datetime(2026, 12, 1, 20, 0, tzinfo=ET), "mock")
    intent = OrderIntent(
        "SPY",
        "buy",
        10,
        limit_from_quote("buy", quote.bid, quote.ask),
        first,
        quote=quote,
    )
    broker.submit_limit(intent)
    broker.submit_limit(intent)
    assert broker.submit_count == 1
    assert broker.quantities()["SPY"] == pytest.approx(10)


def test_execution_refuses_an_unsigned_ticket_and_a_blocked_buy(tmp_path):
    store = SqliteStore(tmp_path / "book.sqlite")
    now = datetime(2026, 12, 1, 17, 0, tzinfo=ET)
    signal = {"signal_date": date(2026, 11, 30), "symbol": "SPY", "targets": {"SPY": 1.0, "BIL": 0.0}, "close": 450.0}
    account = AccountSnap(100_000, 100_000, 100_000, 100_000, {})
    proposal_id = file_strategy_proposal(store, account, {"SPY": 100.0}, signal, now)
    assert proposal_id is not None
    broker = MockBroker()
    proposal = store.read_proposal(proposal_id)
    session = datetime(2026, 12, 1, 15, 0, tzinfo=ET)
    quotes = {"SPY": Quote("SPY", 100.0, 100.0, session - timedelta(minutes=1), "mock")}
    with pytest.raises(Exception):
        execute_ticket(
            store,
            broker,
            proposal.id,
            proposal.payload,
            RiskState(100_000),
            account,
            quotes,
            session,
            "mock",
        )
    assert broker.submit_count == 0
    assert store.read_proposal(proposal_id).status == "pending"

    from zionx.approval import approval_message, generate_device_key, sign_message

    private, public = generate_device_key()
    store.register_device(public, "iphone", now)
    signature = sign_message(private, approval_message(proposal.id, proposal.nonce, proposal.payload_hash))
    store.approve_atomic(proposal.id, proposal.nonce, signature, public, now)
    losing = AccountSnap(97_000, 97_000, 100_000, 100_000, {})
    state, decision = execute_ticket(
        store,
        broker,
        proposal.id,
        proposal.payload,
        RiskState(100_000),
        losing,
        quotes,
        session,
        "mock",
    )
    assert decision.code == "day_loss"
    assert broker.submit_count == 0
    assert store.read_proposal(proposal_id).status == "approved"
    assert state.orders_today == 0


def test_paper_client_refuses_margin_and_does_not_use_the_old_sdk():
    from types import SimpleNamespace

    from zionx.broker import AlpacaPaperBroker, OrderRejected

    broker = AlpacaPaperBroker.__new__(AlpacaPaperBroker)
    broker._trading = SimpleNamespace(
        get_account=lambda: SimpleNamespace(multiplier="2", shorting_enabled=False)
    )
    with pytest.raises(OrderRejected):
        broker._refuse_margin_account()
    broker._trading = SimpleNamespace(
        get_account=lambda: SimpleNamespace(multiplier="1", shorting_enabled=True)
    )
    with pytest.raises(OrderRejected):
        broker._refuse_margin_account()
    broker._trading = SimpleNamespace(
        get_account_configurations=lambda: SimpleNamespace(
            max_margin_multiplier="1",
            no_shorting=False,
            max_options_trading_level=0,
        )
    )
    with pytest.raises(OrderRejected):
        broker._refuse_disallowed_configuration()
    broker._trading = SimpleNamespace(
        get_account_configurations=lambda: SimpleNamespace(
            max_margin_multiplier="2",
            no_shorting=True,
            max_options_trading_level=0,
        )
    )
    with pytest.raises(OrderRejected):
        broker._refuse_disallowed_configuration()
    broker._trading = SimpleNamespace(
        get_account_configurations=lambda: SimpleNamespace(
            max_margin_multiplier="1",
            no_shorting=True,
            max_options_trading_level=2,
        )
    )
    with pytest.raises(OrderRejected):
        broker._refuse_disallowed_configuration()

    root = Path(__file__).resolve().parents[1]
    for path in (root / "src").rglob("*.py"):
        text = path.read_text()
        assert "alpaca_trade_api" not in text
        assert "DataFeed.SIP" not in text
        assert "https://api.alpaca.markets" not in text
    broker_source = (root / "src" / "zionx" / "broker.py").read_text()
    assert "extended_hours=False" in broker_source
    assert "DataFeed.IEX" in broker_source


def test_supabase_is_off_without_credentials(monkeypatch):
    from zionx.supabase_rest import build_upsert, service_config

    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY", raising=False)
    assert service_config() is None
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co/")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "service-role")
    request = build_upsert("proposals", {"id": "abc"})
    assert request is not None
    assert request.full_url == "https://example.supabase.co/rest/v1/proposals"


def test_reconcile_halts_on_a_mismatch_and_live_cannot_be_enabled(monkeypatch):
    assert reconcile({"SPY": 1}, {"SPY": 1}).ok
    mismatch = reconcile({"SPY": 1}, {"SPY": 2})
    assert mismatch.halt and not mismatch.ok

    monkeypatch.setenv("LIVE_TRADING_ENABLED", "true")
    monkeypatch.setenv("ZIONX_MODE", "live")
    with pytest.raises(LiveTradingDisabled):
        build_broker("live")
    with pytest.raises(LiveTradingDisabled):
        build_broker()
    assert LIVE_TRADING_ENABLED is False
    from zionx.broker import AlpacaPaperBroker

    paper = AlpacaPaperBroker("key", "secret")
    assert paper._trading._base_url.value == "https://paper-api.alpaca.markets"

    root = Path(__file__).resolve().parents[1]
    banned = []
    for folder in ("src", ".github", "mobile/src"):
        for path in (root / folder).rglob("*"):
            if path.suffix not in {".py", ".yml", ".yaml", ".ts", ".tsx"}:
                continue
            text = path.read_text(errors="ignore")
            if "paper=False" in text or "paper = False" in text or "LIVE_TRADING_ENABLED = True" in text:
                banned.append(str(path))
    assert banned == []


def test_approved_ticket_submits_once(tmp_path):
    store = SqliteStore(tmp_path / "book.sqlite")
    now = datetime(2026, 12, 1, 18, 0, tzinfo=ET)
    from zionx.approval import approval_message, generate_device_key, sign_message

    private, public = generate_device_key()
    store.register_device(public, "iphone", now)
    account = AccountSnap(
        10_000,
        10_000,
        10_000,
        10_000,
        {},
    )
    signal = {"signal_date": date(2026, 11, 30), "symbol": "SPY", "targets": {"SPY": 1.0}, "close": 100.0}
    proposal_id = file_strategy_proposal(store, account, {"SPY": 100.0}, signal, now)
    proposal = store.read_proposal(proposal_id)
    signature = sign_message(private, approval_message(proposal.id, proposal.nonce, proposal.payload_hash))
    store.approve_atomic(proposal.id, proposal.nonce, signature, public, now)
    broker = MockBroker(cash=10_000)
    session = datetime(2026, 12, 1, 15, 0, tzinfo=ET)
    quotes = {"SPY": Quote("SPY", 100.0, 100.0, session - timedelta(minutes=1), "mock")}
    state, decision = execute_ticket(
        store, broker, proposal.id, proposal.payload, RiskState(10_000), account, quotes, session, "mock"
    )
    assert decision.allowed
    assert broker.submit_count == 1
    assert store.read_proposal(proposal_id).status == "consumed"
    assert state.orders_today == 1
    # A second attempt is not a second fill. The ticket is no longer approved.
    with pytest.raises(Exception):
        execute_ticket(
            store, broker, proposal.id, proposal.payload, state, account, quotes, session, "mock"
        )
    assert broker.submit_count == 1
