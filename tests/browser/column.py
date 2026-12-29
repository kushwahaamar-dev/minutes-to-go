"""On a laptop the clock's column shows all it holds, at every height of the window and in every language.

    npm run build
    python3 tests/browser/column.py [PORT]

The filters stand in the column where there is room for them, close together where there is less, and behind
their button where there is none. For six cities in five languages, fourteen heights and three hours, nothing
in the column may be cut off, and the filters are either in it or behind the button, never both or neither.
"""
import asyncio, sys

from playwright.async_api import async_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44308
HEIGHTS = (650, 720, 768, 780, 789, 800, 820, 860, 875, 900, 950, 1000, 1024, 1080)
PAGES = ("/new-york", "/san-francisco", "/de/vienna", "/fr/paris", "/es/wellington", "/it/bologna")
# The minutes and the hours give the shortest and the longest figures and counts.
HOURS = ((10, "14:00"), (15, "22:45"), (2, "12:30"))
LOOK = """() => {
  const seen = (e) => e.getClientRects().length > 0;
  const column = document.querySelector('.column');
  const last = [...column.querySelectorAll('.check, .walk, .figures p')].filter(seen).pop();
  return {
    over: Math.round(last.getBoundingClientRect().bottom - column.getBoundingClientRect().bottom),
    inColumn: seen(document.querySelector('.inline-filters')),
    button: seen(document.querySelector('.filters-button')),
    room: document.querySelector('.frame').dataset.filters,
  };
}"""


async def one(browser, base, path, problems):
    context = await browser.new_context(viewport={"width": 1440, "height": 900}, locale="en-US", timezone_id="America/New_York")
    page = await context.new_page()
    page.on("pageerror", lambda e: problems.append(f"{path}: {e}"))
    await page.goto(f"{base}{path}#d=2026-12-30&t=14:00")
    await page.wait_for_selector(".frame[data-status=ready]", timeout=60000)
    rooms = []
    for height in HEIGHTS:
        await page.set_viewport_size({"width": 1440, "height": height})
        await page.wait_for_timeout(150)
        seen = set()
        for minutes, hour in HOURS:
            await page.evaluate(f"location.hash = '#d=2026-12-30&t={hour}&m={minutes}'")
            await page.wait_for_timeout(120)
            look = await page.evaluate(LOOK)
            seen.add(look["room"])
            if look["over"] > 0:
                problems.append(f"{path} at 1440x{height}, {hour}: the column is cut by {look['over']} px")
            if look["inColumn"] == look["button"]:
                problems.append(f"{path} at 1440x{height}, {hour}: filters in the column {look['inColumn']}, their button {look['button']}")
        if len(seen) != 1:
            problems.append(f"{path} at 1440x{height}: the filters change form with the hour: {sorted(seen)}")
        rooms.append(f"{height} {'/'.join(sorted(seen))}")
    print(path, ", ".join(rooms))
    if len({r.split(" ")[1] for r in rooms}) < 2:
        problems.append(f"{path}: the filters have one form at every height, so this test saw nothing")
    await context.close()


async def run(base):
    problems = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
        await asyncio.gather(*[one(browser, base, path, problems) for path in PAGES])
        await browser.close()
    return problems


def main():
    with preview(PORT) as base:
        problems = asyncio.run(run(base))
    for what in problems:
        print("FAILED:", what)
    if problems:
        sys.exit(1)
    print("ok")


if __name__ == "__main__":
    main()
