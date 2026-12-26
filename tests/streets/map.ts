/**
 * A small made-up district with the bad cases in it. Positions are metres east
 * and north of a point in Paris; tests/streets/network.test.ts says what the
 * network must make of it.
 *
 *   Rue Ouest      x = 0, y -60 .. 500, the spine everything hangs on
 *   Rue Haute      y = 0, x 0 .. 400 (and on to the square)
 *   Rue Sud/Nord   y = -60 / 60, x 0 .. 300, joined by a bridge and a tunnel
 *   Avenue Large   y = 200, x 0 .. 400 with a pavement on each side
 *   Rue Est        y = 300, Rue Dual y = 340 joined only by a crossing
 *   Rue Gate       x = 200, y 300 .. 500, two footpaths with gates
 *   Rue Frontiere  y = 100, leaves the city border at x = 700
 */
import type { Source } from "../../data/streets/prepare.ts";
import type { OsmPoint, OsmSquare, OsmWay, Tags } from "../../data/streets/source.ts";

export const LON0 = 2.35;
export const LAT0 = 48.85;

export function lonlat(x: number, y: number): [number, number] {
  return [LON0 + x / (111320 * Math.cos((LAT0 * Math.PI) / 180)), LAT0 + y / 110574];
}

const at = new Map<number, [number, number]>();
const named = new Map<string, number>();
let next = 1;

/** A node at x, y metres; asking again for the same place gives the same node. */
export function node(x: number, y: number): number {
  const key = `${x},${y}`;
  let id = named.get(key);
  if (id === undefined) {
    id = next++;
    named.set(key, id);
    at.set(id, [x, y]);
  }
  return id;
}

let wayId = 1000;
export function way(tags: Tags, ...points: [number, number][]): OsmWay {
  const nodes = points.map(([x, y]) => node(x, y));
  return { id: wayId++, nodes, xy: points.map(([x, y]) => lonlat(x, y)), tags };
}

const street = (name: string, ...p: [number, number][]) =>
  way({ highway: "residential", name }, ...p);
const foot = (tags: Tags, ...p: [number, number][]) =>
  way({ highway: "footway", ...tags }, ...p);

export function hand(): { source: Source; nodes: number } {
  const ways: OsmWay[] = [
    street(
      "Rue Ouest",
      [0, -60],
      [0, -30],
      [0, -28],
      [0, 0],
      [0, 60],
      [0, 100],
      [0, 200],
      [0, 300],
      [0, 400],
      [0, 450],
      [0, 500],
    ),
    street(
      "Rue Haute",
      [0, 0],
      [50, 0],
      [100, 0],
      [200, 0],
      [300, 0],
      [350, 0],
      [400, 0],
    ),
    street(
      "Rue Sud",
      [0, -60],
      [50, -60],
      [100, -60],
      [150, -60],
      [200, -60],
      [250, -60],
    ),
    street("Rue Nord", [0, 60], [50, 60], [150, 60], [250, 60]),

    // a bridge over Rue Haute and a tunnel under it: no node is shared with the street
    way(
      { highway: "footway", bridge: "yes", layer: "1", name: "Pont" },
      [150, -60],
      [150, 0],
      [150, 60],
    ),
    way(
      { highway: "residential", tunnel: "yes", layer: "-1", name: "Tunnel" },
      [250, -60],
      [250, 0],
      [250, 60],
    ),

    // a bridge that shares a node with the street below it, which is a mapping mistake
    way(
      { highway: "footway", bridge: "yes", layer: "1", name: "Pont Faux" },
      [50, -60],
      [50, 0],
      [50, 60],
    ),

    // the square, reached from four sides, the west side through Rue Haute
    way({ highway: "residential", name: "Rue de la Place" }, [400, 0], [500, 30]),
    foot({}, [560, 30], [640, 30]),
    foot({}, [530, 60], [530, 120]),
    foot({}, [530, 0], [530, -60]),
    street("Rue Ceinture", [530, -60], [640, -60], [640, 30], [640, 120], [530, 120]),

    // an avenue with a pavement each side, a crossing between them, and a path off the north one
    way(
      { highway: "tertiary", name: "Avenue Large" },
      [0, 200],
      [100, 200],
      [200, 200],
      [300, 200],
      [400, 200],
    ),
    foot(
      { footway: "sidewalk" },
      [10, 206],
      [100, 206],
      [200, 206],
      [300, 206],
      [390, 206],
    ),
    foot(
      { footway: "sidewalk" },
      [10, 194],
      [100, 194],
      [200, 194],
      [300, 194],
      [390, 194],
    ),
    foot({ footway: "crossing" }, [200, 194], [200, 206]),
    foot({}, [100, 206], [100, 260]),
    street("Rue du Chemin", [100, 260], [200, 260]),

    // two streets with a crossing as the only link between them
    street("Rue Est", [0, 300], [150, 300], [200, 300], [300, 300]),
    street("Rue Dual", [40, 340], [150, 340], [300, 340]),
    foot({ footway: "crossing" }, [150, 300], [150, 340]),

    // a private courtyard and an indoor passage
    way(
      { highway: "service", access: "private", name: "Cour" },
      [350, 0],
      [350, -40],
      [400, -40],
      [400, 0],
    ),
    foot({ indoor: "yes" }, [200, 0], [200, -30], [200, -60]),

    // two footpaths with a gate, shut and open
    street("Rue Gate", [200, 300], [200, 400], [200, 420], [200, 450], [200, 500]),
    foot({ name: "Allee Fermee" }, [0, 400], [100, 400], [200, 400]),
    foot({ name: "Allee Ouverte" }, [0, 450], [100, 450], [200, 450]),

    // steps between two streets
    street("Rue Bas", [200, 500], [260, 500]),
    way({ highway: "steps", name: "Escalier" }, [260, 500], [260, 440]),
    street("Rue Marche", [260, 440], [260, 420], [200, 420]),

    // leaves the border, and comes back in
    street("Rue Frontiere", [0, 100], [300, 100], [600, 100], [900, 100]),
    street(
      "Rue Boucle",
      [600, 100],
      [600, 300],
      [750, 300],
      [750, 350],
      [600, 350],
      [600, 420],
    ),
    street("Rue Sud-Est", [200, 420], [600, 420]),
    street("Rue Dehors", [1000, 0], [1050, 0]),

    // dead ends: 7 m is mapping debris, 25 m is a street
    street("Impasse Courte", [300, 0], [300, 7]),
    street("Impasse Longue", [100, 0], [100, 25]),

    // two junctions drawn 2 m apart
    street("Rue Quinze", [0, -30], [-60, -30]),
    street("Rue Seize", [0, -28], [-60, -28]),

    // a ring with one way in
    way(
      { highway: "residential", name: "Rond-Point" },
      [0, 100],
      ...ring(-30, 100, 30),
      [0, 100],
    ),
  ];

  const squareRing = (
    cx: number,
    cy: number,
    w: number,
    h: number,
    extra: [number, number][],
  ) => {
    const pts: [number, number][] = [
      [cx - w, cy - h],
      extra[0]!,
      [cx + w, cy - h],
      extra[1]!,
      [cx + w, cy + h],
      extra[2]!,
      [cx - w, cy + h],
      extra[3]!,
    ];
    return [...pts, pts[0]!].map(
      ([x, y]) => [node(x, y), ...lonlat(x, y)] as [number, number, number],
    );
  };
  const outer = squareRing(530, 30, 30, 30, [
    [530, 0],
    [560, 30],
    [530, 60],
    [500, 30],
  ]);
  const hole = [
    [520, 20],
    [540, 20],
    [540, 40],
    [520, 40],
    [520, 20],
  ].map(([x, y]) => [node(x!, y!), ...lonlat(x!, y!)] as [number, number, number]);
  const squares: OsmSquare[] = [
    {
      id: 5000,
      tags: { highway: "pedestrian", area: "yes", name: "Place" },
      polys: [[outer, hole]],
    },
  ];

  const gate = (x: number, y: number, tags: Tags): OsmPoint => ({
    id: node(x, y),
    osm: `node/${node(x, y)}`,
    lon: lonlat(x, y)[0],
    lat: lonlat(x, y)[1],
    tags: { barrier: "gate", ...tags },
    ts: "2026-01-01",
  });

  const border: [number, number][][][] = [
    [
      [
        [-100, -200],
        [700, -200],
        [700, 560],
        [-100, 560],
        [-100, -200],
      ].map(([x, y]) => lonlat(x!, y!)),
    ],
  ];
  return {
    source: {
      ways,
      squares,
      gates: [gate(100, 400, { access: "private" }), gate(100, 450, {})],
      border,
    },
    nodes: at.size,
  };
}

function ring(cx: number, cy: number, r: number): [number, number][] {
  return [1, 2, 3, 4, 5].map((k) => [
    cx + r * Math.cos((k * Math.PI) / 3),
    cy + r * Math.sin((k * Math.PI) / 3),
  ]);
}
