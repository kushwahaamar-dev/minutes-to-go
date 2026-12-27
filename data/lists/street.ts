import type { Streets, Toilet, ToiletKind } from "../../src/core/types.ts";
import { metresPerUnit, project } from "../../src/engine/geo.ts";
import { nearestStreets, type Hit } from "../../src/engine/network.ts";
import { words } from "../../src/find/words.ts";

/** The street in the address may be this much farther from the door than the nearest one. */
const FARTHER_METRES = 15;
/** Two streets that meet within this walk need no second joint. */
const ROUND_METRES = 60;
/** Behind a platform's or a graveyard's wall the street next to it is no way in. */
const WALLED: ToiletKind[] = ["station", "cemetery"];

/** Whether an address begins with this street, with or without a house number before it. */
export function addressNames(address: string, street: string): boolean {
  const name = words(street).join("");
  const text = words(address);
  return [text, /^\d/.test(text[0] ?? "") ? text.slice(1) : []].some((from) =>
    from.some((_, i) => from.slice(0, i + 1).join("") === name),
  );
}

/**
 * The app joins a toilet to the street nearest to it. Where the address names another street that
 * runs almost as near, and the two meet only a long way round, someone who stands in that street
 * would be sent round the block to a toilet in front of them. Such a toilet gets `alsoOn`.
 */
export function withSecondStreets(toilets: Toilet[], streets: Streets): Toilet[] {
  const { lines, names, joints } = streets;
  const scale = metresPerUnit(joints.y[joints.y.length >> 1] ?? 0);
  const at = toilets.map((t) => project(t.lon, t.lat));
  const nearest = nearestStreets(
    streets,
    Int32Array.from(at, ([x]) => x),
    Int32Array.from(at, ([, y]) => y),
    scale,
  );
  const walk = walker(streets);
  const nameOf = (h: Hit) => names[lines.name[h.line]!]!;
  return toilets.map((toilet, i) => {
    const { alsoOn: _old, ...t } = toilet;
    const first = nearest(i);
    if (!first || WALLED.includes(t.kind)) return t;
    const named = (h: Hit) =>
      nameOf(h) !== "" &&
      [t.where, t.name].some((text) => text && addressNames(text, nameOf(h)));
    const second = nearest(i, named);
    if (!second || nameOf(second) === nameOf(first)) return t;
    const farther = (Math.sqrt(second.d2) - Math.sqrt(first.d2)) * scale;
    if (farther > FARTHER_METRES || walk(first, second) <= ROUND_METRES) return t;
    return { ...t, alsoOn: nameOf(second) };
  });
}

/** Metres along the streets between two places on them, or Infinity when it is more than ROUND_METRES. */
function walker({ lines, joints }: Streets): (p: Hit, q: Hit) => number {
  const { a, b, first, x, y, metres } = lines;
  const at: number[][] = Array.from({ length: joints.x.length }, () => []);
  a.forEach((j, l) => at[j]!.push(l));
  b.forEach((j, l) => at[j]!.push(l));
  /** Metres from a place to the first and to the second joint of its street. */
  const toEnds = (h: Hit): [number, number] => {
    let before = 0;
    let all = 0;
    for (let k = first[h.line]!; k < first[h.line + 1]! - 1; k++) {
      const long = Math.hypot(x[k + 1]! - x[k]!, y[k + 1]! - y[k]!);
      if (k < h.point) before += long;
      else if (k === h.point) before += h.u * long;
      all += long;
    }
    const share = all > 0 ? before / all : 0;
    return [share * metres[h.line]!, (1 - share) * metres[h.line]!];
  };
  return (p, q) => {
    const [pa, pb] = toEnds(p);
    const [qa, qb] = toEnds(q);
    const best = new Map<number, number>();
    const queue: [number, number][] = [
      [pa, a[p.line]!],
      [pb, b[p.line]!],
    ];
    while (queue.length > 0) {
      queue.sort((m, n) => n[0] - m[0]);
      const [d, j] = queue.pop()!;
      if (d > ROUND_METRES || d >= (best.get(j) ?? Infinity)) continue;
      best.set(j, d);
      for (const l of at[j]!) queue.push([d + metres[l]!, a[l] === j ? b[l]! : a[l]!]);
    }
    const via = (j: number, rest: number) => (best.get(j) ?? Infinity) + rest;
    return Math.min(via(a[q.line]!, qa), via(b[q.line]!, qb));
  };
}
