import earcut from "earcut";
import type { Ground, Network } from "../core/types.ts";
import type { Bounds } from "./view.ts";

/** Bytes per street piece: six floats, two joints, the length of its line and its kind. */
export const PIECE_BYTES = 40;

export type GroundKind = Ground["kind"];

export interface Geometry {
  /** Positions on the card are counted from here, in world units. */
  origin: { x: number; y: number };
  bounds: Bounds;
  joints: number;
  /** Street pieces: p0 (2 floats), p1 (2), walking metres at p0 and p1, joints a and b, line metres, kind. */
  pieces: ArrayBuffer;
  count: number;
  /** Triangles, x y per corner, counted from the origin. */
  ground: Record<GroundKind, Float32Array>;
}

export function boundsOf(x: Int32Array, y: Int32Array): Bounds {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < x.length; i++) {
    if (x[i] < x0) x0 = x[i];
    if (x[i] > x1) x1 = x[i];
    if (y[i] < y0) y0 = y[i];
    if (y[i] > y1) y1 = y[i];
  }
  return { x0, y0, x1, y1 };
}

/**
 * One piece per straight stretch of a line. Walking metres are laid along the
 * line in proportion to the drawn length, so a piece knows how far from the
 * line's start each of its ends is.
 */
function pieces(network: Network, origin: { x: number; y: number }) {
  const { lines } = network;
  const total = lines.first[lines.first.length - 1];
  const buffer = new ArrayBuffer(Math.max(0, total - lines.a.length) * PIECE_BYTES);
  const f = new Float32Array(buffer);
  const u = new Uint32Array(buffer);
  const step = PIECE_BYTES / 4;
  let n = 0;
  for (let i = 0; i < lines.a.length; i++) {
    const from = lines.first[i];
    const to = lines.first[i + 1];
    let drawn = 0;
    for (let k = from + 1; k < to; k++)
      drawn += Math.hypot(lines.x[k] - lines.x[k - 1], lines.y[k] - lines.y[k - 1]);
    if (drawn === 0) continue;
    const walk = lines.metres[i] / drawn;
    let along = 0;
    for (let k = from + 1; k < to; k++) {
      const length = Math.hypot(lines.x[k] - lines.x[k - 1], lines.y[k] - lines.y[k - 1]);
      if (length === 0) continue;
      const at = n * step;
      f[at] = lines.x[k - 1] - origin.x;
      f[at + 1] = lines.y[k - 1] - origin.y;
      f[at + 2] = lines.x[k] - origin.x;
      f[at + 3] = lines.y[k] - origin.y;
      f[at + 4] = along * walk;
      along += length;
      f[at + 5] = along * walk;
      u[at + 6] = lines.a[i];
      u[at + 7] = lines.b[i];
      f[at + 8] = lines.metres[i];
      f[at + 9] = lines.kind[i];
      n++;
    }
  }
  return { buffer: buffer.slice(0, n * PIECE_BYTES), count: n };
}

function triangles(
  ground: Ground[],
  origin: { x: number; y: number },
): Record<GroundKind, Float32Array> {
  const out: Record<GroundKind, number[]> = { land: [], water: [], green: [] };
  for (const shape of ground) {
    const flat: number[] = [];
    const holes: number[] = [];
    shape.rings.forEach((ring, r) => {
      let end = ring.length;
      if (end > 4 && ring[0] === ring[end - 2] && ring[1] === ring[end - 1]) end -= 2;
      if (r > 0) holes.push(flat.length / 2);
      for (let i = 0; i < end; i += 2)
        flat.push(ring[i] - origin.x, ring[i + 1] - origin.y);
    });
    const index = earcut(flat, holes);
    for (const i of index) out[shape.kind].push(flat[2 * i], flat[2 * i + 1]);
  }
  return {
    land: new Float32Array(out.land),
    water: new Float32Array(out.water),
    green: new Float32Array(out.green),
  };
}

export function buildGeometry(network: Network, ground: Ground[]): Geometry {
  const bounds = boundsOf(network.joints.x, network.joints.y);
  for (const g of ground)
    for (const ring of g.rings)
      for (let i = 0; i < ring.length; i += 2) {
        bounds.x0 = Math.min(bounds.x0, ring[i]);
        bounds.x1 = Math.max(bounds.x1, ring[i]);
        bounds.y0 = Math.min(bounds.y0, ring[i + 1]);
        bounds.y1 = Math.max(bounds.y1, ring[i + 1]);
      }
  const origin = {
    x: Math.round((bounds.x0 + bounds.x1) / 2),
    y: Math.round((bounds.y0 + bounds.y1) / 2),
  };
  const made = pieces(network, origin);
  return {
    origin,
    bounds,
    joints: network.joints.x.length,
    pieces: made.buffer,
    count: made.count,
    ground: triangles(ground, origin),
  };
}
