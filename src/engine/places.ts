import type { Network } from "../core/types.ts";

/** Which toilets sit at each joint, and which joint is nearest to a point. */
export class Places {
  private readonly net: Network;
  /** Toilets at joint j: byJoint[start[j]] to byJoint[start[j + 1] - 1]. */
  private readonly start: Uint32Array;
  private readonly byJoint: Int32Array;
  private grid: {
    size: number;
    minX: number;
    minY: number;
    w: number;
    h: number;
    start: Int32Array;
    items: Int32Array;
  } | null = null;

  constructor(net: Network) {
    this.net = net;
    const n = net.joints.x.length;
    const start = new Uint32Array(n + 1);
    for (const j of net.joint) if (j >= 0) start[j + 1]!++;
    for (let j = 0; j < n; j++) start[j + 1]! += start[j]!;
    const fill = start.slice(0, n);
    const byJoint = new Int32Array(start[n]!);
    net.joint.forEach((j, t) => {
      if (j >= 0) byJoint[fill[j]!++] = t;
    });
    this.start = start;
    this.byJoint = byJoint;
  }

  at(joint: number): Int32Array {
    return this.byJoint.subarray(this.start[joint]!, this.start[joint + 1]!);
  }

  /** The joint nearest to a point, or -1 in a city with no streets. `allowed` leaves out the joints that are 0. */
  nearest(x: number, y: number, allowed?: Uint8Array): number {
    const g = (this.grid ??= this.index());
    if (!g) return -1;
    const { x: jx, y: jy } = this.net.joints;
    // A point outside the city is treated as standing on the nearest edge of its box.
    const cx = Math.min(g.w - 1, Math.max(0, Math.floor((x - g.minX) / g.size)));
    const cy = Math.min(g.h - 1, Math.max(0, Math.floor((y - g.minY) / g.size)));
    x = Math.min(g.minX + g.w * g.size, Math.max(g.minX, x));
    y = Math.min(g.minY + g.h * g.size, Math.max(g.minY, y));
    let best = -1;
    let bestD = Infinity;
    const far = Math.max(g.w, g.h);
    for (let ring = 0; ring <= far; ring++) {
      // Everything in this ring is at least (ring - 1) cells away.
      if (best >= 0 && ((ring - 1) * g.size) ** 2 > bestD) break;
      for (let gy = cy - ring; gy <= cy + ring; gy++) {
        const edge = gy === cy - ring || gy === cy + ring;
        for (
          let gx = cx - ring;
          gx <= cx + ring;
          gx += edge || ring === 0 ? 1 : 2 * ring
        ) {
          if (gx < 0 || gy < 0 || gx >= g.w || gy >= g.h) continue;
          const c = gy * g.w + gx;
          for (let k = g.start[c]!; k < g.start[c + 1]!; k++) {
            const j = g.items[k]!;
            if (allowed && !allowed[j]) continue;
            const d = (jx[j]! - x) ** 2 + (jy[j]! - y) ** 2;
            if (d < bestD) {
              bestD = d;
              best = j;
            }
          }
        }
      }
    }
    return best;
  }

  /** The joints within `radius` map units of a point, nearest first. */
  within(x: number, y: number, radius: number): number[] {
    const g = (this.grid ??= this.index());
    if (!g) return [];
    const { x: jx, y: jy } = this.net.joints;
    const found: [number, number][] = [];
    const from = (v: number, min: number, cells: number) =>
      Math.min(cells - 1, Math.max(0, Math.floor((v - min) / g.size)));
    for (
      let gy = from(y - radius, g.minY, g.h);
      gy <= from(y + radius, g.minY, g.h);
      gy++
    ) {
      for (
        let gx = from(x - radius, g.minX, g.w);
        gx <= from(x + radius, g.minX, g.w);
        gx++
      ) {
        const c = gy * g.w + gx;
        for (let k = g.start[c]!; k < g.start[c + 1]!; k++) {
          const j = g.items[k]!;
          const d = Math.hypot(jx[j]! - x, jy[j]! - y);
          if (d <= radius) found.push([d, j]);
        }
      }
    }
    return found.sort((p, q) => p[0] - q[0]).map(([, j]) => j);
  }

  private index() {
    const { x, y } = this.net.joints;
    const n = x.length;
    if (n === 0) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      minX = Math.min(minX, x[i]!);
      maxX = Math.max(maxX, x[i]!);
      minY = Math.min(minY, y[i]!);
      maxY = Math.max(maxY, y[i]!);
    }
    // About four joints a cell, but never a cell smaller than a few metres.
    const size = Math.max(
      200,
      Math.sqrt(((maxX - minX + 1) * (maxY - minY + 1) * 4) / n),
    );
    const w = Math.floor((maxX - minX) / size) + 1;
    const h = Math.floor((maxY - minY) / size) + 1;
    const cell = (i: number) =>
      Math.floor((y[i]! - minY) / size) * w + Math.floor((x[i]! - minX) / size);
    const start = new Int32Array(w * h + 1);
    for (let i = 0; i < n; i++) start[cell(i) + 1]!++;
    for (let c = 0; c < w * h; c++) start[c + 1]! += start[c]!;
    const fill = start.slice(0, w * h);
    const items = new Int32Array(n);
    for (let i = 0; i < n; i++) items[fill[cell(i)]!++] = i;
    return { size, minX, minY, w, h, start, items };
  }
}
