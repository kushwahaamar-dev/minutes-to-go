"""The first minute: which city "/" opens, what the device remembers, filters a list cannot answer, a position in another city.

    npm run build
    python3 tests/browser/arrive.py [PORT]
"""
import datetime, sys
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44306
ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]


def context(browser, zone, size=(390, 844), **more):
    return browser.new_context(viewport={"width": size[0], "height": size[1]}, timezone_id=zone, locale="en-GB", **more)


def settle(page):
    page.wait_for_selector(".mapview")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    page.wait_for_timeout(600)


def open_page(ctx, base, path, zone):
    page = ctx.new_page()
    page.clock.set_fixed_time(datetime.datetime(2026, 12, 30, 14, 0, tzinfo=ZoneInfo(zone)))
    page.goto(base + path)
    settle(page)
    return page


def main():
    problems = []

    def check(ok, what):
        if not ok:
            problems.append(what)
            print("FAILED:", what)

    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS)

        # "/" opens the city of the phone's time zone.
        wanted = {
            "Europe/Berlin": "/berlin",
            "Europe/Vienna": "/vienna",
            "Europe/Rome": "/bologna",
            "Europe/Paris": "/paris",
            "America/Los_Angeles": "/san-francisco",
            "America/New_York": "/new-york",
            "Pacific/Auckland": "/wellington",
            "Australia/Brisbane": "/brisbane",
        }
        for zone, path in wanted.items():
            ctx = context(browser, zone)
            page = open_page(ctx, base, "/", zone)
            check(urlparse(page.url).path == path, f"{zone} opened {urlparse(page.url).path}, not {path}")
            ctx.close()
        ctx = context(browser, "Asia/Kolkata")
        page = open_page(ctx, base, "/", "Asia/Kolkata")
        check(urlparse(page.url).path not in ("/", ""), f"Asia/Kolkata opened {page.url}")
        print("Asia/Kolkata opened", urlparse(page.url).path)
        ctx.close()

        # The device remembers the city, the minutes and the filters, and nothing about where or when.
        ctx = context(browser, "Europe/Berlin")
        page = open_page(ctx, base, "/", "Europe/Berlin")
        page.click("button.pick")
        page.click(".cities button:has-text('Munich')")
        page.wait_for_selector(".load", state="detached", timeout=60000)
        page.select_option(".sentence select", "5")
        page.click(".filters-button")
        page.locator(".sheet .filters label:has-text('Step-free') input").check()
        page.wait_for_timeout(500)
        page.keyboard.press("Escape")
        page.locator(".skyline").focus()
        page.keyboard.press("PageUp")
        page.wait_for_timeout(300)
        page.click("button[aria-label='Find a place']")
        page.fill(".find input", "marienplatz")
        page.click(".find .results button >> nth=0")
        page.wait_for_selector(".sheet .corner")
        page.wait_for_timeout(500)
        check("t=" in page.url and "at=" in page.url, f"the hour and the corner are not in the address before leaving: {page.url}")
        page = ctx.new_page()
        page.clock.set_fixed_time(datetime.datetime(2026, 12, 30, 14, 0, tzinfo=ZoneInfo("Europe/Berlin")))
        page.goto(base + "/")
        settle(page)
        url = urlparse(page.url)
        check(url.path == "/munich", f"the last city was not opened: {page.url}")
        check("m=5" in url.fragment and "stepfree=1" in url.fragment, f"minutes and filters did not come back: {page.url}")
        check("t=" not in url.fragment and "at=" not in url.fragment and "d=" not in url.fragment, f"an hour or a position was remembered: {page.url}")
        stored = page.evaluate("JSON.stringify({...localStorage})")
        check("corner" not in stored and "minute\"" not in stored and "at=" not in stored, f"storage holds more than the choices: {stored}")
        # An address with a city wins.
        page.goto(base + "/lyon")
        settle(page)
        check(urlparse(page.url).path == "/lyon" and "m=5" not in page.url, f"an address with a city did not win: {page.url}")
        # The menu says it, and forgets.
        page.click("button[aria-label=Menu]")
        text = page.inner_text(".menu .memory")
        check("remembers" in text and page.locator(".menu .memory button:has-text('Forget them')").count() == 1, f"the menu does not say it: {text!r}")
        page.click(".menu .memory button")
        check(page.evaluate("localStorage.length") == 0, "forgetting left something in storage")
        check("Nothing is remembered" in page.inner_text(".menu .memory"), "the menu does not say it forgot")
        page.goto(base + "/")
        settle(page)
        check(urlparse(page.url).path == "/berlin", f"after forgetting, / did not go to the time zone's city: {page.url}")
        ctx.close()

        # A browser that refuses storage works as before.
        ctx = context(browser, "Europe/Berlin")
        ctx.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });")
        errors = []
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.clock.set_fixed_time(datetime.datetime(2026, 12, 30, 14, 0, tzinfo=ZoneInfo("Europe/Berlin")))
        page.goto(base + "/")
        settle(page)
        check(urlparse(page.url).path == "/berlin", f"refused storage: {page.url}")
        page.click("button[aria-label=Menu]")
        page.locator(".menu .memory").wait_for(timeout=5000)
        check(page.locator(".menu .memory").count() == 1, "the menu broke when storage is refused")
        check(not errors, f"errors with refused storage: {errors}")
        ctx.close()

        # A list that says nothing about a filter: a link with it opens without it, and says so once.
        ctx = context(browser, "Europe/Paris")
        page = open_page(ctx, base, "/lyon#d=2026-12-30&t=14:00&m=5&stepfree=1&free=1", "Europe/Paris")
        check("stepfree" not in page.url and "free=1" not in page.url, f"the filters stayed in the address: {page.url}")
        notice = page.locator(".active-filters[role=status]").inner_text()
        check("says nothing about step-free access and prices" in notice, f"the notice: {notice!r}")
        figure = page.inner_text(".count .figure")
        check(figure not in ("0", ""), f"the large figure reads {figure!r}")
        check(page.locator(".count .figure").inner_text() == "109" or int(figure.replace(",", "")) > 50, f"the figure: {figure}")
        page.click(".filters-button")
        rows = page.locator(".sheet .filters .check[data-silent]")
        check(rows.count() == 3, f"silent rows: {rows.count()}")
        check(rows.first.locator("input").is_disabled(), "a silent row can be ticked")
        check("not in this list" in rows.first.inner_text(), f"the row does not say it: {rows.first.inner_text()!r}")
        ctx.close()

        # Lyon and San Francisco on a laptop too; Paris, which does answer, can still be filtered.
        ctx = context(browser, "America/Los_Angeles", size=(1440, 900))
        page = open_page(ctx, base, "/san-francisco#d=2026-12-30&t=14:00&baby=1", "America/Los_Angeles")
        check("baby" not in page.url, f"San Francisco kept the changing table: {page.url}")
        check(page.inner_text(".count .figure") != "0", "San Francisco reads 0")
        check(page.locator(".column .filters .check[data-silent]").count() == 3, "the laptop's column does not show the silent rows")
        ctx.close()
        ctx = context(browser, "Europe/Paris")
        page = open_page(ctx, base, "/paris#d=2026-12-30&t=14:00&stepfree=1", "Europe/Paris")
        check("stepfree=1" in page.url and page.locator(".active-filters[role=status]").count() == 0, "Paris lost its step-free filter")
        ctx.close()

        # A position in another city: it is offered, and the hour and the settings stay.
        ctx = context(browser, "Europe/Paris", permissions=["geolocation"], geolocation={"latitude": 52.5208, "longitude": 13.4095, "accuracy": 15})
        page = open_page(ctx, base, "/paris#d=2026-12-31&t=09:00&m=5", "Europe/Paris")
        page.click("button[aria-label='Your position'], .mapview .buttons button >> nth=0")
        page.wait_for_selector(".find .position")
        page.wait_for_timeout(300)
        said = page.inner_text(".find .position")
        check("You are in Berlin." in said, f"the position said {said!r}")
        page.click(".find button:has-text('Open Berlin')")
        page.wait_for_selector(".load", state="detached", timeout=60000)
        page.wait_for_selector(".sheet .corner", timeout=20000)
        page.wait_for_timeout(500)
        check(urlparse(page.url).path == "/berlin", f"Berlin was not opened: {page.url}")
        check("t=09:00" in page.url and "m=5" in page.url and "d=2026-12-31" in page.url, f"the hour or the settings were lost: {page.url}")
        check("at=" not in page.url, f"the position went into the address: {page.url}")
        ctx.close()

        # Outside every city: the nearest and how far.
        ctx = context(browser, "Europe/Paris", permissions=["geolocation"], geolocation={"latitude": 47.0, "longitude": 8.0, "accuracy": 15})
        page = open_page(ctx, base, "/paris", "Europe/Paris")
        page.click(".mapview .buttons button >> nth=0")
        page.wait_for_selector(".find .position")
        page.wait_for_timeout(300)
        said = page.inner_text(".find .position")
        check("outside every city" in said and "away" in said, f"outside every city: {said!r}")
        print("outside:", said)
        ctx.close()

        browser.close()
    assert not problems, problems
    print("ok")


main()
