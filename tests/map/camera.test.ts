import { expect, test, vi } from "vitest";
import * as fc from "fast-check";
import cities from "../../data/streets/cities.json" with { type: "json" };
import { WORLD } from "../../src/core/types.ts";
import { EASE_MS, moveTo } from "../../src/map/camera.ts";
import {
  allInSight,
  allVisible,
  around,
  free,
  holding,
  onScreen,
  viewFor,
  type Frame,
} from "../../src/map/framing.ts";
import { HEARTS } from "../../src/map/hearts.ts";
import { mercatorX, mercatorY, unproject } from "../../src/map/view.ts";

const frame: Frame = {
  width: 390,
  height: 600,
  insets: { top: 0, right: 0, bottom: 260, left: 0 },
};

const point = (lon: number, lat: number) => ({
  x: mercatorX(lon) * WORLD,
  y: mercatorY(lat) * WORLD,
});

test("a view fitted to some points shows every one of them in the part nothing covers", () => {
  fc.assert(
    fc.property(
      fc.array(
        fc.record({
          lon: fc.double({ min: 8.5, max: 8.58, noNaN: true }),
          lat: fc.double({ min: 47.35, max: 47.4, noNaN: true }),
        }),
        { minLength: 1, maxLength: 6 },
      ),
      fc.record({
        top: fc.integer({ min: 0, max: 80 }),
        bottom: fc.integer({ min: 0, max: 300 }),
        left: fc.integer({ min: 0, max: 0 }),
        right: fc.integer({ min: 0, max: 0 }),
      }),
      (spots, insets) => {
        const f: Frame = { width: 390, height: 640, insets };
        const points = spots.map((s) => point(s.lon, s.lat));
        const view = viewFor(holding(points, 500), f, 56);
        expect(allInSight(view, f, points, 55)).toBe(true);
        const [x0, y0, x1, y1] = free(f);
        for (const p of points) {
          const [px, py] = onScreen(view, f, p.x, p.y);
          expect(px).toBeGreaterThanOrEqual(x0);
          expect(px).toBeLessThanOrEqual(x1);
          expect(py).toBeGreaterThanOrEqual(y0);
          expect(py).toBeLessThanOrEqual(y1);
        }
      },
    ),
  );
});

test("the middle of the view is the middle of what is not covered", () => {
  const spot = point(8.54, 47.37);
  const view = viewFor(holding([spot], 500), frame, 0);
  const [px, py] = onScreen(view, frame, spot.x, spot.y);
  const [x0, y0, x1, y1] = free(frame);
  expect(px).toBeCloseTo((x0 + x1) / 2, 3);
  expect(py).toBeCloseTo((y0 + y1) / 2, 3);
});

test("a point under the sheet is not in sight", () => {
  const spot = point(8.54, 47.37);
  const view = { lon: 8.54, lat: 47.37, zoom: 15 };
  expect(
    allInSight(view, { ...frame, insets: { ...frame.insets, bottom: 0 } }, [spot], 10),
  ).toBe(true);
  // Move the point to the bottom of the screen: the sheet covers it.
  const low = point(8.54, 47.37 - 0.007);
  expect(allInSight(view, frame, [low], 10)).toBe(false);
});

test("the first view of a city is about 6 km across", () => {
  const box = around(8.54, 47.37, 6000);
  const lat = (47.37 * Math.PI) / 180;
  const metres = ((box.x1 - box.x0) / WORLD) * 40075016.686 * Math.cos(lat);
  expect(metres).toBeCloseTo(6000, -1);
});

test("every heart is inside the city it belongs to", () => {
  for (const [id, heart] of Object.entries(HEARTS)) {
    const [w, s, e, n] = (cities as Record<string, { bbox: number[] }>)[id]!.bbox as [
      number,
      number,
      number,
      number,
    ];
    expect(heart.lon, id).toBeGreaterThan(w);
    expect(heart.lon, id).toBeLessThan(e);
    expect(heart.lat, id).toBeGreaterThan(s);
    expect(heart.lat, id).toBeLessThan(n);
  }
});

test("a move is eased and short, and not eased at all for someone who asked for less motion", () => {
  const host = { jump: vi.fn(), ease: vi.fn() };
  const view = { lon: 1, lat: 2, zoom: 3 };
  moveTo(host, view, false);
  expect(host.ease).toHaveBeenCalledWith(view, EASE_MS);
  expect(host.jump).not.toHaveBeenCalled();
  expect(EASE_MS).toBeLessThanOrEqual(500);
  moveTo(host, view, true);
  expect(host.jump).toHaveBeenCalledWith(view);
  expect(host.ease).toHaveBeenCalledTimes(1);
});

test("a toilet near the sheet's edge is not visible to the camera as it is, one well above it is", () => {
  const spot = point(8.54, 47.37);
  // The camera's middle is the middle of the whole map, 300 px down; the sheet covers from 340.
  const cam = {
    cx: mercatorX(8.54),
    cy: mercatorY(47.37),
    zoom: 15,
    width: frame.width,
    height: frame.height,
  };
  const at = (py: number) => {
    const [mx, my] = unproject(
      cam,
      frame.width / 2,
      frame.height / 2 + (frame.height / 2 - py),
    );
    return { ...cam, cx: mx / WORLD, cy: my / WORLD };
  };
  expect(allVisible(at(200), frame, [spot], 40)).toBe(true);
  expect(allVisible(at(310), frame, [spot], 40)).toBe(false);
  expect(allVisible(at(380), frame, [spot], 0)).toBe(false);
});
