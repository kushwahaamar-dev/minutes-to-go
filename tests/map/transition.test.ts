import { expect, test } from "vitest";
import * as fc from "fast-check";
import { Crossover, NONE, type Radii } from "../../src/map/transition.ts";
import { blend } from "../../src/map/theme.ts";
import { bluePaper as dusk, whitePaper as day } from "../../src/look/index.ts";

/** What the street shader decides for a point at these distances, in metres. */
const lit = (dOld: number, dNew: number, r: Radii) =>
  (dOld <= r.before && dNew <= r.after) ||
  dOld <= Math.min(r.before, r.out) ||
  dNew <= Math.min(r.after, r.in);

function cross(before: number, after: number, fresh: boolean) {
  const c = new Crossover();
  c.set(before);
  c.to(1000, after, fresh, 200, "linear");
  return (ms: number) => c.at(1000 + ms);
}

test("at the start only the old reach is lit, at the end only the new one", () => {
  const distance = fc.float({ min: 0, max: 1500, noNaN: true });
  fc.assert(
    fc.property(distance, distance, (dOld, dNew) => {
      const at = cross(300, 600, true);
      expect(lit(dOld, dNew, at(0))).toBe(dOld <= 300);
      expect(lit(dOld, dNew, at(200))).toBe(dNew <= 600);
    }),
  );
  fc.assert(
    fc.property(distance, (d) => {
      const at = cross(300, 600, false);
      expect(lit(d, d, at(0))).toBe(d <= 300);
      expect(lit(d, d, at(200))).toBe(d <= 600);
    }),
  );
});

test("a street that goes out goes out from its far end first and never comes back", () => {
  const at = cross(500, 500, true);
  // The toilet that shut was 0 m from the street's start. A point 400 m along stays lit longest.
  let last = Infinity;
  for (const d of [490, 400, 250, 100, 10]) {
    let out = -1;
    for (let ms = 0; ms <= 200; ms += 1) if (!lit(d, 5000, at(ms)) && out < 0) out = ms;
    expect(out).toBeGreaterThanOrEqual(0);
    expect(out).toBeGreaterThan(last === Infinity ? -1 : last);
    last = out;
    for (let ms = out; ms <= 200; ms += 1) expect(lit(d, 5000, at(ms))).toBe(false);
  }
});

test("a street that comes on grows from its toilet", () => {
  const at = cross(500, 500, true);
  let last = -1;
  for (const d of [10, 100, 250, 400, 490]) {
    let on = 201;
    for (let ms = 200; ms >= 0; ms -= 1) if (lit(5000, d, at(ms))) on = ms;
    expect(on).toBeGreaterThanOrEqual(last);
    last = on;
  }
});

test("a longer walk reaches out along the same distances, a shorter one pulls back", () => {
  const grow = cross(300, 600, false);
  expect(lit(450, 450, grow(0))).toBe(false);
  expect(lit(450, 450, grow(100))).toBe(true);
  expect(lit(250, 250, grow(0))).toBe(true);
  const shrink = cross(600, 300, false);
  expect(lit(450, 450, shrink(0))).toBe(true);
  expect(lit(450, 450, shrink(200))).toBe(false);
  expect(lit(250, 250, shrink(100))).toBe(true);
});

test("a settled crossover keeps nothing of the old reach", () => {
  const c = new Crossover();
  c.set(300);
  expect(c.at(5)).toEqual({ before: NONE, after: 300, out: NONE, in: 300 });
});

test("changes that follow one another quickly each finish before the next", () => {
  const c = new Crossover();
  c.set(300);
  c.to(1000, 300, true, 200, "smooth");
  c.to(1016, 300, true, 200, "smooth");
  expect(c.at(1016 + 40).before).toBe(NONE);
});

test("two themes blend colour by colour and meet at both ends", () => {
  expect(blend(day, dusk, 0)).toBe(day);
  expect(blend(day, dusk, 1)).toBe(dusk);
  const half = blend(day, dusk, 0.5);
  expect(half.ground.sea).toBe("#bfccd4");
  expect(half.tone.alpha).toBeCloseTo((day.tone.alpha + dusk.tone.alpha) / 2);
  expect(half.widths.street).toEqual(day.widths.street);
});
