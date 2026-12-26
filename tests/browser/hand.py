"""Fingers, mouse, wheel and keys on the map's own camera, with real events.

    python3 tests/browser/hand.py [PORT]

Builds tests/browser/gesture (the real host, drawing a flat colour, a city box of 30 km and a lowest zoom of 9),
serves the build, and drives it in Chromium with real touch events (CDP Input.dispatchTouchEvent) and
real mouse and wheel events. Then WebKit and Firefox do what Playwright lets them do (mouse, wheel,
keys, a tap). Prints one line for each check and ends with a non-zero code when one failed.
"""
import math, sys

from playwright.sync_api import sync_playwright

from preview import hand

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44395
GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = ""):
    results.append((name, bool(ok), detail))
    print(("ok   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""), flush=True)


def scale(z):
    return 512 * 2**z


def camera(page):
    return page.evaluate("window.__camera()")


def ground(c, x, y):
    s = scale(c["zoom"])
    return (c["cx"] + (x - c["width"] / 2) / s, c["cy"] + (y - c["height"] / 2) / s)


def off(c, g, x, y):
    """How many pixels the ground `g` is from the screen point (x, y) in camera `c`."""
    gx, gy = ground(c, x, y)
    s = scale(c["zoom"])
    return math.hypot((gx - g[0]) * s, (gy - g[1]) * s)


def moved(c0, c1):
    s = scale(c0["zoom"])
    return ((c1["cx"] - c0["cx"]) * s, (c1["cy"] - c0["cy"]) * s)


def taps(page):
    return page.evaluate("window.__log.taps")


def open_page(browser, base, touch=False, w=390, h=844, dpr=2, **opts):
    mobile = touch and browser.browser_type.name != "firefox"
    ctx = browser.new_context(
        viewport={"width": w, "height": h}, device_scale_factor=dpr, has_touch=touch, is_mobile=mobile, **opts
    )
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "/index.html")
    page.wait_for_function("window.__camera && window.__log.draws.length > 0")
    page.wait_for_timeout(200)
    page.errors = errors
    return ctx, page


class Touch:
    """Fingers on a touch screen, one event for every change, as the browser would get them."""

    def __init__(self, ctx, page):
        self.cdp = ctx.new_cdp_session(page)
        self.page = page
        self.on: dict[int, tuple[float, float]] = {}

    def send(self, kind):
        points = [{"x": x, "y": y, "id": i} for i, (x, y) in self.on.items()]
        self.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

    def down(self, i, x, y):
        self.on[i] = (x, y)
        self.send("touchStart")

    def move(self, i, x, y, wait=16):
        self.on[i] = (x, y)
        self.send("touchMove")
        self.page.wait_for_timeout(wait)

    def up(self, i):
        self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [
            {"x": x, "y": y, "id": j} for j, (x, y) in self.on.items() if j != i]})
        del self.on[i]

    def cancel(self):
        self.cdp.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []})
        self.on.clear()

    def drag(self, i, a, b, steps=10, wait=16):
        for k in range(1, steps + 1):
            self.move(i, a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps, wait)

    def pinch(self, a0, b0, a1, b1, steps=12, wait=16):
        for k in range(1, steps + 1):
            t = k / steps
            self.on[0] = (a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t)
            self.on[1] = (b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t)
            self.send("touchMove")
            self.page.wait_for_timeout(wait)


def settled(page, ms=250, limit=4000):
    """Waits until the camera has not moved for `ms`; returns how long that took."""
    waited, last, still = 0, camera(page), 0
    while waited < limit:
        page.wait_for_timeout(50)
        waited += 50
        now = camera(page)
        if now == last:
            still += 50
            if still >= ms:
                return waited - still
        else:
            still = 0
        last = now
    return limit


def reset(page, zoom=12, **extra):
    page.evaluate(f"window.__host.jump({{lon:-74.0,lat:40.72,zoom:{zoom}}})")
    page.wait_for_timeout(100)


# ---------------------------------------------------------------- touch, in Chromium

def drag_and_glide(browser, base):
    ctx, page = open_page(browser, base, touch=True)
    t = Touch(ctx, page)
    c0 = camera(page)
    g = ground(c0, 300, 500)
    t.down(0, 300, 500)
    t.drag(0, (300, 500), (220, 420))
    c1 = camera(page)
    check("one finger: the ground stays under it to the pixel", off(c1, g, 220, 420) < 0.5, f"{off(c1, g, 220, 420):.3f} px")
    page.wait_for_timeout(200)
    t.up(0)
    page.wait_for_timeout(300)
    check("let go at rest: no glide", moved(c1, camera(page)) == (0, 0))

    reset(page)
    t.down(0, 340, 500)
    t.drag(0, (340, 500), (180, 500), steps=8)
    t.up(0)
    c2 = camera(page)
    took = settled(page)
    c3 = camera(page)
    run = abs(moved(c2, c3)[0])
    check("let go in motion: it glides on", run > 40, f"{run:.0f} px over {took} ms")
    check("the glide settles", took < 3000, f"{took} ms")
    before = page.evaluate("window.__log.draws.length")
    page.wait_for_timeout(500)
    check("one loop that stops: no pictures when nothing moves", page.evaluate("window.__log.draws.length") == before)

    reset(page)
    t.down(0, 340, 500)
    t.drag(0, (340, 500), (180, 500), steps=8)
    t.up(0)
    page.wait_for_timeout(120)
    t.down(0, 200, 300)
    a = camera(page)
    page.wait_for_timeout(250)
    check("touched while gliding: stops dead", moved(a, camera(page)) == (0, 0))
    t.up(0)
    check("no errors", not page.errors, str(page.errors))
    ctx.close()


def pinch(browser, base):
    ctx, page = open_page(browser, base, touch=True)
    t = Touch(ctx, page)
    c0 = camera(page)
    a0, b0 = (150, 400), (250, 420)
    a1, b1 = (90, 385), (290, 425)  # twice as far apart and shifted, not turned
    ga, gb = ground(c0, *a0), ground(c0, *b0)
    t.down(0, *a0)
    t.down(1, *b0)
    t.pinch(a0, b0, a1, b1)
    c1 = camera(page)
    ratio = math.dist(a1, b1) / math.dist(a0, b0)
    check("pinch: both fingers stay on their ground", max(off(c1, ga, *a1), off(c1, gb, *b1)) < 1.5,
          f"{off(c1, ga, *a1):.2f} and {off(c1, gb, *b1):.2f} px")
    check("pinch: the zoom follows the distance between the fingers", abs(c1["zoom"] - c0["zoom"] - math.log2(ratio)) < 0.01,
          f"{c1['zoom'] - c0['zoom']:.3f} for {math.log2(ratio):.3f}")
    t.up(0)
    t.up(1)
    page.wait_for_timeout(400)
    check("pinch: no tap and no glide at the end", not taps(page) and moved(c1, camera(page)) == (0, 0))

    reset(page)
    c0 = camera(page)
    a0, b0 = (150, 400), (250, 400)
    a1, b1 = (190, 330), (260, 330)
    ga, gb = ground(c0, *a0), ground(c0, *b0)
    t.down(0, *a0)
    t.down(1, *b0)
    t.pinch(a0, b0, a1, b1)
    c1 = camera(page)
    check("pinch and move together: both stay on their ground", max(off(c1, ga, *a1), off(c1, gb, *b1)) < 1.5)
    t.up(1)
    t.drag(0, a1, (a1[0] + 60, a1[1] + 40), steps=6)
    c2 = camera(page)
    check("one finger stays after the other left: the map follows it", moved(c1, c2)[0] < -40)
    t.up(0)
    check("no errors", not page.errors, str(page.errors))
    ctx.close()


def taps_and_zooms(browser, base):
    ctx, page = open_page(browser, base, touch=True)
    t = Touch(ctx, page)
    t.down(0, 200, 300)
    page.wait_for_timeout(40)
    t.up(0)
    page.wait_for_timeout(100)
    check("tap by touch waits for a second tap", len(taps(page)) == 0)
    page.wait_for_timeout(300)
    got = taps(page)
    check("tap by touch arrives once, where it was", len(got) == 1 and math.dist(got[0][:2], (200, 300)) < 1.0, str(got))

    reset(page)
    page.evaluate("window.__log.taps.length = 0")
    t.down(0, 200, 300)
    t.drag(0, (200, 300), (200, 270), steps=3)
    t.up(0)
    page.wait_for_timeout(450)
    check("the end of a drag is never a tap", len(taps(page)) == 0)

    page.evaluate("window.__log.taps.length = 0")
    t.down(0, 200, 300)
    t.drag(0, (200, 300), (206, 304), steps=2)
    page.wait_for_timeout(30)
    t.up(0)
    page.wait_for_timeout(450)
    check("a tap may slide a few pixels (under 10)", len(taps(page)) == 1)

    reset(page)
    page.evaluate("window.__log.taps.length = 0")
    c0 = camera(page)
    g = ground(c0, 122, 351)
    t.down(0, 120, 350)
    page.wait_for_timeout(40)
    t.up(0)
    page.wait_for_timeout(90)
    t.down(0, 122, 351)
    page.wait_for_timeout(40)
    t.up(0)
    page.wait_for_timeout(500)
    c1 = camera(page)
    check("double tap zooms in by one around the finger", abs(c1["zoom"] - c0["zoom"] - 1) < 0.01 and off(c1, g, 122, 351) < 3,
          f"dz {c1['zoom'] - c0['zoom']:.3f}, {off(c1, g, 122, 351):.2f} px")
    check("double tap is not also a tap", len(taps(page)) == 0)

    reset(page)
    c0 = camera(page)
    t.down(0, 200, 300)
    page.wait_for_timeout(40)
    t.up(0)
    page.wait_for_timeout(90)
    t.down(0, 200, 300)
    t.drag(0, (200, 300), (200, 400), steps=10)
    t.up(0)
    page.wait_for_timeout(300)
    c1 = camera(page)
    check("double tap and drag down zooms in", abs(c1["zoom"] - c0["zoom"] - 1.0) < 0.15 and not taps(page),
          f"dz {c1['zoom'] - c0['zoom']:.3f}")

    reset(page)
    c0 = camera(page)
    t.down(0, 150, 400)
    t.down(1, 250, 400)
    page.wait_for_timeout(60)
    t.up(0)
    t.up(1)
    page.wait_for_timeout(500)
    c1 = camera(page)
    check("two-finger tap zooms out by one", abs(c1["zoom"] - c0["zoom"] + 1) < 0.01 and not taps(page), f"dz {c1['zoom'] - c0['zoom']:.3f}")
    check("no errors", not page.errors, str(page.errors))
    ctx.close()


# ---------------------------------------------------------------- mouse, wheel, keys

def mouse_and_wheel(browser, base, name="Chromium", full=True):
    ctx, page = open_page(browser, base, w=1280, h=800, dpr=1)
    page.evaluate("window.__log.taps.length = 0")
    page.mouse.click(300, 300)
    page.wait_for_timeout(60)
    check(f"{name}: a mouse click is a tap at once", len(taps(page)) == 1)
    page.mouse.dblclick(500, 300)
    page.wait_for_timeout(500)
    c = camera(page)
    check(f"{name}: a double click is two taps and does not zoom", len(taps(page)) == 3 and abs(c["zoom"] - 12) < 1e-9)

    reset(page)
    c0 = camera(page)
    g = ground(c0, 400, 300)
    page.mouse.move(400, 300)
    page.mouse.down()
    for i in range(1, 21):
        page.mouse.move(400 + 5 * i, 300 + 4 * i)
        page.wait_for_timeout(16)
    page.wait_for_timeout(200)
    c1 = camera(page)
    page.mouse.up()
    check(f"{name}: mouse drag keeps the ground under the cursor", off(c1, g, 500, 380) < 0.5, f"{off(c1, g, 500, 380):.3f}")
    n = len(taps(page))
    page.wait_for_timeout(200)
    check(f"{name}: the end of a mouse drag is not a click", len(taps(page)) == n)

    reset(page)
    c0 = camera(page)
    g = ground(c0, 300, 200)
    page.mouse.move(300, 200)
    page.mouse.wheel(0, -100)
    page.wait_for_timeout(700)
    c1 = camera(page)
    check(f"{name}: a wheel step zooms about the cursor", c1["zoom"] > c0["zoom"] + 0.1 and off(c1, g, 300, 200) < 0.5,
          f"dz {c1['zoom'] - c0['zoom']:.3f}, {off(c1, g, 300, 200):.3f} px")
    if not full:
        ctx.close()
        return
    cdp = ctx.new_cdp_session(page)

    def wheel(dy, ctrl, n, gap=12):
        for _ in range(n):
            cdp.send("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": 300, "y": 200, "deltaX": 0, "deltaY": dy,
                                                  "modifiers": 2 if ctrl else 0})
            page.wait_for_timeout(gap)

    for label, dy, ctrl in [("trackpad scroll", -4, False), ("trackpad pinch (ctrl)", -4, True)]:
        reset(page)
        c0 = camera(page)
        g = ground(c0, 300, 200)
        wheel(dy, ctrl, 10)
        page.wait_for_timeout(500)
        c1 = camera(page)
        check(f"{name}: {label} zooms about the cursor", c1["zoom"] > c0["zoom"] + 0.1 and off(c1, g, 300, 200) < 0.5,
              f"dz {c1['zoom'] - c0['zoom']:.3f}")

    # Safari sends gesture events for a trackpad pinch
    reset(page)
    c0 = camera(page)
    g = ground(c0, 700, 400)
    prevented = page.evaluate("""() => {
      const el = document.querySelector('#map');
      const make = (type, scale) => { const e = new Event(type, { cancelable: true, bubbles: true });
        Object.assign(e, { scale, clientX: 700, clientY: 400 }); el.dispatchEvent(e); return e.defaultPrevented; };
      return [make('gesturestart', 1), make('gesturechange', 2), make('gesturechange', 4), make('gestureend', 4)];
    }""")
    page.wait_for_timeout(100)
    c1 = camera(page)
    check(f"{name}: gesturechange (Safari) zooms about the pinch and stops the page zooming",
          abs(c1["zoom"] - c0["zoom"] - 2) < 0.01 and off(c1, g, 700, 400) < 0.5 and all(prevented), f"dz {c1['zoom'] - c0['zoom']:.3f}")

    # two wheels at once: a mouse wheel and a trackpad, and a drag under them
    reset(page)
    page.mouse.move(300, 200)
    page.mouse.down()
    for i in range(1, 11):
        page.mouse.move(300 + 6 * i, 200)
        cdp.send("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": 360, "y": 200, "deltaX": 0, "deltaY": -100})
        cdp.send("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": 360, "y": 200, "deltaX": 0, "deltaY": 3, "modifiers": 2})
        page.wait_for_timeout(16)
    page.mouse.up()
    took = settled(page)
    c = camera(page)
    check(f"{name}: two wheels and a drag together end in a sane place", all(math.isfinite(v) for v in c.values()) and took < 3000,
          f"settled in {took} ms")
    reset(page)
    c0 = camera(page)
    page.mouse.wheel(0, -100)
    page.wait_for_timeout(600)
    check(f"{name}: and the map answers normally after", camera(page)["zoom"] > c0["zoom"] + 0.1)
    check(f"{name}: no errors", not page.errors, str(page.errors))
    ctx.close()


def keyboard(browser, base, name="Chromium"):
    ctx, page = open_page(browser, base, w=1280, h=800, dpr=1)
    page.keyboard.press("Tab")
    focused = page.evaluate("document.activeElement && document.activeElement.id")
    check(f"{name}: the map can be reached with the tab key", focused == "map", str(focused))
    ring = page.evaluate("""() => { const e = document.querySelector('#map'); const s = getComputedStyle(e);
      return e.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0; }""")
    check(f"{name}: and shows a focus ring", ring)
    name_ok = page.evaluate("document.querySelector('#map').getAttribute('aria-label')")
    check(f"{name}: and has a name and a role", bool(name_ok) and page.evaluate("document.querySelector('#map').getAttribute('role')") == "application")
    c0 = camera(page)
    page.keyboard.press("ArrowRight")
    settled(page)
    c1 = camera(page)
    page.keyboard.press("ArrowDown")
    settled(page)
    c2 = camera(page)
    dx, dy = moved(c0, c1)[0], moved(c1, c2)[1]
    check(f"{name}: arrow keys move the view by 100 px", abs(dx - 100) < 1 and abs(dy - 100) < 1, f"{dx:.1f}, {dy:.1f}")
    for _ in range(3):
        page.keyboard.press("ArrowLeft")
    settled(page)
    check(f"{name}: held arrow keys add up", abs(moved(c2, camera(page))[0] + 300) < 1)
    z = camera(page)["zoom"]
    page.keyboard.press("+")
    settled(page)
    page.keyboard.press("-")
    page.keyboard.press("-")
    settled(page)
    check(f"{name}: plus and minus zoom by one", abs(camera(page)["zoom"] - (z - 1)) < 1e-6, f"{camera(page)['zoom'] - z:.3f}")
    check(f"{name}: no errors", not page.errors, str(page.errors))
    ctx.close()


def limits(browser, base):
    ctx, page = open_page(browser, base, w=1280, h=800, dpr=1)
    box = page.evaluate("window.__box")
    near = lambda c: 0.1 / scale(c["zoom"])  # the camera settles to within a tenth of a pixel
    inside = lambda c, slack=0: box["x0"] - slack <= c["cx"] <= box["x1"] + slack and box["y0"] - slack <= c["cy"] <= box["y1"] + slack
    page.mouse.move(900, 400)
    page.mouse.down()
    worst = 0.0
    for i in range(1, 41):
        page.mouse.move(900 - 40 * i, 400 + 10 * i)
        page.wait_for_timeout(8)
        c = camera(page)
        s = scale(c["zoom"])
        out = max(box["x0"] - c["cx"], c["cx"] - box["x1"], box["y0"] - c["cy"], c["cy"] - box["y1"], 0) * s
        worst = max(worst, out)
    page.wait_for_timeout(100)
    check("dragged far out: a soft stop, the view goes only a little past the city", 5 < worst <= 121, f"{worst:.0f} px")
    page.mouse.up()
    page.wait_for_timeout(800)
    c = camera(page)
    check("let go: it comes back inside the city", inside(c, near(c)), f"{c['cx']:.6f} {c['cy']:.6f}")

    reset(page)
    page.mouse.move(640, 400)
    for _ in range(40):
        page.mouse.wheel(0, 100)
        page.wait_for_timeout(8)
    page.wait_for_timeout(1200)
    z = camera(page)["zoom"]
    check("zoomed out far: it stops at the lowest zoom", abs(z - 9) < 1e-3, f"{z:.4f}")
    for _ in range(120):
        page.mouse.wheel(0, -100)
        page.wait_for_timeout(8)
    page.wait_for_timeout(1200)
    z = camera(page)["zoom"]
    check("zoomed in far: it stops at the highest zoom", abs(z - 20.5) < 1e-3, f"{z:.4f}")
    check("no errors", not page.errors, str(page.errors))
    ctx.close()


def rough(browser, base):
    ctx, page = open_page(browser, base, touch=True)
    t = Touch(ctx, page)

    c0 = camera(page)
    t.down(0, 300, 500)
    t.drag(0, (300, 500), (240, 480), steps=5)
    t.cancel()
    c1 = camera(page)
    page.wait_for_timeout(400)
    check("a finger taken away by the system: no glide, no tap", moved(c1, camera(page)) == (0, 0) and not taps(page))
    g = ground(camera(page), 200, 400)
    t.down(0, 200, 400)
    t.drag(0, (200, 400), (160, 380), steps=5)
    check("and the map answers the next finger", off(camera(page), g, 160, 380) < 0.5)
    t.up(0)

    reset(page)
    c0 = camera(page)
    a0, b0, a1, b1 = (150, 400), (250, 400), (110, 400), (290, 400)
    ga, gb = ground(c0, *a1[:1], 400), None
    ga, gb = ground(c0, *a0), ground(c0, *b0)
    t.down(0, *a0)
    t.down(1, *b0)
    t.pinch(a0, b0, a1, b1, steps=6)
    t.down(2, 50, 700)
    t.move(2, 60, 650)
    t.pinch(a1, b1, a1, b1, steps=1)
    c1 = camera(page)
    check("a third finger changes nothing", max(off(c1, ga, *a1), off(c1, gb, *b1)) < 1.5)
    t.up(2)
    t.up(0)
    t.up(1)
    page.wait_for_timeout(300)

    reset(page)
    page.evaluate("window.__log.taps.length = 0")
    cdp = ctx.new_cdp_session(page)
    g = ground(camera(page), 200, 300)
    for kind, x, y in [("mousePressed", 200, 300), ("mouseMoved", 160, 280), ("mouseReleased", 160, 280)]:
        cdp.send("Input.dispatchMouseEvent", {"type": kind, "x": x, "y": y, "button": "left", "buttons": 0 if kind == "mouseReleased" else 1,
                                              "clickCount": 1, "pointerType": "pen"})
        page.wait_for_timeout(30)
    check("a pen drags like a finger", off(camera(page), g, 160, 280) < 0.5)
    for kind in ["mousePressed", "mouseReleased"]:
        cdp.send("Input.dispatchMouseEvent", {"type": kind, "x": 100, "y": 100, "button": "left", "buttons": 0 if kind == "mouseReleased" else 1,
                                              "clickCount": 1, "pointerType": "pen"})
        page.wait_for_timeout(20)
    page.wait_for_timeout(40)
    check("a pen tap is a tap at once", len(taps(page)) == 1)

    reset(page)
    t.down(0, 300, 500)
    t.drag(0, (300, 500), (260, 460), steps=4)
    before = camera(page)
    page.evaluate("window.__host.setInsets({top:0,right:0,bottom:330,left:0})")
    page.wait_for_timeout(50)
    after = camera(page)
    check("a sheet that opens in the middle of a drag does not move the map", before == after)
    g = ground(after, 260, 460)
    t.drag(0, (260, 460), (200, 400), steps=6)
    check("and the finger keeps its ground", off(camera(page), g, 200, 400) < 0.5)
    t.up(0)
    page.evaluate("window.__host.setInsets({top:0,right:0,bottom:0,left:0})")

    reset(page)
    a0, b0 = (150, 400), (250, 400)
    t.down(0, *a0)
    t.down(1, *b0)
    t.pinch(a0, b0, (120, 400), (280, 400), steps=5)
    page.set_viewport_size({"width": 844, "height": 390})
    page.wait_for_timeout(100)
    z0 = camera(page)["zoom"]
    t.pinch((120, 300), (280, 300), (60, 300), (340, 300), steps=6)
    c = camera(page)
    check("the phone turned in the middle of a pinch: the pinch goes on", c["zoom"] > z0 + 0.5 and c["width"] == 844, f"{z0:.2f} to {c['zoom']:.2f}")
    t.up(0)
    t.up(1)
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(100)

    reset(page)
    t.down(0, 300, 500)
    t.drag(0, (300, 500), (260, 460), steps=4)
    page.evaluate("""() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange')); }""")
    c = camera(page)
    t.drag(0, (260, 460), (200, 400), steps=4)
    page.wait_for_timeout(300)
    check("the tab hidden in the middle of a drag: the finger is let go", camera(page) == c)
    page.evaluate("""() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange')); }""")
    t.up(0)
    g = ground(camera(page), 200, 300)
    t.down(0, 200, 300)
    t.drag(0, (200, 300), (150, 260), steps=4)
    check("and the map answers after it is back", off(camera(page), g, 150, 260) < 0.5)
    t.up(0)
    check("no errors", not page.errors, str(page.errors))
    ctx.close()


def app_moves(browser, base):
    ctx, page = open_page(browser, base, touch=True)
    t = Touch(ctx, page)
    page.evaluate("window.__host.setInsets({top:0,right:0,bottom:336,left:0})")
    target = {"lon": -73.95, "lat": 40.74, "zoom": 13}
    page.evaluate(f"window.__host.jump({target})".replace("'", '"'))
    c = camera(page)
    mid = (c["width"] / 2, (c["height"] - 336) / 2)
    from_view = ground(c, *mid)
    want = ((target["lon"] + 180) / 360, 0.5 - math.log(math.tan(math.pi / 4 + math.radians(target["lat"]) / 2)) / (2 * math.pi))
    check("jump puts the middle of the view into the middle of the uncovered part", math.dist(from_view, want) * scale(13) < 0.5,
          f"{math.dist(from_view, want) * scale(13):.3f} px")

    far = {"lon": -73.9, "lat": 40.78, "zoom": 14}
    page.evaluate("window.__zs = []; (function l(){ window.__zs.push(window.__camera().zoom); requestAnimationFrame(l); })()")
    page.evaluate(f"window.__host.ease({far}, 800)".replace("'", '"'))
    page.wait_for_timeout(1000)
    zs = page.evaluate("window.__zs")
    c = camera(page)
    want = ((far["lon"] + 180) / 360, 0.5 - math.log(math.tan(math.pi / 4 + math.radians(far["lat"]) / 2)) / (2 * math.pi))
    check("ease arrives in the uncovered middle", math.dist(ground(c, *mid), want) * scale(14) < 0.5 and abs(c["zoom"] - 14) < 1e-6)
    zmin = min(z for z in zs if z)
    check("a long way rises: zooms out and in again", zmin < 12.5, f"lowest zoom {zmin:.2f} for 13 to 14")

    near = {"lon": -73.899, "lat": 40.779, "zoom": 14.4}
    page.evaluate("window.__zs.length = 0")
    page.evaluate(f"window.__host.ease({near}, 600)".replace("'", '"'))
    page.wait_for_timeout(800)
    zs = page.evaluate("window.__zs")
    check("a short way goes straight", min(zs) >= 13.99, f"lowest zoom {min(zs):.2f}")

    page.evaluate(f"window.__host.ease({{lon:-74.05,lat:40.7,zoom:11}}, 1500)")
    page.wait_for_timeout(500)
    t.down(0, 200, 300)
    a = camera(page)
    page.wait_for_timeout(300)
    check("a finger stops a move by the app", camera(page) == a)
    page.evaluate("window.__host.ease({lon:-74.0,lat:40.72,zoom:12}, 300)")
    page.wait_for_timeout(500)
    check("and while it is down the app's moves are not taken", camera(page) == a)
    t.up(0)
    check("no errors", not page.errors, str(page.errors))
    ctx.close()


def calm_motion(browser, base):
    ctx, page = open_page(browser, base, touch=True, reduced_motion="reduce")
    t = Touch(ctx, page)
    t.down(0, 340, 500)
    t.drag(0, (340, 500), (180, 500), steps=8)
    t.up(0)
    c = camera(page)
    page.wait_for_timeout(500)
    check("reduced motion: no glide", camera(page) == c)
    page.evaluate("window.__host.ease({lon:-73.95,lat:40.74,zoom:13}, 800)")
    page.wait_for_timeout(60)
    check("reduced motion: no easing", abs(camera(page)["zoom"] - 13) < 1e-9)
    c0 = camera(page)
    cdp = ctx.new_cdp_session(page)
    cdp.send("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": 200, "y": 300, "deltaX": 0, "deltaY": -100})
    page.wait_for_timeout(60)
    check("reduced motion: a wheel step lands at once", abs(camera(page)["zoom"] - c0["zoom"] - 0.25) < 1e-9)
    ctx.close()


def lost_context(browser, base):
    ctx, page = open_page(browser, base, w=800, h=600, dpr=1)
    page.evaluate("""() => { const gl = document.querySelector('#map canvas').getContext('webgl2');
      window.__ext = gl.getExtension('WEBGL_lose_context'); window.__ext.loseContext(); }""")
    page.wait_for_timeout(200)
    check("a lost context is noticed", page.evaluate("window.__log.lost") == 1)
    page.evaluate("window.__ext.restoreContext()")
    page.wait_for_timeout(300)
    n = page.evaluate("window.__log.draws.length")
    log = page.evaluate("({ cards: window.__log.cards, lost: window.__log.lost })")
    check("and comes back: the card is given again", log["cards"] == 2, str(log))
    page.mouse.wheel(0, -100)
    page.wait_for_timeout(300)
    check("and the map draws and moves again", page.evaluate("window.__log.draws.length") > n)
    ctx.close()


def surface(browser, base):
    for dpr in (1, 1.5, 2, 3):
        ctx, page = open_page(browser, base, w=393, h=701, dpr=dpr)
        w, h = page.evaluate("[document.querySelector('canvas').width, document.querySelector('canvas').height]")
        check(f"canvas is whole card pixels at pixel ratio {dpr}", (w, h) == (round(393 * dpr), round(701 * dpr)), f"{w}x{h}")
        ctx.close()
    ctx, page = open_page(browser, base, w=3000, h=2000, dpr=3)
    w, h = page.evaluate("[document.querySelector('canvas').width, document.querySelector('canvas').height]")
    check("and capped where a screen gains nothing", w * h <= 16.5e6 and w >= 3000, f"{w}x{h} = {w * h / 1e6:.1f} M pixels")
    ctx.close()

    ctx, page = open_page(browser, base, w=600, h=500, dpr=2)
    page.evaluate("window.__sizes = []; new ResizeObserver(() => requestAnimationFrame(() => {})).observe(document.querySelector('#map'));")
    n = page.evaluate("window.__log.draws.length")
    page.set_viewport_size({"width": 700, "height": 520})
    page.wait_for_timeout(80)
    page.set_viewport_size({"width": 500, "height": 460})
    page.wait_for_timeout(120)
    c = page.evaluate("[document.querySelector('canvas').width, document.querySelector('canvas').height]")
    shot = page.screenshot()
    from io import BytesIO
    from PIL import Image
    im = Image.open(BytesIO(shot)).convert("RGB")
    px = {im.getpixel((x, y)) for x, y in [(10, 10), (250, 230), (490, 450)]}
    check("resized: drawn again at once, not blank", c == [1000, 920] and page.evaluate("window.__log.draws.length") > n and px == {(237, 240, 235)},
          f"{c}, {px}")
    ctx.close()

    ctx, page = open_page(browser, base, touch=True)
    css = page.evaluate("""() => { const s = getComputedStyle(document.querySelector('#map'));
      return [s.touchAction, s.userSelect, s.getPropertyValue('-webkit-touch-callout'), s.cursor]; }""")
    check("no page zoom or text selection on the map", css[:2] == ["none", "none"], str(css))
    ctx.close()

    ctx, page = open_page(browser, base, touch=True)
    t = Touch(ctx, page)
    t.down(0, 300, 500)
    rafs = page.evaluate("window.__r = 0; (function l(){ window.__r++; requestAnimationFrame(l); })(); window.__log.draws.length")
    for i in range(1, 121):
        t.move(0, 300 - i, 500, wait=8)
    t.up(0)
    d = page.evaluate("window.__log.draws.length") - rafs
    r = page.evaluate("window.__r")
    check("one picture for each frame at most, with events every 8 ms", d <= r + 1, f"{d} pictures in {r} frames")
    ctx.close()


def unsupported(playwright):
    browser = playwright.chromium.launch(args=["--disable-3d-apis"])
    ctx, page = None, None
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    with hand_url() as base:
        page.goto(base + "/index.html")
        page.wait_for_function("window.__camera")
        page.wait_for_timeout(300)
        page.mouse.click(100, 100)
        page.mouse.wheel(0, -100)
        page.keyboard.press("Tab")
        page.keyboard.press("ArrowLeft")
    log = page.evaluate("window.__log")
    check("without WebGL 2 the host says so, draws nothing and does not fail",
          log["unsupported"] and not log["draws"] and log["cards"] == 0 and not errors, f"{log['unsupported']} {errors}")
    browser.close()


class hand_url:
    def __enter__(self):
        return BASE

    def __exit__(self, *a):
        return False


# ---------------------------------------------------------------- the other engines

def other_engines(p, base):
    for engine in (p.webkit, p.firefox):
        name = engine.name.capitalize() if engine.name != "webkit" else "WebKit"
        try:
            browser = engine.launch()
        except Exception as e:  # not installed
            check(f"{name} runs", False, str(e)[:80])
            continue
        mouse_and_wheel(browser, base, name=name, full=False)
        keyboard(browser, base, name=name)
        ctx, page = open_page(browser, base, touch=True)
        page.evaluate("window.__log.taps.length = 0")
        try:
            page.touchscreen.tap(200, 300)
            page.wait_for_timeout(400)
            check(f"{name}: a tap by touch arrives once", len(taps(page)) == 1)
        except Exception as e:
            check(f"{name}: touch taps", False, str(e)[:80])
        ctx.close()
        ctx, page = open_page(browser, base, w=1280, h=800, dpr=2)
        w = page.evaluate("document.querySelector('canvas').width")
        check(f"{name}: canvas at pixel ratio 2", w == 2560, str(w))
        ctx.close()
        browser.close()


BASE = ""


def main():
    global BASE
    with hand(PORT) as base, sync_playwright() as p:
        BASE = base
        browser = p.chromium.launch(args=GPU)
        for test in (drag_and_glide, pinch, taps_and_zooms, mouse_and_wheel, keyboard, limits, rough, app_moves, calm_motion, lost_context, surface):
            test(browser, base)
        browser.close()
        unsupported(p)
        other_engines(p, base)
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)} of {len(results)} checks hold")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
