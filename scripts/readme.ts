/**
 * Writes the table of figures in README.md from docs/numbers.json, so no figure there is typed.
 *
 *   node scripts/readme.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { Numbers } from "../src/app/files.ts";
import { cityName } from "../src/words/en/cities.ts";
import { formatFor } from "../src/words/format.ts";

const HOURS = [4, 14, 16, 18, 21, 23];
const BLOCK = /<!--figures-->[\s\S]*?<!--\/figures-->/;

export function figuresTable(numbers: Numbers): string {
  const f = formatFor("en", "paris");
  const head = `| City | On the list | ${HOURS.map((h) => f.time(h * 60)).join(" | ")} |`;
  const rule = `|---|--:|${HOURS.map(() => "--:").join("|")}|`;
  const rows = Object.entries(numbers.cities).map(([id, c]) => {
    const wednesday = c.days.wednesday!;
    const at = HOURS.map((h) => f.number(wednesday.find((r) => r.hour === h)!.all.open));
    return `| ${cityName(id)} | ${f.number(c.listed)} | ${at.join(" | ")} |`;
  });
  const date = new Date(`${numbers.days.wednesday}T12:00:00Z`).toLocaleDateString(
    "en-GB",
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
  );
  const caption = `Toilets that each city's own list gives as open, on Wednesday ${date}. Urinal-only entries are left out.`;
  return `<!--figures-->\n${[head, rule, ...rows].join("\n")}\n\n${caption}\n<!--/figures-->`;
}

export const withFigures = (readme: string, numbers: Numbers): string =>
  readme.replace(BLOCK, () => figuresTable(numbers));

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const root = new URL("..", import.meta.url);
  const numbers: Numbers = JSON.parse(
    readFileSync(new URL("docs/numbers.json", root), "utf8"),
  );
  const file = new URL("README.md", root);
  writeFileSync(file, withFigures(readFileSync(file, "utf8"), numbers));
}
