import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const ROOT = new URL("..", import.meta.url).pathname;

/**
 * Writes dist/sw.js from scripts/sw.js: the files of the app itself to keep at once (code,
 * styles, the typefaces, the front page), and the street files that are current, so that old
 * ones can be thrown away. The name of the shell cache is a hash of those files, so a new
 * build is a new cache and an old page keeps the one it started with.
 */
export function serviceWorker(): Plugin {
  return {
    name: "service-worker",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const files = Object.keys(bundle).filter((f) => f.startsWith("assets/"));
        const fonts = readdirSync(join(ROOT, "public/fonts")).filter((f) =>
          /\.(woff2|css)$/.test(f),
        );
        const shell = [
          "/",
          ...files.map((f) => `/${f}`),
          ...fonts.map((f) => `/fonts/${f}`),
        ];
        const streets = readdirSync(join(ROOT, "public/streets"))
          .filter((f) => f.endsWith(".bin"))
          .map((f) => `/streets/${f}`);
        const hash = createHash("sha256");
        for (const f of shell) hash.update(f);
        for (const f of fonts) hash.update(readFileSync(join(ROOT, "public/fonts", f)));
        const source = readFileSync(join(ROOT, "scripts/sw.js"), "utf8")
          .replace("__BUILD__", hash.digest("hex").slice(0, 12))
          .replace("__SHELL__", JSON.stringify(shell))
          .replace("__STREETS__", JSON.stringify(streets));
        this.emitFile({ type: "asset", fileName: "sw.js", source });
      },
    },
  };
}
