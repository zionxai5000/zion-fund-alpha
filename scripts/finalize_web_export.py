#!/usr/bin/env python3
"""Make a static Expo export safe to publish, then refuse if it is not.

Adds noindex, robots.txt, and a plain-text build stamp. Fails if the
bundle contains a broker key, a service-role key, or another credential.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "mobile" / "src" / "data" / "alpaca-paper-snapshot.json"

FORBIDDEN = (
    re.compile(r"ALPACA_API_KEY\s*=\s*\S+"),
    re.compile(r"ALPACA_API_SECRET\s*=\s*\S+"),
    re.compile(r"SUPABASE_SERVICE_ROLE"),
    re.compile(r"sk_live_[0-9A-Za-z]"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"github_pat_[A-Za-z0-9_]"),
    re.compile(r"ghp_[A-Za-z0-9]{20,}"),
    re.compile(r"xox[baprs]-"),
    re.compile(r"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}"),
    re.compile(r"LIVE_TRADING_ENABLED\s*=\s*True"),
)

REQUIRED = (
    "Last updated",
    "Live trading is off",
    "Alpaca paper",
    "No real money",
    "not stored on this phone",
    "public page",
    "Past-price simulation",
    "SPY",
    "BIL",
    "Learn how this works",
    "This page is Strategy A. The plan in Learn is Strategy C, a different rule.",
    "See what tested mixes did in the past",
    "Nothing to approve",
    "New to investing",
    "I know the basics",
    "PROPOSED · not adopted · nothing placed",
    "Made-up example · not this account · not market data",
)

# Old practice book. These must not come back into the public export.
ABSENT = (
    "practice-sell-bil",
    "practice-buy-spy",
    "practice-bil-sep",
    "practice-spy-nov",
    "No Alpaca account is connected",
    "Paper keys are not configured",
    "no broker account",
    "Practice equity",
    "Practice fill",
    "752.1",
    "91.64",
    "Queen K",
    "97157",
    "$97,157",
    "Sell 80 BIL",
)

LEARN = ROOT / "mobile" / "src" / "learn"
RESULTS = ROOT / "mobile" / "src" / "app" / "(tabs)" / "results.tsx"
RESULTS_LINE = "This page is Strategy A. The plan in Learn is Strategy C, a different rule."
RESULTS_FORBIDDEN = ("5.21", "4.74", "10.56", "89.44", "2.35%", "4.26%")
LEARN_STATE = re.compile(r"""from\s+['\"][^'\"]*state['\"]|require\(\s*['\"][^'\"]*state['\"]""")
LEARN_ACTION = re.compile(r"\b(?:approve|toggleKill|reject|signApproval|createDeviceKey)\s*\(")
LEARN_TICKET = re.compile(r"\b(?:setTickets|tickets\s*:\s*\[|status:\s*['\"]pending['\"])")


def refuse_learn_module() -> None:
    if not LEARN.is_dir():
        raise SystemExit("Learn is missing")
    files = [path for path in LEARN.rglob("*") if path.suffix in {".ts", ".tsx"}]
    if not files:
        raise SystemExit("Learn has no source files")
    for path in files:
        text = path.read_text()
        if LEARN_STATE.search(text):
            raise SystemExit(f"Learn imports state: {path.relative_to(ROOT)}")
        if LEARN_ACTION.search(text):
            raise SystemExit(f"Learn calls a trading action: {path.relative_to(ROOT)}")
        if LEARN_TICKET.search(text):
            raise SystemExit(f"Learn creates a ticket: {path.relative_to(ROOT)}")
    results = RESULTS.read_text()
    if results.count(RESULTS_LINE) != 1:
        raise SystemExit("Results must contain the Strategy A line once")
    leaked = [token for token in RESULTS_FORBIDDEN if token in results]
    if leaked:
        raise SystemExit("Results has Strategy C figures: " + ", ".join(leaked))


def usd(value: float) -> str:
    return f"${value:,.2f}"


def snapshot_phrases() -> list[str]:
    data = json.loads(SNAPSHOT.read_text())
    if data.get("not_live") is not True:
        raise SystemExit("paper snapshot is not marked not_live")
    checked = re.search(r"checked from ZionX at (.+)$", data.get("source", ""))
    if not checked:
        raise SystemExit("paper snapshot is missing the check time")
    phrases = [
        data["account_number"],
        data["status"],
        usd(data["cash"]),
        usd(data["equity"]),
        usd(data["buying_power"]),
        usd(data["portfolio_value"]),
        checked.group(1),
    ]
    if not data["positions"] and not data["orders"] and data["open_order_count"] == 0:
        phrases.extend(["No positions", "No orders waiting", "No open orders"])
    return phrases


def stamp_from_source() -> str:
    text = (ROOT / "mobile" / "src" / "buildInfo.ts").read_text()
    match = re.search(r"LAST_UPDATED = '([^']+)'", text)
    if not match or match.group(1) == "pending":
        raise SystemExit("buildInfo.ts has no real Last updated stamp")
    return match.group(1)


VIEWPORT = "width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"


def insert_meta(html: str, stamp: str) -> str:
    if 'name="robots"' not in html and "name='robots'" not in html:
        html = html.replace(
            "<head>",
            '<head><meta name="robots" content="noindex, nofollow"/>',
            1,
        )
    if 'name="zion-build"' not in html:
        tag = f'<meta name="zion-build" content="{stamp}"/>'
        html = html.replace("<head>", "<head>" + tag, 1)
    html = re.sub(
        r'<meta name="viewport" content="[^"]*"\s*/?>',
        f'<meta name="viewport" content="{VIEWPORT}"/>',
        html,
        count=1,
    )
    if 'name="viewport"' not in html:
        html = html.replace(
            "<head>",
            f'<head><meta name="viewport" content="{VIEWPORT}"/>',
            1,
        )
    if 'name="robots"' not in html or 'name="zion-build"' not in html:
        raise SystemExit("could not add noindex or the build stamp to an html file")
    if "viewport-fit=cover" not in html:
        raise SystemExit("viewport-fit=cover is missing")
    return html


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("usage: finalize_web_export.py <dist>")
    dist = Path(sys.argv[1]).resolve()
    if not (dist / "index.html").is_file():
        raise SystemExit(f"no index.html in {dist}")

    refuse_learn_module()
    stamp = stamp_from_source()
    html_files = sorted(dist.rglob("*.html"))
    for path in html_files:
        path.write_text(insert_meta(path.read_text(), stamp))

    (dist / "robots.txt").write_text("User-agent: *\nDisallow: /\n")
    (dist / ".nojekyll").write_text("")
    (dist / "build.txt").write_text(stamp + "\n")

    files = [path for path in dist.rglob("*") if path.is_file()]
    blob = "\n".join(path.read_text(errors="ignore") for path in files)
    text_suffixes = {".js", ".html", ".json", ".txt", ".css", ".map"}
    text_blob = "\n".join(
        path.read_text(errors="ignore") for path in files if path.suffix.lower() in text_suffixes
    )
    for pattern in FORBIDDEN:
        found = pattern.search(blob)
        if found:
            raise SystemExit(f"refusing to publish: bundle matched {pattern.pattern}")
    snapshot_blob = SNAPSHOT.read_text()
    for pattern in FORBIDDEN:
        found = pattern.search(snapshot_blob)
        if found:
            raise SystemExit(f"refusing to publish: snapshot matched {pattern.pattern}")
    def bundle_has(blob: str, token: str) -> bool:
        if token in blob:
            return True
        # Metro sometimes escapes the middle dot and the minus sign in string literals.
        escaped = token.replace("·", r"\xb7").replace("−", r"\u2212")
        return escaped in blob

    missing = [token for token in (*REQUIRED, *snapshot_phrases(), stamp) if not bundle_has(text_blob, token)]
    if missing:
        raise SystemExit("paper bundle is missing: " + ", ".join(missing))
    present = [token for token in ABSENT if token in text_blob]
    if present:
        raise SystemExit("paper bundle still has practice data: " + ", ".join(present))
    index = (dist / "index.html").read_text()
    if "noindex" not in index or "viewport-fit=cover" not in index:
        raise SystemExit("index.html is missing noindex or viewport-fit=cover")
    if "100dvh" not in index or "100svh" not in index:
        raise SystemExit("index.html is missing the visible-viewport height")
    if "<script" not in index or "favicon" not in index:
        raise SystemExit("index.html is missing the script bundle or the favicon")
    js = "\n".join(path.read_text(errors="ignore") for path in dist.rglob("*.js"))
    if stamp not in js or "Last updated" not in js:
        raise SystemExit("the footer stamp is not in the javascript bundle")
    if "visualViewport" not in js:
        raise SystemExit("the javascript bundle does not bind visualViewport")
    print(f"public bundle ok, last updated {stamp}, {len(html_files)} html files")


if __name__ == "__main__":
    main()
