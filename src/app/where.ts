import type { CityInfo } from "./state.ts";

/** Metres from a point to the nearest edge of a city's box, 0 inside it. */
function metresTo(city: CityInfo, lat: number, lon: number): number {
  const [west, south, east, north] = city.bbox ?? [
    city.lon,
    city.lat,
    city.lon,
    city.lat,
  ];
  const dLat = Math.max(south - lat, 0, lat - north);
  const dLon = Math.max(west - lon, 0, lon - east);
  const metresPerDegree = 111_320;
  return Math.hypot(
    dLat * metresPerDegree,
    dLon * metresPerDegree * Math.cos((lat * Math.PI) / 180),
  );
}

export type Elsewhere =
  | { kind: "in"; city: CityInfo }
  | { kind: "near"; city: CityInfo; metres: number }
  | { kind: "here" };

/**
 * Where a position is that is not on the streets of `current`: in another city the site has, or
 * outside them all with the nearest one and how far. A position inside the box of `current` itself
 * (a park, the water) is still "here".
 */
export function elsewhere(
  cities: CityInfo[],
  current: string,
  lat: number,
  lon: number,
): Elsewhere {
  const all = cities
    .map((city) => ({ city, metres: metresTo(city, lat, lon) }))
    .sort((a, b) => a.metres - b.metres);
  const inside = all.filter((c) => c.metres === 0);
  const other = inside.find((c) => c.city.id !== current);
  if (other) return { kind: "in", city: other.city };
  if (inside.length > 0 || all.length === 0) return { kind: "here" };
  return { kind: "near", ...all[0]! };
}
