import * as fc from "fast-check";
import { expect, test } from "vitest";
import { WORLD } from "../../src/core/types.ts";
import {
  STREET_ZOOM,
  WAY_SHARE,
  free,
  onScreen,
  unitsPerMetre,
  wayView,
  type Frame,
} from "../../src/map/framing.ts";
import {
  cameraOf,
  latOfY,
  lonOfX,
  mercatorX,
  mercatorY,
  type View,
} from "../../src/map/view.ts";

const LON = 4.832;
const LAT = 45.7578;
const frames: Frame[] = [
  { width: 390, height: 484, insets: { top: 0, right: 0, bottom: 0, left: 0 } },
  { width: 390, height: 844, insets: { top: 0, right: 0, bottom: 380, left: 0 } },
  { width: 360, height: 397, insets: { top: 0, right: 0, bottom: 200, left: 0 } },
  { width: 320, height: 204, insets: { top: 0, right: 0, bottom: 0, left: 0 } },
  { width: 1060, height: 703, insets: { top: 0, right: 0, bottom: 0, left: 0 } },
  { width: 1540, height: 883, insets: { top: 0, right: 0, bottom: 0, left: 0 } },
];

const at = (east: number, south: number) => ({
  x: mercatorX(LON) * WORLD + east * unitsPerMetre(LAT),
  y: mercatorY(LAT) * WORLD + south * unitsPerMetre(LAT),
});

/** Where the camera of a view puts a point on the map, counting the middle of the free part as its middle. */
function seen(view: View, frame: Frame, p: { x: number; y: number }) {
  return onScreen(view, frame, p.x, p.y);
}

function shape(view: View, frame: Frame, points: { x: number; y: number }[]) {
  const [x0, y0, x1, y1] = free(frame);
  const shown = points.map((p) => seen(view, frame, p));
  const xs = shown.map((s) => s[0]);
  const ys = shown.map((s) => s[1]);
  return {
    left: Math.min(...xs) - x0,
    right: x1 - Math.max(...xs),
    top: Math.min(...ys) - y0,
    bottom: y1 - Math.max(...ys),
    share: Math.max(
      (Math.max(...xs) - Math.min(...xs)) / (x1 - x0),
      (Math.max(...ys) - Math.min(...ys)) / (y1 - y0),
    ),
  };
}

/** The camera as the host reports it: its middle is the middle of the canvas, the free part's middle is lifted. */
const camOf = (view: View, frame: Frame) => {
  const { left, right, top, bottom } = frame.insets;
  const cam = cameraOf(view, frame.width, frame.height);
  const s = 512 * 2 ** view.zoom;
  return {
    ...cam,
    cx: cam.cx - (left - right) / 2 / s,
    cy: cam.cy - (top - bottom) / 2 / s,
  };
};

test("nothing moves when the camera already shows the whole way large enough", () => {
  const frame = frames[0]!;
  const view = { lon: LON, lat: LAT, zoom: 16.4 };
  const points = [at(-60, -10), at(60, 10)];
  expect(wayView(camOf(view, frame), frame, points, true)).toBeNull();
});

test("a city that fits on the screen still moves for a way of 300 metres, which then takes more than 45 percent", () => {
  for (const frame of frames) {
    const city = { lon: LON, lat: LAT, zoom: 12.3 };
    const points = [at(0, 0), at(180, 240)];
    const next = wayView(camOf(city, frame), frame, points, true);
    expect(next, `${frame.width}x${frame.height}`).not.toBeNull();
    expect(next!.zoom).toBeGreaterThan(14);
    expect(shape(next!, frame, points).share).toBeGreaterThanOrEqual(WAY_SHARE);
  }
});

test("a way of a few metres comes to street scale and no further", () => {
  for (const frame of frames) {
    const city = { lon: LON, lat: LAT, zoom: 12.3 };
    const points = [at(0, 0), at(3, 4)];
    const next = wayView(camOf(city, frame), frame, points, true)!;
    expect(next.zoom).toBe(STREET_ZOOM);
  }
});

test("after the move the way is whole in the free part, and takes 45 percent of it unless the zoom is that of a street", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...frames),
      fc.double({ min: 10, max: 19.5, noNaN: true }),
      fc.double({ min: -4000, max: 4000, noNaN: true }),
      fc.double({ min: -4000, max: 4000, noNaN: true }),
      fc.array(
        fc.record({
          east: fc.double({ min: -1500, max: 1500, noNaN: true }),
          south: fc.double({ min: -1500, max: 1500, noNaN: true }),
        }),
        { minLength: 1, maxLength: 6 },
      ),
      fc.boolean(),
      (frame, zoom, dx, dy, spots, way) => {
        const here = at(dx, dy);
        const start = { lon: lonOfX(here.x / WORLD), lat: latOfY(here.y / WORLD), zoom };
        const points = [at(0, 0), ...spots.map((s) => at(s.east, s.south))];
        const next = wayView(camOf(start, frame), frame, points, way);
        const end = next ?? start;
        // The camera was either right already, or it moved to what is right.
        if (!next) return;
        const s = shape(end, frame, points);
        for (const edge of [s.left, s.right, s.top, s.bottom])
          expect(edge).toBeGreaterThanOrEqual(15);
        if (way && end.zoom < STREET_ZOOM)
          expect(s.share).toBeGreaterThanOrEqual(WAY_SHARE);
        // the answer is stable: asked again from there it stays
        expect(wayView(camOf(end, frame), frame, points, way)).toBeNull();
      },
    ),
    { numRuns: 400 },
  );
});

test("someone who zoomed in on the way is not moved out of it", () => {
  const frame = frames[4]!;
  const points = [at(0, 0), at(40, 20)];
  const view = { lon: LON, lat: LAT, zoom: 19 };
  expect(wayView(camOf(view, frame), frame, points, true)).toBeNull();
});

test("a place alone is brought into view at street scale, and left where it is when it is in view", () => {
  const frame = frames[0]!;
  const far = wayView(
    camOf({ lon: LON, lat: LAT, zoom: 12 }, frame),
    frame,
    [at(3000, 0)],
    false,
  )!;
  expect(far.zoom).toBe(STREET_ZOOM);
  expect(
    wayView(camOf({ lon: LON, lat: LAT, zoom: 12 }, frame), frame, [at(10, 10)], false),
  ).toBeNull();
});
