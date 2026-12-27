"""The back and forward buttons with a corner or a toilet in the address, in a real browser.

    npm run build
    python3 tests/browser/history.py [PORT]

A link to a corner opens it without a second history entry; changing the city and going back and forward
comes to the new city; a toilet whose card is open is in the address and comes back after a reload,
in a second tab and by Back, and its card shows the same toilet.
"""
import datetime, sys
from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44304
ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]


def ready(page):
    page.wait_for_selector(".mapview")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    page.wait_for_selector(".count .figure")
    page.wait_for_timeout(600)


def path_of(page):
    return page.url.split("#")[0].rsplit("/", 1)[-1]


def pick_city(page, name):
    page.click("button.pick")
    page.click(f'.cities button:has-text("{name}")')
    ready(page)


def main():
    failures = []

    def check(ok, what):
        print(("ok     " if ok else "FAILED ") + what)
        if not ok:
            failures.append(what)

    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS)
        context = browser.new_context(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Paris")
        context.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 14, 0))
        page = context.new_page()

        # a link to a corner, opened from a blank page
        page.goto("about:blank")
        page.goto(base + "/paris#at=543666608,369325520")
        ready(page)
        check(page.locator(".sheet").count() == 1, "the corner's sheet is open after a link")
        entries = page.evaluate("history.length")
        pick_city(page, "Berlin")
        check(path_of(page) == "berlin", f"changed to Berlin: {page.url}")
        page.go_back()
        ready(page)
        check(path_of(page) == "paris", f"Back is Paris: {page.url}")
        # the corner moved onto the nearest street when its answer came, so the address holds that place
        check("at=" in page.url and page.locator(".sheet").count() == 1, f"Back brings the corner back: {page.url}")
        page.go_forward()
        ready(page)
        check(path_of(page) == "berlin", f"Forward goes to Berlin, the new city: {page.url}")
        check(page.evaluate("history.length") <= entries + 1, f"no entry was added for the sheet of a link: {entries} then {page.evaluate('history.length')}")

        # a toilet card, from a tap on the list of a corner
        page.goto(base + "/new-york#d=2026-12-23&t=14:00")
        ready(page)
        page.evaluate("history.replaceState(null, '', location.href)")
        page.goto(base + "/new-york#d=2026-12-23&t=14:00&toilet=nyc-100-playground-40.6468--73.8995")
        ready(page)
        page.wait_for_timeout(800)
        check(page.locator(".sheet").count() == 1 and "100% playground" in page.locator(".sheet").inner_text().lower(), "the toilet from the link has its card")
        link = page.url
        check("toilet=nyc-100-playground-40.6468--73.8995" in link, f"the toilet is in the address: {link}")
        page.reload()
        ready(page)
        page.wait_for_timeout(800)
        check(page.url == link and "100% playground" in page.locator(".sheet").inner_text().lower(), "the card is back after a reload")
        second = context.new_page()
        second.goto(link)
        ready(second)
        second.wait_for_timeout(800)
        check("100% playground" in second.locator(".sheet").inner_text().lower(), "the card is there in a second tab")
        second.close()

        # closing the card takes the toilet out of the address
        page.keyboard.press("Escape")
        page.wait_for_timeout(500)
        check("toilet=" not in page.url, f"closing the card leaves the address: {page.url}")

        # what was changed while a corner's sheet was open is still there when Back comes to the city
        page = context.new_page()
        page.goto("about:blank")
        page.goto(base + "/new-york#d=2026-12-23&t=14:00")
        ready(page)
        box = page.locator(".mapview").bounding_box()
        page.mouse.click(box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.4)
        page.wait_for_selector(".sheet .corner", timeout=10000)
        page.select_option(".sentence select", "5")
        page.wait_for_timeout(600)
        pick_city(page, "Paris")
        check(path_of(page) == "paris", f"changed to Paris with the corner's sheet open: {page.url}")
        page.go_back()
        ready(page)
        check(path_of(page) == "new-york" and "m=5" in page.url, f"Back keeps the minutes set under the sheet: {page.url}")
        check("at=" in page.url and page.locator(".sheet .corner").count() == 1, f"Back brings the corner and its sheet: {page.url}")
        page.go_back()
        ready(page)
        check(page.locator(".sheet .corner").count() == 0 and path_of(page) == "new-york", f"Back once more closes the sheet and stays in the city: {page.url}")

        # Forward from a corner that was left goes to the city it was left for, and adds no entry
        length = page.evaluate("history.length")
        page.go_forward()
        ready(page)
        check(path_of(page) == "new-york" and page.locator(".sheet .corner").count() == 1, f"Forward once comes to the corner again: {page.url}")
        page.go_forward()
        ready(page)
        check(path_of(page) == "paris", f"Forward past the corner lands on Paris: {page.url}")
        check(page.evaluate("history.length") == length, f"Forward added no entry: {length} then {page.evaluate('history.length')}")

        # a damaged corner typed into the address of an open tab is dropped, as it is on a cold load
        page.goto(base + "/new-york#d=2026-12-23&t=14:00")
        ready(page)
        page.goto(base + "/new-york#at=0,0")
        page.wait_for_timeout(1200)
        check("at=" not in page.url and not page.locator(".sheet .corner").is_visible(), f"a corner nowhere near a street is dropped when the address is edited: {page.url}")
        browser.close()
    sys.exit(1 if failures else 0)


main()
