import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";
import { readFileSync } from "node:fs";

/**
 * Everything, in order: types, formatting, unit tests, the production build, the browser tests in
 * three browsers, the first picture on a middling phone connection and the memory of changing the
 * city. Then a table of sizes and times against the budgets. Runs every step even when one fails.
 *
 *   npm run check
 *   npm run check -- --fast     skips the ten-run speed test and the memory test
 *   npm run check -- --ports N  the browser tests use N, N + 1, and so on (default 44351)
 *   npm run check -- --span K   after K ports it starts again at N: the steps run one after the other
 */
const ROOT = new URL("..", import.meta.url).pathname;
const fast = process.argv.includes("--fast");
/** The first port of the browser tests, which take one each in the order of the steps below. */
const portArg = process.argv.indexOf("--ports");
const FIRST_PORT = portArg > 0 ? Number(process.argv[portArg + 1]) : 44351;
const spanArg = process.argv.indexOf("--span");
const SPAN = spanArg > 0 ? Number(process.argv[spanArg + 1]) : Infinity;

interface Step {
  name: string;
  command: string[];
  /** Skipped by --fast. */
  slow?: boolean;
}

/** "PORT" in a command becomes the next port of the browser tests. */
const browser = (script: string, ...args: string[]) => [
  "python3",
  `tests/browser/${script}.py`,
  ...args,
  "PORT",
];

const STEPS: Step[] = [
  { name: "types", command: ["npx", "tsc", "-b"] },
  { name: "formatting", command: ["npx", "prettier", "--check", "."] },
  { name: "unit tests", command: ["npx", "vitest", "run"] },
  { name: "build", command: ["npm", "run", "build"] },
  { name: "clock", command: browser("clock") },
  { name: "addresses", command: browser("address") },
  { name: "back and forward", command: browser("history") },
  { name: "the first minute", command: browser("arrive") },
  { name: "ways in, three browsers", command: browser("ways") },
  { name: "each city file once, three browsers", command: browser("once") },
  { name: "four fast sweeps of the clock, three browsers", command: browser("sweep") },
  { name: "every way in, walked", command: browser("walk") },
  { name: "broken answers, three browsers", command: browser("broken") },
  { name: "an update of the app", command: browser("update") },
  { name: "the layout while the hour moves", command: browser("layout") },
  { name: "the laptop's column at every height", command: browser("column") },
  { name: "the sheets", command: browser("sheet") },
  { name: "the corner's words and focus", command: browser("corner") },
  { name: "the clock and the calendar", command: browser("clockui") },
  { name: "after dark", command: browser("dark") },
  { name: "by hand", command: browser("hand") },
  { name: "the map: windows, the way, keys, credit, names", command: browser("map") },
  {
    name: "first picture, ten runs",
    command: ["python3", "tests/browser/first.py", "10", "PORT"],
    slow: true,
  },
  {
    name: "memory, ten changes and more",
    command: ["python3", "tests/browser/memory.py", "PORT", "3"],
    slow: true,
  },
];

let used = 0;
for (const step of STEPS)
  step.command = step.command.map((a) =>
    a === "PORT" ? String(FIRST_PORT + (used++ % SPAN)) : a,
  );

interface Done {
  name: string;
  ok: boolean;
  seconds: number;
  out: string;
}

function run(step: Step): Done {
  const started = Date.now();
  const r = spawnSync(step.command[0]!, step.command.slice(1), {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const out = `${r.stdout}${r.stderr}`;
  const seconds = (Date.now() - started) / 1000;
  console.log(
    `${r.status === 0 ? "ok    " : "FAILED"} ${step.name} (${seconds.toFixed(1)} s)`,
  );
  if (r.status !== 0) console.log(out.split("\n").slice(-25).join("\n"));
  return { name: step.name, ok: r.status === 0, seconds, out };
}

const kB = (bytes: number) => `${(bytes / 1000).toFixed(0)} kB`;
const brotli = (file: string) => brotliCompressSync(readFileSync(file)).length;

/** Sizes as a visitor receives them, from the build: code, styles and type, and the biggest city file. */
function sizes() {
  const dist = join(ROOT, "dist");
  const assets = readdirSync(join(dist, "assets")).map((f) => join(dist, "assets", f));
  const sum = (files: string[]) => files.reduce((n, f) => n + brotli(f), 0);
  const fonts = readdirSync(join(dist, "fonts"))
    .filter((f) => f.endsWith(".woff2"))
    .map((f) => join(dist, "fonts", f));
  const streets = readdirSync(join(dist, "streets")).map(
    (f) => statSync(join(dist, "streets", f)).size,
  );
  return {
    script: sum(assets.filter((f) => f.endsWith(".js"))),
    styles: sum(assets.filter((f) => f.endsWith(".css"))),
    // woff2 is compressed already
    fonts: fonts.reduce((n, f) => n + statSync(f).size, 0),
    page: Math.max(
      ...readdirSync(dist)
        .filter((f) => !["how", "after-dark"].includes(f))
        .map((f) => join(dist, f, "index.html"))
        .filter((f) => existsSync(f))
        .map(brotli),
    ),
    biggestCity: Math.max(...streets),
  };
}

interface Row {
  what: string;
  measured: string;
  budget: string;
  ok: boolean | null;
  /** What to print when `ok` is false. */
  word?: string;
}

function first(out: string): Row[] {
  const line = out.split("\n").find((l) => l.startsWith("RESULT "));
  if (!line) return [];
  const result = JSON.parse(line.slice(7)) as Record<
    string,
    {
      rough: number[];
      lit: number[];
      first_load: number;
      at_rough: number;
      at_lit: number;
    }
  >;
  const rows: Row[] = [];
  for (const [city, r] of Object.entries(result)) {
    const ms = (n: number) => `${Math.round(n)} ms`;
    rows.push(
      {
        what: `${city}: rough city, median / slowest`,
        measured: `${ms(r.rough[0]!)} / ${ms(r.rough[1]!)}`,
        budget: "1500 ms",
        ok: r.rough[1]! <= 1500,
      },
      {
        what: `${city}: lit streets, median / slowest`,
        measured: `${ms(r.lit[0]!)} / ${ms(r.lit[1]!)}`,
        budget: "3000 ms",
        ok: r.lit[1]! <= 3000,
      },
      {
        what: `${city}: first load without the street file`,
        measured: kB(r.first_load),
        budget: "100 kB",
        ok: r.first_load <= 100_000,
      },
      {
        what: `${city}: bytes in at the rough city`,
        measured: kB(r.at_rough),
        budget: "1200 kB",
        ok: r.at_rough <= 1_200_000,
      },
      {
        what: `${city}: bytes in at the lit streets`,
        measured: kB(r.at_lit),
        budget: "-",
        ok: null,
      },
    );
  }
  return rows;
}

const done = STEPS.filter((s) => !(fast && s.slow)).map(run);
const s = sizes();
const rows: Row[] = [
  {
    what: "script, with the parts fetched later (brotli)",
    measured: kB(s.script),
    budget: "-",
    ok: null,
  },
  { what: "styles (brotli)", measured: kB(s.styles), budget: "-", ok: null },
  {
    what: "type, every file (the second weights load after the first picture)",
    measured: kB(s.fonts),
    budget: "-",
    ok: null,
  },
  { what: "the biggest city page (brotli)", measured: kB(s.page), budget: "-", ok: null },
  {
    what: "biggest city file",
    measured: kB(s.biggestCity),
    budget: "3500 kB",
    ok: s.biggestCity <= 3_500_000,
  },
  ...first(done.find((d) => d.name.startsWith("first picture"))?.out ?? ""),
  ...done.map((d) => ({
    what: `step: ${d.name}`,
    measured: `${d.seconds.toFixed(1)} s`,
    budget: "-",
    ok: d.ok,
    word: "FAILED",
  })),
];

const width = Math.max(...rows.map((r) => r.what.length));
console.log(`\n${"".padEnd(width)}  measured            budget     `);
for (const r of rows)
  console.log(
    `${r.what.padEnd(width)}  ${r.measured.padEnd(18)}  ${r.budget.padEnd(9)}  ${r.ok === null ? "" : r.ok ? "ok" : (r.word ?? "OVER")}`,
  );
const bad = rows.some((r) => r.ok === false);
console.log(bad ? "\nsome budgets or steps are not met" : "\neverything holds");
process.exit(bad ? 1 : 0);
