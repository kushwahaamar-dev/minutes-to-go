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

test("a tap within 22 px of a mark is on it, one beyond is not", () => {
  const marks = setup([at(0, "open")]);
  expect(marks.hit(day, cam, 200 + 21, 200)).toBe(0);
  expect(marks.hit(day, cam, 200 + 23, 200)).toBe(null);
  expect(marks.hit(day, cam, 200, 200 - 21)).toBe(0);
});

test("a tap between two marks goes to the nearer one", () => {
  const marks = setup([at(-30, "open"), at(30, "open")]);
  expect(marks.hit(day, cam, 190, 200)).toBe(0);
  expect(marks.hit(day, cam, 212, 200)).toBe(1);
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
