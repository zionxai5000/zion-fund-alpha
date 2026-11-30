"""Build neon Zion Fund Alpha icons from the official gold logo.

The gold file is kept unchanged. Tubes are recolored with the House of Zion
gradient and a soft green and blue glow. The mark is not redrawn.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageFilter

SOURCE_CANDIDATES = [
    Path("/home/ubuntu/.cursor/projects/agent-repos-tmp-1b107aef3436d90b/uploads/zion-fund-alpha-logo_71f9.png"),
    Path("/agent/uploads/zion-fund-alpha-logo.png"),
]
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "mobile" / "assets"
BRAND = OUT / "brand"
VOID = (4, 7, 10, 255)
GREEN = (43, 232, 106)
CYAN = (43, 212, 245)
BLUE = (46, 140, 255)


def _source() -> Path:
    if len(sys.argv) > 1:
        path = Path(sys.argv[1])
        if not path.exists():
            raise SystemExit(f"Official logo was not found at {path}.")
        return path
    for path in SOURCE_CANDIDATES:
        if path.exists():
            return path
    raise SystemExit("Official logo was not found. Refusing to draw a substitute.")


def _lerp(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))  # type: ignore[return-value]


def _gradient(t: float) -> tuple[int, int, int]:
    if t < 0.5:
        return _lerp(GREEN, CYAN, t / 0.5)
    return _lerp(CYAN, BLUE, (t - 0.5) / 0.5)


def _is_tube(pixel: tuple[int, ...]) -> float:
    red, green, blue = pixel[:3]
    warmth = red - blue
    if warmth < 28 or red < 80 or green < 55:
        return 0.0
    return max(0.0, min(1.0, warmth / 90))


def _mark_box(image: Image.Image) -> tuple[int, int, int, int]:
    width, height = image.size
    pixels = image.load()
    rows: list[tuple[int, int, int]] = []
    for y in range(height):
        xs = [x for x in range(width) if _is_tube(pixels[x, y]) > 0.35]
        if len(xs) > 8:
            rows.append((y, min(xs), max(xs)))
    if not rows:
        raise SystemExit("Could not find the gold mark.")
    blocks: list[list[tuple[int, int, int]]] = [[rows[0]]]
    for row in rows[1:]:
        if row[0] - blocks[-1][-1][0] > 8:
            blocks.append([row])
        else:
            blocks[-1].append(row)
    top = blocks[0]
    pad = 18
    left = min(item[1] for item in top)
    right = max(item[2] for item in top)
    return (
        max(0, left - pad),
        max(0, top[0][0] - pad),
        min(width, right + pad + 1),
        min(height, top[-1][0] + pad + 1),
    )


def neonize(logo: Image.Image) -> Image.Image:
    width, height = logo.size
    pixels = logo.load()
    sharp = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    out = sharp.load()
    for y in range(height):
        for x in range(width):
            strength = _is_tube(pixels[x, y])
            if strength <= 0:
                continue
            red, green, blue = _gradient(x / max(width - 1, 1))
            out[x, y] = (red, green, blue, int(255 * strength))
    mask = sharp.getchannel("A")
    green_glow = Image.new("RGBA", (width, height), (*GREEN, 0))
    green_glow.putalpha(mask.filter(ImageFilter.GaussianBlur(22)))
    blue_glow = Image.new("RGBA", (width, height), (*BLUE, 0))
    blue_glow.putalpha(mask.filter(ImageFilter.GaussianBlur(46)))
    plate = Image.new("RGBA", (width, height), VOID)
    plate.alpha_composite(blue_glow)
    plate.alpha_composite(green_glow)
    plate.alpha_composite(sharp)
    return plate


def _square(image: Image.Image) -> Image.Image:
    side = max(image.size)
    canvas = Image.new("RGBA", (side, side), VOID)
    canvas.paste(image, ((side - image.width) // 2, (side - image.height) // 2), image)
    return canvas


def _save(image: Image.Image, path: Path, size: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.resize((size, size), Image.Resampling.LANCZOS).save(path, "PNG")


def main() -> None:
    source = _source()
    gold = Image.open(source).convert("RGBA")
    BRAND.mkdir(parents=True, exist_ok=True)
    gold.save(BRAND / "logo-gold.png")
    gold.save(BRAND / "logo-full.png")
    neon = neonize(gold)
    neon.save(BRAND / "logo-neon.png")
    print(f"gold kept {gold.size} neon {neon.size}")

    mark = _square(neon.crop(_mark_box(gold)))
    _save(mark, OUT / "icon.png", 1024)
    _save(mark, OUT / "favicon.png", 48)
    _save(mark, OUT / "android-icon-monochrome.png", 1024)

    foreground = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    fitted = mark.resize((720, 720), Image.Resampling.LANCZOS)
    foreground.paste(fitted, ((1024 - 720) // 2, (1024 - 720) // 2), fitted)
    foreground.save(OUT / "android-icon-foreground.png")
    Image.new("RGBA", (1024, 1024), VOID).save(OUT / "android-icon-background.png")

    splash = Image.new("RGBA", (1284, 2778), VOID)
    word = neon.copy()
    word.thumbnail((1000, 1000), Image.Resampling.LANCZOS)
    splash.paste(word, ((1284 - word.width) // 2, (2778 - word.height) // 2), word)
    splash.save(OUT / "splash.png")
    print("wrote neon icons, splash, and favicon")


if __name__ == "__main__":
    main()
