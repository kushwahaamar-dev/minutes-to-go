"""Ways into the page and back: addresses, the city menu, the back button, a corner kept in the address.

    npm run build
    python3 tests/browser/address.py [PORT]
"""
import datetime, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44302
BASE = f"http://127.0.0.1:{PORT}"


def ready(page):
    for _ in range(100):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and page.locator(".clock .figure").count():
            break
    page.wait_for_timeout(500)


def city_of(page):
    return page.locator(".sentence h1 .pick").nth(1).inner_text().split("\n")[0].strip()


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
            page = browser.new_page(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Berlin")
            page.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 9, 0))
            problems = []
            page.on("pageerror", lambda e: problems.append(str(e)))

            page.goto(BASE + "/")
            ready(page)
            assert page.url.endswith("/paris"), f"/ should become the city nearest the visitor's clock: {page.url}"

            page.goto(BASE + "/atlantis#junk&m=99&d=1999-01-01&t=99:99&at=x,y")
            ready(page)
            assert "/atlantis" not in page.url and city_of(page) == "Paris", (page.url, city_of(page))

            page.goto(BASE + "/new-york#m=5&d=2026-12-24&t=21:30&stepfree=1")
            ready(page)
            assert city_of(page) == "New York"
            assert "5 minutes" in page.inner_text(".sentence h1")
            assert "9:30 pm" in page.inner_text(".clock .count"), page.inner_text(".clock .count")
            assert page.locator(".filters input").first.is_checked()

            page.select_option('select[aria-label="City"]', "paris")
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
            page.mouse.click(box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5)
            page.wait_for_timeout(2500)
            assert "at=" in page.url, page.url
            assert page.locator(".sheet .corner").count() == 1
            before = page.url
            page.reload()
            ready(page)
            page.wait_for_timeout(2000)
            assert page.url == before and page.locator(".sheet .corner").count() == 1, "the corner did not come back"

            page.goto(BASE + "/how")
            page.wait_for_selector(".how")
            assert page.locator("text=What listed as open means").count() == 1
            page.goto(BASE + "/after-dark")
            page.wait_for_selector(".dark")
            browser.close()
        assert not problems, problems
        print("ok")
    finally:
        server.terminate()
        server.wait(10)


main()
