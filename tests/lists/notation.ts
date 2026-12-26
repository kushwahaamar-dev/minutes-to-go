import { SUNRISE, SUNSET, type Hours, type Interval } from "../../src/core/types.ts";

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export type Cells = Interval[][][];

const cells = (): Cells =>
  Array.from({ length: 12 }, () => Array.from({ length: 7 }, () => []));

function span(names: string[], spec: string): number[] {
  return spec.split(",").flatMap((part) => {
    const [a, b = a] = part.split("-").map((n) => names.indexOf(n!));
    const out = [a!];
    for (let i = a!; i !== b;) {
      i = (i + 1) % names.length;
      out.push(i);
    }
    return out;
  });
}

function clock(hhmm: string): number {
  if (hhmm === "sunrise") return SUNRISE;
  if (hhmm === "sunset") return SUNSET;
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

export function merged(list: Interval[]): Interval[] {
  const sun = list.filter(([a, b]) => a < 0 || b < 0);
  const out: Interval[] = [];
  for (const [a, b] of list
    .filter(([a, b]) => a >= 0 && b >= 0)
    .sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return [
    ...sun.filter((x, i) => sun.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === i),
    ...out,
  ];
}

export interface Expected {
  read: Hours["read"];
  cells: Cells;
  later: boolean;
  /** The words name months for every rule and leave some out: the others are hours not known. */
  rest: boolean;
  holidays: Hours["holidays"];
}

/** "Apr-Oct Mo-Fr 08:00-12:00,13:00-18:00; Sa 09:00-13:00 |later |ph=same", or unread, none, off. */
export function expected(text: string): Expected {
  const [body = "", ...flags] = text.split("|").map((s) => s.trim());
  const out: Expected = {
    read: "read",
    cells: cells(),
    later: false,
    rest: false,
    holidays: null,
  };
  for (const f of flags) {
    if (f === "later") out.later = true;
    if (f === "rest") out.rest = true;
    if (f.startsWith("ph=")) out.holidays = f.slice(3) as "same" | "shut";
  }
  if (body === "unread" || body === "none") return { ...out, read: body };
  if (body === "off") return out;
  for (const rule of body.split(";")) {
    const words = rule.trim().split(/\s+/);
    const months = MONTHS.includes(words[0]!.slice(0, 3))
      ? span(MONTHS, words.shift()!)
      : span(MONTHS, "Jan-Dec");
    const days = span(DAYS, words.shift()!);
    const times = words
      .join("")
      .split(",")
      .map((t) => {
        const [a, b] = t.split("-").map(clock) as [number, number];
        return [a, a < 0 || b < 0 || b > a ? b : b + 1440] as Interval;
      });
    for (const m of months) for (const d of days) out.cells[m]![d]!.push(...times);
  }
  for (const m of out.cells) for (let d = 0; d < 7; d++) m[d] = merged(m[d]!);
  return out;
}

const inSeason = (md: string, from?: string, to?: string) =>
  !from || !to ? true : from <= to ? md >= from && md <= to : md >= from || md <= to;

/** What the reader says for the middle of each month. */
export function actual(h: Hours): Cells {
  const out = cells();
  for (let m = 0; m < 12; m++) {
    const md = `${String(m + 1).padStart(2, "0")}-15`;
    const season = h.seasons.find((s) => inSeason(md, s.from, s.to));
    if (season) for (let d = 0; d < 7; d++) out[m]![d] = merged(season.week[d]!);
  }
  return out;
}
