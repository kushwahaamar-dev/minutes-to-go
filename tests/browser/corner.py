"""The corner's words and where the focus goes, in a real browser.

    npm run build
    python3 tests/browser/corner.py [PORT]

The sheet leads with how far the nearest toilet listed as open is and which, says nothing twice, and
has the way in words folded behind one line; a corner in Munich with step-free on still finds a toilet;
a filter that leaves nothing is named, with what there is without it; a toilet without a name is called
by its kind; names carry the language of the city; the sheets give the focus back and the modal ones keep
it inside.
"""
import datetime, sys
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44304
ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]


def open_page(browser, base, path, size=(390, 844), zone="Europe/Berlin", hour=14, locale="en-GB"):
    page = browser.new_context(
        viewport={"width": size[0], "height": size[1]}, timezone_id=zone, locale=locale
    ).new_page()
    page.clock.set_fixed_time(datetime.datetime(2026, 12, 23, hour, 0, tzinfo=ZoneInfo(zone)))
    page.goto(base + path)
    page.wait_for_selector(".mapview")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    for _ in range(100):
        if page.evaluate("performance.getEntriesByName('city:lit').length"):
            break
        page.wait_for_timeout(100)
    page.wait_for_timeout(800)
    return page


def focused(page):
    return page.evaluate(
        "document.activeElement.tagName + '|' + document.activeElement.className + '|' + (document.activeElement.getAttribute('aria-label') || '')"
    )


def tap_map(page, x=0.5, y=0.4):
    box = page.locator(".mapview").bounding_box()
    page.mouse.click(box["x"] + box["width"] * x, box["y"] + box["height"] * y)
    page.wait_for_selector(".sheet .corner", timeout=10000)
    page.wait_for_selector(".near-row", timeout=10000)
    page.wait_for_timeout(500)


def main():
    problems = []

    def check(ok, what):
        if not ok:
            problems.append(what)
            print("FAILED:", what)

    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS)

        # The first sentence is the answer; nothing is said twice; the way in words is folded.
        page = open_page(browser, base, "/paris#t=14:00")
        page.click("button[aria-label='Find a place']")
        page.fill(".find input", "chatelet")
        page.click(".find .results button >> nth=0")
        page.wait_for_selector(".near-row")
        page.wait_for_timeout(800)
        status = page.inner_text(".corner [role=status]")
        check(status.startswith("The nearest toilet listed as open is "), f"first sentence: {status!r}")
        corner = page.inner_text(".corner")
        top = corner.split("Nearest toilets")[0]
        check(top.count("around the clock") <= 1, f"said twice: {top!r}")
        paragraphs = [t for t in page.locator(".corner p").all_inner_texts() if t.strip()]
        check(len(paragraphs) == len(set(paragraphs)), f"a paragraph twice: {paragraphs}")
        rows = page.locator(".near-row").count()
        check(1 <= rows <= 5, f"{rows} rows")
        ways = page.locator("details.ways")
        check(ways.count() == 1 and ways.get_attribute("open") is None, "the way in words is not folded")
        check(page.locator("details.ways ol li").count() >= 2, "the way in words has no sentences")
        texts = page.locator("details.ways ol li").all_text_contents()
        check(texts[0].startswith(("Go ", "Take the steps")), f"first step: {texts[0]!r}")
        check(texts[-1].startswith(("It is ", "The door is ", "You are there")), f"last step: {texts[-1]!r}")
        check(all(" m" in t or "here" in t or "there" in t or "It is" in t for t in texts), f"metres missing: {texts}")
        check(page.locator(".sheet [lang=fr]").count() >= 1, "the names are not marked as French")
        page.click("details.ways summary")
        check(page.locator("details.ways").get_attribute("open") is not None, "the summary did not open it")
        page.context.close()

        # Step-free at Marienplatz in Munich: a toilet is found, not "nothing can be reached".
        for at in ["571392976,372642208", "571399424,372630512"]:
            page = open_page(browser, base, f"/munich#stepfree=1&t=14:00&at={at}")
            page.wait_for_selector(".near-row")
            page.wait_for_timeout(800)
            status = page.inner_text(".corner [role=status]")
            check(status.startswith("The nearest toilet listed as open is "), f"Munich {at}: {status!r}")
            check("No toilet listed as open can be reached" not in page.inner_text(".sheet"), f"Munich {at}: nothing reached")
            check(page.locator(".sheet [lang=de]").count() >= 1, "German names carry no lang")
            page.context.close()

        # A filter that leaves nothing is named, with what there is without it.
        # (Paris's list says something about changing tables for a few entries, so the filter is not left out.)
        page = open_page(browser, base, "/paris#baby=1&t=14:00&m=5", zone="Europe/Paris")
        tap_map(page)
        status = page.inner_text(".corner [role=status]")
        check('"Having a changing table"' in status and "Without it, the nearest is" in status, f"Paris changing table: {status!r}")
        page.context.close()

        # Further than the minutes: the same sentence with the longer walk, then a plain line that says so.
        page = open_page(browser, base, "/new-york#t=23:00", zone="America/New_York", locale="en-US")
        page.click("button[aria-label='Find a place']")
        page.fill(".find input", "times sq")
        page.click(".find .results button >> nth=0")
        page.wait_for_selector(".near-row")
        page.wait_for_timeout(800)
        status = page.inner_text(".corner [role=status]")
        check(status.startswith("The nearest toilet listed as open is ") and "That is further than the 10 minutes you set." in status, f"NY 23:00: {status!r}")
        check(page.locator(".near-row").count() <= 5, "more than five rows")
        page.context.close()

        # A toilet without a name is called by its kind.
        page = open_page(browser, base, "/paris#t=14:00&toilet=osm:node/11902703410", size=(1440, 900), zone="Europe/Paris")
        page.wait_for_timeout(1000)
        check(page.inner_text(".sheet h2").strip() == "Street toilet", f"nameless heading: {page.inner_text('.sheet h2')!r}")
        check("Its hours are not known." in page.inner_text(".sheet"), "the nameless one does not say its hours are not known")
        page.context.close()

        # Focus goes back to where it came from, and modal sheets keep it inside.
        page = open_page(browser, base, "/berlin#t=14:00")
        for label, opener in [
            ("filters", "button:has-text('Filters')"),
            ("menu", "button[aria-label='Menu']"),
            ("city", ".sentence button.pick"),
            ("find", "button[aria-label='Find a place']"),
        ]:
            page.focus(opener)
            before = focused(page)
            page.keyboard.press("Enter")
            page.wait_for_timeout(300)
            check(page.get_attribute(".sheet", "aria-modal") == "true", f"{label} is not modal")
            for _ in range(14):
                page.keyboard.press("Tab")
                inside = page.evaluate("document.querySelector('.sheet').contains(document.activeElement)")
                check(inside, f"{label}: Tab left the sheet for {focused(page)}")
                if not inside:
                    break
            page.keyboard.press("Shift+Tab")
            check(page.evaluate("document.querySelector('.sheet').contains(document.activeElement)"), f"{label}: Shift+Tab left the sheet")
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
            check(focused(page) == before, f"{label}: focus went to {focused(page)}, not {before}")
        page.click("button[aria-label='Find a place']")
        page.fill(".find input", "alexanderplatz")
        page.click(".find .results button >> nth=0")
        page.wait_for_selector(".near-row")
        page.wait_for_timeout(500)
        check(page.get_attribute(".sheet", "aria-modal") == "false", "the corner's sheet is modal")
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        check("BODY" not in focused(page), f"closing the corner left the focus on {focused(page)}")
        tap_map(page)
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        check("BODY" not in focused(page), f"closing a corner from a tap left the focus on {focused(page)}")
        page.context.close()

        browser.close()
    assert not problems, problems
    print("ok")


main()
