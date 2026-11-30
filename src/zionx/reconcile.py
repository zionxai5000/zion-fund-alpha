"""Nightly comparison of the local ledger with the broker. A mismatch halts."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ReconcileResult:
    ok: bool
    halt: bool
    mismatches: tuple[str, ...]


def reconcile(
    local_qty: dict[str, float],
    broker_qty: dict[str, float],
    tolerance: float = 0.0001,
) -> ReconcileResult:
    symbols = sorted(set(local_qty) | set(broker_qty))
    mismatches: list[str] = []
    for symbol in symbols:
        local = float(local_qty.get(symbol, 0.0))
        broker = float(broker_qty.get(symbol, 0.0))
        if abs(local) <= tolerance and abs(broker) <= tolerance:
            continue
        if abs(local - broker) > tolerance:
            mismatches.append(f"{symbol}: ledger {local:.4f}, broker {broker:.4f}")
    if mismatches:
        return ReconcileResult(False, True, tuple(mismatches))
    return ReconcileResult(True, False, ())
