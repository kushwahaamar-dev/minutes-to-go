import type { Label } from "../core/types.ts";
import type { MapTheme } from "./theme.ts";
import { project, type Camera } from "./view.ts";

type Kind = Label["kind"];

const ORDER: Kind[] = ["district", "water", "park", "quarter", "station"];

interface Item {
  label: Label;
  x: number;
  y: number;
  width: number;
}

/** Names from the city file, placed so that none overlaps another, the important ones first. */
export class Labels {
  private items: Item[] = [];
  private measured = "";

  setLabels(labels: Label[]) {
    this.items = labels
      .map((label) => ({ label, x: label.x, y: label.y, width: 0 }))
      .sort(
        (a, b) =>
          a.label.rank - b.label.rank ||
          ORDER.indexOf(a.label.kind) - ORDER.indexOf(b.label.kind),
      );
    this.measured = "";
  }

  private font(theme: MapTheme, kind: Kind): string {
    const weight = kind === "district" ? 600 : 500;
    const style = kind === "water" ? "italic " : "";
    return `${style}${weight} ${theme.labels.sizes[kind]}px ${theme.labels.font}`;
  }

  private text(kind: Kind, text: string): string {
    return kind === "district" || kind === "quarter" ? text.toLocaleUpperCase() : text;
  }

  private spacing(kind: Kind): string {
    return kind === "district" ? "0.14em" : kind === "quarter" ? "0.08em" : "0.01em";
  }

  private measure(ctx: CanvasRenderingContext2D, theme: MapTheme) {
    const key = `${theme.labels.font}/${JSON.stringify(theme.labels.sizes)}`;
    if (key === this.measured) return;
    this.measured = key;
    for (const item of this.items) {
      ctx.font = this.font(theme, item.label.kind);
      ctx.letterSpacing = this.spacing(item.label.kind);
      item.width = ctx.measureText(this.text(item.label.kind, item.label.text)).width;
    }
  }

  /** Forget measured widths, for when the font has arrived. */
  invalidate() {
    this.measured = "";
  }

  paint(ctx: CanvasRenderingContext2D, cam: Camera, theme: MapTheme) {
    const t = theme.labels;
    this.measure(ctx, theme);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const placed: [number, number, number, number][] = [];
    for (const item of this.items) {
      const { label } = item;
      const from = t.from[label.kind] + label.rank * t.rankStep;
      if (cam.zoom < from) continue;
      if (label.kind === "district" && cam.zoom > t.districtUntil) continue;
      const [px, py] = project(cam, label.x, label.y);
      const h = t.sizes[label.kind];
      const w = item.width + 8;
      if (px < -w || py < -h || px > cam.width + w || py > cam.height + h) continue;
      const box: [number, number, number, number] = [
        px - w / 2,
        py - h * 0.8,
        px + w / 2,
        py + h * 0.8,
      ];
      if (
        placed.some(
          (o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1],
        )
      )
        continue;
      placed.push(box);
      ctx.font = this.font(theme, label.kind);
      ctx.letterSpacing = this.spacing(label.kind);
      const text = this.text(label.kind, label.text);
      ctx.lineWidth = t.haloPx;
      ctx.strokeStyle = t.halo;
      ctx.strokeText(text, px, py);
      ctx.fillStyle =
        label.kind === "water" ? t.water : label.kind === "park" ? t.green : t.color;
      ctx.fillText(text, px, py);
    }
    ctx.letterSpacing = "0px";
  }
}
