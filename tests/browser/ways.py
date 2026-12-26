"""Every way into the page, in Chromium, WebKit and Firefox, watching every request.

    npm run build
    python3 tests/browser/ways.py [PORT] [browser ...]

Ways in: front page, city address, full link, link with junk, link to a corner, the back button,
offline, a second visit. Checks that the page asks only its own server, that using the map after it
has loaded asks for nothing at all, and that the server's headers are the ones in vercel.json.
"""
import json, sys, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

from preview import preview, ROOT

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44353
ENGINES = sys.argv[2:] or ["chromium", "webkit", "firefox"]
CHROMIUM = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]


def ready(page, name=None):
    for _ in range(150):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and page.locator(".count .figure").count():
            break
    for _ in range(600):
        if page.evaluate("performance.getEntriesByName('city:lit').length"):
            break
        page.wait_for_timeout(100)
    page.wait_for_timeout(600)
    return name


def city_of(page):
    return page.locator(".sentence h1 .pick").nth(1).inner_text().split("\n")[0].strip()


def watch(context):
    """Every request the context makes, including its service worker's, and every page error."""
    seen = {"requests": [], "problems": []}
    context.on("request", lambda r: seen["requests"].append(r.url))
    return seen


def only_ours(seen, base):
    foreign = [u for u in seen["requests"] if not u.startswith(base) and not u.startswith(("data:", "blob:"))]
    assert not foreign, f"requests to another host: {foreign}"


def use_the_map(page):
    """Drag, zoom, tap, move the clock, change the minutes and the day, open the filters and the search."""
    box = page.locator(".mapview .canvas").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(cx, cy)
    page.mouse.down()
    page.mouse.move(cx - 80, cy - 40, steps=6)
    page.mouse.up()
    page.mouse.wheel(0, -300)
    page.wait_for_timeout(400)
    page.mouse.click(cx + 20, cy + 20)
    page.wait_for_timeout(1500)
    page.locator(".skyline").focus()
    for _ in range(12):
        page.keyboard.press("ArrowRight")
    page.locator(".sentence select").first.select_option("5")
    page.locator("[data-days]").click()
    page.locator(".days [role=radio]").nth(1).click()
    page.wait_for_timeout(1500)
    visible = page.locator(".filters .check:visible")
    if visible.count():
        visible.first.click()
    page.get_by_role("button", name="Find a place").click()
    page.wait_for_timeout(500)
    page.get_by_role("button", name="Close").first.click()
    page.wait_for_timeout(1000)


def quiet(page, seen, label):
    # what the page fetches by itself after the first picture (the second weights, the parts a sheet needs) is not the map's doing
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(600)
    before = len(seen["requests"])
    use_the_map(page)
    after = seen["requests"][before:]
    assert not after, f"{label}: using the map asked for {after}"


def headers_are_vercels(base):
    config = json.loads((ROOT / "vercel.json").read_text())
    got = urllib.request.urlopen(base + "/paris").headers
    for rule in config["headers"]:
        if rule["source"].startswith("/((?!"):
            for h in rule["headers"]:
                assert got[h["key"]] == h["value"], (h["key"], got[h["key"]])
    for path, needle in (("/assets/" + next((ROOT / "dist/assets").glob("*.css")).name, "immutable"), ("/lists/paris.json", "max-age=300")):
        assert needle in urllib.request.urlopen(base + path).headers["cache-control"], path
    csp = got["content-security-policy"]
    assert "connect-src 'self';" in csp and "frame-ancestors 'none'" in csp
    assert got["referrer-policy"] == "no-referrer" and got["x-frame-options"] == "DENY"
    assert got["permissions-policy"].startswith("geolocation=(self)")


def run(engine, base):
    with sync_playwright() as p:
        browser = getattr(p, engine).launch(args=CHROMIUM if engine == "chromium" else [])
        context = browser.new_context(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Berlin")
        seen = watch(context)
        page = context.new_page()
        page.on("pageerror", lambda e: seen["problems"].append(str(e)))
        page.on("console", lambda m: m.type == "error" and seen["problems"].append(m.text))

        page.goto(base + "/")
        ready(page)
        assert city_of(page) != "", f"front page: {city_of(page)}"
        quiet(page, seen, "front page")

        page.goto(base + "/new-york")
        ready(page)
        assert city_of(page) == "New York"
        assert page.locator(".count .figure").inner_text() != "0"

        page.goto(base + "/new-york?utm_source=x#m=5&t=21:30&stepfree=1")
        ready(page)
        assert "5 minutes" in page.inner_text(".sentence h1") and "9:30 pm" in page.inner_text(".count")
        assert page.locator(".filters input").first.is_checked()
        quiet(page, seen, "full link")

        page.goto(base + "/atlantis#junk&m=99&d=1999-01-01&t=99:99&at=x,y")
        ready(page)
        assert "/atlantis" not in page.url and city_of(page) != ""
        seen["problems"].clear()  # the 404 for /atlantis is the server doing its job
        page.goto(base + "/paris#m=abc&at=1e999,-3&" + "x" * 700)
        ready(page)
        assert city_of(page) == "Paris" and page.locator(".sheet .corner").count() == 0

        page.goto(base + "/paris")
        ready(page)
        box = page.locator(".mapview .canvas").bounding_box()
        # a tap on a toilet's mark opens the toilet, so try places until one is a street corner
        for fx, fy in [(0.3, 0.3), (0.6, 0.35), (0.35, 0.65), (0.7, 0.7)]:
            page.mouse.click(box["x"] + box["width"] * fx, box["y"] + box["height"] * fy)
            page.wait_for_timeout(2000)
            if "at=" in page.url:
                break
        corner = page.url
        page.locator(".sheet .corner").wait_for(timeout=15000)
        assert "at=" in corner and page.locator(".sheet .corner").count() == 1, corner
        page.goto("about:blank")
        page.goto(corner)
        ready(page)
        page.locator(".sheet .corner").wait_for(timeout=15000)
        assert page.locator(".sheet .corner").count() == 1, "the link to a corner did not open the corner"

        # the forward button after a city change on a page that was opened by a corner link is a known gap (docs/ways.md)
        page.goto(base + "/paris")
        ready(page)
        page.locator(".sentence h1 button.pick").click()
        page.locator(".sheet").get_by_role("button", name="Berlin").click()
        ready(page)
        assert city_of(page) == "Berlin" and "/berlin" in page.url
        page.go_back()
        ready(page)
        assert city_of(page) == "Paris" and "/paris" in page.url, page.url
        page.go_forward()
        ready(page)
        page.wait_for_timeout(1000)
        assert city_of(page) == "Berlin", page.url

        # a second visit: the street files come from the saved copies, not from the server
        page.evaluate("navigator.serviceWorker.ready.then(() => true)")
        page.reload()
        page.wait_for_timeout(1500)
        page.close()
        mark = len(base.hits())
        second = context.new_page()
        second.goto(base + "/paris")
        ready(second)
        asked = [h for h in base.hits()[mark:] if h.startswith(("/streets/", "/lists/"))]
        assert not [h for h in asked if h.startswith("/streets/")], f"second visit fetched {asked}"
        assert city_of(second) == "Paris"

        # offline: every city opened before still opens, and says how old its list is
        second.goto(base + "/berlin")
        ready(second)
        base.stop()
        second.reload()
        ready(second)
        assert city_of(second) == "Berlin" and second.locator(".count .figure").count() == 1
        assert "You are offline" in second.inner_text(".offline"), "no word about the age of the list"
        second.goto(base + "/paris")
        ready(second)
        assert city_of(second) == "Paris"
        second.goto(base + "/lyon")
        for _ in range(60):
            second.wait_for_timeout(100)
            if second.locator(".load button").count():
                break
        assert "not saved on this device" in second.inner_text(".load"), second.inner_text(".load")
        base.start()
        second.get_by_role("button", name="Try again").click()
        ready(second)
        assert city_of(second) == "Lyon" and second.locator(".load").count() == 0

        only_ours(seen, base)
        assert not seen["problems"], seen["problems"]
        browser.close()


def main():
    failed = False
    with preview(PORT) as base:
        headers_are_vercels(base)
    # the browser's own cache is off, so that a second visit and offline come from the service worker
    with preview(PORT, no_cache=True) as base:
        for engine in ENGINES:
            try:
                run(engine, base)
                print(f"{engine}: ok")
            except Exception as e:
                failed = True
                import traceback; print(f"{engine}: FAILED"); traceback.print_exc(limit=-3)
    sys.exit(1 if failed else 0)


main()
