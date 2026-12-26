import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import type {
  Extract,
  GroundIn,
  OsmArea,
  OsmPoint,
  OsmSquare,
  OsmWay,
} from "./source.ts";

/** Reads what read.py wrote. */
export async function loadExtract(
  path: string,
): Promise<Extract & { lon0: number; lat0: number }> {
  const out = {
    city: "",
    made: "",
    lon0: 0,
    lat0: 0,
    ground: [] as GroundIn[],
    ways: [] as OsmWay[],
    squares: [] as OsmSquare[],
    points: [] as OsmPoint[],
    areas: [] as OsmArea[],
  };
  const lines = createInterface({
    input: createReadStream(path).pipe(createGunzip()),
    crlfDelay: Infinity,
  });
  for await (const line of lines) {
    if (!line) continue;
    const o = JSON.parse(line);
    switch (o.t) {
      case "head":
        Object.assign(out, { city: o.city, made: o.made, lon0: o.lon0, lat0: o.lat0 });
        break;
      case "ground":
        out.ground.push(o);
        break;
      case "way":
        out.ways.push(o);
        break;
      case "square":
        out.squares.push(o);
        break;
      case "node":
        out.points.push(o);
        break;
      case "area":
        out.areas.push({
          kind: o.kind,
          name: o.name,
          lon: o.lon,
          lat: o.lat,
          m2: o.m2,
          tags: o.tags,
        });
        break;
    }
  }
  return out;
}
