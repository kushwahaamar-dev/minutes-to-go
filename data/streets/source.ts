/** What read.py hands over, one JSON line each. Positions are lon, lat. */
export type Tags = Record<string, string>;

export interface OsmWay {
  id: number;
  nodes: number[];
  xy: [number, number][];
  tags: Tags;
}

/** A pedestrian area or square: the first ring of each polygon is the outside, the rest are holes. Points are [node, lon, lat]. */
export interface OsmSquare {
  id: number;
  tags: Tags;
  polys: [number, number, number][][][];
}

export interface OsmPoint {
  id: number;
  /** "node/123", "way/456" or "relation/789". */
  osm: string;
  lon: number;
  lat: number;
  tags: Tags;
  /** Date of the last edit, "YYYY-MM-DD". */
  ts: string;
  /** Came from a way or relation: lon, lat is a point inside it. */
  area?: boolean;
}

/** A named park, water or similar area, with a point inside it and its size. */
export interface OsmArea {
  kind: "water" | "green" | "point";
  name: string;
  lon: number;
  lat: number;
  m2: number;
  tags: Tags;
}

export interface GroundIn {
  kind: "border" | "land" | "water" | "green";
  /** Polygons: [outer, hole, ...] with points [lon, lat]. */
  polys: [number, number][][][];
}

export interface Extract {
  city: string;
  made: string;
  ground: GroundIn[];
  ways: OsmWay[];
  squares: OsmSquare[];
  points: OsmPoint[];
  areas: OsmArea[];
}
