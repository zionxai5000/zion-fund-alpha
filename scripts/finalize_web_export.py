#!/usr/bin/env python3
"""Make a static Expo export safe to publish, then refuse if it is not.

Adds noindex, robots.txt, and a plain-text build stamp. Fails if the
bundle contains a broker key, a service-role key, or another credential.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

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
    "Practice data",
    "Last updated",
    "Live trading is off",
    "SPY",
    "BIL",
)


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

    stamp = stamp_from_source()
    html_files = sorted(dist.rglob("*.html"))
    for path in html_files:
        path.write_text(insert_meta(path.read_text(), stamp))

    (dist / "robots.txt").write_text("User-agent: *\nDisallow: /\n")
    (dist / ".nojekyll").write_text("")
    (dist / "build.txt").write_text(stamp + "\n")

    blob = "\n".join(path.read_text(errors="ignore") for path in dist.rglob("*") if path.is_file())
    for pattern in FORBIDDEN:
        found = pattern.search(blob)
        if found:
            raise SystemExit(f"refusing to publish: bundle matched {pattern.pattern}")
    missing = [token for token in (*REQUIRED, stamp) if token not in blob]
    if missing:
        raise SystemExit("practice bundle is missing: " + ", ".join(missing))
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
