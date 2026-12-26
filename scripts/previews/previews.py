"""Makes the link previews in public/share/ from the built site and the real data.

    npm run build
    python3 scripts/previews/previews.py [PORT]
    npm run build      # again, so that the pages carry the pictures

One 1200 by 630 picture for each city, the front page, /after-dark and /how, each under 300 kB.
The city pictures are the share pictures of the page itself, taken at 23:00 on the reference day of
docs/numbers.json (the page only lets a visitor choose today and the next 13 days; PREVIEW_DAY
overrides the day while numbers.json is old). No date is written here and none is printed: the pictures
say "a winter Wednesday" (KIND_OF_DAY), because they are made by hand and sent for years.
Needs Python Playwright and Pillow.
"""
import base64, datetime, io, json, os, re, sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tests/browser"))
from preview import preview, ROOT  # noqa: E402

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44341
OUT = ROOT / "public/share"
LIMIT = 250_000  # the brief says 300 kB; this leaves room
HOUR = "23:00"
# Cities whose data the site does not publish: no picture, no page.
OFF = {"hongkong"}


def reference_day() -> str:
    """The day every figure of the site is for."""
    return os.environ.get("PREVIEW_DAY") or json.loads((ROOT / "docs/numbers.json").read_text())["days"]["wednesday"]


def shrink(png: bytes) -> bytes:
    """The picture as a palette PNG, with as many colours as fit under the limit."""
    image = Image.open(io.BytesIO(png)).convert("RGB")
    for colours in (256, 128, 64, 32):
        out = io.BytesIO()
        image.quantize(colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(out, "PNG", optimize=True)
        if out.tell() < LIMIT:
            return out.getvalue()
    raise SystemExit("a preview is still over 300 kB at 32 colours")


# These pictures are sent for years and made again by hand, so they name no date: "a winter Wednesday".
KIND_OF_DAY = """(() => {
  const real = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'format');
  Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', { ...real, get() {
    const format = real.get.call(this), o = this.resolvedOptions();
    if (o.weekday !== 'short' || !o.day || !o.month || o.hour) return format;
    return (date) => {
      const d = new Date(date), zone = { timeZone: o.timeZone };
      const month = +new Intl.DateTimeFormat('en-US', { month: 'numeric', ...zone }).format(d);
      const season = [0, 'winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][month];
      return `a ${season} ${new Intl.DateTimeFormat('en-US', { weekday: 'long', ...zone }).format(d)}`;
    };
  } });
})()"""


def canvas_png(page, selector: str) -> bytes:
    return base64.b64decode(page.eval_on_selector(selector, "c => c.toDataURL()").split(",")[1])


def card(page, base: str, slug: str, date: str, hour: str) -> bytes:
    page.goto("about:blank")  # a change of the hash alone leaves the share sheet of the last picture open
    page.goto(f"{base}/{slug}#d={date}&t={hour}")
    page.wait_for_selector(".count .figure")
    page.wait_for_timeout(5000)
    page.click("button[aria-label='Menu']")
    page.locator(".sheet >> text=Share").click()
    page.wait_for_selector(".share .preview canvas")
    page.wait_for_timeout(1500)
    return canvas_png(page, ".share .preview canvas")


def compose(page, base: str, html: str, name: str):
    """Sets a page of plain HTML in the site's own typefaces and papers and takes its picture."""
    page.goto(f"{base}/how")
    page.evaluate(
        """html => {
            document.getElementById('app').replaceWith(Object.assign(document.createElement('div'), {innerHTML: html}));
            return Promise.all(['700 20px "Newsreader"', '420 20px "Newsreader"', '700 20px "Schibsted Grotesk"', '450 20px "Schibsted Grotesk"'].map(f => document.fonts.load(f)));
        }""",
        html,
    )
    page.wait_for_timeout(300)
    save(name, page.screenshot(clip={"x": 0, "y": 0, "width": 1200, "height": 630}))


def save(name: str, png: bytes):
    data = shrink(png)
    (OUT / f"{name}.png").write_bytes(data)
    print(f"{name}.png  {len(data) // 1000} kB")


def uri(png: bytes) -> str:
    return "data:image/png;base64," + base64.b64encode(png).decode()


STYLE = """<style>
body{margin:0}.p{width:1200px;height:630px;position:relative;overflow:hidden;background:#f4f6f3;color:#131b24;font:420 26px/1.3 Newsreader,Georgia,serif}
.p h1{font-weight:700;margin:0;letter-spacing:-0.02em}.mark{display:inline-block;width:24px;height:28px;background:#131b24;vertical-align:-4px;margin-right:12px;
background-image:linear-gradient(#f4f6f3 0 0),linear-gradient(#f4f6f3 0 0),linear-gradient(#f4f6f3 0 0),linear-gradient(#f4f6f3 0 0);
background-size:6px 8px;background-repeat:no-repeat;background-position:4px 4px,14px 4px,4px 16px,14px 16px}
.plain{font-family:"Schibsted Grotesk",system-ui,sans-serif;font-variant-numeric:lining-nums proportional-nums}</style>"""


def map_picture(page, base: str, date: str, hour: str):
    """The first view of New York on the page at this hour, with nothing over the map, and what the page says about it."""
    page.goto("about:blank")
    page.goto(f"{base}/new-york#d={date}&t={hour}")
    page.wait_for_selector(".count .figure")
    page.wait_for_timeout(5000)
    page.add_style_tag(content=".map .buttons,.map .credit{display:none!important}")
    page.wait_for_timeout(300)
    count = page.inner_text(".count")
    shown, listed = re.search(r"(\d[\d,]*)\s+of ([\d,]+)", count).groups()
    when = re.search(r" at (.+?)\.", count).group(1)
    return page.locator(".map .canvas").screenshot(), f"{when}", shown, listed


def kind_of_day(date: str) -> str:
    """"a winter Wednesday": the home picture is sent for years, so it names no date."""
    day = datetime.date.fromisoformat(date)
    season = ("winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter")[day.month - 1]
    return f"a {season} {day.strftime('%A')}"


def home(page, base: str, date: str):
    """The same part of Manhattan twice, in the same frame, at 14:00 and at 23:00."""
    page.set_viewport_size({"width": 1100, "height": 800})
    (day_png, day_time, day_n, listed), (night_png, night_time, night_n, _) = (
        map_picture(page, base, date, "14:00"),
        map_picture(page, base, date, HOUR),
    )
    page.set_viewport_size({"width": 1440, "height": 900})

    def half(png):
        return uri(crop(png))

    html = f"""{STYLE}<div class="p">
<img src="{half(day_png)}" style="position:absolute;left:0;top:0;width:600px;height:476px">
<img src="{half(night_png)}" style="position:absolute;left:600px;top:0;width:600px;height:476px">
<div style="position:absolute;left:599px;top:0;width:2px;height:476px;background:#131b24"></div>
<div style="position:absolute;left:0;top:474px;width:1200px;height:2px;background:#131b24"></div>
<span class="plain" style="position:absolute;left:24px;top:24px;font-weight:700;font-size:22px;background:#f4f6f3;padding:4px 10px">{day_time}: {day_n} of {listed}</span>
<span class="plain" style="position:absolute;left:624px;top:24px;font-weight:700;font-size:22px;background:#a6b9c8;padding:4px 10px">{night_time}: {night_n} of {listed}</span>
<div style="position:absolute;left:56px;top:498px"><div style="font-weight:700;font-size:40px"><span class="mark"></span>Minutes to go</div>
<div style="margin-top:6px;font-size:26px;width:1090px">Every street within ten minutes' walk of a toilet listed as open. New York on {kind_of_day(date)}.</div></div></div>"""
    compose(page, base, html, "home")


def crop(png: bytes) -> bytes:
    """The middle of a map picture, 600 by 476, at its own size."""
    out = io.BytesIO()
    image = Image.open(io.BytesIO(png))
    left, top = (image.width - 600) // 2, (image.height - 476) // 2
    image.crop((left, top, left + 600, top + 476)).save(out, "PNG")
    return out.getvalue()


def english() -> dict:
    """City names in English, from the words the page uses."""
    source = (ROOT / "src/words/en/cities.ts").read_text()
    return dict(re.findall(r'(\w+): "([^"]+)"', source))


def how(page, base: str):
    rows, total = "", 0
    for path in sorted((ROOT / "lists").glob("*.json")):
        if path.stem in OFF:
            continue
        data = json.loads(path.read_text())
        listed = [t for t in data["toilets"] if t["from"] == "list" and not t["urinalOnly"]]
        total += len(listed)
        taken = datetime.date.fromisoformat(data["list"]["fetched"])
        name = english()[path.stem]
        rows += f'<tr><td style="font-weight:700">{name}</td><td class="plain">{len(listed):,}</td><td class="plain">{taken.day} {taken.strftime("%B")}</td></tr>'
    html = f"""{STYLE}<div class="p"><div style="position:absolute;left:56px;top:48px"><div style="font-weight:700;font-size:26px"><span class="mark"></span>Minutes to go</div></div>
<h1 style="position:absolute;left:56px;top:110px;font-size:84px">How we know</h1>
<p style="position:absolute;left:56px;top:226px;width:480px;margin:0;font-size:28px">What listed as open means, how a walk is measured, and where each list comes from. {total:,} toilets on {rows.count('<tr>')} city lists.</p>
<table style="position:absolute;left:640px;top:28px;width:500px;border-collapse:collapse;font-size:22px"><tr class="plain" style="font-size:16px;color:#46525c"><td>City</td><td>On the list</td><td>List taken</td></tr>{rows}</table></div>
<style>td{{padding:5px 0;border-bottom:1px solid #d3d9dc}}td:not(:first-child){{text-align:right}}</style>"""
    compose(page, base, html, "how")


def main():
    OUT.mkdir(exist_ok=True)
    date = reference_day()
    print("the pictures are for", date, HOUR)
    cities = json.loads((ROOT / "data/streets/cities.json").read_text())
    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=metal", "--enable-gpu"])
        page = browser.new_context(
            viewport={"width": 1440, "height": 900}, timezone_id="America/New_York", locale="en-US"
        ).new_page()
        page.add_init_script(KIND_OF_DAY)
        for key, city in cities.items():
            if key not in OFF and (ROOT / "lists" / f"{key}.json").exists():
                save(city["slug"], card(page, base, city["slug"], date, HOUR))
        home(page, base, date)
        how(page, base)
        page.goto(f"{base}/after-dark")
        page.wait_for_selector(".share .preview canvas")
        page.wait_for_timeout(13000)
        page.locator(".share button", has_text="Wide").click()
        page.wait_for_timeout(500)
        save("after-dark", canvas_png(page, ".share .preview canvas"))
        browser.close()


main()
