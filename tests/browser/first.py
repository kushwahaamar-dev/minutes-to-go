"""The first picture on a middling phone connection: 4G, 170 ms, 9 Mbit/s, a processor four times slower.

    npm run build
    python3 tests/browser/first.py [RUNS] [PORT] [city ...]

Each run is a cold start in a fresh browser context. Prints, per city, the median and the slowest of
the time to the rough city and to the lit streets (milliseconds from the start of the navigation) and
what the first load weighs without the street file and how much had arrived at each of the two pictures.
The last line is the same as JSON, for `npm run check`. Exits 1 when a budget is broken.
"""
import json, statistics, sys
from playwright.sync_api import sync_playwright

from preview import preview

RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 10
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 44352
CITIES = sys.argv[3:] or ["new-york", "lyon"]
ROUGH_MS, LIT_MS, FIRST_LOAD_BYTES = 1500, 3000, 100_000
MARKS = "performance.getEntriesByType('mark').filter(m => m.name.startsWith('city:')).map(m => [m.name, m.startTime])"
PHONE = {"width": 390, "height": 844}


def once(browser, url):
    context = browser.new_context(viewport=PHONE, device_scale_factor=2, has_touch=True, timezone_id="Europe/Paris")
    page = context.new_page()
    cdp = context.new_cdp_session(page)
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", {
        "offline": False, "latency": 170,
        "downloadThroughput": 9_000_000 / 8, "uploadThroughput": 9_000_000 / 8,
    })
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    urls, sizes, chunks, start = {}, {}, [], []
    def sent(e):
        urls[e["requestId"]] = e["request"]["url"]
        if not start:
            start.append(e["timestamp"])
    cdp.on("Network.requestWillBeSent", sent)
    cdp.on("Network.loadingFinished", lambda e: sizes.__setitem__(e["requestId"], e["encodedDataLength"]))
    cdp.on("Network.dataReceived", lambda e: chunks.append(((e["timestamp"] - start[0]) * 1000, e["encodedDataLength"])))
    page.goto(url, wait_until="commit")
    marks = {}
    for _ in range(300):
        page.wait_for_timeout(100)
        marks = dict(page.evaluate(MARKS))
        if "city:lit" in marks:
            break
    first_load = sum(n for r, n in sizes.items() if "/streets/" not in urls.get(r, "") and "/lists/" not in urls.get(r, ""))
    streets = sum(n for r, n in sizes.items() if "/streets/" in urls.get(r, ""))
    context.close()
    arrived = lambda at: sum(n for t, n in chunks if at is not None and t <= at)
    return marks.get("city:rough"), marks.get("city:lit"), first_load, arrived(marks.get("city:rough")), arrived(marks.get("city:lit"))


def main():
    failed = False
    result = {}
    with preview(PORT) as base, sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
        for city in CITIES:
            rows = [once(browser, f"{base}/{city}") for _ in range(RUNS)]
            for name, at, limit in (("rough", 0, ROUGH_MS), ("lit", 1, LIT_MS)):
                values = [r[at] for r in rows]
                if None in values:
                    print(f"{city:10} {name:6} never happened in {values.count(None)} of {RUNS} runs")
                    failed = True
                    continue
                median, worst = statistics.median(values), max(values)
                ok = worst <= limit
                failed |= not ok
                print(f"{city:10} {name:6} median {median:6.0f} ms  slowest {worst:6.0f} ms  budget {limit} ms  {'ok' if ok else 'OVER'}")
            weight = statistics.median(r[2] for r in rows)
            failed |= weight > FIRST_LOAD_BYTES
            print(f"{city:10} first load without the street file: {weight / 1000:.0f} kB  (budget {FIRST_LOAD_BYTES // 1000} kB)")
            print(f"{city:10} bytes in at the rough picture: {statistics.median(r[3] for r in rows) / 1000:.0f} kB, at the lit streets: {statistics.median(r[4] for r in rows) / 1000:.0f} kB")
            result[city] = {
                "rough": [statistics.median(r[0] for r in rows), max(r[0] for r in rows)],
                "lit": [statistics.median(r[1] for r in rows), max(r[1] for r in rows)],
                "first_load": weight,
                "at_rough": statistics.median(r[3] for r in rows),
                "at_lit": statistics.median(r[4] for r in rows),
            }
        browser.close()
    print("RESULT " + json.dumps(result))
    sys.exit(1 if failed else 0)


main()
