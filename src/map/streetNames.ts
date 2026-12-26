import { LINE_KINDS, WORLD, type Network } from "../core/types.ts";
import { blocksIn, cell, CELL, type Blocks } from "./blocks.ts";
import type { Box } from "./labels.ts";
import { boxOf, touches, touchesBox, type Turned } from "./shapes.ts";
import { widthAt, type MapTheme } from "./theme.ts";
import { pxPerUnit, unproject, type Camera } from "./view.ts";

/** Room kept round a name and between names, in pixels. */
const MARGIN = 3;

/** A name is drawn whole or not at all: it stays this far from the edge of the map. */
const EDGE = 6;

/** The street under a name may bend this far from the straight line the name stands on, in pixels. */
const BEND = 2.5;

/** Milliseconds of work in one slice of the build. */
const SLICE_MS = 6;

const later: (run: () => void) => void =
  typeof requestIdleCallback === "function"
    ? (run) => requestIdleCallback(run, { timeout: 400 })
    : (run) => void setTimeout(run, 16);

/** Where a name stands, and the street it names. */
export interface Placed extends Turned {
  text: string;
}

/**
 * The names of the streets, set along them where a block is long enough to carry its name: upright
 * (never upside down), in one quiet size, once for each street in a stretch of the map, and never
 * over a toilet, the corner, the way, another name or the buttons.
 */
export class StreetNames {
  private blocks: Blocks | null = null;
  private names: readonly string[] = [];
  private widths = new Float32Array(0);
  private measured = "";
  private job = 0;
  private seen = new Uint32Array(0);
  private epoch = 0;
  private px = new Float64Array(64);
  private py = new Float64Array(64);
  private cum = new Float64Array(64);

  /** Works out the blocks of the city in slices between frames, then calls `done`. */
  setCity(network: Network, names: readonly string[], done: () => void) {
    this.clear();
    this.names = names;
    this.widths = new Float32Array(names.length).fill(-1);
    const job = ++this.job;
    const steps = blocksIn(network);
    const work = () => {
      if (job !== this.job) return;
      const until = performance.now() + SLICE_MS;
      do {
        const next = steps.next();
        if (next.done) {
          this.blocks = next.value;
          this.seen = new Uint32Array(next.value.count);
          done();
          return;
        }
      } while (performance.now() < until);
      later(work);
    };
    later(work);
  }

  clear() {
    this.job++;
    this.blocks = null;
  }

  /** Forget measured widths, for when the font has arrived. */
  invalidate() {
    this.measured = "";
  }

  private measure(theme: MapTheme) {
    const key = `${theme.labels.font}/${theme.labels.streets.size}`;
    if (key === this.measured) return;
    this.measured = key;
    this.widths.fill(-1);
  }

  private width(ctx: CanvasRenderingContext2D, name: number): number {
    let w = this.widths[name]!;
    if (w < 0) {
      w = ctx.measureText(this.names[name]!).width;
      this.widths[name] = w;
    }
    return w;
  }

  private grow(n: number) {
    if (this.px.length >= n) return;
    const size = Math.max(n, this.px.length * 2);
    this.px = new Float64Array(size);
    this.py = new Float64Array(size);
    this.cum = new Float64Array(size);
  }

  /** The blocks that may be in view, most important first. */
  private inView(cam: Camera): number[] {
    const b = this.blocks!;
    const [x0, y0] = unproject(cam, 0, 0);
    const [x1, y1] = unproject(cam, cam.width, cam.height);
    this.epoch++;
    const found: number[] = [];
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++)
      for (let cy = Math.floor(y0 / CELL); cy <= Math.floor(y1 / CELL); cy++)
        for (const id of b.cells.get(cell(cx, cy)) ?? []) {
          if (this.seen[id] === this.epoch) continue;
          this.seen[id] = this.epoch;
          found.push(id);
        }
    return found.sort((p, q) => b.rank[p]! - b.rank[q]!);
  }

  /**
   * Draws the names that fit and returns where they stand. `taken` is everything a name keeps clear
   * of (toilets, the corner, the way, other names, the credit and the buttons), as boxes.
   */
  paint(
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    theme: MapTheme,
    taken: readonly Box[],
  ): Placed[] {
    const t = theme.labels.streets;
    const b = this.blocks;
    if (!b || cam.zoom < t.from) return [];
    ctx.font = `500 ${t.size}px ${theme.labels.font}`;
    this.measure(theme);
    const scale = pxPerUnit(cam.zoom);
    const s = scale / WORLD;
    const phone = cam.width < 600;
    const most = phone ? t.most[0] : t.most[1];
    // A square of the ground, in world units, which does not change within half a zoom step.
    const square =
      (t.spacingPx * (phone ? 1 : 1.25) * WORLD) /
      pxPerUnit(Math.round(cam.zoom * 2) / 2);
    const placed: Placed[] = [];
    const claimed = new Set<string>();
    for (const id of this.inView(cam)) {
      if (placed.length >= most) break;
      const name = b.name[id]!;
      const text = this.names[name]!;
      const w = this.width(ctx, name);
      if (b.length[id]! * s < w + 2 * t.end) continue;
      const lo = b.first[id]!;
      const n = b.first[id + 1]! - lo;
      this.grow(n);
      let total = 0;
      for (let k = 0; k < n; k++) {
        this.px[k] = (b.x[lo + k]! / WORLD - cam.cx) * scale + cam.width / 2;
        this.py[k] = (b.y[lo + k]! / WORLD - cam.cy) * scale + cam.height / 2;
        if (k > 0)
          total += Math.hypot(
            this.px[k]! - this.px[k - 1]!,
            this.py[k]! - this.py[k - 1]!,
          );
        this.cum[k] = total;
      }
      // one name for each street in each square of the ground, so that moving the map does not change which
      const key = `${name}/${Math.floor(b.x[lo + (n >> 1)]! / square)}/${Math.floor(b.y[lo + (n >> 1)]! / square)}`;
      if (claimed.has(key)) continue;
      const streetPx = Math.max(
        theme.lit.floorPx,
        widthAt(theme.widths[LINE_KINDS[b.kind[id]!]!], cam.zoom) * theme.lit.scale,
      );
      const height = t.size + 2;
      const slot = Math.max(height + 2, streetPx + 2);
      search: for (const spot of this.spots(w, total, n, t.end, cam, EDGE + height / 2)) {
        for (const side of t.cut ? [0] : [1, -1]) {
          const lift = side * (streetPx / 2 + t.gap + t.size / 2);
          const turned: Turned = {
            x: spot.x - Math.sin(spot.angle) * lift,
            y: spot.y + Math.cos(spot.angle) * lift,
            angle: spot.angle,
            along: w / 2 + MARGIN,
            across: (t.cut ? slot / 2 : height / 2) + MARGIN,
          };
          if (!this.room(turned, cam, taken, placed)) continue;
          claimed.add(key);
          placed.push({ ...turned, text });
          this.draw(ctx, theme, turned, text, t.cut, slot, w);
          break search;
        }
      }
    }
    return placed;
  }

  /**
   * Places along the block for a name of width `w`, as its middle and angle, the best first: the middle of
   * the block when it is in view, else the nearest place in view. Only stretches that are straight enough.
   */
  private *spots(
    w: number,
    total: number,
    n: number,
    end: number,
    cam: Camera,
    inset: number,
  ): Generator<{ x: number; y: number; angle: number }> {
    const lowest = end + w / 2;
    const highest = total - end - w / 2;
    for (const [lo, hi] of this.inside(n, cam, inset)) {
      const u0 = Math.max(lowest, lo + w / 2);
      const u1 = Math.min(highest, hi - w / 2);
      if (u1 < u0) continue;
      const wanted = Math.min(u1, Math.max(u0, total / 2));
      for (const c of [wanted, u0 + (u1 - u0) * 0.25, u0 + (u1 - u0) * 0.75]) {
        const [ax, ay] = this.at(c - w / 2, n);
        const [bx, by] = this.at(c + w / 2, n);
        const chord = Math.hypot(bx - ax, by - ay);
        if (chord < w * 0.97) continue;
        let straight = true;
        for (let k = 0; k < n && straight; k++) {
          if (this.cum[k]! <= c - w / 2 || this.cum[k]! >= c + w / 2) continue;
          const off =
            Math.abs((bx - ax) * (this.py[k]! - ay) - (by - ay) * (this.px[k]! - ax)) /
            chord;
          if (off > BEND) straight = false;
        }
        if (!straight) continue;
        // Upright: never upside down, and a street that runs straight up and down reads upwards.
        let angle = Math.atan2(by - ay, bx - ax);
        angle = ((((angle + Math.PI / 2) % Math.PI) + Math.PI) % Math.PI) - Math.PI / 2;
        yield { x: (ax + bx) / 2, y: (ay + by) / 2, angle };
      }
    }
  }

  /** The stretches of the block, as distances along it, that lie in the map and `inset` pixels from its edge. */
  private inside(n: number, cam: Camera, inset: number): [number, number][] {
    const out: [number, number][] = [];
    const x0 = inset;
    const y0 = inset;
    const x1 = cam.width - inset;
    const y1 = cam.height - inset;
    for (let k = 1; k < n; k++) {
      const dx = this.px[k]! - this.px[k - 1]!;
      const dy = this.py[k]! - this.py[k - 1]!;
      let t0 = 0;
      let t1 = 1;
      for (const [p, q] of [
        [-dx, this.px[k - 1]! - x0],
        [dx, x1 - this.px[k - 1]!],
        [-dy, this.py[k - 1]! - y0],
        [dy, y1 - this.py[k - 1]!],
      ] as const) {
        if (p === 0) {
          if (q < 0) t1 = -1;
        } else if (p < 0) t0 = Math.max(t0, q / p);
        else t1 = Math.min(t1, q / p);
      }
      if (t0 >= t1) continue;
      const span = this.cum[k]! - this.cum[k - 1]!;
      const from = this.cum[k - 1]! + t0 * span;
      const to = this.cum[k - 1]! + t1 * span;
      const last = out[out.length - 1];
      if (last && from - last[1] < 0.5) last[1] = to;
      else out.push([from, to]);
    }
    return out;
  }

  /** The point `arc` pixels along the block as it stands on the screen. */
  private at(arc: number, n: number): [number, number] {
    let k = 1;
    while (k < n - 1 && this.cum[k]! < arc) k++;
    const span = this.cum[k]! - this.cum[k - 1]!;
    const u = span > 0 ? (arc - this.cum[k - 1]!) / span : 0;
    return [
      this.px[k - 1]! + (this.px[k]! - this.px[k - 1]!) * u,
      this.py[k - 1]! + (this.py[k]! - this.py[k - 1]!) * u,
    ];
  }

  private room(
    turned: Turned,
    cam: Camera,
    taken: readonly Box[],
    placed: readonly Placed[],
  ): boolean {
    const [x0, y0, x1, y1] = boxOf(turned);
    if (x0 < EDGE || y0 < EDGE || x1 > cam.width - EDGE || y1 > cam.height - EDGE)
      return false;
    for (const box of taken) if (touchesBox(turned, box)) return false;
    for (const other of placed) if (touches(turned, other)) return false;
    return true;
  }

  private draw(
    ctx: CanvasRenderingContext2D,
    theme: MapTheme,
    at: Turned,
    text: string,
    cut: boolean,
    slot: number,
    w: number,
  ) {
    const t = theme.labels;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(at.angle);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (cut) {
      // the street stops where its name stands
      ctx.fillStyle = t.halo;
      ctx.fillRect(-w / 2 - 4, -slot / 2, w + 8, slot);
    } else {
      ctx.lineJoin = "round";
      ctx.lineWidth = t.haloPx;
      ctx.strokeStyle = t.halo;
      ctx.strokeText(text, 0, 0);
    }
    ctx.fillStyle = t.color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
}
