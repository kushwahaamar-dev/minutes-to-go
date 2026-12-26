import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const ROOT = new URL("..", import.meta.url).pathname;
const LISTS = join(ROOT, "lists");

/** The cities the site has: those with both a street file and a list. Name, street file with its hash, and the list address. */
function cities() {
  const names: Record<string, { name: string }> = JSON.parse(
    readFileSync(join(ROOT, "data/streets/cities.json"), "utf8"),
  );
  return Object.entries(names)
    .map(([id, { name }]) => {
      const file = readdirSync(join(ROOT, "public/streets")).find(
        (f) => f.startsWith(`${id}.`) && f.endsWith(".bin"),
      );
      return file && existsSync(join(LISTS, `${id}.json`))
        ? { id, name, streets: `streets/${file}`, list: `lists/${id}.json` }
        : null;
    })
    .filter((c) => c !== null);
}

/**
 * Serves lists/<city>.json at /lists/ and copies them into the build, and offers the
 * cities as `import cities from "virtual:cities"`.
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
      if (!existsSync(join(outDir, "streets")))
        throw new Error("no street files in the build");
    },
  };
}
