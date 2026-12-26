"""Serves dist/ for a test and stops only the server it started."""
import socket, subprocess, sys, time
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@contextmanager
def preview(port: int):
    if not (ROOT / "dist/index.html").exists():
        sys.exit("run npm run build first")
    with serve(["preview"], port) as base:
        yield base


@contextmanager
def hand(port: int):
    """Builds the bare map page of looks/hand (the real host, nothing drawn) and serves the build."""
    out = ROOT / "node_modules/.cache/hand"
    vite = str(ROOT / "node_modules/.bin/vite")
    subprocess.run(
        [vite, "build", "looks/hand", "--outDir", str(out), "--emptyOutDir", "--base", "./"],
        cwd=ROOT, check=True, stdout=subprocess.DEVNULL,
    )
    with serve(["preview", "looks/hand", "--outDir", str(out), "--host", "127.0.0.1"], port) as base:
        yield base


@contextmanager
def serve(command: list[str], port: int):
    server = subprocess.Popen(
        [str(ROOT / "node_modules/.bin/vite"), *command, "--port", str(port), "--strictPort"],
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
