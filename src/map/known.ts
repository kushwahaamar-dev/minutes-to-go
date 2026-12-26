import type { Label, Spot } from "../core/types.ts";
import { WORLD } from "../core/types.ts";
import { plainName } from "./labels.ts";
import { mercatorX, mercatorY } from "./view.ts";

/**
 * The names a visitor looks for first: the water and the places they have heard of. Each is
 * found by its exact text among the city's places or its names, so a name the file spells
 * differently is simply not there (`tests/map/known.test.ts` says which). A name with `at`
 * has no place in the file and sits where it is told, in latitude and longitude.
 */
export interface Known {
  text: string;
  /** What to write when the file's own name is long. */
  show?: string;
  at?: [lat: number, lon: number];
  kind?: "water";
}

export interface Named extends Label {
  known: true;
}

/** The known places of a city. The list is a file of its own, fetched when it is asked for. */
export async function knownPlaces(city: string): Promise<readonly Known[]> {
  return (await import("./knownPlaces.ts")).KNOWN[city] ?? [];
}

/** The known names among a city's places and names, most important first. */
export function knownNames(
  places: readonly Known[],
  labels: Label[],
  spots: Spot[],
): Named[] {
  const out: Named[] = [];
  places.forEach((k, i) => {
    let x: number;
    let y: number;
    if (k.at) {
      x = mercatorX(k.at[1]) * WORLD;
      y = mercatorY(k.at[0]) * WORLD;
    } else {
      const found =
        labels.find((l) => l.text === k.text || plainName(l.text) === k.text) ??
        spots.find((s) => s.kind !== "street" && s.text === k.text);
      if (!found) return;
      x = found.x;
      y = found.y;
    }
    out.push({
      text: k.show ?? k.text,
      x,
      y,
      kind: k.kind === "water" ? "water" : "district",
      rank: -10 + i * 0.01,
      known: true,
    });
  });
  return out;
}
