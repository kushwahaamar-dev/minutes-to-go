/**
 * What goes inside the two parts of the city file. Positions are stored as
 * the step from the one before, in units of QUANTUM (about 12 cm), so the
 * builder has to put every position on that grid first.
 */
import type { Ground, Label, Lines, Spot, Streets, Toilet } from "../core/types.ts";
import {
  CityFileError,
  Reader,
  riceRead,
  riceWrite,
  unzigzag,
  Writer,
  zigzag,
} from "./codec.ts";
import { polylineMetres } from "./geometry.ts";

export const QUANTUM = 16;

export interface Coarse {
  city: string;
  made: string;
  ground: Ground[];
  /** Polylines of the biggest roads: line i runs through points first[i] .. first[i + 1] - 1. */
  roads: { first: Uint32Array; x: Int32Array; y: Int32Array };
  labels: Label[];
}

const GROUND = ["land", "water", "green"] as const;
const LABEL = ["district", "quarter", "park", "water", "station"] as const;
const SPOT = ["station", "square", "park", "sight", "street", "quarter"] as const;

const grid = (v: number): number => {
  if (!Number.isInteger(v) || v % QUANTUM !== 0)
    throw new RangeError(`position ${v} is not on the ${QUANTUM}-unit grid`);
  return v / QUANTUM;
};

function indexOf<T extends string>(list: readonly T[], v: T): number {
  const i = list.indexOf(v);
  if (i < 0) throw new RangeError(`unknown kind ${v}`);
  return i;
}

function pick<T>(list: readonly T[], i: number): T {
  const v = list[i];
  if (v === undefined) throw new CityFileError("malformed", `kind ${i} does not exist`);
  return v;
}

function strings(w: Writer, list: string[]): void {
  w.varint(list.length);
  w.text(list.join("\n"));
}

function readStrings(r: Reader): string[] {
  const n = r.varint();
  const joined = r.text();
  if (n === 0) return [];
  const list = joined.split("\n");
  if (list.length !== n)
    throw new CityFileError("malformed", "text count does not match");
  return list;
}

function writeDeltas(w: Writer, x: ArrayLike<number>, y: ArrayLike<number>): void {
  const steps = new Float64Array(x.length * 2);
  let px = 0;
  let py = 0;
  for (let i = 0; i < x.length; i++) {
    const gx = grid(x[i]!);
    const gy = grid(y[i]!);
    steps[2 * i] = zigzag(gx - px);
    steps[2 * i + 1] = zigzag(gy - py);
    px = gx;
    py = gy;
  }
  riceWrite(w, steps);
}

function readDeltas(r: Reader, n: number, x: Int32Array, y: Int32Array): void {
  const steps = riceRead(r, n * 2);
  let px = 0;
  let py = 0;
  for (let i = 0; i < n; i++) {
    px += unzigzag(steps[2 * i]!);
    py += unzigzag(steps[2 * i + 1]!);
    x[i] = px * QUANTUM;
    y[i] = py * QUANTUM;
  }
}

function writeGround(w: Writer, ground: Ground[]): void {
  w.varint(ground.length);
  for (const g of ground) {
    w.u8(indexOf(GROUND, g.kind));
    w.varint(g.rings.length);
    for (const ring of g.rings) {
      w.varint(ring.length / 2);
      const n = ring.length / 2;
      const xs = new Int32Array(n);
      const ys = new Int32Array(n);
      for (let i = 0; i < n; i++) {
        xs[i] = ring[2 * i]!;
        ys[i] = ring[2 * i + 1]!;
      }
      writeDeltas(w, xs, ys);
    }
  }
}

function readGround(r: Reader): Ground[] {
  const out: Ground[] = [];
  const n = r.count(2);
  for (let i = 0; i < n; i++) {
    const kind = pick(GROUND, r.u8());
    const rings: Int32Array[] = [];
    const m = r.count();
    for (let j = 0; j < m; j++) {
      const k = r.count(0.25);
      const xs = new Int32Array(k);
      const ys = new Int32Array(k);
      readDeltas(r, k, xs, ys);
      const ring = new Int32Array(2 * k);
      for (let p = 0; p < k; p++) {
        ring[2 * p] = xs[p]!;
        ring[2 * p + 1] = ys[p]!;
      }
      rings.push(ring);
    }
    out.push({ kind, rings });
  }
  return out;
}

function writeLabels(w: Writer, labels: Label[]): void {
  strings(
    w,
    labels.map((l) => l.text),
  );
  for (const l of labels) {
    w.u8(indexOf(LABEL, l.kind));
    w.u8(l.rank);
  }
  writeDeltas(
    w,
    labels.map((l) => l.x),
    labels.map((l) => l.y),
  );
}

function readLabels(r: Reader): Label[] {
  const texts = readStrings(r);
  const n = texts.length;
  const kinds: Label["kind"][] = [];
  const ranks: number[] = [];
  for (let i = 0; i < n; i++) {
    kinds.push(pick(LABEL, r.u8()));
    ranks.push(r.u8());
  }
  const x = new Int32Array(n);
  const y = new Int32Array(n);
  readDeltas(r, n, x, y);
  return texts.map((text, i) => ({
    text,
    x: x[i]!,
    y: y[i]!,
    kind: kinds[i]!,
    rank: ranks[i]!,
  }));
}

function writeSpots(w: Writer, spots: Spot[]): void {
  strings(
    w,
    spots.map((s) => s.text),
  );
  const areas = [...new Set(spots.flatMap((s) => (s.area === null ? [] : [s.area])))];
  strings(w, areas);
  const at = new Map(areas.map((a, i) => [a, i + 1]));
  for (const s of spots) w.varint(s.area === null ? 0 : at.get(s.area)!);
  for (const s of spots) w.u8(indexOf(SPOT, s.kind));
  writeDeltas(
    w,
    spots.map((s) => s.x),
    spots.map((s) => s.y),
  );
}

function readSpots(r: Reader): Spot[] {
  const texts = readStrings(r);
  const areas = readStrings(r);
  const n = texts.length;
  const area: (string | null)[] = [];
  for (let i = 0; i < n; i++) {
    const a = r.varint();
    if (a > areas.length)
      throw new CityFileError("malformed", "area name does not exist");
    area.push(a === 0 ? null : areas[a - 1]!);
  }
  const kinds: Spot["kind"][] = [];
  for (let i = 0; i < n; i++) kinds.push(pick(SPOT, r.u8()));
  const x = new Int32Array(n);
  const y = new Int32Array(n);
  readDeltas(r, n, x, y);
  return texts.map((text, i) => ({
    text,
    area: area[i]!,
    kind: kinds[i]!,
    x: x[i]!,
    y: y[i]!,
  }));
}

function writePolylines(
  w: Writer,
  first: Uint32Array,
  x: Int32Array,
  y: Int32Array,
): void {
  const n = first.length - 1;
  w.varint(n);
  for (let i = 0; i < n; i++) w.varint(first[i + 1]! - first[i]!);
  writeDeltas(w, x, y);
}

function readPolylines(r: Reader): { first: Uint32Array; x: Int32Array; y: Int32Array } {
  const n = r.count();
  const first = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) first[i + 1] = first[i]! + r.varint();
  const total = first[n]!;
  if (total > 8 * r.left) throw new CityFileError("malformed", "more points than bytes");
  const x = new Int32Array(total);
  const y = new Int32Array(total);
  readDeltas(r, total, x, y);
  return { first, x, y };
}

export function encodeCoarse(c: Coarse): Uint8Array {
  const w = new Writer();
  w.text(c.city);
  w.text(c.made);
  writeGround(w, c.ground);
  writePolylines(w, c.roads.first, c.roads.x, c.roads.y);
  writeLabels(w, c.labels);
  return w.bytes();
}

export function decodeCoarse(bytes: Uint8Array): Coarse {
  const r = new Reader(bytes);
  const city = r.text();
  const made = r.text();
  const ground = readGround(r);
  const roads = readPolylines(r);
  const labels = readLabels(r);
  return { city, made, ground, roads, labels };
}

export function encodeCity(s: Streets): Uint8Array {
  const w = new Writer();
  w.text(s.city);
  w.text(s.made);

  const nj = s.joints.x.length;
  w.varint(nj);
  writeDeltas(w, s.joints.x, s.joints.y);

  const L = s.lines;
  const nl = L.a.length;
  w.varint(nl);
  let pa = 0;
  for (let i = 0; i < nl; i++) {
    w.signed(L.a[i]! - pa);
    pa = L.a[i]!;
  }
  for (let i = 0; i < nl; i++) w.signed(L.b[i]! - L.a[i]!);
  for (let i = 0; i < nl; i++) w.u8(L.kind[i]!);
  let pn = 0;
  for (let i = 0; i < nl; i++) {
    w.signed(L.name[i]! - pn);
    pn = L.name[i]!;
  }
  // what the line measures on the ground is stored as the step from what its points add up to
  for (let i = 0; i < nl; i++)
    w.signed(
      Math.round(L.metres[i]! * 2) -
        Math.round(polylineMetres(L.x, L.y, L.first[i]!, L.first[i + 1]!) * 2),
    );
  for (let i = 0; i < nl; i++) w.varint(L.first[i + 1]! - L.first[i]! - 2);
  const steps: number[] = [];
  for (let i = 0; i < nl; i++) {
    const lo = L.first[i]! + 1;
    const hi = L.first[i + 1]! - 1;
    let px = grid(L.x[lo - 1]!);
    let py = grid(L.y[lo - 1]!);
    for (let p = lo; p < hi; p++) {
      const gx = grid(L.x[p]!);
      const gy = grid(L.y[p]!);
      steps.push(zigzag(gx - px), zigzag(gy - py));
      px = gx;
      py = gy;
    }
  }
  riceWrite(w, steps);
  strings(w, s.names);

  writeGround(w, s.ground);
  writeLabels(w, s.labels);
  writeSpots(w, s.spots);
  w.text(JSON.stringify(s.mapped));
  return w.bytes();
}

const LINE_KINDS = 6;

export function decodeCity(bytes: Uint8Array): Streets {
  const r = new Reader(bytes);
  const city = r.text();
  const made = r.text();

  const nj = r.count(0.25);
  const jx = new Int32Array(nj);
  const jy = new Int32Array(nj);
  readDeltas(r, nj, jx, jy);

  const nl = r.count(6);
  const a = new Uint32Array(nl);
  const b = new Uint32Array(nl);
  let pa = 0;
  for (let i = 0; i < nl; i++) {
    pa += r.signed();
    a[i] = pa;
  }
  for (let i = 0; i < nl; i++) b[i] = a[i]! + r.signed();
  for (let i = 0; i < nl; i++)
    if (a[i]! >= nj || b[i]! >= nj)
      throw new CityFileError("malformed", `line ${i} meets a joint that does not exist`);
  const kind = new Uint8Array(nl);
  for (let i = 0; i < nl; i++) {
    kind[i] = r.u8();
    if (kind[i]! >= LINE_KINDS)
      throw new CityFileError("malformed", `line kind ${kind[i]} does not exist`);
  }
  const name = new Uint16Array(nl);
  let pn = 0;
  for (let i = 0; i < nl; i++) {
    pn += r.signed();
    if (pn < 0 || pn > 65535)
      throw new CityFileError("malformed", "street name out of range");
    name[i] = pn;
  }
  const residue = new Int32Array(nl);
  for (let i = 0; i < nl; i++) residue[i] = r.signed();
  const first = new Uint32Array(nl + 1);
  for (let i = 0; i < nl; i++) first[i + 1] = first[i]! + r.varint() + 2;
  const metres = new Float32Array(nl);
  const total = first[nl]!;
  const inner = total - 2 * nl;
  if (inner > 8 * r.left) throw new CityFileError("malformed", "more points than bytes");
  const steps = riceRead(r, inner * 2);
  const x = new Int32Array(total);
  const y = new Int32Array(total);
  let at = 0;
  for (let i = 0; i < nl; i++) {
    const lo = first[i]!;
    const hi = first[i + 1]! - 1;
    x[lo] = jx[a[i]!]!;
    y[lo] = jy[a[i]!]!;
    let px = x[lo]! / QUANTUM;
    let py = y[lo]! / QUANTUM;
    for (let p = lo + 1; p < hi; p++) {
      px += unzigzag(steps[at++]!);
      py += unzigzag(steps[at++]!);
      x[p] = px * QUANTUM;
      y[p] = py * QUANTUM;
    }
    x[hi] = jx[b[i]!]!;
    y[hi] = jy[b[i]!]!;
    metres[i] = Math.fround(
      (Math.round(polylineMetres(x, y, lo, hi + 1) * 2) + residue[i]!) / 2,
    );
  }
  const names = readStrings(r);
  if (nl > 0 && names.length === 0) throw new CityFileError("malformed", "no names");
  for (let i = 0; i < nl; i++)
    if (name[i]! >= names.length)
      throw new CityFileError("malformed", "street name does not exist");

  const ground = readGround(r);
  const labels = readLabels(r);
  const spots = readSpots(r);
  const mapped = JSON.parse(r.text()) as Toilet[];
  if (!Array.isArray(mapped))
    throw new CityFileError("malformed", "toilets are not a list");
  const lines: Lines = { a, b, metres, kind, name, first, x, y };
  return {
    city,
    made,
    joints: { x: jx, y: jy },
    lines,
    names,
    ground,
    labels,
    spots,
    mapped,
  };
}

export const LINE_KIND_NAMES = [
  "street",
  "main",
  "path",
  "steps",
  "square",
  "bridge",
] as const;
