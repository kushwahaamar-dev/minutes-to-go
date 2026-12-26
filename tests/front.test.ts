import { describe, expect, it } from "vitest";
import { drawFront } from "../src/front/draw.ts";
import { arrange, westToEast } from "../src/front/order.ts";
import { DAY, NIGHT } from "../src/look/tokens.ts";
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

describe("a house front too small for a frame", () => {
  it("is a solid cell below six device pixels, and a framed window from six", () => {
    for (const h of [3, 4, 5]) {
      const s = sizeOf(h, 1);
      expect(s.solid).toBe(true);
      expect([s.w, s.h]).toEqual([h, h]);
      expect([s.gx, s.gy]).toEqual([0, 0]);
    }
    expect(sizeOf(6, 1).solid).toBe(false);
    expect(sizeOf(3, 2).solid).toBe(false);
    expect(sizeOf(3, 1).solid).toBe(true);
  });

  const front = (states: ("open" | "unsure" | "shut")[], dark = 0) => {
    const layout = layoutOf(states.length, { width: 40 }, sizeOf(4, 1));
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

  it("draws listed as open as a white cell and listed as shut as an ink cell", () => {
    const { calls, layout } = front(["open", "shut"]);
    const cell = (style: string) =>
      calls.filter(
        (c) => c.op === "fill" && c.style === style && c.at[2] === layout.size.w,
      );
    expect(cell(DAY.window)).toHaveLength(1);
    expect(cell(DAY.ink)).toHaveLength(1);
    expect(calls.some((c) => c.op === "stroke" && c.at[2] === layout.size.w - 1)).toBe(
      false,
    );
  });

  it("leaves hours not known as paper with one faint dot", () => {
    const { calls, layout } = front(["unsure"]);
    expect(
      calls.filter((c) => c.at[2] === layout.size.w && c.at[3] === layout.size.h),
    ).toHaveLength(0);
    const dots = calls.filter((c) => c.op === "fill" && c.at[2] === 1 && c.at[3] === 1);
    expect(dots).toHaveLength(1);
    expect(dots[0]!.style).toBe(DAY.rule);
  });

  it("outlines the whole front in ink, so that a white front still has an edge", () => {
    const { calls } = front(Array(30).fill("open"));
    const outline = calls.filter((c) => c.op === "fill" && c.style === DAY.ink);
    expect(outline.length).toBeGreaterThan(0);
  });
});
