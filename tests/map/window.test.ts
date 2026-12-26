import { expect, test } from "vitest";
import { around, viewFor } from "../../src/map/framing.ts";
import { widthAt } from "../../src/map/theme.ts";
import { day } from "../../src/map/themes.ts";
import { blockAt, windowAt, type Rect } from "../../src/map/window.ts";

const RATIOS = [1, 1.25, 1.5, 2, 2.625, 3];

const onCardPixel = (v: number, ratio: number) =>
  Math.abs(v * ratio - Math.round(v * ratio)) < 1e-6;

const onGrid = (r: Rect, ratio: number) =>
  [r.x, r.y, r.w, r.h].every((v) => onCardPixel(v, ratio));

/** The sizes a window is drawn at: from far out to the closest zoom, with the boost for few windows. */
const sizes = () => {
  const out: number[] = [];
  for (let zoom = 8; zoom <= 20; zoom += 0.05)
    for (const boost of [1, 1.25, 1.5]) out.push(widthAt(day.marks.size, zoom) * boost);
  return out;
};

test("a window listed as open has a cross and four panes of glass, at every size and on every screen", () => {
  for (const ratio of RATIOS)
    for (const size of sizes()) {
      const { outer, panes } = windowAt(100.3, 200.7, size, ratio, true);
      const why = `size ${size.toFixed(2)} at ${ratio}`;
      expect(panes, why).toHaveLength(4);
      const [a, b, c, d] = panes as [Rect, Rect, Rect, Rect];
      // the two columns and the two rows are equal, so the cross is in the middle
      expect(a.w, why).toBeCloseTo(c.w, 9);
      expect(a.h, why).toBeCloseTo(b.h, 9);
      expect(a.w, why).toBeCloseTo(d.w, 9);
      expect(a.h, why).toBeCloseTo(d.h, 9);
      // glass of at least one card pixel, and a bar between the panes
      expect(a.w * ratio, why).toBeGreaterThanOrEqual(1 - 1e-6);
      expect(a.h * ratio, why).toBeGreaterThanOrEqual(1 - 1e-6);
      expect(c.x - (a.x + a.w), why).toBeGreaterThan(0);
      expect(b.y - (a.y + a.h), why).toBeGreaterThan(0);
      // the bars are as thick as each other and the frame is as thick on every side
      expect(c.x - (a.x + a.w), why).toBeCloseTo(b.y - (a.y + a.h), 9);
      expect(a.x - outer.x, why).toBeCloseTo(a.y - outer.y, 9);
      expect(outer.x + outer.w - (c.x + c.w), why).toBeCloseTo(a.x - outer.x, 9);
      expect(outer.y + outer.h - (b.y + b.h), why).toBeCloseTo(a.y - outer.y, 9);
      for (const r of [outer, ...panes]) expect(onGrid(r, ratio), why).toBe(true);
    }
});

test("from 8 px up the panes are a little taller than wide, never slits, and the window is a little narrower than tall", () => {
  for (const ratio of RATIOS)
    for (const size of sizes().filter((s) => s >= 8)) {
      const { outer, panes } = windowAt(50, 50, size, ratio, true);
      const why = `size ${size.toFixed(2)} at ${ratio}`;
      const pane = panes[0]!;
      expect(pane.h / pane.w, why).toBeGreaterThanOrEqual(1);
      expect(pane.h / pane.w, why).toBeLessThanOrEqual(1.7);
      expect(outer.w / outer.h, why).toBeGreaterThan(0.65);
      expect(outer.w / outer.h, why).toBeLessThan(0.95);
      expect(Math.abs(outer.h - size), why).toBeLessThan(2.5 / ratio + 0.01 * size);
    }
});

test("the window of a given size is the same shape wherever on the screen it stands", () => {
  for (const ratio of RATIOS) {
    const shape = (cx: number, cy: number) => {
      const { outer, panes } = windowAt(cx, cy, 13.4, ratio, true);
      return [outer.w, outer.h, panes[0]!.w, panes[0]!.h, panes[1]!.y - outer.y].map(
        (v) => Math.round(v * ratio),
      );
    };
    const first = shape(10, 10);
    for (const [x, y] of [
      [10.37, 10.61],
      [133.5, 61.25],
      [389.9, 843.9],
    ] as const)
      expect(shape(x, y)).toEqual(first);
  }
});

test("a window stands on its middle to within a card pixel", () => {
  for (const ratio of RATIOS)
    for (const size of [5, 8, 13, 26]) {
      const { outer } = windowAt(120.4, 80.8, size, ratio, true);
      expect(Math.abs(outer.x + outer.w / 2 - 120.4)).toBeLessThanOrEqual(1 / ratio);
      expect(Math.abs(outer.y + outer.h / 2 - 80.8)).toBeLessThanOrEqual(1 / ratio);
    }
});

test("hours not known is the frame alone with one pane, and shut is a block of the same size", () => {
  for (const ratio of RATIOS)
    for (const size of [8, 13, 21]) {
      const frame = windowAt(40, 40, size, ratio, false);
      expect(frame.panes).toHaveLength(1);
      expect(onGrid(frame.outer, ratio)).toBe(true);
      expect(blockAt(40, 40, size, ratio)).toEqual(frame.outer);
    }
});

test("the first view of a city at any width from 320 to 1920 draws a window with its cross", () => {
  for (let width = 320; width <= 1920; width += 7) {
    // a phone's map is taller than wide, a laptop's wider than tall
    for (const height of [Math.round(width * 1.25), Math.round(width * 0.66)]) {
      const frame = { width, height, insets: { top: 0, right: 0, bottom: 0, left: 0 } };
      const view = viewFor(around(2.3376, 48.8606, 6000), frame, 0);
      for (const boost of [1, 1.25, 1.5])
        for (const ratio of RATIOS) {
          const size = widthAt(day.marks.size, view.zoom) * boost;
          const { panes } = windowAt(width / 2, height / 2, size, ratio, true);
          expect(panes, `${width}x${height} at ${ratio}`).toHaveLength(4);
          expect(panes[0]!.h / panes[0]!.w).toBeGreaterThanOrEqual(1);
          expect(panes[0]!.h / panes[0]!.w).toBeLessThanOrEqual(1.7);
        }
    }
  }
});
