import type { Box } from "./labels.ts";

/** A rectangle turned by `angle` (radians) about its middle: `along` is half its length, `across` half its height. */
export interface Turned {
  x: number;
  y: number;
  angle: number;
  along: number;
  across: number;
}

/** The smallest upright box that holds it. */
export function boxOf(t: Turned): Box {
  const c = Math.abs(Math.cos(t.angle));
  const s = Math.abs(Math.sin(t.angle));
  const hx = t.along * c + t.across * s;
  const hy = t.along * s + t.across * c;
  return [t.x - hx, t.y - hy, t.x + hx, t.y + hy];
}

/** True when a turned rectangle and an upright box share any area (separating axis test). */
export function touchesBox(t: Turned, box: Box): boolean {
  const [x0, y0, x1, y1] = boxOf(t);
  if (x0 >= box[2] || x1 <= box[0] || y0 >= box[3] || y1 <= box[1]) return false;
  const c = Math.cos(t.angle);
  const s = Math.sin(t.angle);
  // the box's middle and half sides, seen from the turned rectangle
  const mx = (box[0] + box[2]) / 2 - t.x;
  const my = (box[1] + box[3]) / 2 - t.y;
  const hx = (box[2] - box[0]) / 2;
  const hy = (box[3] - box[1]) / 2;
  const along = mx * c + my * s;
  const across = -mx * s + my * c;
  const reachAlong = hx * Math.abs(c) + hy * Math.abs(s);
  const reachAcross = hx * Math.abs(s) + hy * Math.abs(c);
  return (
    Math.abs(along) < t.along + reachAlong && Math.abs(across) < t.across + reachAcross
  );
}

/** True when two turned rectangles share any area. */
export function touches(a: Turned, b: Turned): boolean {
  for (const [p, q] of [
    [a, b],
    [b, a],
  ] as const) {
    const c = Math.cos(p.angle);
    const s = Math.sin(p.angle);
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const along = dx * c + dy * s;
    const across = -dx * s + dy * c;
    const turn = q.angle - p.angle;
    const ct = Math.abs(Math.cos(turn));
    const st = Math.abs(Math.sin(turn));
    const reachAlong = q.along * ct + q.across * st;
    const reachAcross = q.along * st + q.across * ct;
    if (
      Math.abs(along) >= p.along + reachAlong ||
      Math.abs(across) >= p.across + reachAcross
    )
      return false;
  }
  return true;
}
