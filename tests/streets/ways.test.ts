import { describe, expect, test } from "vitest";
import { barriersOf } from "../../data/streets/barriers.ts";
import { metresPerUnit } from "../../data/streets/geo.ts";
import { Router, incidence } from "../../data/streets/graph.ts";
import { prepare } from "../../data/streets/prepare.ts";
import type { OsmWay, Tags } from "../../data/streets/source.ts";
import { mercator } from "../../data/streets/geo.ts";
import { LAT0, LON0, lonlat, way } from "./map.ts";

const mpu = metresPerUnit(mercator(LON0, LAT0)[1]);

const prep = (ways: OsmWay[]) =>
  prepare({ ways, squares: [], gates: [], border: null }, mpu);

describe("a way that has only a level", () => {
  const street = way({ highway: "footway", name: "Ouest" }, [-100, 0], [0, 0]);

  test("is indoors when it meets no underpass or bridge", () => {
    const corridor = way({ highway: "footway", level: "-1" }, [0, 0], [40, 0]);
    const p = prep([street, corridor]);
    expect(p.dropped.get("level only")).toBe(1);
    expect(p.vertexOf.has(corridor.nodes[1]!)).toBe(false);
  });

  test("is the ramp that goes on from an underpass, so the streets either side are one piece", () => {
    const under = way(
      { highway: "footway", tunnel: "yes", layer: "-1" },
      [0, 0],
      [60, 0],
    );
    const ramp = way({ highway: "footway", level: "-1" }, [60, 0], [80, 0]);
    const east = way({ highway: "footway", name: "Est" }, [80, 0], [180, 0]);
    const p = prep([street, under, ramp, east]);
    const router = new Router(p.graph, incidence(p.graph));
    const walk = router.between(
      p.vertexOf.get(street.nodes[0]!)!,
      p.vertexOf.get(east.nodes[1]!)!,
      1000,
    );
    expect(walk).toBeCloseTo(280, 0);
    expect(p.dropped.get("level only")).toBeUndefined();
    const cut = prep([street, under, east]);
    const apart = new Router(cut.graph, incidence(cut.graph)).between(
      cut.vertexOf.get(street.nodes[0]!)!,
      cut.vertexOf.get(east.nodes[1]!)!,
      1000,
    );
    expect(apart).toBe(Infinity);
  });
});

describe("roads nobody walks along", () => {
  const road = (tags: Tags) => way({ name: "R", ...tags }, [0, 0], [300, 0]);
  const count = (tags: Tags) => barriersOf([road(tags)], mpu, null).first.length - 1;

  test("motorways and cars-only roads at ground level are barriers", () => {
    expect(count({ highway: "motorway" })).toBe(1);
    expect(count({ highway: "motorway_link" })).toBe(1);
    expect(count({ highway: "trunk", motorroad: "yes" })).toBe(1);
    expect(count({ highway: "primary", expressway: "yes" })).toBe(1);
  });

  test("a way that people may walk on, or that passes over or under them, is not", () => {
    expect(count({ highway: "residential" })).toBe(0);
    expect(count({ highway: "trunk", sidewalk: "both" })).toBe(0);
    expect(count({ highway: "motorway", foot: "yes" })).toBe(0);
    expect(count({ highway: "motorway", bridge: "yes", layer: "1" })).toBe(0);
    expect(count({ highway: "motorway", tunnel: "yes", layer: "-1" })).toBe(0);
  });

  test("the part of a long road far outside the border is left out", () => {
    const long = way({ highway: "motorway" }, [0, 0], [2000, 0], [4000, 0], [20000, 0]);
    const [x0, y0] = mercator(...lonlat(0, -500));
    const [x1, y1] = mercator(...lonlat(1000, 500));
    const b = barriersOf([long], mpu, [x0, Math.min(y0, y1), x1, Math.max(y0, y1)]);
    expect(b.first.length - 1).toBe(1);
    expect(Math.max(...b.x)).toBeLessThan(mercator(...lonlat(2500, 0))[0]);
  });
});
