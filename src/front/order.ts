export interface Placed {
  lon: number;
  lat: number;
}

/** Toilet indexes from the west of the city to the east. Ties keep the list's order. */
export const westToEast = (toilets: readonly Placed[]): number[] =>
  toilets.map((_, i) => i).sort((a, b) => toilets[a]!.lon - toilets[b]!.lon || a - b);

/**
 * The toilet at each place, filling one column after another from the west. Inside a
 * column the northern ones stand on top. The order of the columns never depends on the hour.
 */
export function arrange(
  toilets: readonly Placed[],
  west: readonly number[],
  rows: number,
): number[] {
  const out: number[] = [];
  for (let from = 0; from < west.length; from += rows)
    out.push(
      ...west
        .slice(from, from + rows)
        .sort((a, b) => toilets[b]!.lat - toilets[a]!.lat || a - b),
    );
  return out;
}
