import type { CityList, State } from "../core/types.ts";
import { state } from "../hours/index.ts";
import { couldLight } from "../know/facts.ts";

export const BEFORE = 14 * 60;
export const AFTER = 23 * 60;
/** The comparison picture shows at most this many cities. */
export const MOST_SHOWN = 8;

/** What the page needs to know about one city to put it in its place. */
export interface Profile {
  id: string;
  /** Entries on the list, urinals left out. */
  listed: number;
  /** Of the entries that could light a street, the ones whose hours we can read: the same count as on /how. */
  readable: number;
  /** Readable entries whose state at 14:00 is not their state at 23:00. */
  changed: number;
  open14: number;
  open23: number;
}

export function profileOf(id: string, list: CityList, date: string): Profile {
  const entries = list.toilets.filter((t) => t.from === "list" && !t.urinalOnly);
  const at = (minute: number): State[] =>
    entries.map((t) => state(t, { date, minute }, list));
  const [before, after] = [at(BEFORE), at(AFTER)];
  let readable = 0;
  let changed = 0;
  entries.forEach((t, i) => {
    if (t.hours.read !== "read") return;
    if (couldLight(t)) readable++;
    if (before[i] !== after[i]) changed++;
  });
  return {
    id,
    listed: entries.length,
    readable,
    changed,
    open14: before.filter((s) => s === "open").length,
    open23: after.filter((s) => s === "open").length,
  };
}

/** The share of readable entries whose window changes between 14:00 and 23:00. Shown, not sorted by. */
export const changeShare = (p: Profile): number =>
  p.readable ? p.changed / p.readable : 0;

/**
 * Most windows changed first. The count and not the share: by share a list of 15 entries
 * (Freiburg, 14 of 15) stands above New York (732 of 920), and a list that short says little
 * about its city. A tie goes to the earlier name, so the order never depends on how the lists came in.
 */
export const orderByChange = (profiles: readonly Profile[]): Profile[] =>
  [...profiles].sort(
    (a, b) => b.changed - a.changed || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );

/** Where a city stands as a picture: the share of its windows listed as open at 14:00 and at 23:00. */
const lit = (p: Profile): [number, number] =>
  p.listed ? [p.open14 / p.listed, p.open23 / p.listed] : [0, 0];

const gap = (a: Profile, b: Profile) =>
  Math.hypot(...(lit(a).map((x, i) => x - lit(b)[i]!) as [number, number]));

/**
 * The cities the comparison picture shows: up to eight that look most unlike each other.
 * The city whose windows change most goes in first. Then, as often as there is room, the city
 * whose two shares (listed as open at 14:00, at 23:00) are farthest from every city already
 * taken. The result is in the page's order.
 */
export function mostDifferent(profiles: readonly Profile[], most = MOST_SHOWN): string[] {
  const ordered = orderByChange(profiles);
  if (ordered.length <= most) return ordered.map((p) => p.id);
  const taken = [ordered[0]!];
  while (taken.length < most) {
    let best: Profile | null = null;
    let far = -1;
    for (const p of ordered) {
      if (taken.includes(p)) continue;
      const near = Math.min(...taken.map((t) => gap(p, t)));
      if (near > far) {
        far = near;
        best = p;
      }
    }
    taken.push(best!);
  }
  return ordered.filter((p) => taken.includes(p)).map((p) => p.id);
}
