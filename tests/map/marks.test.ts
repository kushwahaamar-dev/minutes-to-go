import { expect, test } from "vitest";
import { WORLD, type Toilet } from "../../src/core/types.ts";
import { Marks } from "../../src/map/marks.ts";
import { day } from "../../src/map/themes.ts";
import { cameraOf, latOfY, lonOfX, project, unproject } from "../../src/map/view.ts";

const at = (east: number, state: "open" | "unsure" | "shut" | "out") => ({ east, state });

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
  };
}

const view = { lon: 8.54, lat: 47.37, zoom: 16.5 };
const cam = cameraOf(view, 400, 400);
const [cx, cy] = unproject(cam, 200, 200);

function setup(spec: ReturnType<typeof at>[]) {
  const marks = new Marks();
  // east in screen pixels from the middle of the picture
  const toilets = spec.map((s, i) => {
    const [x, y] = unproject(cam, 200 + s.east, 200);
    return toilet(i, x, y);
  });
  marks.setToilets(toilets);
  marks.setStates(spec.map((s) => s.state));
  return marks;
}

test("projection and its inverse agree", () => {
  const [px, py] = project(cam, cx + 1000, cy - 500);
  const [x, y] = unproject(cam, px, py);
  expect(x).toBeCloseTo(cx + 1000, 3);
  expect(y).toBeCloseTo(cy - 500, 3);
});

test("a tap within 16 px of a mark is on it, one beyond is not", () => {
  const marks = setup([at(0, "open")]);
  expect(marks.hit(day, cam, 200 + 15, 200)).toBe(0);
  expect(marks.hit(day, cam, 200 + 17, 200)).toBe(null);
  expect(marks.hit(day, cam, 200, 200 - 15)).toBe(0);
});

test("a tap between two marks goes to the nearer one", () => {
  const marks = setup([at(-30, "open"), at(30, "open")]);
  expect(marks.hit(day, cam, 185, 200)).toBe(0);
  expect(marks.hit(day, cam, 215, 200)).toBe(1);
});

test("two marks never sit closer than the gap, and the open one wins", () => {
  const marks = setup([at(0, "shut"), at(10, "open")]);
  const placed = marks.place(day, cam);
  expect(placed.map((p) => p.index)).toEqual([1]);
});

test("shut marks wait until you are close", () => {
  const marks = setup([at(0, "shut"), at(100, "open")]);
  const far = cameraOf({ ...view, zoom: 13 }, 400, 400);
  expect(marks.place(day, far).map((p) => p.state)).toEqual(["open"]);
  expect(
    marks
      .place(day, cam)
      .map((p) => p.state)
      .sort(),
  ).toEqual(["open", "shut"]);
});

test("a mark that is not drawn cannot be tapped", () => {
  const marks = setup([at(0, "out")]);
  const far = cameraOf({ ...view, zoom: 13 }, 400, 400);
  expect(marks.hit(day, far, 200, 200)).toBe(null);
});

test("with few windows listed as open each is drawn larger, so that they can be counted", () => {
  const few = setup([at(0, "open"), at(200, "shut")]);
  const many = setup(
    Array.from({ length: 150 }, (_, i) => at(-190 + (i % 15) * 26, "open")),
  );
  const size = (marks: Marks) =>
    marks.place(day, cam).find((p) => p.state === "open")!.size;
  expect(size(few)).toBeGreaterThan(size(many));
});

test("far out no two marks overlap, however many there are, and open ones are kept first", () => {
  const spec = Array.from({ length: 400 }, (_, i) =>
    at(-190 + (i % 20) * 19, i % 5 === 0 ? "open" : "unsure"),
  );
  const marks = setup(spec);
  const far = cameraOf({ ...view, zoom: 13 }, 400, 400);
  const placed = marks.place(day, far);
  for (const a of placed)
    for (const b of placed)
      if (a !== b) expect(Math.hypot(a.px - b.px, a.py - b.py)).toBeGreaterThan(a.size);
  expect(placed.filter((p) => p.state === "open").length).toBeGreaterThan(0);
  expect(placed.length).toBeLessThan(spec.length);
});

test("urinals are drawn smaller than toilets", () => {
  const marks = new Marks();
  const [x, y] = unproject(cam, 200, 200);
  const [x2, y2] = unproject(cam, 300, 200);
  marks.setToilets([toilet(0, x, y), { ...toilet(1, x2, y2), urinalOnly: true }]);
  marks.setStates(["open", "open"]);
  const [a, b] = marks.place(day, cam);
  expect(b!.size).toBeLessThan(a!.size);
});

test("a view is empty when no toilet listed as open stands in it or near enough to light a street in it", () => {
  const metresPerPx =
    (40075016.686 * Math.cos((view.lat * Math.PI) / 180)) / (512 * 2 ** view.zoom);
  const near = setup([at(200 + 50, "open")]);
  expect(near.openReaches(cam, 0)).toBe(false);
  expect(near.openReaches(cam, 60 * metresPerPx)).toBe(true);
  expect(setup([at(0, "unsure"), at(10, "shut")]).openReaches(cam, 1000)).toBe(false);
  expect(setup([at(0, "open")]).openReaches(cam, 0)).toBe(true);
});

test("the nearest toilet listed as open is found among the open ones only", () => {
  const marks = setup([
    at(-100, "shut"),
    at(300, "open"),
    at(-400, "open"),
    at(50, "unsure"),
  ]);
  expect(marks.nearestOpen(cx, cy)?.index).toBe(1);
  expect(marks.openOnes().map((m) => m.index)).toEqual([1, 2]);
  expect(setup([at(0, "shut")]).nearestOpen(cx, cy)).toBeUndefined();
});

test("a mark a name was drawn over is not hit by a tap", () => {
  const marks = setup([at(0, "unsure")]);
  expect(marks.hit(day, cam, 200, 200)).toBe(0);
  marks.hide([0]);
  expect(marks.hit(day, cam, 200, 200)).toBe(null);
  marks.hide([]);
  expect(marks.hit(day, cam, 200, 200)).toBe(0);
});

test("a hundred toilets listed as open or fewer are few, more are not", () => {
  const spots = (n: number) => Array.from({ length: n }, (_, i) => at(i * 3, "open"));
  expect(setup(spots(100)).fewOpen(day)).toBe(true);
  expect(setup(spots(101)).fewOpen(day)).toBe(false);
});
