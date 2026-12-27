import { describe, expect, test } from "vitest";
import { barriersOf } from "../../data/streets/barriers.ts";
import { foldPavements } from "../../data/streets/fold.ts";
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

describe("ways on different levels that share a node", () => {
  /** The walk between the first node of the first way and the last node of the last one. */
  const across = (...ways: OsmWay[]): number => {
    const p = prep(ways);
    return new Router(p.graph, incidence(p.graph)).between(
      p.vertexOf.get(ways[0]!.nodes[0]!)!,
      p.vertexOf.get(ways.at(-1)!.nodes.at(-1)!)!,
      2000,
    );
  };
  const west = way({ highway: "footway" }, [0, 0], [50, 0]);
  const east = way({ highway: "footway" }, [150, 0], [200, 0]);

  test("meet where a bridge goes on as an underpass", () => {
    const over = way(
      { highway: "footway", bridge: "yes", layer: "1" },
      [50, 0],
      [100, 0],
    );
    const under = way(
      { highway: "footway", tunnel: "yes", layer: "-1" },
      [100, 0],
      [150, 0],
    );
    expect(across(west, over, under, east)).toBeCloseTo(200, 0);
  });

  test("meet where stairs come up to the middle of a bridge", () => {
    const deck = way(
      { highway: "footway", bridge: "yes", layer: "1" },
      [50, 0],
      [100, 0],
      [150, 0],
    );
    const stairs = way({ highway: "steps" }, [100, 0], [100, 40]);
    expect(across(west, deck, stairs)).toBeCloseTo(140, 0);
  });

  test("meet where a crossing is drawn a level below the street", () => {
    const street = way({ highway: "residential" }, [0, 0], [100, 0], [200, 0]);
    const crossing = way(
      { highway: "footway", footway: "crossing", layer: "-1" },
      [100, -10],
      [100, 0],
      [100, 10],
    );
    expect(across(street, crossing)).toBeCloseTo(110, 0);
  });

  test("do not meet where a bridge and the street under it both go on", () => {
    const street = way({ highway: "residential" }, [0, 0], [100, 0], [200, 0]);
    const bridge = way(
      { highway: "footway", bridge: "yes", layer: "1" },
      [100, -40],
      [100, 0],
      [100, 40],
    );
    expect(across(street, bridge)).toBe(Infinity);
  });
});

describe("a pavement along a street", () => {
  const link = (x: number) => way({ highway: "footway" }, [x, 0], [x, 6]);
  const pavement = way({ highway: "footway", footway: "sidewalk" }, [0, 6], [230, 6]);
  /** The walk from the west end to the east end once pavements are folded, and how many are left. */
  const folded = (...streets: OsmWay[]): { walk: number; left: number } => {
    const p = prep([...streets, link(0), pavement, link(230)]);
    foldPavements(p.graph, mpu);
    return {
      walk: new Router(p.graph, incidence(p.graph)).between(
        p.vertexOf.get(streets[0]!.nodes[0]!)!,
        p.vertexOf.get(streets.at(-1)!.nodes.at(-1)!)!,
        2000,
      ),
      left: p.graph.edges.filter((e) => e.live && e.role === "sidewalk").length,
    };
  };

  test("comes out where the street makes the same walk", () => {
    const { walk, left } = folded(way({ highway: "residential" }, [0, 0], [230, 0]));
    expect(walk).toBeCloseTo(230, 0);
    expect(left).toBe(0);
  });

  test("stays where it is the only link from one street to the next", () => {
    const { walk, left } = folded(
      way({ highway: "residential" }, [0, 0], [100, 0]),
      way({ highway: "residential" }, [130, 0], [230, 0]),
    );
    expect(walk).toBeCloseTo(242, 0);
    expect(left).toBe(1);
  });
});

describe("a gate on a way", () => {
  /** The walk from one end of a 200 m path to the other, with a gate half way. */
  const past = (tags: Tags): number => {
    const path = way({ highway: "footway" }, [0, 0], [100, 0], [200, 0]);
    const [lon, lat] = lonlat(100, 0);
    const id = path.nodes[1]!;
    const gate = {
      id,
      osm: `node/${id}`,
      lon,
      lat,
      tags: { barrier: "gate", ...tags },
      ts: "2026-01-01",
    };
    const p = prepare({ ways: [path], squares: [], gates: [gate], border: null }, mpu);
    return new Router(p.graph, incidence(p.graph)).between(
      p.vertexOf.get(path.nodes[0]!)!,
      p.vertexOf.get(path.nodes[2]!)!,
      1000,
    );
  };

  test("stops people when it is locked or private", () => {
    expect(past({ locked: "yes" })).toBe(Infinity);
    expect(past({ access: "private" })).toBe(Infinity);
    expect(past({ access: "no" })).toBe(Infinity);
    expect(past({ foot: "no" })).toBe(Infinity);
    expect(past({ foot: "customers" })).toBe(Infinity);
    expect(past({ access: "yes", foot: "private" })).toBe(Infinity);
  });

  test("lets people through when it says so, whatever it says about cars", () => {
    expect(past({})).toBeCloseTo(200, 0);
    // the swing gate at the end of Rue Jean Fabre in Lyon
    expect(past({ barrier: "swing_gate", foot: "yes", locked: "yes" })).toBeCloseTo(
      200,
      0,
    );
    expect(past({ access: "private", foot: "yes" })).toBeCloseTo(200, 0);
    expect(past({ access: "no", foot: "designated", locked: "yes" })).toBeCloseTo(200, 0);
  });

  test("is no wall when it is a locked boom: people walk round it", () => {
    expect(past({ barrier: "lift_gate", locked: "yes" })).toBeCloseTo(200, 0);
    expect(past({ barrier: "swing_gate", locked: "yes" })).toBeCloseTo(200, 0);
    expect(past({ barrier: "lift_gate", access: "private" })).toBe(Infinity);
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
