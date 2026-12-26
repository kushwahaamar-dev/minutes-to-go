"""Opens the built page, moves the clock and checks that the count and the lit share of the picture fall.

    npm run build
    python3 tests/browser/clock.py [PORT]

It serves dist/ with `vite preview` on the port (default 44301), runs Chromium on the real graphics
card, and stops only the server it started. Needs Python Playwright, Pillow and numpy.
"""
import datetime, io, re, subprocess, sys, time
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44301
BASE = f"http://127.0.0.1:{PORT}"

INK = (0x13, 0x1B, 0x24)  # lit streets by day
LIGHT = (0xEA, 0xFB, 0xF5)  # lit streets by night


def share_of(png: bytes, colour, tolerance=100) -> float:
    """The part of the picture that is within `tolerance` of the colour of lit streets."""
    pixels = np.asarray(Image.open(io.BytesIO(png)).convert("RGB")).astype(int)
    near = np.abs(pixels - np.array(colour)).sum(axis=2) < tolerance
    return float(near.mean())


def read(page):
    figure = int(page.inner_text(".clock .figure").replace(",", ""))
    streets = int(re.search(r"(\d+)% of the streets", page.inner_text(".clock .count")).group(1))
    return figure, streets


def settle(page, previous=None):
    """Waits for the count to show an answer that is not `previous`, then for the map to catch up."""
    for _ in range(80):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and (previous is None or read(page) != previous):
            break
    page.wait_for_timeout(900)


def go_to(page, minute_target, key_steps):
    page.locator(".skyline").focus()
    for _ in range(abs(key_steps)):
        page.keyboard.press("ArrowRight" if key_steps > 0 else "ArrowLeft")
    return minute_target


def main():
    if not (ROOT / "dist/index.html").exists():
        sys.exit("run npm run build first")
    server = subprocess.Popen(
        [str(ROOT / "node_modules/.bin/vite"), "preview", "--port", str(PORT), "--strictPort"],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        time.sleep(2)
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 9, 0))
            problems = []
            page.on("pageerror", lambda e: problems.append(str(e)))
            page.goto(f"{BASE}/new-york#d=2026-12-23&t=14:00")
            settle(page)
            map_box = page.locator(".mapview .canvas").bounding_box()
            shot = lambda: page.screenshot(clip=map_box)

            requests = []
            page.on("request", lambda r: requests.append(r.url))

            at_14 = read(page)
            lit_14 = share_of(shot(), INK)
            print("14:00  count", at_14[0], "streets", at_14[1], "% lit picture", round(lit_14 * 100, 1), "%")

            go_to(page, 16, 8)  # eight quarter hours on
            settle(page, at_14)
            at_16 = read(page)
            lit_16 = share_of(shot(), INK)
            print("16:00  count", at_16[0], "streets", at_16[1], "% lit picture", round(lit_16 * 100, 1), "%")

            go_to(page, 17, 4)
            settle(page, at_16)
            at_17 = read(page)
            lit_17 = share_of(shot(), LIGHT)
            print("17:00  count", at_17[0], "streets", at_17[1], "% lit picture (night)", round(lit_17 * 100, 1), "%")

            go_to(page, 23, 24)
            settle(page, at_17)
            at_23 = read(page)
            lit_23 = share_of(shot(), LIGHT)
            print("23:00  count", at_23[0], "streets", at_23[1], "% lit picture (night)", round(lit_23 * 100, 1), "%")
            browser.close()

        assert at_16[0] < at_14[0], "the count did not fall from 14:00 to 16:00"
        assert at_16[1] < at_14[1], "the share of streets did not fall from 14:00 to 16:00"
        assert lit_16 < lit_14, "the lit part of the picture did not fall from 14:00 to 16:00"
        assert at_23[0] < at_17[0], "the count did not fall from 17:00 to 23:00"
        assert at_23[1] < at_17[1], "the share of streets did not fall from 17:00 to 23:00"
        assert lit_23 < lit_17, "the lit part of the picture did not fall from 17:00 to 23:00"
        assert lit_17 > 0.01 and lit_14 > 0.01, "nothing was lit to begin with: the picture was not read"
        assert not requests, f"moving the clock made requests: {requests}"
        assert not problems, problems
        print("ok")
    finally:
        server.terminate()
        server.wait(10)


main()
