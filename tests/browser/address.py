"""Ways into the page and back: addresses, the city menu, the back button, a corner kept in the address.

    npm run build
    python3 tests/browser/address.py [PORT]
"""
import datetime, sys
from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44302


def ready(page):
    for _ in range(100):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and page.locator(".count .figure").count():
            break
    page.wait_for_timeout(500)


def city_of(page):
    return page.locator(".sentence h1 .pick").nth(1).inner_text().split("\n")[0].strip()


def main():
    with preview(PORT) as base:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
            page = browser.new_page(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Berlin")
            page.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 9, 0))
            problems = []
            page.on("pageerror", lambda e: problems.append(str(e)))

            page.goto(base + "/")
            ready(page)
            assert page.url.endswith("/berlin"), f"/ should become the city of the visitor's time zone: {page.url}"

            page.goto(base + "/atlantis#junk&m=99&d=1999-01-01&t=99:99&at=x,y")
            ready(page)
            assert "/atlantis" not in page.url and city_of(page) == "Berlin", (page.url, city_of(page))

            page.goto(base + "/new-york#m=5&d=2026-12-24&t=21:30&stepfree=1")
            ready(page)
            assert city_of(page) == "New York"
            assert "5 minutes" in page.inner_text(".sentence h1")
            assert "9:30 pm" in page.inner_text(".count"), page.inner_text(".count")
            assert page.locator(".filters input").first.is_checked()

            page.click("button.pick")
            page.click('.cities button:has-text("Paris")')
            ready(page)
            assert page.url.endswith("/paris#m=5&stepfree=1&d=2026-12-24&t=21:30") or "/paris" in page.url, page.url
            assert city_of(page) == "Paris"
            page.go_back()
            ready(page)
            assert "/new-york" in page.url and city_of(page) == "New York", (page.url, city_of(page))
            page.go_forward()
            ready(page)
            assert city_of(page) == "Paris"

            box = page.locator(".mapview .canvas").bounding_box()
            # a tap on a toilet's mark opens the toilet, so try places until one is a street corner
            for fx, fy in [(0.3, 0.3), (0.6, 0.35), (0.35, 0.65), (0.7, 0.7)]:
                page.mouse.click(box["x"] + box["width"] * fx, box["y"] + box["height"] * fy)
                page.wait_for_timeout(2000)
                if "at=" in page.url:
                    break
            assert "at=" in page.url, page.url
            page.locator(".sheet .corner").wait_for(timeout=15000)
            assert page.locator(".sheet .corner").count() == 1
            before = page.url
            page.reload()
            ready(page)
            page.wait_for_timeout(2000)
            assert page.url == before and page.locator(".sheet .corner").count() == 1, "the corner did not come back"

            page.goto(base + "/how")
            page.wait_for_selector(".prose")
            page.get_by_role("heading", name="What listed as open means").wait_for(timeout=15000)
            page.goto(base + "/after-dark")
            page.wait_for_selector(".dark")
            browser.close()
        assert not problems, problems
        print("ok")


main()
