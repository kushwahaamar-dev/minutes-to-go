"""The map keeps its height while the hour moves, and the sentence keeps two lines (three in German, French and Italian).

    npm run build
    python3 tests/browser/layout.py [PORT]

Drags the hour from 00:00 to 24:00 in New York, Cologne on a public holiday, Paris and Bologna at 360 and 390 px
and says how many different heights the map had. Then counts the lines of the sentence for every city and every
number of minutes at 360 and 390 px.
"""
import datetime, os, sys
from pathlib import Path
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

from preview import preview

ROOT = Path(__file__).resolve().parents[2]
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44304
ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
CASES = [
    ("new-york", "America/New_York", "d=2026-12-23"),
    ("cologne", "Europe/Berlin", "d=2026-12-25"),
    ("paris", "Europe/Paris", "d=2026-12-23"),
    ("bologna", "Europe/Rome", "d=2026-12-23"),
]
SIZES = [(360, 740), (390, 844)]


def open_page(browser, base, path, size, zone):
    page = browser.new_context(viewport={"width": size[0], "height": size[1]}, timezone_id=zone, locale="en-US", has_touch=True, is_mobile=True).new_page()
    page.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 14, 0, tzinfo=ZoneInfo(zone)))
    page.goto(base + path)
    page.wait_for_selector(".mapview")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    page.wait_for_timeout(1200)
    return page


def main():
    problems = []

    def check(ok, what):
        if not ok:
            problems.append(what)
            print("FAILED:", what)

    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS)
        for city, zone, day in CASES:
            for size in SIZES:
                page = open_page(browser, base, f"/{city}#{day}&t=00:00", size, zone)
                box = page.locator(".skyline canvas").bounding_box()
                heights = {}
                shown = set()
                lines = set()
                y = box["y"] + box["height"] / 2
                page.evaluate("window.__d = 0")
                for q in range(97):
                    page.mouse.move(box["x"] + 1 + (box["width"] - 2) * q / 96, y)
                    if q == 0:
                        page.mouse.down()
                    page.wait_for_timeout(25)
                    heights[q] = page.evaluate("document.querySelector('.map').getBoundingClientRect().height")
                    shown.add(page.get_attribute(".skyline", "aria-valuenow"))
                    lines.add(page.evaluate("Math.round(document.querySelector('.count p').getBoundingClientRect().height)"))
                page.mouse.up()
                seen = sorted(set(heights.values()))
                print(f"{city} {size[0]}x{size[1]}: map heights {seen}")
                check(len(shown) > 70, f"{city}: the drag reached only {len(shown)} different times")
                print("   count block heights", sorted(lines))
                check(len(seen) == 1, f"{city} at {size}: the map had {len(seen)} heights: {seen}")
                page.context.close()
        # The sentence takes two lines for every city and every number of minutes (three in German, French and Italian).
        cities = sorted(c for c in os.listdir(ROOT / "dist") if (ROOT / "dist" / c / "index.html").exists() and c not in ("after-dark", "how"))
        for size in SIZES:
            for city in cities:
                page = open_page(browser, base, f"/{city}", size, "Europe/Paris")
                for minutes in (2, 3, 5, 10, 15):
                    page.select_option(".sentence select", str(minutes))
                    page.wait_for_timeout(60)
                    lines = page.evaluate("(() => { const h = document.querySelector('.sentence h1'); return Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)); })()")
                    # German, French and Italian need a third line beside two 44 px buttons; the sentence is set smaller there.
                    most = 3 if city in ("de", "fr", "it") else 2
                    check(lines <= most, f"{city} at {size}, {minutes} minutes: the sentence has {lines} lines")
                page.context.close()
        # A sheet covers the figure whole or leaves it whole, and a lowered one leaves the buttons free.
        for size in [(390, 844), (360, 740), (768, 1024)]:
            def opened(how):
                page = open_page(browser, base, "/new-york", size, "America/New_York")
                how(page)
                page.wait_for_timeout(500)
                return page

            def find_corner(page):
                page.click("button[aria-label='Find a place']")
                page.fill(".find input", "times sq")
                page.click(".find .results button >> nth=0")
                page.wait_for_selector(".near-row")
                page.wait_for_timeout(500)

            ways = {
                "find": lambda pg: pg.click("button[aria-label='Find a place']"),
                "menu": lambda pg: pg.click("button[aria-label='Menu']"),
                "city": lambda pg: pg.click("button.pick"),
                "filters": lambda pg: pg.click(".filters-button"),
                "corner": find_corner,
            }
            for name, how in ways.items():
                page = opened(how)
                sheet = page.locator(".sheet").bounding_box()
                figures = page.locator(".figures").bounding_box()
                check(sheet["y"] <= figures["y"] + 1, f"{name} sheet at {size} cuts the figure: sheet top {sheet['y']}, figure top {figures['y']}")
                if name == "corner":
                    page.get_by_role("button", name="Clock", exact=True).click()
                    page.wait_for_timeout(300)
                    low = page.locator(".sheet").bounding_box()
                    row = page.locator(".clock .row").bounding_box()
                    check(low["y"] + low["height"] <= figures["y"] + 1, f"the lowered sheet at {size} stands on the figure: bottom {low['y'] + low['height']}")
                    check(low["y"] + low["height"] <= row["y"], f"the lowered sheet at {size} covers the buttons")
                    page.get_by_role("button", name="Filters").click()
                    page.wait_for_timeout(300)
                    check("at=" in page.url, f"the corner was forgotten when the filters opened at {size}: {page.url}")
                page.context.close()
        browser.close()
    if problems:
        sys.exit(1)
    print("ok")


if __name__ == "__main__":
    main()
