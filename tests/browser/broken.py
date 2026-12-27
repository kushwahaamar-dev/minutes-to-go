"""A city's files that come wrong: each has one plain sentence and a "Try again" that works.

    npm run build
    python3 tests/browser/broken.py [PORT] [browser ...]

Cut-off file, a web page instead of a file, 404, 500, no network, and an answer that arrives
after the city was changed.
"""
import sys
from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44354
ENGINES = sys.argv[2:] or ["chromium", "webkit", "firefox"]
CHROMIUM = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
FILE = "**/streets/lyon.*.bin"

SENTENCES = {
    "cut": "The file for Lyon stopped arriving before it was whole.",
    "page": "The server sent a web page where the file for Lyon should be.",
    "missing": "The file for Lyon is not on the server.",
    "server": "The server could not send the file for Lyon.",
    "unreachable": "Could not reach the server, and Lyon is not saved on this device yet.",
}


def ready(page):
    for _ in range(150):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and page.locator(".count .figure").count():
            break
    page.wait_for_timeout(400)


def broken(route, kind):
    if kind == "cut":
        whole = route.fetch().body()
        route.fulfill(status=200, content_type="application/octet-stream", body=whole[: len(whole) * 6 // 10])
    elif kind == "page":
        route.fulfill(status=200, content_type="text/html", body="<!doctype html><title>Wi-Fi login</title>")
    elif kind == "missing":
        route.fulfill(status=404, body="")
    elif kind == "server":
        route.fulfill(status=500, body="")
    else:
        route.abort("connectionrefused")


def city_of(page):
    return page.locator(".sentence h1 .pick").nth(1).inner_text().split("\n")[0].strip()


def run(engine, base):
    with sync_playwright() as p:
        browser = getattr(p, engine).launch(args=CHROMIUM if engine == "chromium" else [])
        for kind, sentence in SENTENCES.items():
            context = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
            page = context.new_page()
            problems = []
            page.on("pageerror", lambda e: problems.append(str(e)))
            page.route(FILE, lambda route, _request, kind=kind: broken(route, kind))
            page.goto(base + "/lyon")
            page.locator(".load button").wait_for(timeout=15000)
            shown = page.inner_text(".load p")
            assert shown == sentence, f"{kind}: {shown!r}"
            assert page.locator(".load button").inner_text() == "Try again"
            page.unroute(FILE)
            page.get_by_role("button", name="Try again").click()
            ready(page)
            assert page.locator(".load").count() == 0 and page.locator(".count .figure").count() == 1, kind
            assert not problems, problems
            context.close()

        # a street file that never answers gives up after the stall limit, even though the page started it
        context = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        page = context.new_page()
        context.clock.install()
        page.route(FILE, lambda route: None)
        page.goto(base + "/lyon")
        context.clock.run_for(16000)
        page.locator(".load button").wait_for(timeout=15000)
        assert page.inner_text(".load p") == SENTENCES["unreachable"], page.inner_text(".load p")
        context.close()

        # a slow answer for the city that was left
        context = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        page = context.new_page()
        held = []
        page.route("**/streets/lyon.*.bin", lambda route: held.append(route))
        page.goto(base + "/lyon")
        page.wait_for_timeout(1500)
        assert page.locator(".load").count() == 1
        page.locator(".sentence h1 button.pick").click()
        page.locator(".sheet").get_by_role("button", name="Paris").click()
        ready(page)
        figure = page.inner_text(".count .figure")
        for route in held:
            try:
                route.continue_()
            except Exception:
                pass
        page.wait_for_timeout(2500)
        assert city_of(page) == "Paris" and page.inner_text(".count .figure") == figure
        assert page.locator(".load").count() == 0
        context.close()
        browser.close()


def main():
    failed = False
    with preview(PORT) as base:
        for engine in ENGINES:
            try:
                run(engine, base)
                print(f"{engine}: ok")
            except Exception as e:
                failed = True
                import traceback
                print(f"{engine}: FAILED")
                traceback.print_exc(limit=-3)
    sys.exit(1 if failed else 0)


main()
