import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const ROOT = new URL("..", import.meta.url).pathname;
const LISTS = join(ROOT, "lists");
const NUMBERS = join(ROOT, "docs/numbers.json");

/** The cities the site has: those with both a street file and a list. Name, address, street file with its hash, list address and the middle of the city. */
export function cities() {
  const names: Record<string, { name: string; slug: string; bbox: number[] }> =
    JSON.parse(readFileSync(join(ROOT, "data/streets/cities.json"), "utf8"));
  return Object.entries(names)
    .map(([id, { name, slug, bbox }]) => {
      const file = readdirSync(join(ROOT, "public/streets")).find(
        (f) => f.startsWith(`${id}.`) && f.endsWith(".bin"),
      );
      return file && existsSync(join(LISTS, `${id}.json`))
        ? {
            id,
            name,
            slug,
            streets: `streets/${file}`,
            list: `lists/${id}.json`,
            lon: (bbox[0]! + bbox[2]!) / 2,
            lat: (bbox[1]! + bbox[3]!) / 2,
          }
        : null;
    })
    .filter((c) => c !== null);
}

/**
 * Serves lists/<city>.json at /lists/ and docs/numbers.json at /numbers.json, copies them into
 * the build, and offers the cities as `import cities from "virtual:cities"`.
 */
export function siteFiles(): Plugin {
  const virtual = "virtual:cities";
  let outDir = "dist";
  return {
    name: "site-files",
    resolveId: (id) => (id === virtual ? `\0${virtual}` : null),
    load: (id) =>
      id === `\0${virtual}` ? `export default ${JSON.stringify(cities())}` : null,
    configResolved: (config) => {
      outDir = join(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use("/numbers.json", (_req, res) => {
        res.setHeader("content-type", "application/json");
        res.end(readFileSync(NUMBERS));
      });
      server.middlewares.use("/lists", (req, res, next) => {
        const name = (req.url ?? "").slice(1).split("?")[0]!;
        if (!/^[a-z]+\.json$/.test(name)) return next();
        res.setHeader("content-type", "application/json");
        res.end(readFileSync(join(LISTS, name)));
      });
    },
    writeBundle() {
      mkdirSync(join(outDir, "lists"), { recursive: true });
      for (const f of readdirSync(LISTS).filter((f) => /^[a-z]+\.json$/.test(f))) {
        cpSync(join(LISTS, f), join(outDir, "lists", f));
      }
      cpSync(NUMBERS, join(outDir, "numbers.json"));
      if (!existsSync(join(outDir, "streets")))
        throw new Error("no street files in the build");
    },
  };
}
