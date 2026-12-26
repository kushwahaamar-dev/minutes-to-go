"""An update of the app never breaks an open page and never leaves an old broken one behind.

    npm run build
    python3 tests/browser/update.py [PORT]

Builds a second version of the site (the wordmark has a 2 after it), serves the first, opens a page,
then serves the second at the same address while that page is still open. The open page must go on
working, including a part of the app it had not yet fetched. A reload must show the second version. After
every page is closed, the first version's saved files must be gone and the second must open without a network.
"""
import shutil, subprocess, sys
from playwright.sync_api import sync_playwright

from preview import preview, ROOT

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44358
CACHE = ROOT / "node_modules/.cache/update"
WORDMARK = ROOT / "src/words/en/app.ts"


def build(into):
    subprocess.run(
        [str(ROOT / "node_modules/.bin/vite"), "build", "--outDir", str(into.relative_to(ROOT)), "--emptyOutDir", "--logLevel", "silent"],
        cwd=ROOT, check=True,
    )


def ready(page):
    for _ in range(150):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and page.locator(".count .figure").count():
            break
    page.wait_for_timeout(500)


def main():
    first, second = CACHE / "v1", CACHE / "v2"
    source = WORDMARK.read_text()
    build(first)
    try:
        WORDMARK.write_text(source.replace('wordmark: "Minutes to go"', 'wordmark: "Minutes to go 2"'))
        build(second)
    finally:
        WORDMARK.write_text(source)
    assert first.joinpath("sw.js").read_text() != second.joinpath("sw.js").read_text()

    with sync_playwright() as p, preview(PORT, first, no_cache=True) as base:
        browser = p.chromium.launch(args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
        context = browser.new_context(viewport={"width": 1200, "height": 800})
        errors = []
        old = context.new_page()
        old.on("pageerror", lambda e: errors.append(str(e)))
        old.goto(base + "/paris")
        ready(old)
        old.evaluate("navigator.serviceWorker.ready.then(() => true)")
        old.reload()
        ready(old)
        assert old.evaluate("!!navigator.serviceWorker.controller"), "the first version did not take control"

        base.stop()
        base.dist = second
        base.start()

        # the page that is open still works, and so does a part of the app it has not fetched yet
        old.get_by_role("button", name="Menu").click()
        old.locator(".menu").get_by_role("link", name="How we know").click()
        old.wait_for_selector(".prose", timeout=10000)
        old.go_back()
        ready(old)
        old.locator(".sentence h1 button.pick").click()
        old.locator(".sheet").get_by_role("button", name="Berlin").click()
        ready(old)
        assert not errors, errors

        # a reload gets the second version
        old.reload()
        ready(old)
        assert old.locator(".sentence").count() == 1
        old.wait_for_timeout(2500)
        context.pages[0].close()

        # every page was closed: the second version takes over and the first one's files are gone
        fresh = context.new_page()
        fresh.goto(base + "/berlin")
        ready(fresh)
        fresh.wait_for_timeout(1500)
        fresh.reload()
        ready(fresh)
        names = fresh.evaluate("caches.keys()")
        shells = [n for n in names if n.startswith("shell-")]
        assert len(shells) == 1, names
        script = fresh.evaluate("navigator.serviceWorker.controller.scriptURL")
        assert script.endswith("/sw.js")
        fresh.evaluate("fetch('/sw.js').then(r => r.text())")
        base.stop()
        fresh.reload()
        ready(fresh)
        assert fresh.locator(".count .figure").count() == 1, "the second version did not open offline"
        assert not errors, errors
        browser.close()
    print("ok")


main()
