import { WORLD, type State, type Toilet } from "../core/types.ts";
import { widthAt, type MapTheme } from "./theme.ts";
import { mercatorX, mercatorY, pxPerUnit, project, type Camera } from "./view.ts";

/** A tap this close to a mark's middle counts as a tap on it: a target of 44 px. */
export const HIT_RADIUS = 22;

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

/** Which toilets are drawn at which zoom, and which of them a tap on the screen means. */
export class Marks {
  private marks: Mark[] = [];
  private order: number[] = [];
  private shown: Mark[] = [];
  private key = "";
  private version = 0;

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

  setStates(states: readonly State[]) {
    this.marks.forEach((m, i) => (m.state = states[i] ?? "out"));
    this.order = this.marks
      .map((_, i) => i)
      .sort(
        (a, b) =>
          RANK[this.marks[a].state] - RANK[this.marks[b].state] ||
          Number(this.marks[a].small) - Number(this.marks[b].small) ||
          a - b,
      );
    this.version++;
  }

  /** Where a mark is, whatever the zoom: used to point at the toilet a card is about. */
  at(index: number): { x: number; y: number } | undefined {
    return this.marks[index];
  }

  /** Marks of this zoom, no two closer than the theme's gap, the open ones first. */
  private thin(theme: MapTheme, zoom: number) {
    const bucket = Math.round(zoom * 2) / 2;
    const key = `${bucket}/${this.version}/${theme.marks.appear.open}/${theme.marks.appear.unsure}/${theme.marks.appear.shut}/${theme.marks.appear.out}`;
    if (key === this.key) return;
    this.key = key;
    const gap = (widthAt(theme.marks.gap, bucket) * WORLD) / pxPerUnit(bucket);
    const cells = new Map<string, Mark[]>();
    this.shown = [];
    for (const i of this.order) {
      const m = this.marks[i];
      if (bucket < theme.marks.appear[m.state]) continue;
      const cx = Math.floor(m.x / gap);
      const cy = Math.floor(m.y / gap);
      let clear = true;
      for (let dx = -1; dx <= 1 && clear; dx++)
        for (let dy = -1; dy <= 1 && clear; dy++)
          for (const o of cells.get(`${cx + dx},${cy + dy}`) ?? [])
            if (Math.hypot(o.x - m.x, o.y - m.y) < gap) {
              clear = false;
              break;
            }
      if (!clear) continue;
      const k = `${cx},${cy}`;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(m);
      this.shown.push(m);
    }
  }

  /** The marks to draw, with their places on the picture. Fully faded ones are left out. */
  place(theme: MapTheme, cam: Camera): Placed[] {
    this.thin(theme, cam.zoom);
    const size = widthAt(theme.marks.size, cam.zoom);
    const out: Placed[] = [];
    for (const m of this.shown) {
      const alpha = Math.min(1, (cam.zoom - theme.marks.appear[m.state]) / FADE_ZOOMS);
      if (alpha <= 0) continue;
      const [px, py] = project(cam, m.x, m.y);
      if (px < -size || py < -size || px > cam.width + size || py > cam.height + size)
        continue;
      out.push({ ...m, px, py, size: size * (m.small ? 0.6 : 1), alpha });
    }
    return out;
  }

  /** The drawn mark nearest to a tap, if one is within reach. */
  hit(theme: MapTheme, cam: Camera, x: number, y: number): number | null {
    let best: number | null = null;
    let bestD = HIT_RADIUS;
    for (const p of this.place(theme, cam)) {
      if (p.alpha < 0.5) continue;
      const d = Math.hypot(p.px - x, p.py - y);
      if (d < bestD) {
        bestD = d;
        best = p.index;
      }
    }
    return best;
  }
}
