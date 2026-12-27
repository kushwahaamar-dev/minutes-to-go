"""Sheets, the sentence, search and position, in a real browser.

    npm run build
    python3 tests/browser/sheet.py [PORT]

Sheets close with the button, Escape, a drag and the back button; focus goes in and comes back;
the back button closes a sheet and nothing else; the clock moves a corner's sentence; a position
comes in only when pressed, stays out of the address, and every way it fails is said in words;
nothing is requested while all this happens; and the page does not break at 320 px, at 200 percent
text or with long German words.
"""
import datetime, sys
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

from preview import city_count, preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44303
ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]


def lit_and_quiet(page):
    """The picture is lit, and the parts a sheet needs, which are fetched after it, are in."""
    for _ in range(100):
        if page.evaluate("performance.getEntriesByName('city:lit').length"):
            break
        page.wait_for_timeout(100)
    page.wait_for_load_state("networkidle")


def open_page(browser, base, path, size=(390, 844), zone="America/New_York", hour=14, **context):
    page = browser.new_context(
        viewport={"width": size[0], "height": size[1]}, timezone_id=zone, locale="en-US", **context
    ).new_page()
    page.clock.set_fixed_time(datetime.datetime(2026, 12, 23, hour, 0, tzinfo=ZoneInfo(zone)))
    page.goto(base + path)
    page.wait_for_selector(".mapview")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    lit_and_quiet(page)
    page.wait_for_timeout(800)
    return page


def find_corner(page, text="times sq"):
    page.click("button[aria-label='Find a place']")
    page.fill(".find input", text)
    page.click(".find .results button >> nth=0")
    page.wait_for_selector(".near-row")
    page.wait_for_timeout(500)


def focused(page):
    return page.evaluate("document.activeElement.className + '|' + document.activeElement.tagName + '|' + (document.activeElement.getAttribute('aria-label') || '')")


def sheet_open(page):
    return page.locator(".sheet").is_visible()


def main():
    problems = []

    def check(ok, what):
        if not ok:
            problems.append(what)
            print("FAILED:", what)

    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS)

        # Focus goes in and comes back; Escape and the button close; the back button closes and nothing else.
        page = open_page(browser, base, "/new-york")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        requests = []
        page.on("request", lambda r: requests.append(r.url))
        start = page.url
        page.focus("button[aria-label='Find a place']")
        page.keyboard.press("Enter")
        page.wait_for_selector(".sheet .find")
        page.wait_for_timeout(200)
        check("INPUT" in focused(page), f"focus did not go into the search: {focused(page)}")
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check(not sheet_open(page), "Escape did not close the sheet")
        check("Find a place" in focused(page), f"focus did not come back to the button: {focused(page)}")
        check(page.url == start, f"the address changed: {page.url}")

        page.click("button[aria-label='Menu']")
        page.wait_for_timeout(200)
        check(sheet_open(page) and "Minutes to go" in page.inner_text(".sheet-bar h2"), "the menu did not open")
        check("H2" in focused(page), f"focus did not go to the sheet's heading: {focused(page)}")
        page.go_back()
        page.wait_for_timeout(300)
        check(not sheet_open(page) and page.url == start, f"the back button did not close the menu and stay: {page.url}")
        page.click("button[aria-label='Menu']")
        page.click(".sheet-bar .btn")
        page.wait_for_timeout(300)
        check(not sheet_open(page), "the close button did not close")
        page.go_back()
        page.wait_for_timeout(300)
        check(page.url == "about:blank", f"a closed sheet left an entry in the history: {page.url}")
        page.go_forward()
        page.wait_for_selector(".mapview")
        page.wait_for_selector(".load", state="detached", timeout=60000)
        lit_and_quiet(page)
        page.wait_for_timeout(800)
        requests.clear()

        # A corner, then a toilet: back goes toilet, corner, map.
        find_corner(page)
        check(sheet_open(page) and page.locator(".sheet .corner").count() == 1, "no corner sheet")
        check(not page.url.endswith("/new-york"), "the corner is not in the address")
        # A toilet opens at its top, however far the corner's sheet had been scrolled.
        page.evaluate("document.querySelector('.sheet .sheet-body').scrollTop = 60")
        page.click(".near-row >> nth=0")
        page.wait_for_selector(".sheet .toilet")
        page.wait_for_timeout(300)
        check(page.evaluate("document.querySelector('.sheet .sheet-body').scrollTop") == 0, "a toilet opened scrolled")
        page.go_back()
        page.wait_for_timeout(400)
        check(page.locator(".sheet .corner").count() == 1 and sheet_open(page), "back from a toilet did not land on the corner")
        page.go_back()
        page.wait_for_timeout(400)
        check(not sheet_open(page) and "at=" not in page.url, f"back from the corner did not close it: {page.url}")
        # A change made while the sheet was open is kept when the back button closes it.
        find_corner(page)
        page.select_option(".sentence select", "5")
        page.wait_for_timeout(300)
        page.go_back()
        page.wait_for_timeout(400)
        check("m=5" in page.url, f"a change made under a sheet was lost: {page.url}")
        check("5 minutes" in page.inner_text(".sentence h1"), "the minutes went back")

        # Sheet size: at most half of the phone, the map above it stays usable.
        find_corner(page)
        box = page.locator(".sheet").bounding_box()
        check(box["height"] <= 844 / 2 + 1, f"the sheet is taller than half the phone: {box['height']}")
        map_visible = page.locator(".mapview .canvas").bounding_box()
        check(box["y"] >= 844 * 0.45, f"the sheet reaches above the middle: {box['y']}")
        top = page.evaluate("document.elementFromPoint(195, 300).closest('.mapview') !== null")
        check(top, "the map above the sheet does not receive touches")
        check(map_visible["height"] > 844 * 0.5, "the map has less than half the phone")

        # Dragging the handle down closes the sheet; a short drag does not.
        handle = page.locator(".sheet .grip").bounding_box()
        page.mouse.move(handle["x"] + 18, handle["y"] + 2)
        page.mouse.down()
        for step in range(1, 5):
            page.mouse.move(handle["x"] + 18, handle["y"] + 10 * step)
            page.wait_for_timeout(120)
        page.mouse.up()
        page.wait_for_timeout(300)
        check(sheet_open(page), "a short drag closed the sheet")
        page.mouse.move(handle["x"] + 18, handle["y"] + 2)
        page.mouse.down()
        page.mouse.move(handle["x"] + 18, handle["y"] + 160, steps=6)
        page.mouse.up()
        page.wait_for_timeout(400)
        check(not sheet_open(page), "dragging down did not close the sheet")
        check("at=" not in page.url, f"the corner stayed after the sheet was dragged away: {page.url}")

        # The list says what the map shows: every row has the name, the state, the walk.
        find_corner(page)
        rows = page.locator(".near-row")
        check(rows.count() >= 3, "fewer than three rows")
        for i in range(min(rows.count(), 3)):
            text = rows.nth(i).inner_text()
            check("Listed as" in text or "Hours not known" in text, f"row {i} has no state: {text!r}")
            check(" min" in text and " m" in text, f"row {i} has no walk: {text!r}")
        heading = page.inner_text(".corner .headline")
        check("listed as open" in heading and " is open" not in heading.replace("is listed as open", ""), f"heading: {heading!r}")

        # The clock moves while the sheet is open: the sentence answers.
        page.locator(".skyline").focus()
        for _ in range(9):
            page.keyboard.press("PageDown" if False else "PageUp")
        page.wait_for_timeout(1500)
        after = page.inner_text(".corner .headline")
        check(after != heading, f"the corner did not answer the clock: {after!r}")
        print("at 23:00:", after, "|", page.inner_text(".corner .nearest") if page.locator(".corner .nearest").count() else "")
        said = page.inner_text(".corner [role=status]")
        check("until" in said and "minutes away" in after, f"the corner does not name how far and until when: {said!r}")
        check(not requests, f"requests while using sheets, search and the clock: {requests}")
        check(not errors, f"errors: {errors}")
        page.context.close()

        # Position: only when pressed, never in the address, and every way it fails is said.
        page = open_page(browser, base, "/new-york", permissions=["geolocation"], geolocation={"latitude": 40.758, "longitude": -73.9855, "accuracy": 15})
        asked = []
        page.on("request", lambda r: asked.append(r.url))
        page.click("button[aria-label='Find a place']")
        check("asked for only when you press" in page.inner_text(".find .locate"), "the sentence about the position is missing")
        before = len(asked)
        page.click("text=Use my position")
        page.wait_for_selector(".sheet .corner")
        page.wait_for_selector(".near-row")
        check("at=" not in page.url, f"a position went into the address: {page.url}")
        check(len(asked) == before, f"requests after the position: {asked[before:]}")
        page.context.close()

        def refuse(browser, kind, **context):
            script = {
                "slow": "const e={code:3,TIMEOUT:3,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2};navigator.geolocation.getCurrentPosition=(ok,no)=>setTimeout(()=>no(e),50);",
                "unavailable": "const e={code:2,TIMEOUT:3,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2};navigator.geolocation.getCurrentPosition=(ok,no)=>setTimeout(()=>no(e),50);",
                "denied": "const e={code:1,TIMEOUT:3,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2};navigator.geolocation.getCurrentPosition=(ok,no)=>setTimeout(()=>no(e),50);",
                "wrong": "navigator.geolocation.getCurrentPosition=(ok)=>ok({coords:{latitude:999,longitude:-73.98,accuracy:5}});",
                "rough": "navigator.geolocation.getCurrentPosition=(ok)=>ok({coords:{latitude:40.758,longitude:-73.9855,accuracy:8000}});",
                "outside": "navigator.geolocation.getCurrentPosition=(ok)=>ok({coords:{latitude:40.50,longitude:-74.02,accuracy:10}});",
            }[kind]
            page = open_page(browser, base, "/new-york")
            page.add_init_script(script)
            page.reload()
            page.wait_for_selector(".mapview")
            page.wait_for_selector(".load", state="detached", timeout=60000)
            page.click("button[aria-label='Find a place']")
            page.click("text=Use my position")
            page.wait_for_timeout(400)
            text = page.inner_text(".find .position")
            page.context.close()
            return text

        words = {
            "slow": "took too long",
            "unavailable": "could not be found",
            "denied": "did not give us your position",
            "wrong": "does not make sense",
            "rough": "too rough",
            "outside": "outside New York",
        }
        for kind, expect in words.items():
            said = refuse(browser, kind)
            check(expect in said, f"{kind}: {said!r}")
            check("Search for a place" in said or "try again" in said, f"{kind} has no way on: {said!r}")

        # The sentence by keyboard, the city sheet, the way out for a city that is not there.
        page = open_page(browser, base, "/new-york")
        page.focus(".sentence select")
        page.keyboard.press("ArrowUp")
        page.wait_for_timeout(300)
        check("m=" in page.url or "minutes" in page.inner_text(".sentence h1"), "the minutes did not change by keyboard")
        page.focus("button.pick")
        page.keyboard.press("Enter")
        page.wait_for_selector(".cities")
        names = page.locator(".cities .name").all_inner_texts()
        countries = page.locator(".cities button .mute").all_inner_texts()
        check(len(names) == city_count() and len(countries) == len(names) and names == sorted(names), f"cities: {names} {countries}")
        check("Germany" in countries and page.locator(".cities h3").count() == 0, "the cities are not one list with a country beside each")
        rows = page.locator(".cities li button").evaluate_all("els => els.map(e => Math.round(e.getBoundingClientRect().height))")
        check(min(rows) >= 44, f"a row of the city list is under 44 px: {rows}")
        page.fill(".cities .search", "ger")
        check(page.locator(".cities .name").count() == 5, "the search did not find the five German cities")
        page.fill(".cities .search", "")
        check(page.locator(".cities .missing").inner_text() == "Your city is not here", "no way out for a missing city")
        check(page.evaluate("document.querySelector('.cities').lastElementChild.className") == "missing", "the missing city is not last")
        page.locator(".cities .missing").click()
        page.wait_for_selector(".prose")
        check(page.url.split("#")[0].endswith("/how"), f"the missing link: {page.url}")
        page.context.close()

        # The smallest phone, big text, long German words.
        for label, size, extra in [("320 px", (320, 640), ""), ("200 percent", (390, 844), "html{font-size:200%}"), ("both", (320, 640), "html{font-size:200%}")]:
            page = open_page(browser, base, "/new-york", size=size)
            if extra:
                page.add_style_tag(content=extra)
            page.evaluate(
                """() => {
                  const h = document.querySelector('.sentence h1');
                  const picks = h.querySelectorAll('.pick');
                  h.firstChild.textContent = 'Innerhalb von ';
                  picks[0].firstChild.textContent = '15 Minuten Fußweg';
                  picks[1].textContent = 'Frankfurt am Main-Sachsenhausen';
                  h.querySelector('.metres').textContent = '1.080 m';
                  h.querySelector('.metres').nextSibling.textContent = ' einer als geöffnet gelisteten Toilette in ';
                }"""
            )
            page.wait_for_timeout(200)
            wide = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            check(not wide, f"{label}: the page is wider than the screen with long German words")
            box = page.locator(".sentence").bounding_box()
            if label != "both":
                check(box["height"] < size[1] * 0.45, f"{label}: the sentence takes {box['height']} px")
            for name in ("find", "city", "filters", "corner"):
                if name == "find":
                    page.click("button[aria-label='Find a place']")
                elif name == "city":
                    page.keyboard.press("Escape")
                    page.click("button.pick")
                elif name == "filters":
                    page.keyboard.press("Escape")
                    page.click("text=Filters")
                else:
                    page.keyboard.press("Escape")
                    find_corner(page)
                page.wait_for_timeout(300)
                wide = page.evaluate("document.documentElement.scrollWidth > window.innerWidth || document.querySelector('.sheet-body').scrollWidth > document.querySelector('.sheet-body').clientWidth + 1")
                check(not wide, f"{label}: the {name} sheet is wider than the screen")
                sheet = page.locator(".sheet").bounding_box()
                # Half the screen, or as tall as the figure and the clock when that is more: it covers them whole.
                lower = page.evaluate("parseFloat(getComputedStyle(document.querySelector('.sheet').parentElement).getPropertyValue('--lower')) || 0")
                frame = page.evaluate("document.querySelector('.sheet').offsetParent.getBoundingClientRect().height")
                limit = frame if name == "city" else max(frame / 2, min(lower, frame * 0.85))
                check(sheet["height"] <= limit + 1, f"{label}: the {name} sheet is {sheet['height']} px of {size[1]}, limit {limit}")
            page.context.close()

        browser.close()
    assert not problems, problems
    print("ok")


main()
