import { describe, expect, it } from "vitest";
import { shelves } from "../../src/share/shelves.ts";

const counts = [523, 803, 137, 233, 1097, 601, 258];
const wide = { width: 1104, height: 454 };

function within(cells: ReturnType<typeof shelves>["cells"], box: typeof wide) {
  for (const c of cells) {
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(box.width + 0.001);
    expect(c.y + c.height).toBeLessThanOrEqual(box.height + 0.001);
  }
}

describe("the comparison picture packs the cities in shelves", () => {
  it("gives every city a place inside the box, with 7 cities", () => {
    const { cells, css } = shelves(counts, wide, 54);
    expect(cells).toHaveLength(7);
    within(cells, wide);
    expect(css).toBeGreaterThanOrEqual(5);
  });

  it("does the same with 25, and nothing stands on anything else", () => {
    const many = Array.from({ length: 25 }, (_, i) => counts[i % 7]!);
    const { cells } = shelves(many, wide, 54);
    expect(cells).toHaveLength(25);
    within(cells, wide);
    for (const a of cells)
      for (const b of cells)
        if (a !== b && a.y === b.y)
          expect(a.x + a.width <= b.x || b.x + b.width <= a.x).toBe(true);
  });

  it("makes a city as wide as its list is long, on one shelf", () => {
    const { cells } = shelves([100, 300], { width: 800, height: 300 }, 54);
    expect(cells[1]!.width).toBeGreaterThan(cells[0]!.width);
  });
});
