import { describe, expect, it } from "vitest";
import { HEIGHTS, sizeOf } from "../src/front/layout.ts";
import { fitStreet, streetOf, type StreetBox } from "../src/front/street.ts";

const counts = [1097, 584, 601, 523, 258, 233, 205, 178, 137, 87, 62, 45, 21, 15];
const least = counts.map(() => 100);
const box = (dpr: number, width: number): StreetBox => ({
  width: width * dpr,
  gap: 20 * dpr,
  label: 46 * dpr,
  between: 22 * dpr,
});

describe("the street of houses", () => {
  it("gives every window the same size and every house as many windows as its list", () => {
    const street = streetOf(counts, least, box(2, 1392), sizeOf(8, 2));
    for (const h of street.houses) {
      const cols = h.cols;
      const rows = Math.round(
        (h.height + street.size.gy) / (street.size.h + street.size.gy),
      );
      expect(cols * rows).toBeGreaterThanOrEqual(counts[h.index]!);
      expect(cols * (rows - 1)).toBeLessThan(counts[h.index]!);
    }
    const area = (i: number) => {
      const h = street.houses.find((x) => x.index === i)!;
      return (
        h.cols *
        Math.round((h.height + street.size.gy) / (street.size.h + street.size.gy))
      );
    };
    expect(area(0)).toBeGreaterThan(area(13) * 50);
  });

  it("stands the houses of a line on one ground line, inside the width and apart", () => {
    for (const [dpr, width] of [
      [1, 1392],
      [2, 358],
      [3, 328],
    ] as const) {
      const b = box(dpr, width);
      const street = streetOf(counts, least, b, sizeOf(5, dpr));
      street.lines.forEach((line, n) => {
        const row = street.houses.filter((h) => h.line === n);
        expect(row.length).toBeGreaterThan(0);
        for (const h of row) expect(h.top + h.height).toBe(line.ground);
        for (const [a, c] of row.slice(1).map((h, i) => [row[i]!, h] as const))
          expect(c.x).toBeGreaterThanOrEqual(a.x + a.slot + b.gap);
        const last = row[row.length - 1]!;
        expect(last.x + last.width).toBeLessThanOrEqual(b.width);
      });
    }
  });

  it("keeps the order it is given", () => {
    const street = streetOf(counts, least, box(2, 700), sizeOf(8, 2));
    expect(street.houses.map((h) => h.index)).toEqual(counts.map((_, i) => i));
    for (let i = 1; i < street.houses.length; i++) {
      const [a, b] = [street.houses[i - 1]!, street.houses[i]!];
      expect(b.line > a.line || b.x > a.x).toBe(true);
    }
  });

  it("puts all fourteen houses in one screen of a laptop, with a window as large as that allows", () => {
    for (const dpr of [1, 2]) {
      const street = fitStreet(
        counts,
        least,
        box(dpr, 1392),
        dpr,
        600 * dpr,
        counts.length,
      );
      expect(street.height).toBeLessThanOrEqual(600 * dpr);
      const larger = HEIGHTS.find((css) => sizeOf(css, dpr).h > street.size.h);
      if (larger)
        expect(
          streetOf(counts, least, box(dpr, 1392), sizeOf(larger, dpr)).height,
        ).toBeGreaterThan(600 * dpr);
    }
  });

  it("puts New York and three more in the first screen of a phone", () => {
    for (const [dpr, width, room] of [
      [3, 358, 538],
      [2, 358, 538],
      [2, 328, 440],
    ] as const) {
      const street = fitStreet(counts, least, box(dpr, width), dpr, room * dpr, 4);
      const four = streetOf(counts.slice(0, 4), least, box(dpr, width), street.size);
      expect(four.height).toBeLessThanOrEqual(room * dpr);
      expect(street.houses[0]!.line).toBe(0);
    }
  });
});
