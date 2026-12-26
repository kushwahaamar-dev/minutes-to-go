import { scale, type Pose, type Size } from "./camera.ts";

/** The pose a fraction `k` of the way along a move, 0 at the start and 1 at the end. */
export type Route = (k: number) => Pose;

/** The path of van Wijk and Nuij: rises while it travels so that a long way never blurs past. */
const RHO = 1.42;

/** Zoom and slide together about one fixed ground point, so that nothing on it drifts. */
function straight(a: Pose, b: Pose): Route {
  const dz = b.z - a.z;
  if (Math.abs(dz) < 1e-4) {
    return (k) => ({
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
      z: a.z + dz * k,
    });
  }
  const r = 2 ** -dz;
  const px = (b.x - a.x * r) / (1 - r);
  const py = (b.y - a.y * r) / (1 - r);
  return (k) => {
    const z = a.z + dz * k;
    const f = 2 ** (a.z - z);
    return { x: px + (a.x - px) * f, y: py + (a.y - py) * f, z };
  };
}

function fly(a: Pose, b: Pose, size: Size, u1: number): Route {
  const w0 = size.width / scale(a.z);
  const w1 = size.width / scale(b.z);
  const r2 = RHO * RHO;
  const bee = (i: 0 | 1) =>
    (w1 * w1 - w0 * w0 + (i ? -1 : 1) * r2 * r2 * u1 * u1) /
    (2 * (i ? w1 : w0) * r2 * u1);
  const rise = (i: 0 | 1) => Math.log(Math.sqrt(bee(i) ** 2 + 1) - bee(i));
  const r0 = rise(0);
  const total = (rise(1) - r0) / RHO;
  return (k) => {
    const s = k * total;
    const w = (w0 * Math.cosh(r0)) / Math.cosh(RHO * s + r0);
    const u = (w0 / r2) * (Math.cosh(r0) * Math.tanh(RHO * s + r0) - Math.sinh(r0));
    const f = k >= 1 ? 1 : u / u1;
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      z: Math.log2(size.width / (TILE * w)),
    };
  };
}

const TILE = 512;

/** From `a` to `b`: straight when they are near, the rising path when the way is long. */
export function route(a: Pose, b: Pose, size: Size): Route {
  const u1 = Math.hypot(b.x - a.x, b.y - a.y);
  const lowest = scale(Math.min(a.z, b.z));
  const far = u1 * lowest > Math.min(size.width, size.height);
  if (!far) return straight(a, b);
  const path = fly(a, b, size, u1);
  return (k) => (k <= 0 ? a : k >= 1 ? b : path(k));
}

export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
