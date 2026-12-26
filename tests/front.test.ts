import { describe, expect, it } from "vitest";
import { drawFront, shutTone } from "../src/front/draw.ts";
import { arrange, westToEast } from "../src/front/order.ts";
import { DAY, NIGHT } from "../src/look/tokens.ts";
import {
  cellOf,
  fitSize,
  layoutOf,
  sizeOf,
  slotAt,
  HEIGHTS,
  LEAST,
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

  it("stands a column that is not full on the ground, so that the step is at the roof", () => {
    for (const count of [50, 97, 1097, 15]) {
      const layout = layoutOf(count, { width: 400 }, sizeOf(10, 1));
      const bottom = layout.top + (layout.rows - 1) * (layout.size.h + layout.size.gy);
      expect(cellOf(layout, count - 1).y).toBe(bottom);
      const { x, y } = cellOf(layout, count - 1);
      expect(slotAt(layout, count, x + 1, y + 1)).toBe(count - 1);
      if (layout.last < layout.rows)
        expect(slotAt(layout, count, x + 1, layout.top + 1)).toBe(-1);
    }
  });

  it("takes the largest step that fits, and a smaller one for more windows", () => {
    const few = fitSize(100, 400, 200, 1);
    const many = fitSize(1100, 400, 200, 1);
    expect(few).toBeGreaterThan(many);
    const layout = layoutOf(100, { width: 400 }, sizeOf(few, 1));
    expect(layout.height).toBeLessThanOrEqual(200);
  });
});

/** A context that only writes down what is drawn. */
function recorder() {
  const calls: { op: string; style: string; at: number[] }[] = [];
  let fill = "";
  let stroke = "";
  const g = {
    set fillStyle(v: string) {
      fill = v;
    },
    set strokeStyle(v: string) {
      stroke = v;
    },
    lineWidth: 1,
    fillRect: (...at: number[]) => calls.push({ op: "fill", style: fill, at }),
    strokeRect: (...at: number[]) => calls.push({ op: "stroke", style: stroke, at }),
    save() {},
    restore() {},
  };
  return { g: g as unknown as CanvasRenderingContext2D, calls };
}

describe("a house front at the smallest window", () => {
  it("never closes the gap between windows, at any pixel ratio", () => {
    for (const dpr of [1, 1.25, 1.5, 2, 2.625, 3, 4])
      for (const css of HEIGHTS) {
        const s = sizeOf(css, dpr);
        expect(s.gx).toBeGreaterThanOrEqual(1);
        expect(s.gy).toBeGreaterThanOrEqual(1);
        expect(s.h).toBeGreaterThanOrEqual(LEAST);
        expect(s.w).toBeGreaterThanOrEqual(3);
      }
  });

  const front = (states: ("open" | "unsure" | "shut")[], dark = 0) => {
    const layout = layoutOf(states.length, { width: 40 }, sizeOf(3, 1));
    const { g, calls } = recorder();
    drawFront(
      g,
      layout,
      states.map((_, i) => i),
      states,
      dark ? NIGHT : DAY,
    );
    return { calls, layout };
  };

  it("draws listed as open as a framed pane, so that the window can still be seen", () => {
    const { calls, layout } = front(["open"]);
    const { w, h } = layout.size;
    expect(calls[0]).toMatchObject({ style: DAY.ink, at: [0, 0, w, h] });
    expect(calls[1]).toMatchObject({ style: DAY.window, at: [1, 1, w - 2, h - 2] });
  });

  it("draws listed as shut in a tone that is not the ink of the clock", () => {
    const { calls } = front(["shut"]);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.style).not.toBe(DAY.ink);
    expect(calls[0]!.style).toBe(shutTone(DAY));
  });

  it("draws hours not known as an empty frame", () => {
    const { calls, layout } = front(["unsure"]);
    expect(calls).toEqual([
      {
        op: "stroke",
        style: DAY.unsure,
        at: [0.5, 0.5, layout.size.w - 1, layout.size.h - 1],
      },
    ]);
  });
});
