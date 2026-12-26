"""Serves dist/ with the headers of vercel.json for a test, and stops only the server it started."""
import os, socket, subprocess, sys, tempfile, time
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def city_count(dist: Path = ROOT / "dist") -> int:
    """How many cities the build has: one list for each."""
    return len(list((dist / "lists").glob("*.json")))


class Server(str):
    """The address of the server. Also starts it again after `stop()`, and says what was asked of it."""

    def _start(self):
        self.process = subprocess.Popen(
            ["node", str(ROOT / "scripts/serve.ts"), self.rsplit(":", 1)[1]],
            cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            env={**os.environ, "SERVE_LOG": self.log, "SERVE_DIR": str(self.dist), **({"SERVE_NO_HTTP_CACHE": "1"} if self.no_cache else {})},
        )
        for _ in range(150):
            if self.process.poll() is not None:
                sys.exit(f"the server on {self} ended by itself: is the port taken?")
            with socket.socket() as s:
                if s.connect_ex(("127.0.0.1", int(self.rsplit(":", 1)[1]))) == 0:
                    return
            time.sleep(0.1)
        sys.exit(f"the server on {self} did not start")

    def stop(self):
        self.process.terminate()
        self.process.wait(10)

    def start(self):
        self._start()

    def hits(self) -> list[str]:
        return Path(self.log).read_text().split() if Path(self.log).exists() else []


@contextmanager
def preview(port: int, dist: Path = ROOT / "dist", no_cache: bool = False):
    if not (dist / "index.html").exists():
        sys.exit("run npm run build first")
    log = tempfile.NamedTemporaryFile(suffix=".log", delete=False)
    log.close()
    server = Server(f"http://127.0.0.1:{port}")
    server.log = log.name
    server.dist = dist
    server.no_cache = no_cache
    server._start()
    try:
        yield server
    finally:
        if server.process.poll() is None:
            server.stop()
        os.unlink(log.name)


@contextmanager
def hand(port: int):
    """Builds the bare map page of tests/browser/gesture (the real host, nothing drawn) and serves the build."""
    out = ROOT / "node_modules/.cache/hand"
    vite = str(ROOT / "node_modules/.bin/vite")
    subprocess.run(
        [vite, "build", "tests/browser/gesture", "--outDir", str(out), "--emptyOutDir", "--base", "./"],
        cwd=ROOT, check=True, stdout=subprocess.DEVNULL,
    )
    with serve(["preview", "tests/browser/gesture", "--outDir", str(out), "--host", "127.0.0.1"], port) as base:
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
