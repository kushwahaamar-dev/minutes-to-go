import { expect, test } from "vitest";
import { WORLD, type Toilet } from "../../src/core/types.ts";
import { whitePaper } from "../../src/look/index.ts";
import { furnish, paintOverlay } from "../../src/map/paint.ts";
import { cameraOf, latOfY, lonOfX, unproject } from "../../src/map/view.ts";

const cam = cameraOf({ lon: 8.54, lat: 47.37, zoom: 16 }, 390, 484);

function toilet(i: number, x: number, y: number): Toilet {
  return {
    id: `t${i}`,
    from: "list",
    name: "t",
    where: null,
    lon: lonOfX(x / WORLD),
    lat: latOfY(y / WORLD),
    kind: "street",
    working: true,
    note: null,
    hours: { raw: null, read: "none", seasons: [], holidays: null },
    access: "public",
    urinalOnly: false,
    free: true,
    price: null,
    stepFree: true,
    baby: false,
    touched: null,
    link: null,
  } as Toilet;
}

/** A canvas that records the rectangles filled, in CSS pixels. */
function recorder() {
  const filled: [number, number, number, number][] = [];
  const state: Record<string, unknown> = {};
  const ctx = new Proxy(state, {
    get(target, key: string) {
      if (key === "measureText") return (t: string) => ({ width: t.length * 6 });
      if (key === "getTransform") return () => ({ a: 2 });
      if (key === "fillRect")
        return (x: number, y: number, w: number, h: number) =>
          filled.push([x, y, x + w, y + h]);
      if (key in target) return target[key];
      return () => undefined;
    },
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, filled };
}

test("no mark is drawn under the credit or the buttons, and the one next to them still is", () => {
  const furniture = furnish();
  // a toilet in the corner under the credit, one at the right edge under the buttons, one in the open
  const spots: [number, number][] = [
    [30, 470],
    [370, 40],
    [200, 240],
  ];
  furniture.marks.setToilets(
    spots.map(([px, py], i) => {
      const [x, y] = unproject(cam, px, py);
      return toilet(i, x, y);
    }),
  );
  furniture.marks.setStates(["open", "open", "open"]);
  furniture.clear = [
    [0, 466, 250, 484],
    [330, 8, 382, 120],
  ];
  const { ctx, filled } = recorder();
  paintOverlay(ctx, cam, furniture, whitePaper);
  expect(filled.length).toBeGreaterThan(0);
  for (const f of filled)
    for (const c of furniture.clear)
      expect(f[0] < c[2] && f[2] > c[0] && f[1] < c[3] && f[3] > c[1]).toBe(false);
  // the one in the open is drawn: a frame and four panes
  expect(
    filled.filter((f) => f[0] > 170 && f[2] < 230 && f[1] > 210 && f[3] < 270),
  ).toHaveLength(5);
  // and a tap under the credit does not mean the hidden mark
  expect(furniture.marks.hit(whitePaper, cam, 30, 470)).toBeNull();
});
