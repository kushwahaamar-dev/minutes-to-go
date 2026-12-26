import { expect, test } from "vitest";
import { WORLD } from "../../src/core/types.ts";
import { around, viewFor, type Frame } from "../../src/map/framing.ts";
import { HEARTS, heartOf } from "../../src/map/hearts.ts";
import {
  cameraOf,
  mercatorX,
  mercatorY,
  project,
  unproject,
} from "../../src/map/view.ts";
import { realCity } from "../real.ts";

const none = { top: 0, right: 0, bottom: 0, left: 0 };

/** The map of a phone at 390x844 and at 360x740, of a laptop at 1440x900, of a big screen at 1920x1080. */
const FRAMES: Frame[] = [
  { width: 390, height: 484, insets: none },
  { width: 360, height: 397, insets: none },
  { width: 1060, height: 703, insets: none },
  { width: 1540, height: 883, insets: none },
];

/** Even-odd: inside the outline of the city and not inside one of its holes. */
function inside(rings: Int32Array[], x: number, y: number): boolean {
  let c = false;
  for (const r of rings)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const [xi, yi, xj, yj] = [r[i]!, r[i + 1]!, r[j]!, r[j + 1]!];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
  return c;
}

for (const [id, heart] of Object.entries(HEARTS)) {
  test(`the first view of ${id} is filled by the city and holds ${heart.name}`, async () => {
    const city = await realCity(id);
    // a city that is switched off has no files and no first view
    if (!city) return;
    const land = city.streets.ground.filter((g) => g.kind === "land");
    const middle = heartOf(id, { lat: 0, lon: 0 });
    for (const frame of FRAMES) {
      const view = viewFor(around(middle.lon, middle.lat, middle.metres), frame, 0);
      const cam = cameraOf(view, frame.width, frame.height);
      let city_ = 0;
      let all = 0;
      for (let px = 10; px < frame.width; px += 20)
        for (let py = 10; py < frame.height; py += 20) {
          const [x, y] = unproject(cam, px, py);
          all++;
          if (land.some((g) => inside(g.rings, x, y))) city_++;
        }
      const why = `${id} at ${frame.width}x${frame.height}`;
      expect(city_ / all, why).toBeGreaterThanOrEqual(0.86);
      const [px, py] = project(
        cam,
        mercatorX(heart.lon) * WORLD,
        mercatorY(heart.lat) * WORLD,
      );
      expect(px, why).toBeGreaterThan(frame.width * 0.1);
      expect(px, why).toBeLessThan(frame.width * 0.9);
      expect(py, why).toBeGreaterThan(frame.height * 0.1);
      expect(py, why).toBeLessThan(frame.height * 0.9);
    }
  });
}

test("Paris opens at the Louvre", () => {
  expect(HEARTS.paris).toMatchObject({ lat: 48.8606, lon: 2.3376 });
  expect(heartOf("paris", { lat: 0, lon: 0 })).toEqual({
    lat: 48.8606,
    lon: 2.3376,
    metres: 6000,
  });
});

test("a city without a chosen place opens on its middle, 6 km across", () => {
  expect(heartOf("nowhere", { lat: 1, lon: 2 })).toEqual({
    lat: 1,
    lon: 2,
    metres: 6000,
  });
});
