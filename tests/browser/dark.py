"""The page /after-dark and the shared pictures, in a real browser.

    npm run build
    python3 tests/browser/dark.py [PORT]

Runs the clock to 23:00, checks the paper, the windows, the tooltip, the tap that goes to the
city, the files, the picture that is saved, and that the picture and the link say no position.
"""
import io, sys

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

from preview import city_count, preview

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44342
WHITE_PAPER, BLUE_PAPER, SEAL = "#f4f6f3", "#a6b9c8", (0xB0, 0x27, 0x0E)


def paper(page):
    return page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ground').trim()")


def minute(page):
    return int(page.locator(".skyline").get_attribute("aria-valuenow"))


def white_windows(page, city_index):
    """Pixels of pure white on one city's front: open windows, as nothing else on the page is that white."""
    png = page.locator(".house canvas").nth(city_index).screenshot()
    pixels = np.asarray(Image.open(io.BytesIO(png)).convert("RGB"))
    return int((pixels.min(axis=2) == 255).sum())


def city_row(page, name):
    return [i for i, t in enumerate(page.locator(".house h2").all_inner_texts()) if t == name][0]


def main():
    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=metal", "--enable-gpu"])
        context = browser.new_context(viewport={"width": 1440, "height": 900}, permissions=["clipboard-read", "clipboard-write"])
        page = context.new_page()
        problems, requests = [], []
        page.on("pageerror", lambda e: problems.append(str(e)))
        page.on("request", lambda r: requests.append(r.url))

        page.goto(base + "/after-dark")
        page.wait_for_selector(".house canvas")
        page.wait_for_timeout(500)
        assert minute(page) == 840, f"it starts at 14:00, not {minute(page)}"
        assert paper(page) == WHITE_PAPER, paper(page)
        seen = [minute(page)]
        for _ in range(40):
            page.wait_for_timeout(300)
            seen.append(minute(page))
            if seen[-1] == 1380:
                break
        assert seen[-1] == 1380, f"the clock should run to 23:00: {seen}"
        assert all(a <= b for a, b in zip(seen, seen[1:])), "the clock only goes forward"
        assert paper(page) == BLUE_PAPER, paper(page)
        page.wait_for_timeout(500)
        after_run = len(requests)

        # one street: every house stands on its ground line, all fourteen and the clock on the first screen
        assert all(page.locator(".house").nth(i).bounding_box()["y"] + page.locator(".house").nth(i).bounding_box()["height"] <= 900 for i in range(14)), "all fourteen houses on the first screen of a laptop"
        assert page.locator(".band").bounding_box()["y"] + 40 < 900
        names = page.locator(".house h2").all_inner_texts()
        assert names[0] == "New York" and len(names) == 14, names
        body = page.inner_text("body")
        assert body.count("Hong Kong") == 1 and "Hong Kong" in page.inner_text(".off"), "Hong Kong stands only in its one sentence"
        note = page.locator(".night").first
        assert note.evaluate("e => getComputedStyle(e).textAlign") in ("left", "start"), "notes are flush left"

        ny = city_row(page, "New York")
        night = " ".join(page.locator(".house .tally").nth(ny).inner_text().split())
        assert night.startswith("15 of 1,097"), night
        white_night = white_windows(page, ny)

        # after the run the clock is the visitor's: Home, then up to 14:00
        page.locator(".skyline").focus()
        page.keyboard.press("Home")
        for _ in range(14):
            page.keyboard.press("PageUp")
        page.wait_for_timeout(600)
        assert minute(page) == 840 and paper(page) == WHITE_PAPER
        day = " ".join(page.locator(".house .tally").nth(ny).inner_text().split())
        assert day.split(" ")[0].isdigit() and int(day.split(" ")[0]) > 700 and "of 1,097" in day, day
        assert white_windows(page, ny) > white_night * 10, "by day many more windows are white"
        page.keyboard.press("End")
        page.wait_for_timeout(300)
        assert minute(page) == 1425

        # pointing at a window names the toilet, tapping goes to the city
        page.locator(".skyline").focus()
        page.keyboard.press("Home")
        for _ in range(14):
            page.keyboard.press("PageUp")
        page.wait_for_timeout(500)
        canvas = page.locator(".house canvas").nth(ny)
        canvas.scroll_into_view_if_needed()
        box = canvas.bounding_box()
        page.mouse.move(box["x"] + 12, box["y"] + 8)
        page.wait_for_selector(".front-tip")
        tip = page.inner_text(".front-tip")
        assert len(tip.strip()) > 3 and "listed as" in tip or "hours not known" in tip, tip
        assert requests[after_run:] == [], f"moving the clock and pointing made requests: {requests[after_run:]}"
        page.evaluate("window.kept = true")
        page.mouse.click(box["x"] + 12, box["y"] + 8)
        page.wait_for_url("**/new-york#**")
        assert "t=14:00" in page.url and "at=" in page.url, page.url
        assert page.evaluate("window.kept === true"), "the page was loaded again"
        page.go_back()
        page.wait_for_selector(".house canvas")

        # the files
        with page.expect_download() as d:
            page.click("text=CSV")
        rows = open(d.value.path()).read().strip().split("\n")
        assert rows[0].startswith("city,hour,on_the_list,listed_as_open") and len(rows) == 1 + city_count() * 24, len(rows)
        with page.expect_download() as d:
            page.click("a:text-is('JSON')")
        assert open(d.value.path()).read().lstrip().startswith("["), "JSON file"

        # the picture that is saved
        with page.expect_download() as d:
            page.click(".share >> text=Save the picture")
        picture = Image.open(d.value.path())
        assert picture.size == (1200, 630), picture.size

        # a corner never gets into the picture or the link
        page.goto(base + "/new-york#t=23:00&at=316000000,404000000")
        page.wait_for_selector(".count .figure")
        page.wait_for_timeout(4000)
        page.click("[aria-label=Menu]")
        page.click(".menu >> text=Share")
        page.wait_for_selector(".share .preview canvas")
        page.wait_for_timeout(1500)
        page.click("text=Copy the link")
        page.wait_for_timeout(300)
        link = page.evaluate("navigator.clipboard.readText()")
        assert "at=" not in link and "/new-york" in link, link
        for shape in ("Wide", "Tall"):
            page.click(f".share button:has-text('{shape}')")
            page.wait_for_timeout(1200)
            png = page.locator(".share .preview canvas").screenshot()
            pixels = np.asarray(Image.open(io.BytesIO(png)).convert("RGB")).astype(int)
            near = (np.abs(pixels - np.array(SEAL)).sum(axis=2) < 60).sum()
            assert near == 0, f"the {shape} picture has {near} pixels of the colour of a chosen corner"

        # the share sheet at small sizes: the buttons are whole whether the sheet is scrolled or not
        for width, height in ((360, 740), (390, 844), (320, 568)):
            small = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=2).new_page()
            small.goto(base + "/new-york#t=23:00")
            small.wait_for_selector(".count .figure")
            small.wait_for_timeout(3000)
            small.click("[aria-label=Menu]")
            small.click(".menu >> text=Share")
            small.wait_for_selector(".share .preview canvas")
            small.click(".share .sizes >> text=Tall")
            small.wait_for_timeout(800)
            for scroll in (0, 60, 100000):
                small.evaluate(f"document.querySelector('.sheet-body').scrollTop = {scroll}")
                small.wait_for_timeout(200)
                sheet_top = small.locator(".sheet-body").bounding_box()["y"]
                for name in (".share .sizes", ".share .actions"):
                    box = small.locator(name).bounding_box()
                    assert box["y"] >= sheet_top - 1 and box["y"] + box["height"] <= height + 1, f"{name} is cut at {width}x{height}, scrolled {scroll}: {box}"
            small.context.close()

        # reduced motion: it stands at 23:00
        quiet = browser.new_context(viewport={"width": 1000, "height": 800}, reduced_motion="reduce").new_page()
        quiet.goto(base + "/after-dark")
        quiet.wait_for_selector(".house canvas")
        quiet.wait_for_timeout(800)
        assert minute(quiet) == 1380 and paper(quiet) == BLUE_PAPER
        assert "no motion" in quiet.inner_text(".still") and "Play" in quiet.inner_text(".still")
        quiet.wait_for_timeout(1500)
        assert minute(quiet) == 1380, "with reduced motion nothing plays by itself"

        # a phone: nothing sticks out sideways, the hour stays in reach while scrolling
        phone = browser.new_context(viewport={"width": 360, "height": 740}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
        phone.goto(base + "/after-dark")
        phone.wait_for_selector(".house canvas")
        phone.wait_for_timeout(1500)
        assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth"), "sideways scroll on a phone"
        seen = [i for i in range(14) if phone.locator(".house").nth(i).bounding_box()["y"] + phone.locator(".house").nth(i).bounding_box()["height"] <= 740]
        assert 0 in seen and len(seen) >= 4, f"New York and three more should be on the first screen of a phone, {seen}"
        phone.evaluate("window.scrollTo(0, 1500)")
        phone.wait_for_timeout(400)
        top = phone.locator(".band").bounding_box()["y"]
        assert abs(top) < 2, f"the clock should stay at the top, it is at {top}"
        browser.close()
    assert not problems, problems
    print("ok")


main()
