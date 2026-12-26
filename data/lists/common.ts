import type { CityList, Toilet, ToiletKind } from "../../src/core/types.ts";

export function yesNo(v: unknown, yes: string[], no: string[]): boolean | null {
  const s = String(v ?? "")
    .trim()
    .toLowerCase();
  return yes.includes(s) ? true : no.includes(s) ? false : null;
}

/** Throws when a column the adapter relies on is in no row: the owner changed the list. */
export function expectColumns(rows: Record<string, unknown>[], columns: string[]): void {
  const seen = new Set<string>();
  for (const row of rows) for (const k of Object.keys(row)) seen.add(k);
  const missing = columns.filter((c) => !seen.has(c));
  if (missing.length > 0) throw new Error(`columns gone: ${missing.join(", ")}`);
}

export const day = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/** Ids from the source where it has them; otherwise name and place, numbered when they repeat. */
export function idFor(
  prefix: string,
  name: string,
  lon: number,
  lat: number,
  taken: Set<string>,
): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const base = `${prefix}-${slug}-${lat.toFixed(4)}-${lon.toFixed(4)}`;
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

/**
 * Some lists give one toilet twice: same name, same spot. Keeps one of each pair, the one
 * whose hours we can read when only one of them has such hours.
 */
export function mergeTwins(toilets: Toilet[]): Toilet[] {
  const kept = new Map<string, Toilet>();
  for (const t of toilets) {
    const key = `${t.name.trim().toLowerCase()}|${t.lat.toFixed(5)}|${t.lon.toFixed(5)}`;
    const had = kept.get(key);
    if (!had || (had.hours.read !== "read" && t.hours.read === "read")) kept.set(key, t);
  }
  const keep = new Set(kept.values());
  return toilets.filter((t) => keep.has(t));
}

export type Kind = ToiletKind;

/** One toilet to a line, sorted by id, so a night with no change leaves no diff. */
export function serialise(list: CityList): string {
  const toilets = [...list.toilets].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
  const lines = toilets.map((t) => JSON.stringify(t));
  return (
    `{"city":${JSON.stringify(list.city)},"list":${JSON.stringify(list.list)},"toilets":[\n` +
    lines.join(",\n") +
    "\n]}\n"
  );
}
