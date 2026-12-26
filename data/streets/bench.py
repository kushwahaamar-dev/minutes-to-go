"""Times reading a city file in headless Chromium with the CPU four times slower.

    python3 data/streets/bench.py CITY.bin [CITY.bin ...]

Needs the Python Playwright package with its cached Chromium. Bundles the
reader with rolldown, serves it on port 44204 and stops the server at the end.
"""
import http.server
import json
import os
import subprocess
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
work = tempfile.mkdtemp(prefix="mtg-bench-")
subprocess.run(["npx", "rolldown", "data/streets/bench-entry.ts", "--format", "esm", "-o", os.path.join(work, "bench.js")], cwd=ROOT, check=True, capture_output=True)
open(os.path.join(work, "index.html"), "w").write('<script type="module" src="bench.js"></script>')
for f in sys.argv[1:]:
    os.symlink(os.path.abspath(f), os.path.join(work, os.path.basename(f)))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=work, **k)

    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 44204), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for slow in (1, 4):
            page = browser.new_page()
            cdp = page.context.new_cdp_session(page)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": slow})
            page.goto("http://127.0.0.1:44204/index.html")
            page.wait_for_function("typeof window.bench === 'function'")
            for f in sys.argv[1:]:
                r = page.evaluate("u => window.bench(u)", os.path.basename(f))
                print(json.dumps({"file": os.path.basename(f), "cpu_slowdown": slow, **{k: round(v, 1) for k, v in r.items()}}))
        browser.close()
finally:
    server.shutdown()
