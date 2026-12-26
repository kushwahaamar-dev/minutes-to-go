import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { publishedCities } from "../data/streets/switch.ts";

const ROOT = new URL("..", import.meta.url).pathname;
const LISTS = join(ROOT, "lists");
const NUMBERS = join(ROOT, "docs/numbers.json");

/** A city is a good first picture when its list is long and by day the lit streets are a good part of the city. */
const FIRST_LISTED = 100;
const FIRST_SHARE = 0.25;

/** Ids of the cities worth opening on, from the figures of Wednesday 14:00 at ten minutes. */
function firstPictures(): Set<string> {
  const numbers = JSON.parse(readFileSync(NUMBERS, "utf8")) as {
    cities: Record<
      string,
      {
        listed: number;
        days: Record<
          string,
          { hour: number; all: { within: Record<string, { open: number }> } }[]
        >;
      }
    >;
  };
  return new Set(
    Object.entries(numbers.cities)
      .filter(([, c]) => {
        const noon = c.days.wednesday?.find((r) => r.hour === 14);
        return (
          c.listed >= FIRST_LISTED && (noon?.all.within["10"]?.open ?? 0) >= FIRST_SHARE
        );
      })
      .map(([id]) => id),
  );
}

/** The cities the site has: those that are switched on and have both a street file and a list. Name, address, street file with its hash, list address and the middle of the city. */
export function cities() {
  const first = firstPictures();
  return Object.entries(publishedCities())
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
            first: first.has(id),
            bbox,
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
