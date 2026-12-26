import type { Label } from "../core/types.ts";
import type { MapTheme } from "./theme.ts";
import { pxPerUnit, project, type Camera } from "./view.ts";
import { WORLD } from "../core/types.ts";

type Kind = Label["kind"];

/** Names on the map at once: few enough that none gets lost among the streets. */
const MOST_ON_PHONE = 6;
const MOST_ON_LAPTOP = 10;

/** The water and the places a visitor knows (`known.ts`) are named from this zoom to that one. */
const KNOWN_FROM = 7;
const KNOWN_UNTIL = 19;

/**
 * Each square of this many pixels, at the zoom in steps of a half, shows its most important
 * name and no other. The squares lie on the ground, so moving the map does not change which
 * names are chosen, only which of them are in view.
 */
const CELL_PHONE = 170;
const CELL_LAPTOP = 170;

/** Room kept free round a name and between names, in pixels. */
const MARGIN = 5;

/** A name is drawn whole or not at all: its halo stays this far from the edge of the map. */
const EDGE = 6;

/** Left, top, right, bottom in CSS pixels. */
export type Box = [number, number, number, number];

const ORDER: Kind[] = ["district", "water", "park", "quarter", "station"];

/** Names as people write them: "3e arrondissement", and a Latin name where the list gives two scripts. */
export function plainName(text: string): string {
  return text
    .replace(/^[^A-Za-z0-9\u00c0-\u024f]+\s+(?=[A-Za-z\u00c0-\u024f])/, "")
    .replace(/^(\d+(?:e|er|ème))\s+Arrondissement$/i, "$1 arrondissement");
}

interface Item {
  label: Label;
  name: string;
  width: number;
  known: boolean;
}

const isKnown = (label: Label) => "known" in label;

export const overlaps = (a: Box, b: Box) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Places beside a point where a name may stand, nearest first. */
const around = (w: number, h: number): (readonly [number, number])[] => {
  const up = h * 1.5 + 4;
  const side = w / 2 + 12;
  return [
    [0, 0],
    [0, -up],
    [0, up],
    [side, 0],
    [-side, 0],
    [side * 0.7, -up],
    [-side * 0.7, -up],
    [side * 0.7, up],
    [-side * 0.7, up],
    [0, -2 * up],
    [0, 2 * up],
  ];
};

/** Names from the city file, none touching another or a mark, the important ones first. */
export class Labels {
  private items: Item[] = [];
  private measured = "";
  private chosen: { key: string; items: Item[] } = { key: "", items: [] };

  setLabels(labels: Label[]) {
    this.items = labels
      .map((label) => ({
        label,
        name: isKnown(label) ? label.text : plainName(label.text),
        width: 0,
        known: isKnown(label),
      }))
      .sort(
        (a, b) =>
          a.label.rank - b.label.rank ||
          ORDER.indexOf(a.label.kind) - ORDER.indexOf(b.label.kind),
      );
    this.measured = "";
    this.chosen = { key: "", items: [] };
  }

  private font(theme: MapTheme, kind: Kind, known = false): string {
    const weight = kind === "district" || known ? 650 : 500;
    const style = kind === "water" ? "italic " : "";
    return `${style}${weight} ${theme.labels.sizes[kind]}px ${theme.labels.font}`;
  }

  private measure(ctx: CanvasRenderingContext2D, theme: MapTheme) {
    const key = `${theme.labels.font}/${JSON.stringify(theme.labels.sizes)}`;
    if (key === this.measured) return;
    this.measured = key;
    for (const item of this.items) {
      ctx.font = this.font(theme, item.label.kind, item.known);
      item.width = ctx.measureText(item.name).width;
    }
  }

  /** Forget measured widths, for when the font has arrived. */
  invalidate() {
    this.measured = "";
  }

  /** The names that win their square at this zoom, most important first. */
  private winners(theme: MapTheme, cam: Camera): Item[] {
    const t = theme.labels;
    const phone = cam.width < 600;
    const bucket = Math.round(cam.zoom * 2) / 2;
    const key = `${bucket}/${phone}/${this.items.length}`;
    if (key === this.chosen.key) return this.chosen.items;
    const cell = ((phone ? CELL_PHONE : CELL_LAPTOP) * WORLD) / pxPerUnit(bucket);
    const taken = new Set<string>();
    const items: Item[] = [];
    for (const item of this.items) {
      const { label } = item;
      if (item.known) {
        if (bucket >= KNOWN_FROM && bucket <= KNOWN_UNTIL) items.push(item);
        continue;
      }
      if (bucket < t.from[label.kind] + label.rank * t.rankStep) continue;
      if (label.kind === "district" && bucket > t.districtUntil) continue;
      const square = `${Math.floor(label.x / cell)},${Math.floor(label.y / cell)}`;
      if (taken.has(square)) continue;
      taken.add(square);
      items.push(item);
    }
    this.chosen = { key, items };
    return items;
  }

  /**
   * Draws the names that fit and returns the room each took. A name is drawn whole or not at all:
   * it keeps clear of every box in `avoid` (marks, the corner, the credit, the buttons, the sheet),
   * of the other names and of the edges of the map.
   */
  paint(
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    theme: MapTheme,
    avoid: readonly Box[] = [],
  ): Box[] {
    const t = theme.labels;
    this.measure(ctx, theme);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const room = avoid.map((b): Box => [
      b[0] - MARGIN,
      b[1] - MARGIN,
      b[2] + MARGIN,
      b[3] + MARGIN,
    ]);
    const drawn: Box[] = [];
    const written = new Set<string>();
    const most = cam.width < 600 ? MOST_ON_PHONE : MOST_ON_LAPTOP;
    for (const item of this.winners(theme, cam)) {
      if (drawn.length >= most) break;
      const { label } = item;
      if (written.has(item.name)) continue;
      const [x0, y0] = project(cam, label.x, label.y);
      const h = t.sizes[label.kind];
      const w = item.width;
      if (w > cam.width * 0.55) continue;
      if (item.known && (x0 < 0 || y0 < 0 || x0 > cam.width || y0 > cam.height)) continue;
      // A name people know may stand beside its place when the place itself is crowded.
      const nudges = item.known ? around(w, h) : [[0, 0] as const];
      let at: { px: number; py: number; box: Box } | undefined;
      for (const [dx, dy] of nudges) {
        const px = x0 + dx;
        const py = y0 + dy;
        const box: Box = [
          px - w / 2 - MARGIN,
          py - h * 0.7 - MARGIN,
          px + w / 2 + MARGIN,
          py + h * 0.7 + MARGIN,
        ];
        const whole =
          box[0] >= EDGE &&
          box[1] >= EDGE &&
          box[2] <= cam.width - EDGE &&
          box[3] <= cam.height - EDGE;
        if (whole && !room.some((o) => overlaps(box, o))) {
          at = { px, py, box };
          break;
        }
      }
      if (!at) continue;
      const { px, py, box } = at;
      room.push(box);
      drawn.push(box);
      written.add(item.name);
      ctx.font = this.font(theme, label.kind, item.known);
      ctx.lineWidth = t.haloPx;
      ctx.strokeStyle = t.halo;
      ctx.strokeText(item.name, px, py);
      ctx.fillStyle = t.color;
      ctx.fillText(item.name, px, py);
    }
    return drawn;
  }
}
