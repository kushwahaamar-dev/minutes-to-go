"""Changing the city many times must not grow the memory, in the page or in the engine's worker.

    npm run build
    python3 tests/browser/memory.py [PORT] [LAPS]

Goes round all the cities LAPS times (default 3) in Chromium, collects garbage and reads, after each lap,
the heap of the page and of the worker (typed arrays are not in it) and the memory of every process of this
browser. Fails when the last lap holds more than 10 percent and 4 MB above the first in the heaps, or more
than 15 percent and 40 MB in the processes.
"""
import json, re, subprocess, sys
from playwright.sync_api import sync_playwright

from preview import preview, ROOT

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 44355
LAPS = int(sys.argv[2]) if len(sys.argv) > 2 else 3
GROWTH, SLACK = 1.10, 4_000_000
PROFILE = ROOT / "node_modules/.cache/memory-profile"


def processes():
    """Resident memory of the browser started with this test's profile folder and all its children, in bytes."""
    out = subprocess.run(["ps", "-axo", "pid=,ppid=,rss=,command="], capture_output=True, text=True).stdout
    rows = [line.split(None, 3) for line in out.splitlines()]
    mine = {int(r[0]) for r in rows if str(PROFILE) in r[3] and "--type=" not in r[3]}
    grew = True
    while grew:
        more = {int(r[0]) for r in rows if int(r[1]) in mine} - mine
        mine |= more
        grew = bool(more)
    kinds = {}
    for r in rows:
        if int(r[0]) in mine:
            kind = (re.search(r"--type=(\S+)", r[3]) or [None, "browser"])[1]
            kinds[kind] = kinds.get(kind, 0) + int(r[2]) * 1024
    return kinds

class Heaps:
    """The heap of the page and of every worker, read over the browser's own debugging connection."""

    def __init__(self, browser, page):
        self.page = page.context.new_cdp_session(page)
        self.browser = browser.new_browser_cdp_session()
        self.replies, self.counter = {}, 0
        self.browser.on("Target.receivedMessageFromTarget", self._got)
        self.workers = []
        for t in self.browser.send("Target.getTargets")["targetInfos"]:
            if t["type"] == "worker" and t["url"].startswith(page.url.split("/")[0] + "//" + page.url.split("/")[2]):
                sid = self.browser.send("Target.attachToTarget", {"targetId": t["targetId"], "flatten": False})["sessionId"]
                self.workers.append(sid)

    def _got(self, event):
        message = json.loads(event["message"])
        self.replies[message.get("id")] = message

    def _ask(self, sid, method):
        self.counter += 1
        mine = self.counter
        self.browser.send("Target.sendMessageToTarget", {"sessionId": sid, "message": json.dumps({"id": mine, "method": method})})
        for _ in range(100):
            if mine in self.replies:
                return self.replies.pop(mine).get("result", {})
            self.page.send("Runtime.evaluate", {"expression": "0"})
        raise RuntimeError(f"no answer to {method}")

    def read(self):
        self.page.send("HeapProfiler.collectGarbage")
        used = self.page.send("Runtime.getHeapUsage")["usedSize"]
        worker = 0
        for sid in self.workers:
            self._ask(sid, "HeapProfiler.collectGarbage")
            worker += self._ask(sid, "Runtime.getHeapUsage").get("usedSize", 0)
        return used, worker


def ready(page):
    for _ in range(150):
        page.wait_for_timeout(100)
        if page.locator(".load").count() == 0 and page.locator(".count .figure").count():
            break
    page.wait_for_timeout(1200)


def main():
    with preview(PORT) as base, sync_playwright() as p:
        context = p.chromium.launch_persistent_context(
            PROFILE, args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
            viewport={"width": 1200, "height": 800}, service_workers="block",
        )
        browser = context.browser
        page = context.pages[0]
        page.goto(base + "/paris")
        ready(page)
        page.locator(".sentence h1 button.pick").click()
        ids = page.locator(".sheet li button").evaluate_all("b => b.map(x => x.querySelector('.name, span')?.textContent?.trim() || x.textContent.trim())")
        page.keyboard.press("Escape")
        assert len(ids) >= 7, f"the city sheet listed {ids}"
        heaps = Heaps(browser, page)
        assert heaps.workers, "no engine worker found"
        rows = []
        for lap in range(LAPS):
            for city in ids:
                page.locator(".sentence h1 button.pick").click()
                page.locator(".sheet li button").filter(has_text=city).first.click()
                ready(page)
            page.wait_for_timeout(1500)
            kinds = processes()
            rows.append((*heaps.read(), sum(kinds.values())))
            by = "  ".join(f"{k} {v / 1e6:.0f}" for k, v in sorted(kinds.items()))
            print(f"after {(lap + 1) * len(ids)} changes: page {rows[-1][0] / 1e6:6.1f} MB  worker {rows[-1][1] / 1e6:6.1f} MB  all processes {rows[-1][2] / 1e6:7.1f} MB ({by})")
        context.close()
    (a, b, e), (c, d, f) = rows[0], rows[-1]
    grown = c > a * GROWTH + SLACK or d > b * GROWTH + SLACK or f > e * 1.15 + 40_000_000
    print("memory grew" if grown else "memory did not grow")
    sys.exit(1 if grown else 0)


main()
