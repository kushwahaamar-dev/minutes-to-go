"""Walks every way into the page and back out, in Chromium, and prints one line for each: what was
there on return. It fails when a line is not what the page promises.

    npm run build
    python3 tests/browser/walk.py [PORT]
"""
import re
import sys
from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44359
CHROMIUM = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
DAY = "2026-12-30"
TIMES_SQUARE = {"latitude": 40.758, "longitude": -73.9855}
EIFFEL = {"latitude": 48.8584, "longitude": 2.2945}
failures = []


def say(way, found, ok=True):
    print(f"{'ok    ' if ok else 'FAILED'} {way}: {found}")
    if not ok:
        failures.append(way)


def ready(page):
    for _ in range(150):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and page.locator(".count .figure").count():
            break
    page.wait_for_timeout(700)


def figure(page):
    return page.locator(".count .figure").inner_text()


def city(page):
    return page.locator(".sentence h1 button.pick").inner_text()


def sheet(page):
    t = page.locator(".sheet:not([hidden]) h2").first
    return t.inner_text() if t.count() else "none"


def clock_flag(page):
    return page.locator(".skyline").get_attribute("aria-valuetext") or ""


def new(browser, base, tz="Europe/Paris", geo=None, width=390, height=844):
    context = browser.new_context(
        viewport={"width": width, "height": height}, timezone_id=tz,
        geolocation=geo, permissions=["geolocation"] if geo else [],
    )
    page = context.new_page()
    problems = []
    page.on("pageerror", lambda e: problems.append(str(e)))
    return context, page, problems


def tap_map(page, fx=0.5, fy=0.5):
    box = page.locator(".mapview .canvas").bounding_box()
    page.mouse.click(box["x"] + box["width"] * fx, box["y"] + box["height"] * fy)
    page.wait_for_timeout(2500)


def run(base):
    with sync_playwright() as p:
        browser = p.chromium.launch(args=CHROMIUM)

        for tz in ["America/Los_Angeles", "America/New_York", "Europe/Paris", "Asia/Hong_Kong", "Pacific/Auckland"]:
            context, page, problems = new(browser, base, tz)
            page.goto(base + "/")
            ready(page)
            say(f"front page, {tz}", f"{page.url.replace(base, '')} opens {city(page)}, clock says {clock_flag(page)!r}",
                not problems and figure(page) != "0")
            context.close()

        context, page, problems = new(browser, base)
        page.goto(base + "/paris")
        ready(page)
        say("city address /paris", f"{city(page)}, {figure(page)} listed as open, {page.url.replace(base, '')}", city(page) == "Paris")

        page.goto(base + f"/new-york?utm_source=chat#m=5&d={DAY}&t=21:30&stepfree=1")
        ready(page)
        said = page.locator(".sentence h1").inner_text().replace("\n", " ")
        ok = "5 minutes" in said and "9:30 pm" in page.locator("div.count").inner_text()
        filters = page.get_by_role("button", name="Filters")
        say("full link", f"{said!r}, {page.locator("div.count").inner_text()[:40]!r}, address after load {page.url.replace(base, '')}", ok)

        page.goto(base + "/atlantis#junk&m=99&d=1999-01-01&t=99:99&at=x,y")
        ready(page)
        say("link with junk", f"opens {city(page)} at {page.url.replace(base, '')}, no error", "/atlantis" not in page.url and not problems)

        page.goto(base + f"/paris#m=10&d={DAY}&t=20:00")
        ready(page)
        tap_map(page, 0.3, 0.3)
        corner = page.url
        title = sheet(page)
        page.goto("about:blank")
        page.goto(corner)
        ready(page)
        page.wait_for_timeout(1200)
        say("link to a corner", f"{title!r} before, after opening the link {sheet(page)!r}", "at=" in corner and sheet(page) == title)

        # position
        context.close()
        context, page, problems = new(browser, base, "America/New_York", TIMES_SQUARE)
        page.goto(base + f"/new-york#d={DAY}&t=17:30")
        ready(page)
        page.get_by_role("button", name="Find a place").click()
        page.get_by_role("button", name="Use my position").click()
        page.wait_for_timeout(3500)
        url = page.url
        say("position allowed, inside the city", f"{sheet(page)!r}, address has no corner: {'at=' not in url}", "at=" not in url and sheet(page) != "none")
        page.reload()
        ready(page)
        say("  and back after a reload", f"sheet {sheet(page)!r} (a position is never written to the address)", "at=" not in page.url)
        context.close()

        context, page, problems = new(browser, base, "America/New_York", EIFFEL)
        page.goto(base + f"/new-york#d={DAY}&t=17:30")
        ready(page)
        page.get_by_role("button", name="Find a place").click()
        page.get_by_role("button", name="Use my position").click()
        page.wait_for_timeout(2500)
        say("position allowed, outside the city", page.locator(".find .position").inner_text()[:70], ("outside" in page.locator(".find .position").inner_text() or "You are in" in page.locator(".find .position").inner_text()))
        context.close()

        context, page, problems = new(browser, base, "America/New_York")
        page.goto(base + f"/new-york#d={DAY}&t=17:30")
        ready(page)
        page.get_by_role("button", name="Find a place").click()
        page.get_by_role("button", name="Use my position").click()
        page.wait_for_timeout(2500)
        say("position refused", page.locator(".find .position").inner_text()[:70], "did not give us" in page.locator(".find .position").inner_text())
        context.close()

        context, page, problems = new(browser, base, "America/New_York")
        # a device that never answers: the browser reports the timeout it was given
        page.add_init_script("navigator.geolocation.getCurrentPosition = (ok, fail, o) => setTimeout(() => fail({ code: 3, TIMEOUT: 3, PERMISSION_DENIED: 1 }), o.timeout)")
        page.goto(base + f"/new-york#d={DAY}&t=17:30")
        ready(page)
        page.get_by_role("button", name="Find a place").click()
        page.get_by_role("button", name="Use my position").click()
        page.wait_for_timeout(1000)
        waiting = page.locator(".find .position").inner_text()
        page.wait_for_timeout(16000)
        after = page.locator(".find .position").inner_text()
        say("position slow", f"{waiting[:30]!r} then {after[:50]!r}", "too long" in after)
        context.close()

        # search, then everything changed in the middle of a corner
        context, page, problems = new(browser, base, "America/New_York")
        page.goto(base + f"/new-york#m=10&d={DAY}&t=17:30")
        ready(page)
        page.get_by_role("button", name="Find a place").click()
        page.get_by_label("Station, square, park or street").fill("grand central")
        page.wait_for_timeout(700)
        page.locator(".find .results button").first.click()
        page.wait_for_timeout(2500)
        searched = page.url
        say("search", f"'grand central' gives {sheet(page)!r}, address {searched.replace(base, '')}", "at=" in searched and sheet(page) != "none")
        page.reload()
        ready(page)
        page.wait_for_timeout(1500)
        say("  and back after a reload", f"the corner {sheet(page)!r} is open again", sheet(page) != "none")

        before = page.locator(".sheet .corner").inner_text()[:60]
        page.locator('.sentence select').select_option("5")
        page.wait_for_timeout(2500)
        after = page.locator(".sheet .corner").inner_text()[:60]
        say("minutes changed in a corner", f"corner kept, sentence {before!r} -> {after!r}", "at=" in page.url and "m=5" in page.url)
        page.go_back()
        page.wait_for_timeout(1200)
        say("  back button", f"{page.url.replace(base, '')}: the corner is undone, the new minutes stay, sheet {sheet(page)!r}", "at=" not in page.url and "m=5" in page.url)
        page.go_forward()
        page.wait_for_timeout(1500)
        say("  forward button", f"{page.url.replace(base, '')}: a sheet that was closed stays closed, the corner is chosen again by a tap", sheet(page) == "none")
        tap_map(page, 0.3, 0.3)

        page.get_by_role("button", name="Clock", exact=True).click()
        page.wait_for_timeout(600)
        sky = page.locator(".skyline canvas").bounding_box()
        page.mouse.click(sky["x"] + sky["width"] * 0.9, sky["y"] + sky["height"] * 0.5)
        page.wait_for_timeout(2000)
        say("hour moved in a corner", f"clock reached by lowering the sheet, address {page.url.replace(base, '')}", "at=" in page.url and "t=21:" in page.url)
        page.get_by_role("button", name="Close", exact=True).click()
        page.wait_for_timeout(600)
        say("  sheet closed to reach the filters", f"corner forgotten, address {page.url.replace(base, '')}", "at=" not in page.url)
        page.get_by_role("button", name="Filters").click()
        page.wait_for_timeout(500)
        page.locator(".sheet").get_by_label("Step-free").check()
        page.wait_for_timeout(2000)
        say("filter changed", f"{page.url.replace(base, '')}", "stepfree=1" in page.url)
        page.reload()
        ready(page)
        page.wait_for_timeout(1000)
        say("  and back after a reload", f"{page.url.replace(base, '')}", "stepfree=1" in page.url)

        page.get_by_role("button", name=re.compile(r"Wed,? (30 Dec|Dec 30)")).click()
        page.wait_for_timeout(500)
        page.locator(".days [role=radio]").nth(2).click()
        page.wait_for_timeout(2000)
        say("day changed", f"{page.url.replace(base, '')}", "d=" in page.url)

        page.keyboard.press("Escape")
        tap_map(page, 0.3, 0.3)
        page.locator(".sentence h1 button.pick").click()
        page.get_by_role("button", name="Paris").first.click()
        ready(page)
        say("city changed in a corner", f"{city(page)}, corner kept: {'at=' in page.url}, address {page.url.replace(base, '')}", city(page) == "Paris" and "at=" not in page.url)
        page.go_back()
        ready(page)
        say("  back button", f"{city(page)}, corner back: {sheet(page)!r}", city(page) == "New York")
        context.close()

        # back button at every step
        context, page, problems = new(browser, base, "America/New_York")
        page.goto(base + f"/new-york#m=10&d={DAY}&t=17:30")
        ready(page)
        steps = [f"start {page.url.replace(base, '')}"]
        tap_map(page, 0.45, 0.4)
        steps.append(f"corner {sheet(page)!r}")
        page.locator(".sheet .near-row").first.click()
        page.wait_for_timeout(1200)
        steps.append(f"toilet {sheet(page)!r}")
        trail = []
        for _ in range(3):
            page.go_back()
            page.wait_for_timeout(1200)
            trail.append(f"{sheet(page)!r}")
        say("back button, corner > toilet", "toilet, then back gives " + " > ".join(trail) + f" ({page.url.replace(base, '')})", "'none'" in trail)
        context.close()

        # two tabs
        context, page, problems = new(browser, base, "Europe/Paris")
        page.goto(base + f"/paris#m=10&d={DAY}&t=20:00")
        ready(page)
        other = context.new_page()
        other.goto(base + f"/paris#m=10&d={DAY}&t=20:00")
        ready(other)
        page.locator('.sentence select').select_option("3")
        tap_map(page, 0.3, 0.3)
        other.wait_for_timeout(1500)
        say("two tabs", f"tab one {page.url.replace(base, '')}; tab two stays {other.url.replace(base, '')}", "m=3" in page.url and "m=3" not in other.url)
        context.close()
        browser.close()


with preview(PORT, no_cache=True) as base:
    run(base)
sys.exit(1 if failures else 0)
