import { describe, expect, it } from "vitest";
import { tiles } from "../../src/share/tiles.ts";

const wide = { width: 1104, height: 454 };
const tall = { width: 952, height: 996 };

describe("the comparison picture gives every city a tile of the same size", () => {
  it("lays out eight cities in two rows of four on the wide picture", () => {
    const cells = tiles(8, wide, true);
    expect(cells).toHaveLength(8);
    expect(new Set(cells.map((c) => c.y)).size).toBe(2);
    expect(new Set(cells.map((c) => c.x)).size).toBe(4);
  });

  it("lays out eight cities in four rows of two on the tall picture", () => {
    const cells = tiles(8, tall, false);
    expect(new Set(cells.map((c) => c.y)).size).toBe(4);
    expect(new Set(cells.map((c) => c.x)).size).toBe(2);
  });

  it("makes every tile the same size, inside the box, and none touches another", () => {
    for (const [n, box, isWide] of [
      [8, wide, true],
      [5, wide, true],
      [3, tall, false],
      [1, wide, true],
    ] as const) {
      const cells = tiles(n, box, isWide);
      expect(cells).toHaveLength(n);
      for (const c of cells) {
        expect(c.width).toBeCloseTo(cells[0]!.width);
        expect(c.height).toBeCloseTo(cells[0]!.height);
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.x + c.width).toBeLessThanOrEqual(box.width + 0.001);
        expect(c.y + c.height).toBeLessThanOrEqual(box.height + 0.001);
      }
      for (const a of cells)
        for (const b of cells)
          if (a !== b)
            expect(
              a.x + a.width <= b.x ||
                b.x + b.width <= a.x ||
                a.y + a.height <= b.y ||
                b.y + b.height <= a.y,
            ).toBe(true);
    }
  });

  it("fills the first row before the second", () => {
    const cells = tiles(6, wide, true);
    expect(cells.slice(0, 3).every((c) => c.y === 0)).toBe(true);
    expect(cells[3]!.y).toBeGreaterThan(0);
  });
});
