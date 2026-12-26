import { expect, test } from "vitest";
import * as fc from "fast-check";
import {
  groundAt,
  scale,
  type Point,
  type Pose,
  type Size,
} from "../../../src/map/hand/camera.ts";
import {
  FLING,
  glide,
  release,
  STOP,
  TAU,
  type Sample,
} from "../../../src/map/hand/glide.ts";
import { flying, Zooming, type Mover } from "../../../src/map/hand/motion.ts";
import { easeInOut, route } from "../../../src/map/hand/route.ts";
import { wheelZoom } from "../../../src/map/hand/wheel.ts";

const num = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const size: Size = { width: 800, height: 600 };
const pose = fc.record({ x: num(0.3, 0.7), y: num(0.3, 0.7), z: num(3, 18) });

/** Frames of `dt` milliseconds until the glide ends. */
function run(v: Point, dt: number) {
  let speed: Point = v;
  let x = 0;
  let y = 0;
  let frames = 0;
  for (; frames < 20000; frames++) {
    const g = glide(speed, dt);
    if (!g) break;
    speed = g.v;
    x += g.dx;
    y += g.dy;
  }
  return { x, y, frames };
}

test("a glide ends, however fast it began and however the time is cut", () => {
  fc.assert(
    fc.property(num(-6, 6), num(-6, 6), num(4, 50), (vx, vy, dt) => {
      const { frames } = run([vx, vy], dt);
      expect(frames).toBeLessThan(20000);
      expect(frames * dt).toBeLessThan(
        TAU * Math.log(Math.hypot(vx, vy) / STOP + 1) + 2 * dt,
      );
    }),
  );
});

test("a glide goes as far as the speed and the friction say, whatever the frame rate", () => {
  fc.assert(
    fc.property(num(0.1, 6), num(4, 50), (v, dt) => {
      const far = run([v, 0], dt).x;
      expect(far).toBeGreaterThan(v * TAU - STOP * TAU * 2 - 1);
      expect(far).toBeLessThanOrEqual(v * TAU + 1e-6);
    }),
  );
});

const swipe = (n: number, step: number, gap: number): Sample[] =>
  Array.from({ length: n }, (_, i) => ({ t: 1000 + i * gap, x: i * step, y: 0 }));

test("the speed a finger lets go at is its speed over the last moments", () => {
  const samples = swipe(10, 20, 16);
  const v = release(samples, 1000 + 9 * 16 + 5)!;
  expect(v[0]).toBeCloseTo(20 / 16, 6);
  expect(v[1]).toBe(0);
});

test("a finger that rested before it let go leaves the map where it is", () => {
  expect(release(swipe(10, 20, 16), 1000 + 9 * 16 + 200)).toBeNull();
  expect(release(swipe(10, 0.2, 16), 1000 + 9 * 16)).toBeNull();
  expect(release(swipe(1, 20, 16), 1000)).toBeNull();
});

test("a very fast flick is held to a top speed", () => {
  const v = release(swipe(4, 400, 16), 1000 + 3 * 16)!;
  expect(Math.hypot(...v)).toBeCloseTo(6, 9);
  expect(FLING).toBeLessThan(0.1);
});

const view = fc.tuple(pose, pose);

test("a move starts where it is and ends where it was told to", () => {
  fc.assert(
    fc.property(view, ([a, b]) => {
      const way = route(a, b, size);
      expect(way(0).z).toBeCloseTo(a.z, 9);
      expect(way(1).z).toBeCloseTo(b.z, 9);
      expect(way(0).x).toBeCloseTo(a.x, 9);
      expect(way(1).y).toBeCloseTo(b.y, 9);
      for (const k of [0.1, 0.5, 0.9]) {
        const p = way(k);
        expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
      }
    }),
  );
});

test("a short move goes straight: one point of the ground stays where it is on screen", () => {
  fc.assert(
    fc.property(num(-80, 80), num(-80, 80), num(0.3, 1.5), (dx, dy, dz) => {
      const a: Pose = { x: 0.5, y: 0.5, z: 12 };
      const b: Pose = { x: 0.5 + dx / scale(12), y: 0.5 + dy / scale(12), z: 12 + dz };
      const way = route(a, b, size);
      // the point the path zooms about is where the lines through both ends meet
      const r = 2 ** -dz;
      const pivot: Point = [(b.x - a.x * r) / (1 - r), (b.y - a.y * r) / (1 - r)];
      const onScreen = (p: Pose) => {
        const s = scale(p.z);
        return [(pivot[0] - p.x) * s, (pivot[1] - p.y) * s];
      };
      const start = onScreen(way(0));
      for (const k of [0.25, 0.5, 0.75, 1]) {
        const here = onScreen(way(k));
        expect(Math.hypot(here[0] - start[0], here[1] - start[1])).toBeLessThan(1e-6);
      }
    }),
  );
});

test("a long way rises: it zooms out between two places far apart and in again", () => {
  const a: Pose = { x: 0.3, y: 0.5, z: 15 };
  const b: Pose = { x: 0.7, y: 0.5, z: 15 };
  const way = route(a, b, size);
  const lowest = Math.min(...Array.from({ length: 101 }, (_, i) => way(i / 100).z));
  expect(lowest).toBeLessThan(15 - 3);
  let last = -1;
  for (let i = 0; i <= 100; i++) {
    const x = way(i / 100).x;
    expect(x).toBeGreaterThanOrEqual(last - 1e-12);
    last = x;
  }
});

test("a long way with no change of place only zooms", () => {
  const way = route({ x: 0.5, y: 0.5, z: 10 }, { x: 0.5, y: 0.5, z: 16 }, size);
  for (const k of [0.2, 0.7]) {
    expect(way(k).x).toBeCloseTo(0.5, 12);
    expect(way(k).y).toBeCloseTo(0.5, 12);
  }
});

function mover(start: Pose): Mover & { now: Pose } {
  const m = {
    now: start,
    pose: () => m.now,
    put: (p: Pose) => void (m.now = p),
    size: () => size,
  };
  return m;
}

test("a move arrives exactly, in the time it was given", () => {
  fc.assert(
    fc.property(view, ([a, b]) => {
      const m = mover(a);
      const go = flying(m, b, 600, 1000, easeInOut);
      expect(go.step(16, 1300)).toBe(true);
      expect(go.step(16, 1600)).toBe(false);
      expect(m.now).toEqual(b);
    }),
  );
});

test("the wheel zooms about the cursor and arrives", () => {
  fc.assert(
    fc.property(pose, num(0, 800), num(0, 600), num(-1.5, 1.5), (p, px, py, dz) => {
      const m = mover(p);
      const at: Point = [px, py];
      const ground = groundAt(p, size, at);
      const zoom = new Zooming(m, at);
      zoom.add(dz, at, [-50, 50]);
      let frames = 0;
      while (zoom.step(16)) {
        const g = groundAt(m.now, size, at);
        expect(
          Math.hypot(g[0] - ground[0], g[1] - ground[1]) * scale(m.now.z),
        ).toBeLessThan(1e-6);
        if (++frames > 500) throw new Error("never arrived");
      }
      expect(m.now.z).toBeCloseTo(p.z + dz, 9);
    }),
  );
});

test("a wheel step is a quarter of a zoom step, a trackpad flows, a pinch is quicker", () => {
  const notch = wheelZoom({ deltaY: -100, deltaMode: 0, ctrlKey: false });
  expect(notch).toEqual({ dz: 0.25, steps: true });
  expect(wheelZoom({ deltaY: 3, deltaMode: 1, ctrlKey: false }).steps).toBe(true);
  const scroll = wheelZoom({ deltaY: -7, deltaMode: 0, ctrlKey: false });
  expect(scroll.steps).toBe(false);
  expect(scroll.dz).toBeGreaterThan(0);
  const pinch = wheelZoom({ deltaY: -7, deltaMode: 0, ctrlKey: true });
  expect(pinch.steps).toBe(false);
  expect(pinch.dz).toBeGreaterThan(scroll.dz);
  expect(
    wheelZoom({ deltaY: -5000, deltaMode: 0, ctrlKey: false }).dz,
  ).toBeLessThanOrEqual(0.75);
});
