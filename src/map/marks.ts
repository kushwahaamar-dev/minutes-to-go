import { WORLD, type State, type Toilet } from "../core/types.ts";
import { widthAt, type MapTheme } from "./theme.ts";
import {
  mercatorX,
  mercatorY,
  metresPerPx,
  pxPerUnit,
  project,
  type Camera,
} from "./view.ts";

/** A tap this close to a mark's middle counts as a tap on it: a target of 44 px. */
export const HIT_RADIUS = 16;

const RANK: Record<State, number> = { open: 0, unsure: 1, shut: 2, out: 3 };

export interface Mark {
  index: number;
  x: number;
  y: number;
  state: State;
  small: boolean;
}

export interface Placed extends Mark {
  /** CSS pixels on the picture. */
  px: number;
  py: number;
  size: number;
  alpha: number;
}

const FADE_ZOOMS = 0.6;

/** Cells are numbered, not named, so that thinning builds no string for each toilet on every change of hour. */
const cellKey = (cx: number, cy: number) => cx * 33554432 + cy;

/** Which toilets are drawn at which zoom, and which of them a tap on the screen means. */
export class Marks {
  private marks: Mark[] = [];
  private order: number[] = [];
  private shown: Mark[] = [];
  private key = "";
  private version = 0;
  private open = 0;
  /** Marks a name was drawn over at the last paint: they are not shown, and a tap there does not mean them. */
  hidden: ReadonlySet<number> = new Set();

  hide(indexes: number[]) {
    this.hidden = new Set(indexes);
  }

  setToilets(toilets: Toilet[]) {
    this.marks = toilets.map((t, index) => ({
      index,
      x: mercatorX(t.lon) * WORLD,
      y: mercatorY(t.lat) * WORLD,
      state: "out",
      small: t.urinalOnly,
    }));
    // The order belongs to the toilets that were here before; the states of these come next.
    this.order = [];
    this.version++;
  }

  /** Takes the state of every toilet. Nothing is worked out again when none has changed. */
  setStates(states: readonly State[]) {
    let changed = this.order.length === 0;
    this.marks.forEach((m, i) => {
      const next = states[i] ?? "out";
      if (next !== m.state) {
        m.state = next;
        changed = true;
      }
    });
    if (!changed) return;
    // Most useful first: by state, whole toilets before urinals, then as listed.
    const groups: number[][] = Array.from({ length: 8 }, () => []);
    this.open = 0;
    this.marks.forEach((m, i) => {
      groups[RANK[m.state] * 2 + Number(m.small)]!.push(i);
      if (m.state === "open" && !m.small) this.open++;
    });
    this.order = groups.flat();
    this.version++;
  }

  /** Where a mark is, whatever the zoom: used to point at the toilet a card is about. */
  at(index: number): { x: number; y: number } | undefined {
    return this.marks[index];
  }

  /** How much larger the windows are drawn when few are listed as open, so that each can be counted. */
  private boost(theme: MapTheme): number {
    for (const [count, factor] of theme.marks.few) if (this.open <= count) return factor;
    return 1;
  }

  /** Marks of this zoom, no two closer than the theme's gap, the open ones first. */
  private thin(theme: MapTheme, zoom: number) {
    const bucket = Math.round(zoom * 2) / 2;
    const { appear } = theme.marks;
    const key = `${bucket}/${this.version}/${this.open}/${appear.open}/${appear.unsure}/${appear.shut}/${appear.out}`;
    if (key === this.key) return;
    this.key = key;
    const size = widthAt(theme.marks.size, bucket) * this.boost(theme);
    const ratio = widthAt(theme.marks.gap, bucket);
    // A few windows need only room not to touch.
    const apart = this.open <= theme.marks.few[0]![0] ? Math.min(ratio, 1.4) : ratio;
    const gap = (size * apart * WORLD) / pxPerUnit(bucket);
    const cells = new Map<number, Mark[]>();
    this.shown = [];
    for (const i of this.order) {
      const m = this.marks[i];
      if (bucket < theme.marks.appear[m.state]) continue;
      const cx = Math.floor(m.x / gap);
      const cy = Math.floor(m.y / gap);
      let clear = true;
      for (let dx = -1; dx <= 1 && clear; dx++)
        for (let dy = -1; dy <= 1 && clear; dy++)
          for (const o of cells.get(cellKey(cx + dx, cy + dy)) ?? [])
            if (Math.hypot(o.x - m.x, o.y - m.y) < gap) {
              clear = false;
              break;
            }
      if (!clear) continue;
      const k = cellKey(cx, cy);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(m);
      this.shown.push(m);
    }
  }

  /** The marks to draw, with their places on the picture. Fully faded ones are left out. */
  place(theme: MapTheme, cam: Camera): Placed[] {
    this.thin(theme, cam.zoom);
    const size = widthAt(theme.marks.size, cam.zoom) * this.boost(theme);
    const out: Placed[] = [];
    for (const m of this.shown) {
      const alpha = Math.min(1, (cam.zoom - theme.marks.appear[m.state]) / FADE_ZOOMS);
      if (alpha <= 0) continue;
      const [px, py] = project(cam, m.x, m.y);
      if (px < -size || py < -size || px > cam.width + size || py > cam.height + size)
        continue;
      out.push({
        ...m,
        px,
        py,
        size: size * theme.marks.scale[m.state] * (m.small ? 0.6 : 1),
        alpha,
      });
    }
    return out;
  }

  /** True when a toilet listed as open stands in view, or near enough outside it to light a street in view. */
  openReaches(cam: Camera, metres: number): boolean {
    const pad = metres / metresPerPx(cam);
    return this.marks.some((m) => {
      if (m.state !== "open" || m.small) return false;
      const [px, py] = project(cam, m.x, m.y);
      return px > -pad && px < cam.width + pad && py > -pad && py < cam.height + pad;
    });
  }

  /** True when so few are listed as open that each one is drawn and each one counts. */
  fewOpen(theme: MapTheme): boolean {
    return this.open <= theme.marks.few[theme.marks.few.length - 1]![0];
  }

  /** Toilets listed as open, urinals left out, as they are at the last states given. */
  openOnes(): Mark[] {
    return this.marks.filter((m) => m.state === "open" && !m.small);
  }

  /** The toilet listed as open nearest to a point, in world units. */
  nearestOpen(x: number, y: number): Mark | undefined {
    let best: Mark | undefined;
    let bestD = Infinity;
    for (const m of this.openOnes()) {
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  /** The drawn mark nearest to a tap, if one is within reach. */
  hit(theme: MapTheme, cam: Camera, x: number, y: number): number | null {
    let best: number | null = null;
    let bestD = HIT_RADIUS;
    for (const p of this.place(theme, cam)) {
      if (p.alpha < 0.5 || this.hidden.has(p.index)) continue;
      const d = Math.hypot(p.px - x, p.py - y);
      if (d < bestD) {
        bestD = d;
        best = p.index;
      }
    }
    return best;
  }
}
