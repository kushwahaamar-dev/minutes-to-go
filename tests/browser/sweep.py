"""Scrubbing the clock back and forth as fast as a finger can, in three browsers.

    npm run build
    python3 tests/browser/sweep.py [PORT]

WebKit and Firefox throw from history.replaceState after about a hundred calls in ten seconds. Four
sweeps over the whole day, a few milliseconds apart, must end with the clock, the figure and the
address on the hour the finger was let go at, and no error on the page.
"""
import sys

from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44304
ARGS = {"chromium": ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]}


def main():
    failures = []

    def check(ok, what):
        print(("ok     " if ok else "FAILED ") + what)
        if not ok:
            failures.append(what)

    with preview(PORT) as base, sync_playwright() as p:
        for name in sys.argv[2:] or ("chromium", "webkit", "firefox"):
            browser = getattr(p, name).launch(args=ARGS.get(name, []))
            context = browser.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/New_York")
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)[:120]))
            page.on("console", lambda m: errors.append(m.text[:120]) if m.type == "error" else None)
            page.goto(base + "/new-york#t=00:00")
            page.wait_for_selector(".count .figure")
            page.wait_for_timeout(3000)
            slider = page.get_by_role("slider", name="Time of day")
            box = page.locator(".clock canvas").first.bounding_box()
            x0, width, y = box["x"] + 3, box["width"] - 6, box["y"] + box["height"] / 2
            page.mouse.move(x0, y)
            page.mouse.down()
            steps = 60
            for sweep in range(4):
                for i in range(steps + 1):
                    f = i / steps if sweep % 2 == 0 else 1 - i / steps
                    page.mouse.move(x0 + width * f, y)
                    page.wait_for_timeout(12)
            page.mouse.move(x0 + width * 0.5, y)
            page.wait_for_timeout(100)
            page.mouse.up()
            page.wait_for_timeout(600)
            text = slider.get_attribute("aria-valuetext") or ""
            check(text.startswith("12"), f"{name}: the clock stands where the finger was let go: {text[:24]!r}")
            check("t=12:" in page.url or "t=11:45" in page.url, f"{name}: the address says the same: {page.url}")
            check("12" in page.inner_text(".count"), f"{name}: the figure is for that hour: {page.inner_text('.count')[:60]!r}")
            check(not errors, f"{name}: no error on the page: {errors[:2]}")
            browser.close()
    sys.exit(1 if failures else 0)


main()
