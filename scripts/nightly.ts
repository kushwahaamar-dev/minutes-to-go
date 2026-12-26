import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Adapter } from "../data/lists/adapter.ts";
import { published } from "../data/lists/cities/index.ts";
import { get as live } from "../data/lists/http.ts";
import { refreshCity, type Outcome } from "../data/lists/refresh.ts";
import { referenceDay } from "../src/know/city.ts";

/**
 * The nightly job: refresh every city's list, make docs/numbers.json again, build the site (which
 * writes the plain pages of every city from the lists) and run the tests. Only when all of that
 * holds does it commit, and only when something changed, and never twice in one night.
 * One city that fails is named at the end and does not stop the others. A list that cannot be fetched
 * by a script (`byHand` on its adapter) is left alone and named in the report. Cities switched off in
 * `data/streets/cities.json` are not refreshed at all.
 *
 *   node scripts/nightly.ts                       the real night
 *   node scripts/nightly.ts --record DIR          the same, and keep every answer in DIR
 *   node scripts/nightly.ts --recorded DIR        the same, with the answers in DIR and no network
 */
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const COMMIT = "Refresh city lists";

type Get = (url: string) => Promise<string>;

const keyOf = (dir: string, url: string) =>
  join(dir, `${createHash("sha256").update(url).digest("hex").slice(0, 24)}.txt`);

export const recording =
  (dir: string, inner: Get): Get =>
  async (url) => {
    const text = await inner(url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(keyOf(dir, url), text);
    return text;
  };

export const recorded =
  (dir: string): Get =>
  async (url) => {
    const file = keyOf(dir, url);
    if (!existsSync(file)) throw new Error(`nothing recorded for ${url}`);
    return readFileSync(file, "utf8");
  };

export interface Night {
  root: string;
  adapters: Adapter[];
  /** The day, "YYYY-MM-DD", in UTC. */
  today: string;
  get: Get;
  /** Runs a command in the repository and returns what it printed. Throws when it fails. */
  run(command: string, args: string[]): string;
  say(line: string): void;
}

export interface Result {
  outcomes: Outcome[];
  committed: boolean;
  /** Why nothing was committed, when nothing was. */
  reason: string | null;
}

/** The numbers are for a reference day that the calendar has moved past. */
function dayMoved(n: Night): boolean {
  const file = join(n.root, "docs/numbers.json");
  if (!existsSync(file)) return false;
  const made = (JSON.parse(readFileSync(file, "utf8")) as { days: { wednesday: string } })
    .days.wednesday;
  return made !== referenceDay(n.today);
}

export async function night(n: Night): Promise<Result> {
  const outcomes: Outcome[] = [];
  for (const adapter of n.adapters) {
    const out = await refreshCity(adapter, {
      dir: join(n.root, "lists"),
      root: n.root,
      today: n.today,
      get: n.get,
    });
    n.say(`${out.city}: ${out.status}, ${out.message}`);
    outcomes.push(out);
  }
  const result = (committed: boolean, reason: string | null): Result => ({
    outcomes,
    committed,
    reason,
  });

  const lists = outcomes.filter((o) => o.status === "written");
  if (lists.length === 0 && !dayMoved(n)) return result(false, "no list changed");

  try {
    n.run("node", ["scripts/numbers.ts"]);
    n.run("npm", ["run", "build"]);
    n.run("npx", ["vitest", "run"]);
  } catch (e) {
    n.run("git", ["checkout", "--", "lists", "docs/numbers.json"]);
    throw new Error(
      `the new lists broke the numbers, the build or the tests, so none was kept: ${e instanceof Error ? e.message : e}`,
    );
  }

  n.run("git", ["add", "lists", "docs/numbers.json"]);
  if (n.run("git", ["status", "--porcelain", "--", "lists", "docs/numbers.json"]) === "")
    return result(false, "nothing to commit");
  const already = n.run("git", [
    "log",
    `--since=${n.today}T00:00:00Z`,
    `--grep=^${COMMIT}`,
    "--format=%H",
  ]);
  if (already !== "") return result(false, "a commit was already made today");
  n.run("git", ["commit", "-m", `${COMMIT}, ${n.today}`]);
  return result(true, null);
}

function main(args: string[]) {
  const at = (flag: string) => args[args.indexOf(flag) + 1];
  const get: Get = args.includes("--recorded")
    ? recorded(at("--recorded")!)
    : args.includes("--record")
      ? recording(at("--record")!, live)
      : live;
  const run = (command: string, a: string[]) =>
    execFileSync(command, a, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    }).trim();
  return night({
    root: ROOT,
    adapters: published(),
    today: new Date().toISOString().slice(0, 10),
    get,
    run,
    say: console.log,
  }).then((r) => {
    console.log(r.committed ? "committed" : `not committed: ${r.reason}`);
    for (const h of r.outcomes.filter((o) => o.status === "by hand"))
      console.log(`BY HAND ${h.city}: ${h.message}`);
    const failed = r.outcomes.filter((o) => o.status === "failed");
    for (const f of failed) console.log(`FAILED ${f.city}: ${f.message}`);
    process.exit(failed.length > 0 ? 1 : 0);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
