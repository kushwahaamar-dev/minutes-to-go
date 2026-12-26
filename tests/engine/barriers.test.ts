import { expect, test } from "vitest";
import type { Polylines } from "../../src/core/types.ts";
import { Barriers } from "../../src/engine/barriers.ts";

const none: Polylines = {
  first: new Uint32Array(1),
  x: new Int32Array(0),
  y: new Int32Array(0),
};

/** A circle of many points, so the ring spans several chunks and its last edge closes it. */
function circle(n: number, r: number): Int32Array {
  const ring = new Int32Array(n * 2);
  for (let i = 0; i < n; i++) {
    ring[2 * i] = Math.round(r * Math.cos((2 * Math.PI * i) / n));
    ring[2 * i + 1] = Math.round(r * Math.sin((2 * Math.PI * i) / n));
  }
  return ring;
}

test("a walk across a large ring crosses it, wherever the crossing edge is", () => {
  const water = new Barriers([{ kind: "water", rings: [circle(200, 10_000)] }], none, 0);
  for (let a = 0; a < 360; a += 7) {
    const rad = (a * Math.PI) / 180;
    const out = [Math.cos(rad) * 10_100, Math.sin(rad) * 10_100] as const;
    const inn = [Math.cos(rad) * 9_900, Math.sin(rad) * 9_900] as const;
    expect(water.crosses(out[0], out[1], inn[0], inn[1])).toBe(true);
    expect(water.crosses(inn[0], inn[1], inn[0] * 0.9, inn[1] * 0.9)).toBe(false);
    expect(water.crosses(out[0], out[1], out[0] * 1.01, out[1] * 1.01)).toBe(false);
  }
});

test("land is not water, and touching the shore does not count", () => {
  const water = new Barriers(
    [
      { kind: "green", rings: [circle(8, 100)] },
      { kind: "water", rings: [Int32Array.from([0, 0, 100, 0, 100, 100, 0, 100])] },
    ],
    none,
    0,
  );
  expect(water.crosses(-50, 50, -10, 50)).toBe(false);
  expect(water.crosses(-50, 50, 0, 50)).toBe(false);
  expect(water.crosses(-50, 50, 50, 50)).toBe(true);
});

test("a road is an open line: its two ends are not joined, and a long one is found past the first chunk", () => {
  const n = 100;
  const x = Int32Array.from({ length: n }, (_, i) => i * 10);
  const y = Int32Array.from({ length: n }, (_, i) => (i % 2) * 4);
  const road: Polylines = { first: Uint32Array.from([0, n]), x, y };
  const barriers = new Barriers([], road, 0);
  expect(barriers.empty).toBe(false);
  for (const at of [5, 345, 985]) expect(barriers.crosses(at, -20, at, 20)).toBe(true);
  // beyond either end, where a closing edge would run back from the last point to the first
  expect(barriers.crosses(-20, -20, -20, 20)).toBe(false);
  expect(barriers.crosses(1_000, -20, 1_000, 20)).toBe(false);
});

test("a road shaped like a U has an open mouth", () => {
  const u: Polylines = {
    first: Uint32Array.from([0, 4]),
    x: Int32Array.from([0, 0, 100, 100]),
    y: Int32Array.from([0, 100, 100, 0]),
  };
  const barriers = new Barriers([], u, 0);
  expect(barriers.crosses(50, 90, 50, 120)).toBe(true);
  expect(barriers.crosses(50, -10, 50, 10)).toBe(false);
});

test("a walk that ends within a few units of a road counts as reaching across it", () => {
  const road: Polylines = {
    first: Uint32Array.from([0, 2]),
    x: Int32Array.from([0, 1000]),
    y: Int32Array.from([0, 0]),
  };
  const barriers = new Barriers([], road, 5);
  expect(barriers.crosses(500, 100, 500, 3)).toBe(true);
  expect(barriers.crosses(500, 100, 500, 6)).toBe(false);
  // a walk that comes in alongside the road and stops next to it
  expect(barriers.crosses(100, 40, 400, 4)).toBe(true);
  expect(barriers.crosses(500, 100, 500, 0)).toBe(true);
  // the toilet itself may stand next to the road: only the far end is extended
  expect(barriers.crosses(500, 3, 500, 100)).toBe(false);
  // and the shore of water is not extended
  const lake = new Barriers(
    [{ kind: "water", rings: [Int32Array.from([0, 0, 100, 0, 100, 100, 0, 100])] }],
    none,
    5,
  );
  expect(lake.crosses(-50, 50, -2, 50)).toBe(false);
});
