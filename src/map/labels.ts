import type { Label } from "../core/types.ts";
import type { MapTheme } from "./theme.ts";
import { pxPerUnit, project, type Camera } from "./view.ts";
import { WORLD } from "../core/types.ts";

type Kind = Label["kind"];

/** Names on the map at once: few enough that none gets lost among the streets. */
const MOST_ON_PHONE = 12;
const MOST_ON_LAPTOP = 18;

/**
 * Each square of this many pixels, at the zoom in steps of a half, shows its most important
 * name and no other. The squares lie on the ground, so moving the map does not change which
 * names are chosen, only which of them are in view.
 */
const CELL_PHONE = 170;
const CELL_LAPTOP = 170;

/** The two buttons at the top right of the map: names keep out of their corner. */
const CONTROLS = { width: 64, height: 120 };

/** Room kept free round a name and between names, in pixels. */
const MARGIN = 5;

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
}

const overlaps = (a: Box, b: Box) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Names from the city file, none touching another or a mark, the important ones first. */
export class Labels {
  private items: Item[] = [];
  private measured = "";
  private chosen: { key: string; items: Item[] } = { key: "", items: [] };

  setLabels(labels: Label[]) {
    this.items = labels
      .map((label) => ({ label, name: plainName(label.text), width: 0 }))
      .sort(
        (a, b) =>
          a.label.rank - b.label.rank ||
          ORDER.indexOf(a.label.kind) - ORDER.indexOf(b.label.kind),
      );
    this.measured = "";
    this.chosen = { key: "", items: [] };
  }

  private font(theme: MapTheme, kind: Kind): string {
    const weight = kind === "district" ? 650 : 500;
    const style = kind === "water" ? "italic " : "";
    return `${style}${weight} ${theme.labels.sizes[kind]}px ${theme.labels.font}`;
  }

  private measure(ctx: CanvasRenderingContext2D, theme: MapTheme) {
    const key = `${theme.labels.font}/${JSON.stringify(theme.labels.sizes)}`;
    if (key === this.measured) return;
    this.measured = key;
    for (const item of this.items) {
      ctx.font = this.font(theme, item.label.kind);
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

  paint(
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    theme: MapTheme,
    avoid: readonly Box[] = [],
  ) {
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
    room.push([cam.width - CONTROLS.width, 0, cam.width, CONTROLS.height]);
    const most = cam.width < 600 ? MOST_ON_PHONE : MOST_ON_LAPTOP;
    let shown = 0;
    for (const item of this.winners(theme, cam)) {
      if (shown >= most) break;
      const { label } = item;
      const [px, py] = project(cam, label.x, label.y);
      const h = t.sizes[label.kind];
      const w = item.width;
      if (w > cam.width * 0.55) continue;
      if (px < w / 2 + 4 || py < h || px > cam.width - w / 2 - 4 || py > cam.height - h)
        continue;
      const box: Box = [
        px - w / 2 - MARGIN,
        py - h * 0.7 - MARGIN,
        px + w / 2 + MARGIN,
        py + h * 0.7 + MARGIN,
      ];
      if (room.some((o) => overlaps(box, o))) continue;
      room.push(box);
      shown++;
      ctx.font = this.font(theme, label.kind);
      ctx.lineWidth = t.haloPx;
      ctx.strokeStyle = t.halo;
      ctx.strokeText(item.name, px, py);
      ctx.fillStyle = t.color;
      ctx.fillText(item.name, px, py);
    }
  }
}
