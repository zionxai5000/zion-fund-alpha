"""Command line. `live` is not a mode this entry point will run."""

from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import date, datetime, timezone
from pathlib import Path

from zionx.backtest import result_to_dict, run_backtest
from zionx.broker import build_broker
from zionx.config import DEFAULT_COST_BPS_PER_SIDE, DEFAULT_DEFENSIVE, RISKY_UNIVERSE
from zionx.data import load_panel
from zionx.store import SqliteStore


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="zionx", description="Alex's paper book")
    sub = parser.add_subparsers(dest="command", required=True)

    backtest = sub.add_parser("backtest", help="Walk-forward backtest on public daily bars")
    backtest.add_argument("--start", default="2006-01-01")
    backtest.add_argument("--end", default=date.today().isoformat())
    backtest.add_argument("--cost-bps", type=float, default=DEFAULT_COST_BPS_PER_SIDE)
    backtest.add_argument("--refresh", action="store_true")
    backtest.add_argument("--report", default="reports/backtest.md")

    run = sub.add_parser("run", help="Dry-run or paper session phase")
    run.add_argument("--phase", choices=("close", "verify", "execute", "auto"), default="auto")

    device = sub.add_parser("device", help="Register a device public key")
    device_sub = device.add_subparsers(dest="device_command", required=True)
    register = device_sub.add_parser("register")
    register.add_argument("public_key")
    register.add_argument("--label", default="iphone")

    args = parser.parse_args(argv)
    if args.command == "backtest":
        return _backtest(args)
    if args.command == "device":
        return _register(args)
    if args.command == "run":
        return _run(args)
    parser.error("unknown command")
    return 2


def _latest_signal_detail(panel) -> dict | None:
    from zionx.config import SMA_WINDOW
    from zionx.runner import latest_signal

    signal = latest_signal(panel)
    if signal is None:
        return None
    index = panel.dates.index(signal["signal_date"])
    window = panel.close["SPY"][index + 1 - SMA_WINDOW : index + 1]
    return {
        "signal_date": signal["signal_date"].isoformat(),
        "symbol": signal["symbol"],
        "close": round(signal["close"], 4),
        "sma_200": round(sum(window) / len(window), 4),
        "defensive": DEFAULT_DEFENSIVE,
    }


def _backtest(args) -> int:
    start = date.fromisoformat(args.start)
    end = date.fromisoformat(args.end)
    symbols = list(dict.fromkeys([*RISKY_UNIVERSE, DEFAULT_DEFENSIVE]))
    print(f"Loading {', '.join(symbols)} from Yahoo Finance…", file=sys.stderr)
    panel = load_panel(symbols, start, end, refresh=args.refresh)
    primary = run_backtest(panel, cost_bps=args.cost_bps)
    sensitivity = None
    if args.cost_bps != 5:
        sensitivity = run_backtest(panel, cost_bps=5)
    report_path = Path(args.report)
    json_path = report_path.with_suffix(".json")
    report_path.parent.mkdir(parents=True, exist_ok=True)
    signal = _latest_signal_detail(panel)
    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "latest_strategy_a": signal,
        "source": "Yahoo Finance chart API v8. close is split-adjusted. adj_close is total return.",
        "cost_bps_per_side": args.cost_bps,
        "window": {
            "data_start": panel.dates[0].isoformat(),
            "data_end": panel.dates[-1].isoformat(),
            "evaluation_start": primary["SPY"].entry_date.isoformat(),
            "evaluation_end": primary["SPY"].end_date.isoformat(),
            "years": primary["SPY"].years,
            "rows": len(panel.dates),
        },
        "rules": {
            "strategy_a": "Month-end close. Hold SPY when the split-adjusted close is above its 200-day average, else BIL. Trade the next session's close.",
            "strategy_b": "Month-end dual momentum. Top 2 of SPY QQQ IWM EFA TLT GLD with a 12-month total return above BIL. Unfilled halves stay in BIL.",
            "benchmark": "SPY buy-and-hold from the same entry date, same total-return series, same per-side cost on the entry.",
            "defensive": DEFAULT_DEFENSIVE,
        },
        "books": {name: result_to_dict(result) for name, result in primary.items()},
    }
    if sensitivity is not None:
        payload["books_5bps"] = {name: result_to_dict(result) for name, result in sensitivity.items()}
    json_path.write_text(json.dumps(payload, indent=2) + "\n")
    report_path.write_text(_markdown(payload))
    print(report_path)
    print(json_path)
    for name in ("A", "B", "SPY"):
        book = payload["books"][name]
        print(
            f"{name}: total {book['total_return']:.2%}  CAGR {book['cagr']:.2%}  "
            f"maxDD {book['max_drawdown']:.2%}  Sharpe {book['sharpe_rf0']:.2f}"
        )
    return 0


def _markdown(payload: dict) -> str:
    window = payload["window"]
    lines = [
        "# Walk-forward backtest",
        "",
        f"Generated {payload['generated_at']}.",
        "",
        payload["source"],
        "",
        f"Data {window['data_start']} to {window['data_end']} ({window['rows']} overlapping sessions).",
        f"Evaluation {window['evaluation_start']} to {window['evaluation_end']} ({window['years']:.2f} years).",
        f"Cost {payload['cost_bps_per_side']:.1f} bps per side, charged on the weight traded.",
        "",
        payload["rules"]["strategy_a"],
        payload["rules"]["strategy_b"],
        payload["rules"]["benchmark"],
        "",
        "Parameters were fixed before the run. Nothing was searched for on this window.",
        "",
        "| Book | Total return | CAGR | Max drawdown | Volatility | Sharpe rf=0 | Sharpe vs BIL | Rebalances | Time in risky |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for name in ("A", "B", "SPY"):
        book = payload["books"][name]
        lines.append(
            "| {name} | {total:.1%} | {cagr:.1%} | {dd:.1%} | {vol:.1%} | {s0:.2f} | {sb:.2f} | {reb} | {time:.0%} |".format(
                name=name,
                total=book["total_return"],
                cagr=book["cagr"],
                dd=book["max_drawdown"],
                vol=book["volatility"],
                s0=book["sharpe_rf0"],
                sb=book["sharpe_excess_bil"],
                reb=book["rebalances"],
                time=book["time_in_risky"],
            )
        )
    lines.append("")
    if "books_5bps" in payload:
        lines.append("Same window at 5 bps per side:")
        lines.append("")
        lines.append("| Book | Total return | CAGR | Max drawdown |")
        lines.append("| --- | ---: | ---: | ---: |")
        for name in ("A", "B", "SPY"):
            book = payload["books_5bps"][name]
            lines.append(
                f"| {name} | {book['total_return']:.1%} | {book['cagr']:.1%} | {book['max_drawdown']:.1%} |"
            )
        lines.append("")
    lines.append("## Yearly total return")
    lines.append("")
    years = [row["year"] for row in payload["books"]["SPY"]["yearly"]]
    lines.append("| Year | A | B | SPY |")
    lines.append("| ---: | ---: | ---: | ---: |")
    by_name = {
        name: {row["year"]: row["return"] for row in payload["books"][name]["yearly"]}
        for name in ("A", "B", "SPY")
    }
    for year in years:
        lines.append(
            f"| {year} | {by_name['A'].get(year, 0):.1%} | {by_name['B'].get(year, 0):.1%} | {by_name['SPY'].get(year, 0):.1%} |"
        )
    lines.append("")
    latest = payload.get("latest_strategy_a")
    if latest:
        lines.append(
            f"Latest completed month-end ({latest['signal_date']}): SPY closed at {latest['close']:.2f}, "
            f"the 200-day average was {latest['sma_200']:.2f}, so Strategy A holds {latest['symbol']}."
        )
        lines.append("")
    lines.append(
        "2008 starts on the June entry date, and 2026 runs through the last session in the file. "
        "These are historical simulations on public prices, not a paper-trading result and not a forecast."
    )
    lines.append("")
    return "\n".join(lines)


def _register(args) -> int:
    path = os.environ.get("ZIONX_DB", "data/zionx.sqlite")
    store = SqliteStore(path)
    store.register_device(args.public_key, args.label, datetime.now(timezone.utc))
    print(f"Registered {args.label} in {path}")
    return 0


def _run(args) -> int:
    mode = os.environ.get("ZIONX_MODE", "mock").strip().lower() or "mock"
    if mode == "live":
        print("Refusing to run: live trading is compiled off.", file=sys.stderr)
        return 2
    if mode == "paper" and not (
        os.environ.get("ALPACA_API_KEY", "").strip() and os.environ.get("ALPACA_API_SECRET", "").strip()
    ):
        print("No Alpaca paper keys. Staying in mock.", file=sys.stderr)
        mode = "mock"
    try:
        broker = build_broker(mode)
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        return 2
    print(f"Phase {args.phase}. Mode {mode}. Broker {broker.base_url}. No order is sent without an approved ticket.")
    if mode == "mock" and args.phase in {"execute", "auto"}:
        print("Mock mode has no approved tickets unless you have signed one into the local ledger.")
    path = os.environ.get("ZIONX_DB", "data/zionx.sqlite")
    store = SqliteStore(path)
    now = datetime.now(timezone.utc)
    if args.phase in {"verify", "auto"}:
        approved = store.verify_pending_signatures(now)
        print(f"Verified signatures: {len(approved)}")
    if args.phase in {"close", "auto"}:
        _close(store, broker, now)
    if args.phase == "execute":
        print("Execute sends orders only for tickets that are already approved, and only during the regular session.")
        pending = store.list_by_status("approved")
        print(f"Approved tickets waiting: {len(pending)}")
    return 0


def _panel_from_iex(broker, symbols: list[str]):
    """Paper signals are computed from IEX daily closes, not from the public backtest file."""
    from datetime import timedelta

    from zionx.strategies import Panel

    if "SPY" not in symbols:
        raise RuntimeError("Strategy A needs SPY on the IEX feed.")
    start = date.today() - timedelta(days=500)
    series = broker.daily_closes(["SPY"], start)
    rows = series["SPY"]
    dates = [day for day, _close in rows]
    values = [close for _day, close in rows]
    # Strategy A reads the split-aware price series. Total-return comparison stays in the backtest.
    return Panel(dates=dates, close={"SPY": values}, adj_close={"SPY": values})


def _close(store: SqliteStore, broker, now: datetime) -> None:
    from zionx.config import RISKY_UNIVERSE
    from zionx.data import load_panel
    from zionx.risk import AccountSnap, Position
    from zionx.runner import file_strategy_proposal, latest_signal, nightly_reconcile

    local = {symbol: qty for symbol, (qty, _avg) in store.positions().items()}
    result = nightly_reconcile(local, broker.quantities())
    store.audit("runner", "reconcile", {"ok": result.ok, "mismatches": list(result.mismatches)}, now)
    if not result.ok:
        print("Reconcile mismatch. No new proposal.")
        for line in result.mismatches:
            print(f"  {line}")
        return
    symbols = list(dict.fromkeys([*RISKY_UNIVERSE, DEFAULT_DEFENSIVE]))
    if getattr(broker, "feed", "") == "iex":
        panel = _panel_from_iex(broker, symbols)
        print("Signal uses Alpaca IEX daily closes.")
    else:
        panel = load_panel(symbols, date(2006, 1, 1), date.today())
        print("Mock signal uses public daily bars. Paper mode will not.")
    signal = latest_signal(panel, DEFAULT_DEFENSIVE)
    if signal is None:
        print("Not enough history for a month-end signal.")
        return
    print(
        f"Strategy A {signal['signal_date'].isoformat()}: SPY close {signal['close']:.2f} -> {signal['symbol']}"
    )
    if any(item.payload.get("strategy") == "A" for item in store.list_by_status("pending")):
        print("A proposal is already waiting for a signature. No second ticket.")
        return
    equity, cash, held = broker.snapshot()
    positions = {
        symbol: Position(symbol, qty, avg) for symbol, (qty, avg) in held.items()
    }
    account = AccountSnap(equity, cash, None, None, positions)
    prices = {symbol: avg for symbol, (_qty, avg) in held.items()}
    prices[signal["symbol"]] = signal["close"]
    proposal_id = file_strategy_proposal(store, account, prices, signal, now, DEFAULT_DEFENSIVE)
    if proposal_id is None:
        print("Book already matches the signal. No ticket.")
        return
    print(f"Filed proposal {proposal_id}. It stays pending until the device signs it.")
    from zionx.supabase_rest import sync_row

    stored = store.read_proposal(proposal_id)
    outcome = sync_row(
        "proposals",
        {
            "id": stored.id,
            "strategy": "A",
            "status": stored.status,
            "nonce": stored.nonce,
            "payload_hash": stored.payload_hash,
            "rationale": stored.payload.get("rationale", ""),
            "payload": stored.payload,
            "created_at": stored.created_at.isoformat(),
            "expires_at": stored.expires_at.isoformat(),
        },
    )
    if outcome["sent"]:
        print("Copied the proposal to Supabase.")
    else:
        print("Supabase is not configured. The ticket is in the local ledger only.")
