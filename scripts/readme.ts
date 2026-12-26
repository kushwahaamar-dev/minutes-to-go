/**
 * Writes the tables of figures in README.md from docs/numbers.json and the lists, so no figure or
 * city there is typed.
 *
 *   node scripts/readme.ts
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Numbers } from "../src/app/files.ts";
import type { CityList } from "../src/core/types.ts";
import { cityName } from "../src/words/en/cities.ts";
import { formatFor } from "../src/words/format.ts";

const HOURS = [4, 14, 16, 18, 21, 23];
const FIGURES = /<!--figures-->[\s\S]*?<!--\/figures-->/;
const CITIES = /<!--cities-->[\s\S]*?<!--\/cities-->/;

export function figuresTable(numbers: Numbers): string {
  const f = formatFor("en", "paris");
  const head = `| City | On the list | ${HOURS.map((h) => f.time(h * 60)).join(" | ")} |`;
  const rule = `|---|--:|${HOURS.map(() => "--:").join("|")}|`;
  const rows = Object.entries(numbers.cities).map(([id, c]) => {
    const wednesday = c.days.wednesday!;
    const at = HOURS.map((h) => f.number(wednesday.find((r) => r.hour === h)!.all.open));
    return `| ${cityName(id)} | ${f.number(c.listed)} | ${at.join(" | ")} |`;
  });
  const caption = `Toilets that each city's own list gives as open, on ${f.dayLong(numbers.days.wednesday)} ${numbers.days.wednesday.slice(0, 4)}. Urinal-only entries are left out.`;
  return `<!--figures-->\n${[head, rule, ...rows].join("\n")}\n\n${caption}\n<!--/figures-->`;
}

/** The cities that are in, with the list and owner of each, as the list files give them. */
export function citiesTable(lists: Record<string, CityList>): string {
  const rows = Object.entries(lists)
    .map(([id, l]) => [cityName(id), `${l.list.title}, ${l.list.owner}`] as const)
    .sort((a, b) => a[0].localeCompare(b[0], "en"))
    .map(([name, list]) => `| ${name} | ${list} |`);
  return `<!--cities-->\n${["| City | List and owner |", "|---|---|", ...rows].join("\n")}\n<!--/cities-->`;
}

export const withFigures = (
  readme: string,
  numbers: Numbers,
  lists: Record<string, CityList>,
): string =>
  readme
    .replace(FIGURES, () => figuresTable(numbers))
    .replace(CITIES, () => citiesTable(lists));

/** Every list on the site, by city. */
export function listsOnDisk(root: URL): Record<string, CityList> {
  return Object.fromEntries(
    readdirSync(new URL("lists/", root))
      .filter((f) => f.endsWith(".json"))
      .map((f) => [
        f.slice(0, -5),
        JSON.parse(readFileSync(new URL(`lists/${f}`, root), "utf8")) as CityList,
      ]),
  );
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const root = new URL("..", import.meta.url);
  const numbers: Numbers = JSON.parse(
    readFileSync(new URL("docs/numbers.json", root), "utf8"),
  );
  const file = new URL("README.md", root);
  writeFileSync(
    file,
    withFigures(readFileSync(file, "utf8"), numbers, listsOnDisk(root)),
  );
}
