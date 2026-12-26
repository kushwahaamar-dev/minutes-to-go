import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Check, CityList } from "../../src/core/types.ts";
import { ADAPTERS } from "./cities/index.ts";
import { serialise } from "./common.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Puts what lists/checked says on the entries it names. Ids it does not find are left out. */
export function withChecks(list: CityList, checks: (Check & { id: string })[]): CityList {
  const byId = new Map(checks.map(({ id, ...check }) => [id, check]));
  return {
    ...list,
    toilets: list.toilets.map((t) => {
      const check = byId.get(t.id);
      return check ? { ...t, check } : t;
    }),
  };
}

export function readChecks(city: string, root = ROOT): (Check & { id: string })[] {
  const file = join(root, "lists", "checked", `${city}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
}

/** Applies the checks to the lists on disk, for lists written before the checks existed. */
function main() {
  for (const city of Object.keys(ADAPTERS)) {
    const file = join(ROOT, "lists", `${city}.json`);
    const next = withChecks(JSON.parse(readFileSync(file, "utf8")), readChecks(city));
    writeFileSync(`${file}.tmp`, serialise(next));
    renameSync(`${file}.tmp`, file);
    console.log(`${city}: ${next.toilets.filter((t) => t.check).length} checked`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
