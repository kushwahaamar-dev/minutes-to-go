"""Serves dist/ for a test and stops only the server it started."""
import socket, subprocess, sys, time
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@contextmanager
def preview(port: int):
    if not (ROOT / "dist/index.html").exists():
        sys.exit("run npm run build first")
    server = subprocess.Popen(
        [str(ROOT / "node_modules/.bin/vite"), "preview", "--port", str(port), "--strictPort"],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(150):
            if server.poll() is not None:
                sys.exit(f"the server on port {port} ended by itself: is the port taken?")
            with socket.socket() as s:
                if s.connect_ex(("127.0.0.1", port)) == 0:
                    break
            time.sleep(0.1)
        yield f"http://127.0.0.1:{port}"
    finally:
        server.terminate()
        server.wait(10)
