import type { Numbers } from "../app/files.ts";

/** One city at one hour of the day the page shows. */
export interface Figure {
  city: string;
  hour: number;
  onTheList: number;
  listedAsOpen: number;
  /** Percent of walkable street length within ten minutes of a toilet listed as open. */
  streetsWithinTen: number;
}

/** The share of streets within ten minutes for one hour, from 0 to 1. */
export const shareWithinTen = (numbers: Numbers, id: string, hour: number) =>
  numbers.cities[id]?.days.wednesday?.[hour]?.all.within["10"]?.open;

/** The same as a whole percent, for the files. */
export function streetsWithinTen(
  numbers: Numbers,
  id: string,
  hour: number,
): number | undefined {
  const share = shareWithinTen(numbers, id, hour);
  return share === undefined ? undefined : Math.round(share * 100);
}

/** Every city at every hour of the day, as counted for the page. */
export function figuresOf(numbers: Numbers, names: Record<string, string>): Figure[] {
  return Object.entries(names).flatMap(([id, city]) =>
    Array.from({ length: 24 }, (_, hour) => ({
      city,
      hour,
      onTheList: numbers.cities[id]?.listed ?? 0,
      listedAsOpen: numbers.cities[id]?.days.wednesday?.[hour]?.all.open ?? 0,
      streetsWithinTen: streetsWithinTen(numbers, id, hour) ?? 0,
    })),
  );
}

const COLUMNS = [
  "city",
  "hour",
  "on_the_list",
  "listed_as_open",
  "streets_within_10_minutes_percent",
] as const;

const quote = (text: string) =>
  /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;

export function csvOf(figures: Figure[]): string {
  const rows = figures.map((f) =>
    [quote(f.city), f.hour, f.onTheList, f.listedAsOpen, f.streetsWithinTen].join(","),
  );
  return [COLUMNS.join(","), ...rows].join("\n") + "\n";
}

export function jsonOf(figures: Figure[]): string {
  return (
    JSON.stringify(
      figures.map((f) => ({
        city: f.city,
        hour: f.hour,
        [COLUMNS[2]]: f.onTheList,
        [COLUMNS[3]]: f.listedAsOpen,
        [COLUMNS[4]]: f.streetsWithinTen,
      })),
      null,
      1,
    ) + "\n"
  );
}
