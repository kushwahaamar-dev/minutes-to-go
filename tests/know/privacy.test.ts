import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = new URL("../../src/", import.meta.url).pathname;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const path = join(dir, f);
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(f) ? [path] : [];
  });
}

/** Source files that contain this pattern, as paths below src/. */
const using = (pattern: RegExp) =>
  files(SRC)
    .filter((f) => pattern.test(readFileSync(f, "utf8")))
    .map((f) => relative(SRC, f))
    .sort();

/** What /how says the page does with where you are, checked against the code. */
describe("what the page does with your position", () => {
  it("asks the browser for it in one place only", () => {
    expect(using(/\bgeolocation\b/)).toEqual(["find/locate.ts"]);
  });

  it("makes requests in one place only, and for this site's own files", () => {
    expect(
      using(/\bfetch\(|sendBeacon|XMLHttpRequest|WebSocket|EventSource|importScripts/),
    ).toEqual(["load/fetch.ts"]);
    const fetcher = readFileSync(join(SRC, "load/fetch.ts"), "utf8");
    expect(fetcher).toContain("fetch(url, { signal })");
    expect(fetcher).not.toMatch(/https?:\/\//);
  });

  it("stores on the device only the last city, the minutes and the filters, in one place", () => {
    expect(
      using(/localStorage|sessionStorage|indexedDB|document\.cookie|caches\.open/),
    ).toEqual(["app/remember.ts"]);
    const kept = readFileSync(join(SRC, "app/remember.ts"), "utf8");
    expect(kept).toContain("localStorage");
    expect(kept).not.toMatch(/corner|geolocation|coords|\.minute\b|\.date\b/i);
  });

  it("lets nothing leave the site: the content security policy", () => {
    const html = readFileSync(join(SRC, "../index.html"), "utf8");
    expect(html).toContain("connect-src 'self'");
    expect(html).toContain("default-src 'none'");
  });

  it("does not put a position in the picture to save", () => {
    for (const file of ["card.ts", "compare.ts", "tiles.ts", "text.ts"]) {
      const draw = readFileSync(join(SRC, "share", file), "utf8");
      expect(draw, file).not.toMatch(/corner|geolocation|coords/i);
    }
  });
});
