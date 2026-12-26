/** The arithmetic of the camera. Pure, so that it can be tested without a page. */

/** Where the middle of the canvas is, in 0..1 web mercator, and the zoom. */
export interface Pose {
  x: number;
  y: number;
  z: number;
}

export interface Size {
  width: number;
  height: number;
}

/** A point in CSS pixels on the canvas, or a position on the ground in 0..1 mercator. */
export type Point = readonly [number, number];

export interface Limits {
  minZoom: number;
  maxZoom: number;
  /** The city, in 0..1 mercator. */
  bounds: { x0: number; y0: number; x1: number; y1: number } | null;
  /** Pixels from the middle of the canvas to the middle of the part nothing covers. */
  lift: Point;
}

const TILE = 512;
export const scale = (z: number) => TILE * 2 ** z;

export const groundAt = (p: Pose, size: Size, [px, py]: Point): Point => {
  const s = scale(p.z);
  return [p.x + (px - size.width / 2) / s, p.y + (py - size.height / 2) / s];
};

/** The pose at zoom `z` that has `ground` under the screen point `at`. */
export function pin(size: Size, ground: Point, at: Point, z: number): Pose {
  const s = scale(z);
  return {
    x: ground[0] - (at[0] - size.width / 2) / s,
    y: ground[1] - (at[1] - size.height / 2) / s,
    z,
  };
}

export const zoomAround = (p: Pose, size: Size, at: Point, z: number): Pose =>
  pin(size, groundAt(p, size, at), at, z);

const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * The pose after fingers that were at `from` are at `to`: one finger moves the map, two move
 * and scale it, so that the ground under their middle stays under their middle and the
 * distance between them stretches the ground by the same factor.
 */
export function follow(
  p: Pose,
  size: Size,
  from: readonly Point[],
  to: readonly Point[],
  zoomRange: readonly [number, number] = [-Infinity, Infinity],
): Pose {
  if (from.length < 2 || to.length < 2) {
    return pin(size, groundAt(p, size, from[0]!), to[0]!, p.z);
  }
  const before = gap(from[0]!, from[1]!);
  const now = gap(to[0]!, to[1]!);
  const dz = before > 1e-6 && now > 1e-6 ? Math.log2(now / before) : 0;
  const z = Math.min(zoomRange[1], Math.max(zoomRange[0], p.z + dz));
  return pin(size, groundAt(p, size, mid(from[0]!, from[1]!)), mid(to[0]!, to[1]!), z);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The ground under the middle of the uncovered part. */
function seen(p: Pose, lim: Limits): Point {
  const s = scale(p.z);
  return [p.x + lim.lift[0] / s, p.y + lim.lift[1] / s];
}

/** The ground position nearest to `g` inside the city, `room` ground units outside of it at most. */
function inside(g: Point, lim: Limits, room: number): Point {
  const b = lim.bounds;
  if (!b) return g;
  return [clamp(g[0], b.x0 - room, b.x1 + room), clamp(g[1], b.y0 - room, b.y1 + room)];
}

/**
 * The nearest pose inside the limits. `slack` lets it stay that far outside: pixels for the
 * middle of the view, zoom steps for the zoom.
 */
export function clampPose(p: Pose, lim: Limits, slack: Point = [0, 0]): Pose {
  const z = clamp(p.z, lim.minZoom - slack[1], lim.maxZoom + slack[1]);
  const s = scale(z);
  const [mx, my] = inside(seen(p, lim), lim, slack[0] / s);
  return { x: mx - lim.lift[0] / s, y: my - lim.lift[1] / s, z };
}

/** An overshoot of `d` shows as less than `give`, and the further out the less it grows. */
const soft = (d: number, give: number) => (d * give) / (give + Math.abs(d));

export const GIVE_PX = 120;
export const GIVE_ZOOM = 0.5;

/** What is drawn: inside the limits the pose itself, outside it a little past them. */
export function shown(p: Pose, lim: Limits): Pose {
  const zc = clamp(p.z, lim.minZoom, lim.maxZoom);
  const z = zc + soft(p.z - zc, GIVE_ZOOM);
  const g = seen(p, lim);
  const c = inside(g, lim, 0);
  const was = scale(p.z);
  const s = scale(z);
  const mx = c[0] + soft((g[0] - c[0]) * was, GIVE_PX) / s;
  const my = c[1] + soft((g[1] - c[1]) * was, GIVE_PX) / s;
  return { x: mx - lim.lift[0] / s, y: my - lim.lift[1] / s, z };
}

/** A fraction `k` of the way from `p` back inside the limits. */
export function relax(p: Pose, lim: Limits, k: number): Pose {
  const h = clampPose(p, lim);
  return { x: p.x + (h.x - p.x) * k, y: p.y + (h.y - p.y) * k, z: p.z + (h.z - p.z) * k };
}
