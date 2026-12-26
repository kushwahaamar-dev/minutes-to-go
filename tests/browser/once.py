"""A city's street file and list are asked for once, in every browser, with and without the service worker.

    npm run build
    python3 tests/browser/once.py [PORT]

WebKit does not give a preloaded file to fetch() and asks again, so the page starts the files itself
(scripts/early.ts) and the app takes the answers. The same page also states no warning about a file
that was preloaded and not used.
"""
import sys

from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44304


def main():
    failures = []

    def check(ok, what):
        print(("ok     " if ok else "FAILED ") + what)
        if not ok:
            failures.append(what)

    with preview(PORT) as base, sync_playwright() as p:
        for name in ("chromium", "webkit", "firefox"):
            for workers in ("block", "allow"):
                browser = getattr(p, name).launch()
                page = browser.new_context(viewport={"width": 390, "height": 844}, service_workers=workers).new_page()
                asked, warnings = {}, []
                page.on("response", lambda r: asked.__setitem__(r.url, asked.get(r.url, 0) + 1) if "/streets/" in r.url or "/lists/" in r.url else None)
                page.on("console", lambda m: warnings.append(m.text) if "preload" in m.text.lower() else None)
                page.goto(base + "/lyon")
                page.wait_for_selector(".count .figure")
                page.wait_for_timeout(4000)
                check(len(asked) == 2 and all(n == 1 for n in asked.values()), f"{name}, workers {workers}: each file once: {asked}")
                check(not warnings, f"{name}, workers {workers}: no warning about a preload: {warnings}")
                browser.close()
    sys.exit(1 if failures else 0)


main()
