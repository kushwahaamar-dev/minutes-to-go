import type { Interval, Toilet, Week } from "../core/types.ts";
import { WORLD } from "../core/types.ts";
import { mercatorX, mercatorY } from "../map/view.ts";
import { SAME_METRES } from "../engine/network.ts";
import { seasonOn } from "./hours.ts";

const DAYS = ["mo", "tu", "we", "th", "fr", "sa", "su"];
const TIMES = /^\d{1,2}:\d\d-\d{1,2}:\d\d(?:,\d{1,2}:\d\d-\d{1,2}:\d\d)*$/;

function times(text: string): Interval[] | null {
  if (text === "off" || text === "closed") return [];
  if (!TIMES.test(text)) return null;
  const out: Interval[] = [];
  for (const span of text.split(",")) {
    const [a, b] = span.split("-").map((t) => {
      const [h, m] = t.split(":").map(Number);
      return h! * 60 + m!;
    }) as [number, number];
    if (a >= 1440 || b > 1440) return null;
    out.push([a, b <= a ? b + 1440 : b]);
  }
  return merge(out);
}

function merge(list: Interval[]): Interval[] {
  const out: Interval[] = [];
  for (const [from, to] of [...list].sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else out.push([from, to]);
  }
  return out;
}

/** Days of a rule such as "Mo-Fr" or "Sa,Su", as 0 to 6. */
function days(text: string): number[] | null {
  const out: number[] = [];
  for (const part of text.split(",")) {
    const [a, b = a] = part.split("-");
    const from = DAYS.indexOf(a!);
    const to = DAYS.indexOf(b!);
    if (from < 0 || to < 0) return null;
    for (let d = from; ; d = (d + 1) % 7) {
      out.push(d);
      if (d === to) break;
    }
  }
  return out;
}

/**
 * OpenStreetMap's own way of writing opening hours, for the plain cases: "24/7", "Mo-Fr 08:00-20:00; Sa 10:00-16:00",
 * "Su off". Anything with public holidays, months, sunrise or weeks in it is null, and so is not compared.
 */
export function readOsmHours(raw: string): Week | null {
  const text = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (text === "24/7") return Array.from({ length: 7 }, () => [[0, 1440]]) as Week;
  const week: Interval[][] = Array.from({ length: 7 }, () => []);
  const touched = new Set<number>();
  const rules = text.split(/\s*;\s*/).flatMap((r) => r.split(/(?<=\d),(?=\s*[a-z])/));
  for (const rule of rules) {
    const m = /^(?:([a-z,-]+) )?(.+)$/.exec(rule.trim());
    if (!m) return null;
    const which = m[1] ? days(m[1]) : [0, 1, 2, 3, 4, 5, 6];
    const hours = times(m[2]!);
    if (!which || !hours) return null;
    for (const d of which) {
      week[d] = hours;
      touched.add(d);
    }
  }
  return touched.size === 0 ? null : (week as Week);
}

/** The OpenStreetMap toilet that stands where this one does, if the extract has one. */
export function mappedBeside(toilet: Toilet, mapped: readonly Toilet[]): Toilet | null {
  const x = mercatorX(toilet.lon) * WORLD;
  const y = mercatorY(toilet.lat) * WORLD;
  const perMetre = WORLD / (40075016.686 * Math.cos((toilet.lat * Math.PI) / 180));
  const within = SAME_METRES * perMetre;
  let best: Toilet | null = null;
  let gap = Infinity;
  for (const m of mapped) {
    const d = Math.hypot(mercatorX(m.lon) * WORLD - x, mercatorY(m.lat) * WORLD - y);
    if (d <= within && d < gap) {
      gap = d;
      best = m;
    }
  }
  return best;
}

/**
 * What OpenStreetMap says about the hours of the same place, and whether it differs from the list.
 * "differs" only when both could be read; otherwise the words are shown and nothing is claimed.
 */
export function osmHours(
  toilet: Toilet,
  osm: Toilet | null,
  date: string,
): { raw: string; differs: boolean | null } | null {
  if (!osm?.hours.raw) return null;
  const theirs = readOsmHours(osm.hours.raw);
  const ours =
    toilet.hours.read === "read" ? seasonOn(toilet.hours, date)?.week : undefined;
  if (!theirs || !ours) return { raw: osm.hours.raw, differs: null };
  const key = (w: Week) => JSON.stringify(w.map((d) => merge(d)));
  return { raw: osm.hours.raw, differs: key(theirs) !== key(ours) };
}
