import { describe, expect, it } from "vitest";
import { arrange, westToEast } from "../src/front/order.ts";
import {
  cellOf,
  fitSize,
  layoutOf,
  sizeOf,
  slotAt,
  HEIGHTS,
} from "../src/front/layout.ts";

const grid = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ lon: (i * 37) % 101, lat: (i * 53) % 97 }));

describe("the order of the windows", () => {
  it("runs from the west of the city to the east, ties in the list's order", () => {
    const t = [
      { lon: 3, lat: 0 },
      { lon: 1, lat: 0 },
      { lon: 3, lat: 5 },
      { lon: 2, lat: 0 },
    ];
    expect(westToEast(t)).toEqual([1, 3, 0, 2]);
  });

  it("puts the north on top inside a column and keeps the columns in order", () => {
    const t = grid(40);
    const west = westToEast(t);
    const placed = arrange(t, west, 8);
    expect([...placed].sort((a, b) => a - b)).toEqual(t.map((_, i) => i));
    for (let c = 0; c < 5; c++) {
      const column = placed.slice(c * 8, c * 8 + 8);
      expect(new Set(column)).toEqual(new Set(west.slice(c * 8, c * 8 + 8)));
      for (let r = 1; r < column.length; r++)
        expect(t[column[r - 1]!]!.lat).toBeGreaterThanOrEqual(t[column[r]!]!.lat);
    }
  });

  it("does not depend on the hour: the same toilets give the same places", () => {
    const t = grid(200);
    expect(arrange(t, westToEast(t), 12)).toEqual(arrange(t, westToEast(t), 12));
  });
});

describe("where the windows stand", () => {
  it("is whole pixels, with panes and bars that add up to the window", () => {
    for (const dpr of [1, 1.5, 2, 3])
      for (const css of HEIGHTS) {
        const s = sizeOf(css, dpr);
        for (const n of [s.w, s.h, s.gx, s.gy, s.line])
          expect(Number.isInteger(n)).toBe(true);
        if (s.bars) {
          expect((s.w - 3 * s.line) % 2).toBe(0);
          expect((s.h - 3 * s.line) % 2).toBe(0);
        }
      }
  });

  it("fits every window in the width and never overlaps", () => {
    const size = sizeOf(8, 2);
    const layout = layoutOf(1097, { width: 700 }, size);
    expect(layout.used * (size.w + size.gx) - size.gx).toBeLessThanOrEqual(700);
    expect(layout.rows * layout.cols).toBeGreaterThanOrEqual(1097);
    const a = cellOf(layout, 0);
    const b = cellOf(layout, 1);
    expect(b.y - a.y).toBe(size.h + size.gy);
  });

  it("finds the window under a point, and nothing past the last one", () => {
    const layout = layoutOf(50, { width: 400 }, sizeOf(10, 1));
    for (const slot of [0, 1, layout.rows, 49]) {
      const { x, y } = cellOf(layout, slot);
      expect(slotAt(layout, 50, x + 1, y + 1)).toBe(slot);
    }
    expect(slotAt(layout, 50, -3, 4)).toBe(-1);
    const past = layout.used * (layout.size.w + layout.size.gx) + 3;
    expect(slotAt(layout, 50, past, 0)).toBe(-1);
  });

  it("takes the largest step that fits, and a smaller one for more windows", () => {
    const few = fitSize(100, 400, 200, 1);
    const many = fitSize(1100, 400, 200, 1);
    expect(few).toBeGreaterThan(many);
    const layout = layoutOf(100, { width: 400 }, sizeOf(few, 1));
    expect(layout.height).toBeLessThanOrEqual(200);
  });
});
