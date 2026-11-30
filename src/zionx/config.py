"""Fixed rules for this build.

LIVE_TRADING_ENABLED is a source constant. It is not read from the environment
and there is no setter. The phone has no control that changes it.
"""

from __future__ import annotations

LIVE_TRADING_ENABLED: bool = False

ALLOWLIST: tuple[str, ...] = (
    "SPY",
    "QQQ",
    "IWM",
    "EFA",
    "TLT",
    "GLD",
    "BIL",
    "SGOV",
)
RISKY_UNIVERSE: tuple[str, ...] = ("SPY", "QQQ", "IWM", "EFA", "TLT", "GLD")
DEFENSIVE_CHOICES: tuple[str, ...] = ("BIL", "SGOV")
DEFAULT_DEFENSIVE = "BIL"

SMA_WINDOW = 200
MOMENTUM_MONTHS = 12
TOP_N = 2

# Conservative end of the 5–10 bps band. The report also runs 5 bps.
DEFAULT_COST_BPS_PER_SIDE = 10.0

DAY_LOSS_LIMIT = -0.02
WEEK_LOSS_LIMIT = -0.04
PEAK_DRAWDOWN_LIMIT = -0.10
MAX_ORDERS_PER_DAY = 6
MAX_CONSECUTIVE_REJECTS = 3
STALE_QUOTE_SECONDS = 15 * 60
APPROVAL_MAX_AGE = 24 * 60 * 60

QUOTE_FEED = "iex"
PAPER_BASE_URL = "https://paper-api.alpaca.markets"
APPROVAL_MESSAGE_PREFIX = "zionx-approve-v1"

# Actors that are never allowed to sign or to submit.
MODEL_ACTORS = frozenset({"llm", "ai", "assistant", "model", "agent"})
