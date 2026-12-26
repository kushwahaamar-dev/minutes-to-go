/** From the thinned graph to the lines and joints of the city file. */
import { simplifyIndexes } from "../../src/city/simplify.ts";
import { QUANTUM } from "../../src/city/sections.ts";
import type { Lines } from "../../src/core/types.ts";
import { hilbert } from "./geo.ts";
import { incidence, type Edge, type Graph } from "./graph.ts";
import type { Kind } from "./rules.ts";

export const KINDS: Kind[] = ["street", "main", "path", "steps", "square", "bridge"];

const MIN_COMPONENT = 1000;
const TOLERANCE = 2.5;
/** Lines shorter than this carry no street name: the street's spot in the search list has it. */
const NAME_FROM = 25;

/** Takes out parts of the network nobody can reach from the rest. Returns metres removed. */
export function dropIslands(g: Graph): { parts: number; metres: number } {
  const parent = Int32Array.from({ length: g.vx.length }, (_, i) => i);
  const find = (v: number): number => {
    while (parent[v] !== v) {
      parent[v] = parent[parent[v]!]!;
      v = parent[v]!;
    }
    return v;
  };
  for (const e of g.edges) if (e.live) parent[find(e.a)] = find(e.b);
  const size = new Map<number, number>();
  for (const e of g.edges)
    if (e.live) size.set(find(e.a), (size.get(find(e.a)) ?? 0) + e.metres);
  let metres = 0;
  const removed = new Set<number>();
  for (const e of g.edges) {
    if (!e.live || size.get(find(e.a))! >= MIN_COMPONENT) continue;
    e.live = false;
    metres += e.metres;
    removed.add(find(e.a));
  }
  return { parts: removed.size, metres };
}

const JOIN = 3;
const CLUSTER = 6;
const STUB = 12;
/** Dead ends without a name, which are mostly drives and alleys, may be this long before they go. */
const NAMELESS_STUB = 40;

/**
 * Cleans up what mapping leaves behind: junctions drawn a few metres apart
 * become one, and dead ends shorter than a stub are taken off.
 */
export function tidy(g: Graph, mpu: number): { joined: number; stubs: number } {
  const parent = Int32Array.from({ length: g.vx.length }, (_, i) => i);
  const box = g.vx.map((x, i) => ({ x0: x, x1: x, y0: g.vy[i]!, y1: g.vy[i]!, n: 1 }));
  const find = (v: number): number => {
    while (parent[v] !== v) {
      parent[v] = parent[parent[v]!]!;
      v = parent[v]!;
    }
    return v;
  };
  const short = g.edges
    .map((e, i) => [e, i] as const)
    .filter(([e]) => e.live && e.a !== e.b && e.metres < JOIN && e.kind !== "steps")
    .sort((p, q) => p[0].metres - q[0].metres);
  const reach = CLUSTER / mpu;
  let joined = 0;
  for (const [e] of short) {
    const a = find(e.a);
    const b = find(e.b);
    if (a === b) continue;
    const m = {
      x0: Math.min(box[a]!.x0, box[b]!.x0),
      x1: Math.max(box[a]!.x1, box[b]!.x1),
      y0: Math.min(box[a]!.y0, box[b]!.y0),
      y1: Math.max(box[a]!.y1, box[b]!.y1),
      n: box[a]!.n + box[b]!.n,
    };
    if (m.x1 - m.x0 > reach || m.y1 - m.y0 > reach) continue;
    parent[a] = b;
    box[b] = m;
    joined++;
  }
  const at = (v: number): [number, number] => {
    const b = box[find(v)]!;
    return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  };
  for (const e of g.edges) {
    if (!e.live) continue;
    const a = find(e.a);
    const b = find(e.b);
    if (box[a]!.n === 1 && box[b]!.n === 1) continue;
    if (a === b && e.metres < 8) {
      e.live = false;
      continue;
    }
    [e.x[0], e.y[0]] = at(e.a);
    [e.x[e.x.length - 1], e.y[e.y.length - 1]] = at(e.b);
    e.a = a;
    e.b = b;
  }
  for (const v of new Set(g.edges.flatMap((e) => (e.live ? [e.a, e.b] : [])))) {
    const r = find(v);
    [g.vx[r], g.vy[r]] = at(r);
  }

  let stubs = 0;
  for (let pass = 0; pass < 2; pass++) {
    const inc = incidence(g);
    for (let v = 0; v < inc.length; v++) {
      const list = inc[v]!;
      if (list.length !== 1) continue;
      const e = g.edges[list[0]!]!;
      if (
        e.metres >= (e.name ? STUB : NAMELESS_STUB) ||
        e.kind === "steps" ||
        e.a === e.b
      )
        continue;
      e.live = false;
      stubs++;
    }
  }
  return { joined, stubs };
}

interface Chain {
  a: number;
  b: number;
  x: number[];
  y: number[];
  metres: number;
  kind: Kind;
  name: string;
}

const same = (p: Edge, q: Edge): boolean =>
  p.kind === q.kind && p.layer === q.layer && p.name === q.name;

/** Joins edges across vertices where only two meet and nothing changes. */
function chains(g: Graph): Chain[] {
  const inc = incidence(g);
  const through = (v: number): boolean => {
    const list = inc[v]!;
    if (list.length !== 2 || list[0] === list[1]) return false;
    return same(g.edges[list[0]!]!, g.edges[list[1]!]!);
  };
  const used = new Uint8Array(g.edges.length);
  const out: Chain[] = [];
  const walk = (start: number, from: number): Chain => {
    // from: the vertex at which to begin; the chain runs away from it
    let e = start;
    let v = from;
    const first = g.edges[e]!;
    const chain: Chain = {
      a: from,
      b: from,
      x: [],
      y: [],
      metres: 0,
      kind: first.kind,
      name: first.name,
    };
    for (;;) {
      const edge = g.edges[e]!;
      used[e] = 1;
      const forward = edge.a === v;
      const xs = forward ? edge.x : [...edge.x].reverse();
      const ys = forward ? edge.y : [...edge.y].reverse();
      const skip = chain.x.length > 0 ? 1 : 0;
      for (let i = skip; i < xs.length; i++) {
        chain.x.push(xs[i]!);
        chain.y.push(ys[i]!);
      }
      chain.metres += edge.metres;
      v = forward ? edge.b : edge.a;
      chain.b = v;
      if (!through(v)) break;
      const next = inc[v]!.find((i) => i !== e)!;
      if (used[next]) break;
      e = next;
    }
    return chain;
  };
  for (let v = 0; v < g.vx.length; v++) {
    if (through(v)) continue;
    for (const ei of inc[v]!) if (!used[ei]) out.push(walk(ei, v));
  }
  // what is left are rings with no joint at all: let one vertex of each be a joint
  for (let ei = 0; ei < g.edges.length; ei++) {
    const e = g.edges[ei]!;
    if (e.live && !used[ei]) out.push(walk(ei, e.a));
  }
  return out;
}

const snap = (v: number): number => Math.round(v / QUANTUM) * QUANTUM;

export interface Finished {
  joints: { x: Int32Array; y: Int32Array };
  lines: Lines;
  names: string[];
}

export function finish(g: Graph, mpu: number): Finished {
  const list = chains(g);
  const tolerance = TOLERANCE / mpu;

  // Same two joints and about the same length: one of them is a duplicate.
  const seen = new Map<string, number[]>();
  const kept: Chain[] = [];
  for (const c of list) {
    const lo = Math.min(c.a, c.b);
    const hi = Math.max(c.a, c.b);
    const k = `${lo}:${hi}`;
    const twins = seen.get(k) ?? [];
    if (twins.some((m) => Math.abs(m - c.metres) <= 1 + 0.03 * c.metres)) continue;
    twins.push(c.metres);
    seen.set(k, twins);
    kept.push(c);
  }

  const used = new Map<number, number>();
  for (const c of kept)
    for (const v of [c.a, c.b]) if (!used.has(v)) used.set(v, used.size);
  const order = [...used.keys()].sort(
    (p, q) => hilbert(g.vx[p]!, g.vy[p]!) - hilbert(g.vx[q]!, g.vy[q]!),
  );
  const index = new Map(order.map((v, i) => [v, i]));
  const jx = Int32Array.from(order, (v) => snap(g.vx[v]!));
  const jy = Int32Array.from(order, (v) => snap(g.vy[v]!));

  const lines = kept.map((c) => {
    let a = index.get(c.a)!;
    let b = index.get(c.b)!;
    let x = c.x;
    let y = c.y;
    if (a > b) {
      [a, b] = [b, a];
      x = [...x].reverse();
      y = [...y].reverse();
    }
    const keep = simplifyIndexes(x, y, tolerance);
    const px: number[] = [jx[a]!];
    const py: number[] = [jy[a]!];
    for (let i = 1; i < keep.length - 1; i++) {
      const sx = snap(x[keep[i]!]!);
      const sy = snap(y[keep[i]!]!);
      if (sx !== px[px.length - 1] || sy !== py[py.length - 1]) {
        px.push(sx);
        py.push(sy);
      }
    }
    px.push(jx[b]!);
    py.push(jy[b]!);
    return { a, b, x: px, y: py, kind: c.kind, name: c.name, metres: c.metres };
  });
  lines.sort((p, q) => p.a - q.a || p.b - q.b);

  const weight = new Map<string, number>();
  for (const l of lines)
    if (l.name) weight.set(l.name, (weight.get(l.name) ?? 0) + l.metres);
  const popular = new Set(
    [...weight]
      .sort((p, q) => q[1] - p[1])
      .slice(0, 65534)
      .map(([n]) => n),
  );
  const names = [""];
  const nameId = new Map<string, number>();
  const n = lines.length;
  const out: Lines = {
    a: new Uint32Array(n),
    b: new Uint32Array(n),
    metres: new Float32Array(n),
    kind: new Uint8Array(n),
    name: new Uint16Array(n),
    first: new Uint32Array(n + 1),
    x: new Int32Array(lines.reduce((s, l) => s + l.x.length, 0)),
    y: new Int32Array(lines.reduce((s, l) => s + l.x.length, 0)),
  };
  lines.forEach((l, i) => {
    out.a[i] = l.a;
    out.b[i] = l.b;
    out.metres[i] = Math.fround(Math.round(l.metres * 2) / 2);
    out.kind[i] = KINDS.indexOf(l.kind);
    if (l.name && l.metres >= NAME_FROM && popular.has(l.name)) {
      let id = nameId.get(l.name);
      if (id === undefined) {
        id = names.length;
        names.push(l.name.replace(/\n/g, " "));
        nameId.set(l.name, id);
      }
      out.name[i] = id;
    }
    out.first[i + 1] = out.first[i]! + l.x.length;
    out.x.set(l.x, out.first[i]!);
    out.y.set(l.y, out.first[i]!);
  });
  return { joints: { x: jx, y: jy }, lines: out, names };
}
