/**
 * Makes docs/numbers.json from the files the site serves: for each city, a Wednesday, a
 * Saturday and a Sunday, each hour, how many toilets are in each state and how much of the
 * street length is within 3, 5 and 10 minutes of an open toilet, and of an open or unsure one.
 *
 *   node scripts/numbers.ts            all cities
 *   node scripts/numbers.ts paris      named cities, written to the terminal only
 */
import { readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { CityList, Need } from "../src/core/types.ts";
import { readStreets } from "../src/city/index.ts";
import { createEngine } from "../src/engine/engine.ts";
import { referenceDay } from "../src/know/city.ts";

const ROOT = new URL("..", import.meta.url);
/** Ordinary days after the day the site is made, none a public holiday in any of the cities. */
const TODAY = new Date().toISOString().slice(0, 10);
const DAYS = {
  wednesday: referenceDay(TODAY, 2),
  saturday: referenceDay(TODAY, 5),
  sunday: referenceDay(TODAY, 6),
};
const MINUTES = [3, 5, 10];

interface Share {
  open: number;
  openOrUnsure: number;
}

const round = (x: number) => Math.round(x * 10_000) / 10_000;

async function city(id: string) {
  const folder = new URL("public/streets/", ROOT);
  const bin = readdirSync(folder).find(
    (f) => f.startsWith(`${id}.`) && f.endsWith(".bin"),
  )!;
  const list: CityList = JSON.parse(
    readFileSync(new URL(`lists/${id}.json`, ROOT), "utf8"),
  );
  const streets = await readStreets(new Uint8Array(readFileSync(new URL(bin, folder))));
  const engine = createEngine();
  const network = await engine.load(streets, list);
  const need = (minutes: number, stepFree: boolean): Need => ({
    minutes,
    pace: 1.2,
    stepFree,
    free: false,
    baby: false,
  });

  const days: Record<string, unknown[]> = {};
  for (const [name, date] of Object.entries(DAYS)) {
    days[name] = [];
    for (let hour = 0; hour < 24; hour++) {
      const moment = { date, minute: hour * 60 };
      const row: Record<string, unknown> = { hour };
      for (const [key, stepFree] of [
        ["all", false],
        ["stepFree", true],
      ] as const) {
        const within: Record<string, Share> = {};
        let count = { open: 0, unsure: 0, shut: 0, out: 0 };
        for (const m of MINUTES) {
          const reach = await engine.reach(moment, need(m, stepFree));
          count = reach.count;
          within[m] = {
            open: round(reach.metres.open / reach.metres.all),
            openOrUnsure: round(
              (reach.metres.open + reach.metres.unsure) / reach.metres.all,
            ),
          };
        }
        row[key] = { ...count, within };
      }
      days[name]!.push(row);
    }
  }
  return {
    list: {
      title: list.list.title,
      owner: list.list.owner,
      licence: list.list.licence,
      fetched: list.list.fetched,
      changed: list.list.changed,
    },
    listed: network.toilets.filter((t) => t.from === "list" && !t.urinalOnly).length,
    unjoined: network.toilets.filter(
      (t, i) => t.from === "list" && !t.urinalOnly && network.joint[i]! < 0,
    ).length,
    streetsMade: streets.made,
    streetKm: Math.round(network.lines.metres.reduce((a, b) => a + b, 0) / 1000),
    days,
  };
}

const all = readdirSync(new URL("lists/", ROOT))
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5));
const chosen = process.argv.length > 2 ? process.argv.slice(2) : all;
const out: Record<string, unknown> = {};
for (const id of chosen) {
  out[id] = await city(id);
  console.error(`${id} done`);
}
const text = JSON.stringify(
  {
    about: `Made by scripts/numbers.ts. Counts are toilets in each state at the hour, urinal-only entries left out; unsure includes toilets only on OpenStreetMap. Shares are of walkable street length, walking at 1.2 m a second. The days are ${DAYS.wednesday}, ${DAYS.saturday} and ${DAYS.sunday}: the next Wednesday, Saturday and Sunday after the day this file was made that are a public holiday in none of the cities.`,
    made: TODAY,
    days: DAYS,
    cities: out,
  },
  null,
  1,
);
if (process.argv.length > 2) console.log(text);
else {
  const file = new URL("docs/numbers.json", ROOT);
  writeFileSync(`${file.pathname}.tmp`, text + "\n");
  renameSync(`${file.pathname}.tmp`, file.pathname);
}
