"""Makes the mark (a window with four panes) as favicon, app icons and maskable icon, light and dark.

Run from the repository root: python3 scripts/previews/icons.py
At 16 and 32 pixels the window is drawn on whole pixels (1 and 2 pixels to the unit), so that
it is still a window: a frame of two units, bars of two, four panes of 3 by 4.
"""
import io
import json
import struct
from pathlib import Path
from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parents[2] / "public"
INK, WHITE, BLUE, PAPER = "#131b24", "#ffffff", "#a6b9c8", "#f4f6f3"
LIGHT = {"frame": INK, "pane": WHITE}
DARK = {"frame": PAPER, "pane": INK}


def window(draw: ImageDraw.ImageDraw, x: float, y: float, u: float, colours: dict):
    """12 units wide, 14 high; the frame and the bars are 2 units, the panes 3 by 4."""
    def box(x0, y0, w, h, fill):
        draw.rectangle([round(x + x0 * u), round(y + y0 * u), round(x + (x0 + w) * u) - 1, round(y + (y0 + h) * u) - 1], fill=fill)
    box(0, 0, 12, 14, colours["frame"])
    for col in (2, 7):
        for row in (2, 8):
            box(col, row, 3, 4, colours["pane"])


def plain(size: int, colours: dict) -> Image.Image:
    """The window alone on nothing, on whole pixels: size is 16, 32 or 48."""
    unit = size // 16
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    window(ImageDraw.Draw(image), 2 * unit, 1 * unit, unit, colours)
    return image


def tile(size: int, background: str, share: float, colours: dict) -> Image.Image:
    """The window on a square of paper, `share` of the height, drawn large and brought down."""
    big = size * 4
    image = Image.new("RGB", (big, big), background)
    u = big * share / 14
    window(ImageDraw.Draw(image), (big - 12 * u) / 2, (big - 14 * u) / 2, u, colours)
    return image.resize((size, size), Image.LANCZOS)


def ico(images: list[Image.Image], path: Path):
    """An .ico of PNGs. Pillow would scale one image down, and the 16 must stay as it was drawn."""
    pngs = []
    for image in images:
        buffer = io.BytesIO()
        image.save(buffer, "PNG")
        pngs.append(buffer.getvalue())
    out = struct.pack("<HHH", 0, 1, len(pngs))
    offset = 6 + 16 * len(pngs)
    for image, data in zip(images, pngs):
        out += struct.pack("<BBBBHHII", image.width, image.height, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    path.write_bytes(out + b"".join(pngs))


def svg(colours: dict) -> str:
    return (
        f'<rect x="2" y="1" width="12" height="14" fill="{colours["frame"]}"/>'
        + "".join(
            f'<rect x="{x}" y="{y}" width="3" height="4" fill="{colours["pane"]}"/>'
            for x in (4, 9)
            for y in (3, 9)
        )
    )


def main():
    PUBLIC.mkdir(exist_ok=True)
    (PUBLIC / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">'
        f"<g>{svg(LIGHT)}</g>"
        '<style>#d{display:none}@media (prefers-color-scheme: dark){g{display:none}#d{display:inline}}</style>'
        f'<g id="d">{svg(DARK)}</g></svg>\n'
    )
    ico([plain(16, LIGHT), plain(32, LIGHT), plain(48, LIGHT)], PUBLIC / "favicon.ico")
    plain(32, LIGHT).save(PUBLIC / "icon-32.png")
    plain(32, DARK).save(PUBLIC / "icon-32-dark.png")
    tile(180, BLUE, 0.56, LIGHT).save(PUBLIC / "apple-touch-icon.png")
    tile(192, BLUE, 0.6, LIGHT).save(PUBLIC / "icon-192.png")
    tile(512, BLUE, 0.6, LIGHT).save(PUBLIC / "icon-512.png")
    # a maskable icon keeps its mark inside the middle 80 percent circle
    tile(512, BLUE, 0.46, LIGHT).save(PUBLIC / "icon-maskable-512.png")
    (PUBLIC / "site.webmanifest").write_text(
        json.dumps(
            {
                "name": "Minutes to go",
                "short_name": "Minutes to go",
                "start_url": "/",
                "display": "standalone",
                "background_color": PAPER,
                "theme_color": PAPER,
                "icons": [
                    {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                    {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                    {"src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
                ],
            },
            indent=2,
        )
        + "\n"
    )


main()
