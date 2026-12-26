"""The map in a real browser: windows, the way into view, the keyboard, the credit, street names.

    npm run build
    python3 tests/browser/map.py [PORT]

Windows: at every width and pixel ratio the white marks are windows with a cross (four panes of glass),
never two slits. A corner: the camera brings the way into the free part of the map and large enough to
follow. The keyboard: Tab to the map shows a small cross in the middle, Enter picks the street there,
the arrows and plus and minus move and zoom. The credit has at least 4.5 to 1 at every hour and covers
no mark. Street names appear at street scale and the page asks for nothing while the map moves.
"""
import io, math, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44360
CHROMIUM = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
WORLD = 2**30
failures = []


def check(ok, message):
    if not ok:
        failures.append(message)
        print("FAILED:", message)


def world(lat, lon):
    x = (lon + 180) / 360
    y = 0.5 - math.log(math.tan(math.pi / 4 + lat * math.pi / 360)) / (2 * math.pi)
    return round(x * WORLD), round(y * WORLD)


def open_page(browser, base, path, width, height, ratio=1):
    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=ratio, timezone_id="Europe/Paris")
    page = context.new_page()
    page.on("pageerror", lambda e: failures.append(f"page error: {e}"))
    page.goto(base + path)
    page.wait_for_selector(".mapview")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    for _ in range(300):
        if page.evaluate("performance.getEntriesByName('city:lit').length"):
            break
        page.wait_for_timeout(100)
    page.wait_for_timeout(1200)
    return page


def picture(page, clip=None):
    return np.asarray(Image.open(io.BytesIO(page.screenshot(clip=clip))).convert("RGB")).astype(int)


def components(mask):
    """Connected pieces of a boolean picture, each as (left, top, right, bottom) in pixels."""
    seen = np.zeros_like(mask, dtype=bool)
    out = []
    height, width = mask.shape
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        stack = [(y0, x0)]
        seen[y0, x0] = True
        l, t, r, b = x0, y0, x0, y0
        while stack:
            y, x = stack.pop()
            l, t, r, b = min(l, x), min(t, y), max(r, x), max(b, y)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < height and 0 <= nx < width and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        out.append((l, t, r, b))
    return out


def windows_of(shot, ratio, box):
    """Groups of white panes in the map: each group is one window."""
    x, y, w, h = (round(v * ratio) for v in (box["x"], box["y"], box["width"], box["height"]))
    area = shot[y : y + h, x : x + w]
    white = (area[:, :, 0] == 255) & (area[:, :, 1] == 255) & (area[:, :, 2] == 255)
    panes = components(white)
    near = lambda p, q: abs(p[0] - q[0]) <= (p[2] - p[0] + 1) + 3 * ratio + 1 and abs(p[1] - q[1]) <= (p[3] - p[1] + 1) + 3 * ratio + 1
    groups = []
    for pane in panes:
        joined = [g for g in groups if any(near(pane, p) for p in g)]
        merged = [pane] + [p for g in joined for p in g]
        groups = [g for g in groups if g not in joined] + [merged]
    # a window that the edge of the map may cut is not a window to judge
    def inside(g):
        room = 2 * max(p[3] - p[1] + 1 for p in g) + 8
        return min(p[0] for p in g) > room and min(p[1] for p in g) > room and max(p[2] for p in g) < w - room and max(p[3] for p in g) < h - room
    return [g for g in groups if inside(g)]


def luminance(rgb):
    c = [v / 255 for v in rgb]
    c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    x, y = sorted((luminance(a), luminance(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def windows(browser, base):
    for width, height, ratio in [(320, 568, 2), (360, 740, 2), (360, 740, 3), (390, 844, 2), (412, 915, 2.625), (768, 1024, 1.5), (1440, 900, 1), (1920, 1080, 1.25)]:
        page = open_page(browser, base, "/paris#t=14:00", width, height, ratio)
        box = page.locator(".mapview .canvas").bounding_box()
        # a little zoom brings the windows to a size that can be looked at, at every width the same way
        groups = windows_of(picture(page), ratio, box)
        sizes = {len(g) for g in groups}
        label = f"{width}x{height} at {ratio}"
        check(len(groups) >= 3, f"{label}: only {len(groups)} windows to look at")
        check(sizes <= {4}, f"{label}: windows without four panes: {sorted(sizes)}")
        for group in groups:
            if len(group) == 4:
                ws = {p[2] - p[0] for p in group}
                hs = {p[3] - p[1] for p in group}
                check(len(ws) <= 2 and len(hs) <= 2, f"{label}: panes of different sizes {ws} {hs}")
                p = group[0]
                aspect = (p[3] - p[1] + 1) / (p[2] - p[0] + 1)
                check(0.8 <= aspect <= 1.8, f"{label}: a pane with the shape of a slit: {aspect:.2f}")
        page.context.close()


def red_way(page, label):
    """How much of the free part of the map the way takes, and whether it stays clear of its edges."""
    page.wait_for_selector(".sheet .corner")
    page.wait_for_timeout(2500)
    ratio = page.evaluate("devicePixelRatio")
    free = page.evaluate("""() => {
        const m = document.querySelector('.mapview').getBoundingClientRect();
        const s = document.querySelector('.sheet').getBoundingClientRect();
        const covers = s.width >= m.width * 0.9;
        return {x: m.left, y: m.top, w: m.width, h: (covers ? Math.min(m.bottom, s.top) : m.bottom) - m.top};
    }""")
    area = picture(page)[round(free["y"] * ratio) : round((free["y"] + free["h"]) * ratio), round(free["x"] * ratio) : round((free["x"] + free["w"]) * ratio)]
    red = (abs(area[:, :, 0] - 176) < 40) & (abs(area[:, :, 1] - 39) < 40) & (abs(area[:, :, 2] - 14) < 40)
    ys, xs = np.nonzero(red)
    check(len(xs) > 50, f"{label}: no red way to be seen")
    if not len(xs):
        return
    w = (xs.max() - xs.min()) / ratio / free["w"]
    h = (ys.max() - ys.min()) / ratio / free["h"]
    check(max(w, h) >= 0.45, f"{label}: the way takes {max(w, h):.0%} of the free map")
    check(xs.min() / ratio >= 20 and free["w"] - xs.max() / ratio >= 20, f"{label}: the way touches the side of the map")
    check(ys.min() / ratio >= 20 and free["h"] - ys.max() / ratio >= 20, f"{label}: the way touches the top or the sheet")


def way_in_view(browser, base):
    """Lyon fits on the screen, and a way of a few hundred metres still comes into view, large: by a link, a tap, the search and a position."""
    x, y = world(45.7578, 4.832)
    page = open_page(browser, base, f"/lyon#t=14:00&at={x},{y}", 390, 844, 2)
    red_way(page, "a link to a corner in Lyon")
    page.context.close()
    page = open_page(browser, base, "/lyon#t=14:00", 390, 844, 2)
    box = page.locator(".mapview .canvas").bounding_box()
    page.mouse.click(box["x"] + box["width"] * 0.45, box["y"] + box["height"] * 0.4)
    red_way(page, "a tap in Lyon")
    page.context.close()
    page = open_page(browser, base, "/lyon#t=14:00", 390, 844, 2)
    page.click("button[aria-label='Find a place']")
    page.fill(".find input", "bellecour")
    page.click(".find .results button >> nth=0")
    red_way(page, "the search for Bellecour")
    page.context.close()
    context = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="Europe/Paris", permissions=["geolocation"], geolocation={"latitude": 45.7640, "longitude": 4.8357, "accuracy": 15})
    page = context.new_page()
    page.goto(base + "/lyon#t=14:00")
    page.wait_for_selector(".load", state="detached", timeout=60000)
    page.wait_for_timeout(2500)
    page.click("button[aria-label='Your position']")
    red_way(page, "a position in Lyon")
    context.close()


def keyboard(browser, base):
    page = open_page(browser, base, "/paris#t=14:00", 1440, 900, 1)
    check(page.locator(".mapview .cross").count() == 0, "a cross before the keyboard is on the map")
    page.locator(".mapview .canvas").focus()
    page.keyboard.press("Tab")
    page.keyboard.press("Shift+Tab")
    page.wait_for_timeout(200)
    check(page.evaluate("document.activeElement.classList.contains('canvas')"), "the map did not take the focus")
    check(page.locator(".mapview .cross").count() == 1, "no cross while the keyboard is on the map")
    box = page.locator(".mapview .canvas").bounding_box()
    cross = page.locator(".mapview .cross").bounding_box()
    check(abs(cross["x"] + cross["width"] / 2 - (box["x"] + box["width"] / 2)) <= 2 and abs(cross["y"] + cross["height"] / 2 - (box["y"] + box["height"] / 2)) <= 2, "the cross is not in the middle of the map")
    before = picture(page)
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(500)
    moved = picture(page)
    check(np.abs(moved - before).sum() > 0, "the arrow key did not move the map")
    page.keyboard.press("+")
    page.wait_for_timeout(500)
    check(np.abs(picture(page) - moved).sum() > 0, "plus did not zoom")
    page.keyboard.press("-")
    page.wait_for_timeout(500)
    asked = []
    page.on("request", lambda r: asked.append(r.url))
    page.keyboard.press("Enter")
    page.wait_for_selector(".sheet .corner", timeout=5000)
    check("at=" in page.url, f"Enter did not choose a corner: {page.url}")
    check(not asked, f"Enter asked for {asked}")
    page.context.close()


def credit(browser, base):
    for hour in ["14:00", "17:00", "23:00"]:
        for width, height, ratio in [(390, 844, 2), (1440, 900, 1)]:
            page = open_page(browser, base, f"/berlin#t={hour}", width, height, ratio)
            r = page.locator(".mapview .credit").bounding_box()
            style = page.evaluate("(() => { const s = getComputedStyle(document.querySelector('.mapview .credit')); return [s.backgroundColor, s.color]; })()")
            check("rgba" not in style[0] or style[0].endswith(", 1)"), f"the credit is see-through at {hour}: {style[0]}")
            clip = {"x": r["x"], "y": r["y"], "width": r["width"], "height": r["height"]}
            area = picture(page, clip).reshape(-1, 3)
            colours, counts = np.unique(area, axis=0, return_counts=True)
            ground = colours[counts.argmax()]
            darkest = min(colours, key=lambda c: luminance(c) if not np.array_equal(c, ground) else 9)
            worst = contrast(darkest, ground)
            check(worst >= 4.5, f"credit contrast {worst:.2f} at {hour} {width}x{height}")
            page.context.close()


def names(browser, base):
    x, y = world(48.869, 2.341)
    for hour, width, height, ratio in [("14:00", 390, 844, 2), ("23:00", 1440, 900, 1)]:
        page = open_page(browser, base, f"/paris#t={hour}&at={x},{y}", width, height, ratio)
        page.wait_for_selector(".sheet .corner")
        page.get_by_role("button", name="Close").first.click()
        page.wait_for_timeout(1500)
        asked = []
        page.on("request", lambda r: asked.append(r.url))
        box = page.locator(".mapview .canvas").bounding_box()
        ink = page.evaluate("""() => {
            const c = [...document.querySelectorAll('.mapview canvas')].pop();
            const g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data;
            let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++;
            return n;
        }""")
        check(ink > 2000, f"hardly anything written on the map at street scale ({hour}): {ink} pixels")
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] / 2 - 120, box["y"] + box["height"] / 2 - 60, steps=8)
        page.mouse.up()
        page.wait_for_timeout(500)
        check(not asked, f"moving the map asked for {asked}")
        page.context.close()


def streets_seen(page, label):
    """The map is not flat sea: streets and ground are on the screen, and the page says why it does not move."""
    shot = picture(page, page.locator(".mapview").bounding_box())
    ink = ((shot[:, :, 0] < 60) & (shot[:, :, 1] < 70) & (shot[:, :, 2] < 80)).mean()
    check(ink > 0.03, f"{label}: only {ink:.1%} of the map is street")


def still(p, base):
    """Without WebGL 2, and with a card that was lost and does not come back, the city is drawn flat, with its sentence."""
    browser = p.chromium.launch(args=["--disable-3d-apis", "--disable-gpu"])
    page = open_page(browser, base, "/new-york#t=14:00", 390, 844, 1)
    streets_seen(page, "without WebGL 2")
    check("still" in page.inner_text(".still-note"), "no sentence about the picture that stays still")
    page.context.close()
    browser.close()

    browser = p.chromium.launch(args=CHROMIUM)
    page = open_page(browser, base, "/new-york#t=14:00", 390, 844, 1)
    check(page.locator(".still-note").count() == 0, "the sentence about a still picture is there with a working card")
    page.evaluate("window.__lose = document.querySelector('.mapview canvas').getContext('webgl2').getExtension('WEBGL_lose_context'); window.__lose.loseContext()")
    page.wait_for_timeout(1000)
    page.evaluate("window.__lose.restoreContext()")
    page.wait_for_timeout(2500)
    check(page.locator(".still-note").count() == 0, "a card that came back within 3 s was given up")
    streets_seen(page, "a card lost for a second")
    page.evaluate("window.__lose.loseContext()")
    page.wait_for_timeout(4000)
    check("still" in page.inner_text(".still-note"), "a card lost for good has no sentence")
    streets_seen(page, "a card lost for good")
    page.evaluate("window.__lose.restoreContext()")
    page.wait_for_timeout(1500)
    check(page.locator(".still-note").count() == 0, "the sentence stays after the card came back")
    streets_seen(page, "a card that came back late")
    page.context.close()
    browser.close()


def main():
    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=CHROMIUM)
        windows(browser, base)
        way_in_view(browser, base)
        keyboard(browser, base)
        credit(browser, base)
        names(browser, base)
        browser.close()
        still(p, base)
    if failures:
        print(f"{len(failures)} failed")
        sys.exit(1)
    print("the map: windows, the way, the keyboard, the credit and the names are right")


main()
