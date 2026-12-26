import { readFileSync, writeFileSync } from "node:fs";
import { state, holidayName } from "../../../src/hours/index.ts";
const W = new URL("../../../lists/", import.meta.url).pathname;
const cities = [
  "newyork",
  "london",
  "paris",
  "berlin",
  "vienna",
  "munich",
  "lyon",
  "hongkong",
];
const dates = process.argv[2].split(",");
const fresh = process.argv[3] === "fresh";
const out: any = {};
for (const c of cities) {
  const list = JSON.parse(readFileSync(W + c + ".json", "utf8"));
  if (fresh) {
    list.list.fetched = "2028-02-20";
    list.list.changed = "2028-02-20";
  }
  out[c] = {};
  for (const d of dates) {
    const hol = holidayName(list, d);
    const rows: string[] = [];
    for (const t of list.toilets) {
      let s = "";
      for (let q = 0; q < 96; q++) {
        const st = state(t, { date: d, minute: q * 15 }, list);
        s += st === "open" ? "o" : st === "unsure" ? "u" : st === "shut" ? "s" : "x";
      }
      rows.push(s);
    }
    out[c][d] = { hol, rows };
  }
}
writeFileSync(process.argv[4], JSON.stringify(out));
