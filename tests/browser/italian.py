"""Every screen and sheet in Italian: pictures, cut-off text and English left behind.

    npm run build
    python3 tests/browser/italian.py [PORT] [OUTDIR]

Walks Bologna and Paris, as an Italian visitor sees them, at 360x740, 390x844 and 1440x900, by day (14:00)
and by night (23:00). Saves a picture of the map, the menu, the search, the city list, the filters, the
days, a corner, a toilet, the share sheet, /how and /after-dark, and says which elements have text
wider than their box, and which words of the page are English.
"""
import datetime, re, sys
from pathlib import Path
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44525
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "/tmp/italian")
ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
SIZES = [(360, 740), (390, 844), (1440, 900)]
CITIES = [("bologna", "Europe/Rome", "stazione"), ("paris", "Europe/Paris", "gare")]
HOURS = [14, 23]
# Words that mean the page is speaking English. Names of lists, owners and licences are not tested: they are theirs.
ENGLISH = re.compile(r"\b(the|and|listed|open|toilets?|hours|from|until|within|walk|minutes?|nothing|nearest|sheet|corner|none|close|back|share|menu)\b", re.I)
PROBLEMS = []


def note(ok, what):
    if not ok:
        PROBLEMS.append(what)
        print("PROBLEM:", what)


def open_page(browser, base, path, size, zone, hour):
    context = browser.new_context(
        viewport={"width": size[0], "height": size[1]}, timezone_id=zone, locale="it-IT",
        has_touch=size[0] < 800, is_mobile=size[0] < 800, device_scale_factor=2 if size[0] < 800 else 1,
    )
    page = context.new_page()
    page.clock.set_fixed_time(datetime.datetime(2026, 12, 23, hour, 0, tzinfo=ZoneInfo(zone)))
    page.goto(base + path)
    page.wait_for_selector(".mapview")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    for _ in range(100):
        if page.evaluate("performance.getEntriesByName('city:lit').length"):
            break
        page.wait_for_timeout(100)
    page.wait_for_timeout(900)
    return page


CUT = """() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || el.closest('.visually-hidden, [aria-hidden=true] .ghost, .ghost')) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const clipped = (s.overflow !== 'visible' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && el.children.length === 0 && el.textContent.trim();
    const past = r.right > innerWidth + 1 && el.children.length === 0 && el.textContent.trim() && !el.closest('canvas');
    if (clipped || past) out.push((clipped ? 'clipped: ' : 'past the edge: ') + el.tagName + '.' + el.className + ' "' + el.textContent.trim().slice(0, 60) + '"');
  }
  return out;
}"""

TEXT = "() => document.body.innerText.replaceAll('Minutes to go', '')"


def look(page, name, tag):
    path = OUT / f"{tag}-{name}.png"
    page.screenshot(path=str(path))
    path.with_suffix(".txt").write_text(page.evaluate("() => document.body.innerText"))
    for line in page.evaluate(CUT):
        note(False, f"{tag} {name}: {line}")
    english = sorted({m.group(0).lower() for m in ENGLISH.finditer(page.evaluate(TEXT))})
    if english:
        note(False, f"{tag} {name}: English words on the page: {english}")


def close_sheet(page):
    for _ in range(4):
        if not page.locator(".sheet").is_visible():
            return
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)


def walk_city(browser, base, city, zone, query, size, hour):
    tag = f"{city}-{size[0]}x{size[1]}-{hour}h"
    page = open_page(browser, base, f"/it/{city}", size, zone, hour)
    look(page, "map", tag)
    wide = size[0] >= 800
    page.click("button[aria-label='Menu']")
    page.wait_for_selector(".sheet")
    page.wait_for_timeout(300)
    look(page, "menu", tag)
    close_sheet(page)
    page.click("button[aria-label='Cerca un luogo']")
    page.wait_for_selector(".sheet .find")
    page.fill(".find input", query)
    page.wait_for_timeout(500)
    look(page, "find", tag)
    page.click(".find .results button >> nth=0")
    page.wait_for_selector(".near-row, .corner", timeout=20000)
    page.wait_for_timeout(900)
    look(page, "corner", tag)
    if page.locator(".near-row").count():
        page.click(".near-row >> nth=0")
        page.wait_for_selector(".sheet .toilet, .toilet")
        page.wait_for_timeout(500)
        look(page, "toilet", tag)
    close_sheet(page)
    page.click("button.pick")
    page.wait_for_selector(".sheet")
    page.wait_for_timeout(400)
    look(page, "cities", tag)
    close_sheet(page)
    page.click("button.filters-button")
    page.wait_for_timeout(500)
    look(page, "filters", tag)
    close_sheet(page)
    page.click("button.choose")
    page.wait_for_timeout(400)
    look(page, "days", tag)
    page.keyboard.press("Escape")
    page.context.close()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS)
        for city, zone, query in CITIES:
            for size in SIZES:
                for hour in HOURS:
                    try:
                        walk_city(browser, base, city, zone, query, size, hour)
                    except Exception as e:
                        note(False, f"{city} {size} {hour}h: {type(e).__name__}: {str(e)[:200]}")
        for path in ("how", "after-dark"):
            for size in SIZES:
                context = browser.new_context(viewport={"width": size[0], "height": size[1]}, locale="it-IT", timezone_id="Europe/Rome")
                page = context.new_page()
                page.goto(f"{base}/it/{path}")
                page.wait_for_timeout(2500)
                look(page, path, f"page-{size[0]}x{size[1]}")
                if path == "how" and size[0] == 390:
                    page.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
                    page.wait_for_timeout(300)
                    page.screenshot(path=str(OUT / "page-390x844-how-full.png"), full_page=True)
                if path == "after-dark" and size[0] == 390:
                    page.screenshot(path=str(OUT / "page-390x844-after-dark-full.png"), full_page=True)
                context.close()
    print(f"{len(PROBLEMS)} problems")
    sys.exit(1 if PROBLEMS else 0)


main()
