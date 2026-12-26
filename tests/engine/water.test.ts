import { expect, test } from "vitest";
import { Water } from "../../src/engine/water.ts";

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
  const water = new Water([{ kind: "water", rings: [circle(200, 10_000)] }]);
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
  const water = new Water([
    { kind: "green", rings: [circle(8, 100)] },
    { kind: "water", rings: [Int32Array.from([0, 0, 100, 0, 100, 100, 0, 100])] },
  ]);
  expect(water.crosses(-50, 50, -10, 50)).toBe(false);
  expect(water.crosses(-50, 50, 0, 50)).toBe(false);
  expect(water.crosses(-50, 50, 50, 50)).toBe(true);
});
