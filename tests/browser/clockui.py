"""Uses the clock the way a person does: drag, tap, wheel, a thumb scrolling, play, the day list.

    npm run build
    python3 tests/browser/clockui.py [PORT]
"""
import datetime
import re
import sys
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

from preview import preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44302


def time_of(page, settle=450):
    page.wait_for_timeout(settle)  # the address follows the clock at most every 400 ms
    m = re.search(r"t=(\d\d):(\d\d)", page.url)
    return int(m.group(1)) * 60 + int(m.group(2)) if m else None


def slider(page):
    return page.locator(".skyline")


def x_of(page, minute):
    box = page.locator(".skyline canvas").bounding_box()
    return box["x"] + box["width"] * (minute / 1440) * 0.96 + box["width"] * 0.02, box["y"] + box["height"] / 2


def main():
    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
        problems = []

        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("pageerror", lambda e: problems.append(str(e)))
        page.goto(f"{base}/new-york#d=2026-12-23&t=14:00")
        page.wait_for_timeout(2500)
        text = slider(page).get_attribute("aria-valuetext")
        assert re.match(r"2 pm, \d+ of 1,097 toilets listed as open", text), text

        x, y = x_of(page, 18 * 60)
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 60, y, steps=5)
        page.mouse.up()
        page.wait_for_timeout(500)  # the address follows the clock at most every 400 ms
        dragged = time_of(page)
        assert dragged is not None and dragged > 18 * 60 and dragged % 15 == 0, dragged
        figure_after = page.inner_text(".count .figure")
        print("drag to", dragged, "figure", figure_after)

        x, y = x_of(page, 9 * 60)
        page.mouse.click(x, y)
        tapped = time_of(page)
        assert abs(tapped - 9 * 60) <= 30 and tapped % 15 == 0, tapped
        page.mouse.move(x, y)
        page.mouse.wheel(0, 400)
        page.mouse.wheel(0, -400)
        page.wait_for_timeout(200)
        assert time_of(page) == tapped, "the wheel moved the clock"

        slider(page).focus()
        page.keyboard.press("ArrowRight")
        assert time_of(page) == tapped + 15
        page.keyboard.press("PageUp")
        assert time_of(page) == tapped + 75
        page.keyboard.press("End")
        assert time_of(page) == 1425
        page.keyboard.press("Home")
        assert time_of(page) == 0

        page.goto(f"{base}/new-york#d=2026-12-23&t=20:00")
        page.wait_for_timeout(1500)
        page.get_by_role("button", name="Play the day").click()
        page.wait_for_timeout(1500)
        playing = time_of(page, 0)
        assert playing > 20 * 60, f"it did not play: {playing}"
        page.mouse.click(300, 300)
        page.wait_for_timeout(100)
        stopped = time_of(page, 0)
        page.wait_for_timeout(600)
        assert time_of(page, 0) == stopped, "a touch did not stop it"
        assert page.get_by_role("button", name="Play the day").count() == 1
        page.get_by_role("button", name="Play the day").click()
        page.wait_for_timeout(700)
        assert time_of(page, 0) > stopped, "pressing again did not go on"
        page.wait_for_timeout(6000)
        assert time_of(page) == 1425, f"it did not end at midnight: {time_of(page)}"
        assert page.get_by_role("button", name="Play the day").count() == 1

        page.goto(f"{base}/new-york#d=2026-12-23&t=14:00")
        page.wait_for_timeout(1500)
        page.get_by_role("button", name="Today").click()
        assert page.locator(".days [role=radio]").count() == 14
        assert page.locator(".days [role=radiogroup]").count() == 1
        hour = time_of(page)
        today = datetime.datetime.now(ZoneInfo("America/New_York")).date()
        saturday = today + datetime.timedelta(days=1)
        while saturday.weekday() != 5:
            saturday += datetime.timedelta(days=1)
        month = saturday.strftime("%B")
        page.get_by_role(
            "radio",
            name=re.compile(rf"Saturday,? ({saturday.day} {month}|{month} {saturday.day})"),
        ).click()
        page.wait_for_timeout(300)
        assert f"d={saturday.isoformat()}" in page.url and time_of(page) == hour, page.url
        assert page.locator(".days").count() == 0
        page.close()

        phone = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True)
        page = phone.new_page()
        page.on("pageerror", lambda e: problems.append(str(e)))
        page.goto(f"{base}/new-york#d=2026-12-23&t=14:00")
        page.wait_for_timeout(2500)
        cdp = phone.new_cdp_session(page)
        box = page.locator(".skyline canvas").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        before = time_of(page)

        def touch(kind, px, py):
            cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": px, "y": py}]})

        touch("touchStart", cx, cy)
        for i in range(1, 9):
            touch("touchMove", cx + i * 15, cy + i)
        touch("touchEnd", 0, 0)
        page.wait_for_timeout(200)
        swiped = time_of(page)
        assert swiped is not None and swiped > before + 60, (before, swiped)
        touch("touchStart", cx - 100, cy)
        touch("touchEnd", 0, 0)
        page.wait_for_timeout(200)
        tapped = time_of(page)
        assert tapped < swiped, (swiped, tapped)
        before = time_of(page)
        cdp.send("Input.synthesizeScrollGesture", {"x": cx, "y": cy, "yDistance": -150, "gestureSourceType": "touch"})
        page.wait_for_timeout(300)
        assert time_of(page) == before, "a thumb scrolling moved the clock"
        touch("touchStart", cx + 40, cy)
        for i in range(1, 6):
            touch("touchMove", cx + 40 + i, cy + i * 8)
        touch("touchEnd", 0, 0)
        page.wait_for_timeout(200)
        assert time_of(page) == before, "a thumb moving up and down moved the clock"
        print("thumb: swipe went to", swiped, "tap to", tapped, "scroll left it at", before)

        assert not problems, problems
        browser.close()
        print("ok")


main()
