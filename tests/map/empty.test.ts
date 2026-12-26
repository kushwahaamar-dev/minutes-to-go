import { expect, test } from "vitest";
import { WORLD, type Toilet } from "../../src/core/types.ts";
import { emptiness, type Nothing } from "../../src/map/empty.ts";
import { Marks } from "../../src/map/marks.ts";
import { withView } from "../../src/map/framing.ts";
import { cameraOf, latOfY, lonOfX, unproject } from "../../src/map/view.ts";

const view = { lon: 8.54, lat: 47.37, zoom: 14 };
const cam = cameraOf(view, 400, 600);
const need = { minutes: 10, pace: 1.2, stepFree: false, free: false, baby: false };
const none = { top: 0, right: 0, bottom: 0, left: 0 };

/** A toilet this many metres east and north of the middle of the view. */
function marksWith(spots: [number, number, "open" | "shut"][]) {
  const [cx, cy] = unproject(cam, 200, 300);
  const perMetre = WORLD / (40075016.686 * Math.cos((view.lat * Math.PI) / 180));
  const marks = new Marks();
  marks.setToilets(
    spots.map(([east, north], i) => {
      const x = cx + east * perMetre;
      const y = cy - north * perMetre;
      return {
        id: `t${i}`,
        from: "list",
        name: `Toilet ${i}`,
        lon: lonOfX(x / WORLD),
        lat: latOfY(y / WORLD),
        urinalOnly: false,
      } as Toilet;
    }),
  );
  marks.setStates(spots.map((s) => s[2]));
  return marks;
}

function heard(marks: Marks, insets = none): (Nothing | null)[] {
  const got: (Nothing | null)[] = [];
  const watch = emptiness();
  watch.on((n) => got.push(n));
  watch.look(marks, cam, need, insets);
  return got;
}

test("a view with a toilet listed as open in it has nothing to say", () => {
  expect(heard(marksWith([[100, 100, "open"]]))).toEqual([]);
});

test("an empty view names the nearest toilet listed as open, how far and which way", () => {
  const [nothing] = heard(
    marksWith([
      [0, 4000, "open"],
      [-9000, 0, "open"],
      [0, 500, "shut"],
    ]),
  );
  expect(nothing?.count).toBe(2);
  expect(nothing?.nearest?.toilet).toBe(0);
  expect(nothing?.nearest?.octant).toBe(0);
  expect(nothing?.nearest?.metres).toBeGreaterThan(3900);
  expect(nothing?.nearest?.metres).toBeLessThan(4100);
});

test("the way is one of eight, clockwise from north", () => {
  const way = (east: number, north: number) =>
    heard(marksWith([[east, north, "open"]]))[0]?.nearest?.octant;
  expect([way(0, 5000), way(5000, 5000), way(5000, 0), way(5000, -5000)]).toEqual([
    0, 1, 2, 3,
  ]);
  expect([way(0, -5000), way(-5000, -5000), way(-5000, 0), way(-5000, 5000)]).toEqual([
    4, 5, 6, 7,
  ]);
});

test("when nothing is listed as open anywhere it says so without a nearest", () => {
  expect(heard(marksWith([[0, 4000, "shut"]]))[0]).toEqual({ count: 0, nearest: null });
});

test("it speaks again only when the answer changes", () => {
  const marks = marksWith([[0, 4000, "open"]]);
  const got: (Nothing | null)[] = [];
  const watch = emptiness();
  watch.on((n) => got.push(n));
  watch.look(marks, cam, need, none);
  watch.look(marks, cam, need, none);
  expect(got.length).toBe(1);
});

test("the view and a toilet outside it are shown together", () => {
  const frame = { width: 400, height: 600, insets: none };
  const [cx, cy] = unproject(cam, 200, 300);
  const far = { x: cx + 3_000_000, y: cy - 2_000_000 };
  const box = withView(cam, frame, far);
  const [x0, y0] = unproject(cam, 0, 0);
  const [, y1] = unproject(cam, 400, 600);
  expect(box).toEqual({ x0, y0: far.y, x1: far.x, y1 });
  expect(box.y0).toBeLessThan(y0);
});
