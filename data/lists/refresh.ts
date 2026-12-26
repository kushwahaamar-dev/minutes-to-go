import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { CityList } from "../../src/core/types.ts";
import type { Adapter } from "./adapter.ts";
import { ADAPTERS, published } from "./cities/index.ts";
import { readChecks, withChecks } from "./checks.ts";
import { mergeTwins, serialise } from "./common.ts";
import { finished } from "./finish.ts";
import { get } from "./http.ts";

/** Outside the box and more than this share of the list: something is wrong with the list. */
const MAX_OUTSIDE = 0.02;
/** A list that grows or shrinks by this share or more between two nights is refused. */
const MAX_SIZE_CHANGE = 0.2;
/** Share of hours text we read may fall this much before we stop trusting the reader. */
const MAX_READ_DROP = 0.1;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function readRate(list: CityList): number {
  const withWords = list.toilets.filter((t) => t.hours.read !== "none");
  return withWords.length === 0
    ? 1
    : withWords.filter((t) => t.hours.read === "read").length / withWords.length;
}

/** What is wrong with the new list, or null when it can replace the old one. */
export function problem(
  adapter: Adapter,
  next: CityList,
  prev: CityList | null,
): string | null {
  if (next.toilets.length === 0) return "no toilets";
  const [w, s, e, n] = adapter.box;
  const outside = next.toilets.filter(
    (t) => t.lon < w || t.lon > e || t.lat < s || t.lat > n,
  );
  if (outside.length / next.toilets.length > MAX_OUTSIDE) {
    return `${outside.length} of ${next.toilets.length} toilets are outside the city`;
  }
  if (!prev) return null;
  const size = Math.abs(next.toilets.length - prev.toilets.length) / prev.toilets.length;
  if (size >= MAX_SIZE_CHANGE) {
    return `${prev.toilets.length} rows became ${next.toilets.length}`;
  }
  if (readRate(prev) - readRate(next) > MAX_READ_DROP) {
    return `hours read fell from ${Math.round(readRate(prev) * 100)} to ${Math.round(readRate(next) * 100)} percent`;
  }
  return null;
}

export interface Outcome {
  city: string;
  status: "written" | "unchanged" | "failed" | "by hand";
  message: string;
}

export async function refreshCity(
  adapter: Adapter,
  options: {
    dir: string;
    /** Where lists/checked is. */
    root: string;
    today: string;
    get: (url: string) => Promise<string>;
    force?: boolean;
  },
): Promise<Outcome> {
  if (adapter.byHand)
    return { city: adapter.city, status: "by hand", message: adapter.byHand };
  const file = join(options.dir, `${adapter.city}.json`);
  try {
    const parsed = adapter.parse(await adapter.fetch(options.get));
    const [w, s, e, n] = adapter.box;
    const toilets = mergeTwins(
      parsed.toilets.filter((t) => t.lon >= w && t.lon <= e && t.lat >= s && t.lat <= n),
    );
    const next = withChecks(
      await finished(
        {
          city: adapter.city,
          list: { ...adapter.info, fetched: options.today, changed: parsed.changed },
          toilets,
        },
        options.root,
      ),
      readChecks(adapter.city, options.root),
    );
    const prev = existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as CityList)
      : null;
    const wrong = problem(
      adapter,
      { ...next, toilets: parsed.toilets },
      options.force ? null : prev,
    );
    if (wrong) return { city: adapter.city, status: "failed", message: wrong };
    const text = serialise(next);
    if (prev) {
      const same = serialise({
        ...next,
        list: { ...next.list, fetched: prev.list.fetched },
      });
      if (same === serialise(prev))
        return {
          city: adapter.city,
          status: "unchanged",
          message: `${toilets.length} toilets`,
        };
    }
    mkdirSync(options.dir, { recursive: true });
    writeFileSync(`${file}.tmp`, text);
    renameSync(`${file}.tmp`, file);
    return {
      city: adapter.city,
      status: "written",
      message: `${toilets.length} toilets`,
    };
  } catch (e) {
    return {
      city: adapter.city,
      status: "failed",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}

/** --force: take the new list although it differs a lot, after the adapter itself was changed. */
async function main(args: string[]) {
  const force = args.includes("--force");
  const names = args.filter((a) => a !== "--force");
  const chosen = names.length > 0 ? names : published().map((a) => a.city);
  const unknown = chosen.filter((c) => !ADAPTERS[c]);
  if (unknown.length > 0) {
    console.error(`no adapter for ${unknown.join(", ")}`);
    process.exit(2);
  }
  const today = new Date().toISOString().slice(0, 10);
  let failed = 0;
  for (const city of chosen) {
    const out = await refreshCity(ADAPTERS[city]!, {
      dir: join(ROOT, "lists"),
      root: ROOT,
      today,
      get,
      force,
    });
    console.log(`${out.city}: ${out.status}, ${out.message}`);
    if (out.status === "failed") failed++;
  }
  process.exit(failed > 0 ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
