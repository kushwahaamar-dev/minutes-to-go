import type { Label, Spot, Streets } from "../core/types.ts";
import { finish } from "./steps.ts";
import { streetSpotsSteps } from "./streets.ts";
import { near, shortFormsOf, slips, SMALL, words } from "./words.ts";

/** The kinds of place people look for first. Higher goes first among equal matches. */
const WEIGHT: Record<Spot["kind"], number> = {
  station: 12,
  sight: 9,
  square: 8,
  park: 8,
  quarter: 6,
  street: 0,
};

export interface Found {
  spot: Spot;
  /** The district or borough, to tell two of the same name apart. */
  area: string | null;
}

export interface Index {
  /** Places that match, best first. Of equal matches, those nearer `centre` come first. */
  search(query: string, centre?: { x: number; y: number }, limit?: number): Found[];
}

/** Of two equal matches the nearer to the middle of the city comes first: never worth more than this. */
const NEARNESS = 1;
const NEAR_UNITS = 400_000;

/** A word that matched only after forgiving a slip scores this or less. */
const SLIP = 3;

const isNumber = (w: string) => /^\d+$/.test(w);

/** How well a typed word matches a word of a name: 0 when it does not. */
function tokenScore(q: string, last: boolean, t: string): number {
  if (t === q) return 10;
  if (isNumber(q)) return last && t.startsWith(q) ? 6 : 0;
  if (q.length >= 2 && t.startsWith(q) && (last || q.length >= 3)) return 7;
  if (last && shortFormsOf(q).includes(t)) return 7;
  const slip = slips(q.length);
  if (slip > 0 && near(q, t, slip)) return SLIP;
  // Still being typed, with a slip in what is there so far.
  if (last && q.length >= 4 && t.length > q.length && near(q, t.slice(0, q.length), 1))
    return SLIP - 1;
  return 0;
}

/** One bit for each letter a word has, to rule out most words cheaply. */
function letters(word: string): number {
  let mask = 0;
  for (let i = 0; i < word.length; i++) mask |= 1 << (word.charCodeAt(i) % 32);
  return mask;
}

const bits = (n: number) => {
  let c = 0;
  for (let v = n >>> 0; v; v &= v - 1) c++;
  return c;
};

interface Entry {
  spot: Spot;
  tokens: string[];
  /** The tokens that decide: without the joining words. */
  key: string[];
}

/** The most words of a name that are looked at. */
const MOST_WORDS = 30;

/** The nearest quarter or district, for a place with no area of its own. */
function nearestArea(labels: readonly Label[], spot: Spot): Label | null {
  let best: Label | null = null;
  let gap = Infinity;
  for (const l of labels) {
    if (l.kind !== "district" && l.kind !== "quarter") continue;
    const d = (l.x - spot.x) ** 2 + (l.y - spot.y) ** 2;
    if (d < gap) {
      gap = d;
      best = l;
    }
  }
  return best;
}

/**
 * Makes a search over a city's places. Words are compared without accents, case and
 * punctuation, "St" and "Street" are the same word, "72nd" is 72, the order of words does not
 * matter and a slip of a letter or two is forgiven. Stations and well-known places come
 * before streets. Places of the same name are told apart by their area.
 */
export function createIndex(
  spots: readonly Spot[],
  labels: readonly Label[] = [],
): Index {
  return finish(assemble(spots, labels));
}

/** How many places are worked on between two chances to yield. */
const CHUNK = 2500;

/** The same, in steps: whoever runs it may stop between two of them and carry on later. */
function* assemble(
  spots: readonly Spot[],
  labels: readonly Label[],
): Generator<void, Index> {
  const entries: Entry[] = [];
  for (let i = 0; i < spots.length; i++) {
    const tokens = words(spots[i]!.text).slice(0, MOST_WORDS);
    entries.push({ spot: spots[i]!, tokens, key: tokens.filter((t) => !SMALL.has(t)) });
    if (i % CHUNK === CHUNK - 1) yield;
  }
  // Every different word once, with the places that have it.
  const vocab: string[] = [];
  const masks: number[] = [];
  const postings: number[][] = [];
  const known = new Map<string, number>();
  for (let i = 0; i < entries.length; i++) {
    for (const t of new Set(entries[i]!.tokens)) {
      let id = known.get(t);
      if (id === undefined) {
        id = vocab.length;
        known.set(t, id);
        vocab.push(t);
        masks.push(letters(t));
        postings.push([]);
      }
      postings[id]!.push(i);
    }
    if (i % CHUNK === CHUNK - 1) yield;
  }

  const matching = (q: string, last: boolean): number[] => {
    const qm = letters(q);
    const allowed = Math.max(slips(q.length), 1);
    const out: number[] = [];
    for (let v = 0; v < vocab.length; v++) {
      const t = vocab[v]!;
      if (t !== q && !t.startsWith(q) && bits(qm & ~masks[v]!) > allowed) continue;
      if (tokenScore(q, last, t) > 0) out.push(v);
    }
    if (last)
      for (const short of shortFormsOf(q)) {
        const id = known.get(short);
        if (id !== undefined && !out.includes(id)) out.push(id);
      }
    return out;
  };

  /** Score of a name for the typed words, and whether a slip had to be forgiven. */
  const score = (q: string[], e: Entry): { s: number; slipped: boolean } => {
    let taken = 0;
    let total = 0;
    let slipped = false;
    for (let k = 0; k < q.length; k++) {
      let best = 0;
      let at = -1;
      for (let i = 0; i < e.tokens.length; i++) {
        if (taken & (1 << i)) continue;
        const s = tokenScore(q[k]!, k === q.length - 1, e.tokens[i]!);
        if (s > best) {
          best = s;
          at = i;
        }
      }
      if (best === 0) return { s: 0, slipped };
      if (best <= SLIP) slipped = true;
      total += best;
      taken |= 1 << at;
    }
    total -= Math.max(0, e.key.length - q.length) * 1.5;
    if (
      e.key.length === q.length &&
      [...e.key].sort().join(" ") === [...q].sort().join(" ")
    )
      total += 20;
    else if (e.key.slice(0, q.length).join(" ") === q.join(" ")) total += 4;
    return { s: total > 0 ? total + WEIGHT[e.spot.kind] : 0, slipped };
  };

  return {
    search(query, centre, limit = 8) {
      const q = words(query.slice(0, 80)).filter((w) => !SMALL.has(w));
      if (q.length === 0 || q.join("").length < 2) return [];
      // Places that have a match for every typed word.
      const reached = new Uint8Array(entries.length);
      q.forEach((word, k) => {
        for (const v of matching(word, k === q.length - 1))
          for (const e of postings[v]!) if (reached[e] === k) reached[e] = k + 1;
      });
      const scored: { e: Entry; s: number; slipped: boolean }[] = [];
      for (let i = 0; i < entries.length; i++) {
        if (reached[i] !== q.length) continue;
        const { s, slipped } = score(q, entries[i]!);
        if (!(s > 0)) continue;
        const gap = centre
          ? Math.hypot(entries[i]!.spot.x - centre.x, entries[i]!.spot.y - centre.y)
          : NEAR_UNITS;
        scored.push({
          e: entries[i]!,
          s: s + NEARNESS * (1 - Math.min(gap / NEAR_UNITS, 1)),
          slipped,
        });
      }
      // A slip is forgiven only when nothing is spelled right.
      const clean = scored.some((r) => !r.slipped);
      const keep = clean ? scored.filter((r) => !r.slipped) : scored;
      keep.sort((a, b) => b.s - a.s);
      const seen = new Set<string>();
      const out: Found[] = [];
      for (const { e } of keep) {
        const area = e.spot.area ?? nearestArea(labels, e.spot)?.text ?? null;
        const id = `${e.tokens.join(" ")}|${e.spot.kind}|${area}`;
        if (seen.has(id)) continue;
        seen.add(id);
        out.push({ spot: e.spot, area });
        if (out.length >= limit) break;
      }
      return out;
    },
  };
}

const indexes = new WeakMap<Streets, Index>();

/** Every place the city file has, and a place for each named street. */
function* assembleCity(streets: Streets): Generator<void, Index> {
  const spots = [...streets.spots, ...(yield* streetSpotsSteps(streets))];
  return yield* assemble(spots, streets.labels);
}

/** The search of a city, made now if it has not been made yet. */
export function indexFor(streets: Streets): Index {
  let index = indexes.get(streets);
  if (!index) {
    index = finish(assembleCity(streets));
    indexes.set(streets, index);
  }
  return index;
}

/** Makes the search a little at a time, between other work, so that it is ready before anybody opens it. */
export function warmIndex(streets: Streets): void {
  if (indexes.has(streets)) return;
  const steps = assembleCity(streets);
  const work = () => {
    if (indexes.has(streets)) return;
    const until = performance.now() + SLICE_MS;
    do {
      const step = steps.next();
      if (step.done) {
        indexes.set(streets, step.value);
        return;
      }
    } while (performance.now() < until);
    setTimeout(work);
  };
  setTimeout(work);
}

const SLICE_MS = 6;
