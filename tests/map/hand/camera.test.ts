import { expect, test } from "vitest";
import * as fc from "fast-check";
import {
  clampPose,
  follow,
  GIVE_PX,
  groundAt,
  relax,
  scale,
  shown,
  zoomAround,
  type Limits,
  type Point,
  type Pose,
  type Size,
} from "../../../src/map/hand/camera.ts";

const num = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const pose = fc.record({ x: num(0.2, 0.8), y: num(0.2, 0.8), z: num(2, 18) });
const size = fc.record({ width: num(200, 1600), height: num(200, 1200) });
const inside = (s: Size) => fc.tuple(num(0, s.width), num(0, s.height));
const scene = fc
  .tuple(pose, size)
  .chain(([p, s]) => fc.tuple(fc.constant(p), fc.constant(s), inside(s), inside(s)));

/** How far apart two ground positions are on screen, in pixels. */
const apart = (a: Point, b: Point, z: number) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]) * scale(z);

test("zooming around a point keeps the ground under it", () => {
  fc.assert(
    fc.property(scene, num(0, 20), ([p, s, at], z) => {
      const after = zoomAround(p, s, at, z);
      expect(after.z).toBe(z);
      expect(apart(groundAt(p, s, at), groundAt(after, s, at), z)).toBeLessThan(1e-6);
    }),
  );
});

test("one finger keeps the ground it took under it", () => {
  fc.assert(
    fc.property(scene, ([p, s, from, to]) => {
      const after = follow(p, s, [from], [to]);
      expect(after.z).toBe(p.z);
      expect(apart(groundAt(p, s, from), groundAt(after, s, to), p.z)).toBeLessThan(1e-6);
    }),
  );
});

test("two fingers keep both of them on their ground when the move is a shift and a stretch", () => {
  const move = fc.tuple(num(0.4, 2.5), num(-300, 300), num(-300, 300));
  fc.assert(
    fc.property(scene, scene, move, ([p, s, a0, b0], _other, [k, dx, dy]) => {
      fc.pre(Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) > 20);
      const m: Point = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2];
      const to = (f: Point): Point => [
        m[0] + dx + k * (f[0] - m[0]),
        m[1] + dy + k * (f[1] - m[1]),
      ];
      const a1 = to(a0);
      const b1 = to(b0);
      const after = follow(p, s, [a0, b0], [a1, b1]);
      expect(after.z).toBeCloseTo(p.z + Math.log2(k), 9);
      expect(apart(groundAt(p, s, a0), groundAt(after, s, a1), after.z)).toBeLessThan(
        1e-5,
      );
      expect(apart(groundAt(p, s, b0), groundAt(after, s, b1), after.z)).toBeLessThan(
        1e-5,
      );
    }),
  );
});

test("a pinch stays inside the zoom it is given", () => {
  fc.assert(
    fc.property(scene, num(0.05, 20), ([p, s, a, b]) => {
      const c: Point = [a[0] + 80, a[1]];
      const d: Point = [b[0] + 80 * 20, b[1]];
      const after = follow(p, s, [a, c], [b, d], [3, 17]);
      expect(after.z).toBeGreaterThanOrEqual(3);
      expect(after.z).toBeLessThanOrEqual(17);
    }),
  );
});

const city = { x0: 0.45, y0: 0.45, x1: 0.55, y1: 0.55 };
const limits = (lift: Point = [0, 0]): Limits => ({
  minZoom: 9,
  maxZoom: 19,
  bounds: city,
  lift,
});
const loose = fc.record({ x: num(0.2, 0.8), y: num(0.2, 0.8), z: num(5, 22) });
const lifts = fc.tuple(num(-200, 200), num(-200, 200));

const seenBy = (p: Pose, lift: Point): Point => [
  p.x + lift[0] / scale(p.z),
  p.y + lift[1] / scale(p.z),
];

test("the middle of what is seen cannot leave the city, and the zoom has its limits", () => {
  fc.assert(
    fc.property(loose, lifts, (p, lift) => {
      const hard = clampPose(p, limits(lift));
      const [gx, gy] = seenBy(hard, lift);
      expect(hard.z).toBeGreaterThanOrEqual(9);
      expect(hard.z).toBeLessThanOrEqual(19);
      for (const [v, lo, hi] of [
        [gx, city.x0, city.x1],
        [gy, city.y0, city.y1],
      ] as const) {
        expect(v).toBeGreaterThanOrEqual(lo - 1e-12);
        expect(v).toBeLessThanOrEqual(hi + 1e-12);
      }
      expect(clampPose(hard, limits(lift))).toEqual(hard);
    }),
  );
});

test("inside the limits the picture is the pose, outside it goes only a little past", () => {
  fc.assert(
    fc.property(loose, lifts, (p, lift) => {
      const lim = limits(lift);
      const hard = clampPose(p, lim);
      const out = shown(p, lim);
      const [gx, gy] = seenBy(out, lift);
      const reach = GIVE_PX / scale(out.z) + 1e-12;
      expect(gx).toBeGreaterThanOrEqual(city.x0 - reach);
      expect(gx).toBeLessThanOrEqual(city.x1 + reach);
      expect(gy).toBeGreaterThanOrEqual(city.y0 - reach);
      expect(gy).toBeLessThanOrEqual(city.y1 + reach);
      expect(out.z).toBeGreaterThanOrEqual(9 - 0.5);
      expect(out.z).toBeLessThanOrEqual(19 + 0.5);
      if (hard.x === p.x && hard.y === p.y && hard.z === p.z) {
        expect(out).toEqual(p);
      }
    }),
  );
});

test("pulling further past a limit always shows a little further, never a jump back", () => {
  fc.assert(
    fc.property(num(0.55, 0.9), num(0, 0.3), (x, more) => {
      const lim = limits();
      const a = shown({ x, y: 0.5, z: 12 }, lim);
      const b = shown({ x: x + more, y: 0.5, z: 12 }, lim);
      expect(b.x).toBeGreaterThanOrEqual(a.x - 1e-12);
    }),
  );
});

test("let go past a limit the camera comes back to it", () => {
  fc.assert(
    fc.property(loose, lifts, (p, lift) => {
      const lim = limits(lift);
      let now = p;
      for (let i = 0; i < 400; i++) now = relax(now, lim, 0.3);
      const back = clampPose(now, lim);
      expect(now.z).toBeCloseTo(clampPose(p, lim).z, 6);
      expect(apart([now.x, now.y], [back.x, back.y], now.z)).toBeLessThan(1e-3);
    }),
  );
});
