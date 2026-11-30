#!/usr/bin/env python3
"""Write the visible 'Last updated' stamp in America/Chicago. No secrets."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    when = datetime.now(ZoneInfo("America/Chicago"))
    stamp = when.strftime("%Y-%m-%d %H:%M") + " CST"
    info = ROOT / "mobile" / "src" / "buildInfo.ts"
    info.write_text(
        "// Rewritten by scripts/stamp_practice_site.py before every web export.\n"
        "// This is a clock reading, not a credential.\n"
        f"export const LAST_UPDATED = {stamp!r};\n"
    )
    public = ROOT / "mobile" / "public"
    public.mkdir(parents=True, exist_ok=True)
    (public / "build.txt").write_text(stamp + "\n")
    print(stamp)


if __name__ == "__main__":
    main()
