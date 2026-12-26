import { expect, test } from "vitest";
import type { Hours, Interval, State, Week } from "../../src/core/types.ts";
import { state } from "../../src/hours/index.ts";
import { hours, list, season, toilet } from "../helpers.ts";
import { randomHours } from "../randomHours.ts";
import { rng } from "../rng.ts";

const odd: Hours[] = [
  hours([season(Array.from({ length: 7 }, (): Interval[] => [[0, 1440]]) as Week)]),
  hours([
    season(Array.from({ length: 7 }, (): Interval[] => [[1320, 1620]]) as Week, {
      from: "10-25",
      to: "03-27",
    }),
    season(Array.from({ length: 7 }, (): Interval[] => [[480, 1200]]) as Week, {
      from: "03-28",
      to: "10-24",
      outside: "unsure",
    }),
  ]),
  hours([season([[[0, 2880]], [], [], [], [], [], []])]),
  hours([
    season([[], [], [], [], [], [], [[1380, 1500]]], { from: "12-31", to: "01-01" }),
  ]),
];

/** Paint every minute of the years around the one we test, the slow and obvious way. */
function naive(h: Hours, year: number): State[] {
  const start = Date.UTC(year, 0, 1) / 60000;
  const first = Date.UTC(year, 0, 1) / 86400000 - 2;
  const days = 365 + 366 + 5;
  const open = new Uint8Array(days * 1440);
  const base = new Uint8Array(days * 1440); // 0 shut, 1 unsure
  for (let i = 0; i < days; i++) {
    const t = new Date((first + i) * 86400000);
    const code = (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
    const wd = (t.getUTCDay() + 6) % 7;
    const s = h.seasons.find((x) => {
      const from = x.from ? Number(x.from.replace("-", "")) : 101;
      const to = x.to ? Number(x.to.replace("-", "")) : 1231;
      return from <= to ? code >= from && code <= to : code >= from || code <= to;
    });
    if (!s) continue;
    for (const [from, to] of s.week[wd]!) {
      for (let m = from; m < to; m++)
        if (i * 1440 + m < open.length) open[i * 1440 + m] = 1;
    }
    if (s.week[wd]!.length > 0 && s.outside === "unsure")
      base.fill(1, i * 1440, i * 1440 + 1440);
  }
  const out: State[] = [];
  const offset = (start - first * 1440) as number;
  const n = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 60000;
  for (let i = 0; i < n; i++) {
    const k = offset + i;
    out.push(open[k] ? "open" : base[k] ? "unsure" : "shut");
  }
  return out;
}

function check(h: Hours, year: number) {
  // Holidays are out of this test: the hours say "same" and a list for a city with none in the year.
  const t = toilet(h);
  const l = list("paris", [t], "2026-12-20");
  const want = naive(h, year);
  let i = 0;
  const wrong: string[] = [];
  for (let d = 0; d < want.length / 1440; d++) {
    const date = new Date(Date.UTC(year, 0, 1 + d)).toISOString().slice(0, 10);
    for (let minute = 0; minute < 1440; minute++, i++) {
      // the list is a year old at most; keep the date inside its first year
      const got = state(
        t,
        { date, minute },
        { ...l, list: { ...l.list, fetched: date } },
      );
      if (got !== want[i] && wrong.length < 3)
        wrong.push(`${date} ${minute}: ${got} vs ${want[i]}`);
    }
  }
  expect(wrong).toEqual([]);
}

test("twenty strange timetables, every minute of 2028, against a naive reader", () => {
  const r = rng(20261226);
  const all = [...odd, ...Array.from({ length: 16 }, () => randomHours(r))];
  expect(all).toHaveLength(20);
  for (const h of all) check(h, 2028);
});

test("and of 2027, which is not a leap year", () => {
  const r = rng(7);
  for (let i = 0; i < 4; i++) check(randomHours(r), 2027);
});
