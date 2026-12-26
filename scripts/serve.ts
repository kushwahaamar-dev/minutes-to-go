import { createServer } from "node:http";
import { appendFileSync, existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";

/**
 * Serves dist/ the way vercel.json says Vercel does: clean addresses, no trailing slash,
 * its headers (later rules win), brotli for text. The browser tests run against this.
 *   node scripts/serve.ts PORT
 * With SERVE_DIR set, that folder is served instead of dist/. With SERVE_NO_HTTP_CACHE set, nothing may be kept by the browser's own cache, so that what a test sees offline comes from the service worker. With SERVE_LOG set to a file name, every request's path is added to it, one a line.
 */
const ROOT = new URL("..", import.meta.url).pathname;
const DIST = process.env.SERVE_DIR ?? join(ROOT, "dist");

interface Rule {
  source: string;
  headers: { key: string; value: string }[];
}
const config = JSON.parse(readFileSync(join(ROOT, "vercel.json"), "utf8")) as {
  headers: Rule[];
};

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".bin": "application/octet-stream",
  ".txt": "text/plain; charset=utf-8",
};
const TEXT = new Set([".html", ".js", ".mjs", ".css", ".json", ".txt"]);

/** The file a clean address stands for, or null. */
function resolve(path: string): string | null {
  const bare = normalize(path).replace(/\/+$/, "");
  for (const candidate of [bare, `${bare}.html`, `${bare}/index.html`]) {
    const file = join(DIST, candidate);
    if (file.startsWith(DIST) && existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

const packed = new Map<string, Buffer>();

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path = decodeURIComponent(url.pathname);
  if (process.env.SERVE_LOG) appendFileSync(process.env.SERVE_LOG, `${path}\n`);
  const redirect = (to: string) => {
    res.writeHead(308, { location: to + url.search });
    res.end();
  };
  if (path.length > 1 && path.endsWith("/")) return redirect(path.replace(/\/+$/, ""));
  if (/\/index\.html$/.test(path))
    return redirect(path.replace(/\/?index\.html$/, "") || "/");
  if (/\.html$/.test(path)) return redirect(path.replace(/\.html$/, ""));

  const file = resolve(path);
  const headers: Record<string, string> = {};
  for (const rule of config.headers)
    if (new RegExp(`^${rule.source}$`).test(path))
      for (const h of rule.headers) headers[h.key.toLowerCase()] = h.value;
  if (!file) {
    res.writeHead(404, { ...headers, "content-type": TYPES[".html"]! });
    res.end(readFileSync(join(DIST, "404.html")));
    return;
  }
  const ext = extname(file);
  if (process.env.SERVE_NO_HTTP_CACHE) headers["cache-control"] = "no-store";
  headers["content-type"] = TYPES[ext] ?? "application/octet-stream";
  let body: Buffer = readFileSync(file);
  if (TEXT.has(ext) && /\bbr\b/.test(String(req.headers["accept-encoding"] ?? ""))) {
    let small = packed.get(file);
    if (!small) {
      small = brotliCompressSync(body, {
        params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
      });
      packed.set(file, small);
    }
    body = small;
    headers["content-encoding"] = "br";
    headers.vary = "Accept-Encoding";
  }
  headers["content-length"] = String(body.length);
  res.writeHead(200, headers);
  res.end(req.method === "HEAD" ? undefined : body);
}).listen(Number(process.argv[2] ?? 44350), "127.0.0.1");
