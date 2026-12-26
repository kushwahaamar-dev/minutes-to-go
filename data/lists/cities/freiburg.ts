import type { Hours, Interval, Season, Toilet, Week } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";

const DATA =
  "https://geoportal.freiburg.de/wfs/gmf_toiletten/gmf_toiletten?REQUEST=GetFeature&SRSNAME=EPSG:4326&SERVICE=WFS&VERSION=2.0.0&TYPENAMES=oeff_toiletten&OUTPUTFORMAT=geojson";
const META =
  "https://www.govdata.de/ckan/api/3/action/package_show?id=offentliche-toiletten-in-freiburg-i-bra2f69";

interface Feature {
  properties: {
    gid: number;
    ort: string | null;
    lage: string | null;
    oeffnet: string | null;
    schliesst: string | null;
    bemerkung: string | null;
    behindertengerecht: boolean | null;
  };
  geometry: { coordinates: [number, number] } | null;
}

const clock = (s: string | null): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec((s ?? "").trim());
  if (!m) return null;
  const minutes = Number(m[1]) * 60 + Number(m[2]);
  return minutes <= 1440 ? minutes : null;
};

/**
 * The list gives each toilet one daily span in two columns, "oeffnet" and "schliesst"
 * ("10:00", "23:00"), and a note column, "bemerkung", which on 2026-12-26 holds either
 * "ganzjährig" (all year) or a date range written "15.05. - 15.10." (one toilet, Tiengen).
 * The service documents none of these columns beyond their names. Any other note, or a time
 * that is not a clock time, leaves the hours unread rather than guessed. The span applies
 * every day of the week; the list says nothing of public holidays.
 */
/** "MM-DD" a day later or earlier; 29 February counts as a day. */
function shiftDay(md: string, by: number): string {
  const at = new Date(
    Date.UTC(2024, Number(md.slice(0, 2)) - 1, Number(md.slice(3)) + by),
  );
  return at.toISOString().slice(5, 10);
}
const nextDay = (md: string) => shiftDay(md, 1);
const previousDay = (md: string) => shiftDay(md, -1);

export function freiburgHours(
  open: string | null,
  close: string | null,
  note: string | null,
): Hours {
  const raw =
    [open && close ? `${open.trim()}-${close.trim()}` : null, note?.trim()]
      .filter(Boolean)
      .join(", ") || null;
  const unread: Hours = { raw, read: "unread", seasons: [], holidays: null };
  if (!open && !close && !note) return { ...unread, read: "none" };
  const from = clock(open);
  let to = clock(close);
  if (from === null || to === null) return unread;
  if (to === 0) to = 1440;
  if (to <= from) to += 1440;
  const span: Interval = [from, to];
  const week = Array.from({ length: 7 }, () => [span]) as Week;
  const text = (note ?? "").trim().toLowerCase();
  const seasons: Season[] = [];
  if (text === "ganzjährig") {
    seasons.push({ week, outside: "shut" });
  } else {
    const range = /^(\d{2})\.(\d{2})\.\s*-\s*(\d{2})\.(\d{2})\.$/.exec(text);
    if (!range) return unread;
    const [, d1, m1, d2, m2] = range;
    const first = `${m1}-${d1}`;
    const last = `${m2}-${d2}`;
    seasons.push({ from: first, to: last, week, outside: "shut" });
    // The list says nothing about the rest of the year: not known, never shut.
    seasons.push({
      from: nextDay(last),
      to: previousDay(first),
      week: [[], [], [], [], [], [], []],
      outside: "unsure",
    });
  }
  return { raw, read: "read", seasons, holidays: null };
}

export const freiburg: Adapter = {
  city: "freiburg",
  // Freiburg im Breisgau with its outlying districts; the dataset's own box is
  // 7.661 to 7.932 east, 47.903 to 48.072 north.
  box: [7.62, 47.88, 7.97, 48.1],
  info: {
    title: "Öffentliche Toiletten in Freiburg i. Br.",
    owner: "Stadt Freiburg im Breisgau, Immobilienmanagement Freiburg (IMF)",
    url: "https://www.govdata.de/web/guest/suchen/-/details/offentliche-toiletten-in-freiburg-i-bra2f69",
    licence: "Datenlizenz Deutschland, Namensnennung, Version 2.0 (dl-de/by-2.0)",
    licenceUrl: "https://www.govdata.de/dl-de/by-2-0",
    credit:
      "Datengrundlage: Stadt Freiburg, www.freiburg.de, https://www.govdata.de/suche/daten/offentliche-toiletten-in-freiburg-i-bra2f69 (Datenlizenz Deutschland – Namensnennung – Version 2.0, dl-de/by-2-0, https://www.govdata.de/dl-de/by-2-0). Daten geändert: Öffnungszeiten in ein anderes Format übertragen.",
    report: "mailto:gmf@freiburg.de",
  },
  async fetch(get) {
    return { data: await get(DATA), meta: await get(META) };
  },
  parse(raw) {
    const features = (JSON.parse(raw.data!) as { features: Feature[] }).features;
    expectColumns(
      features.map((f) => f.properties as unknown as Record<string, unknown>),
      ["gid", "ort", "lage", "oeffnet", "schliesst", "bemerkung", "behindertengerecht"],
    );
    const pkg = (
      JSON.parse(raw.meta!) as {
        result?: {
          metadata_modified?: string;
          extras?: { key: string; value: string }[];
        };
      }
    ).result;
    // "modified" is the owner's date; "metadata_modified" is when the portal last harvested.
    const modified =
      pkg?.extras?.find((e) => e.key === "modified")?.value ?? pkg?.metadata_modified;
    const toilets: Toilet[] = [];
    for (const f of features) {
      const p = f.properties;
      const [lon, lat] = f.geometry?.coordinates ?? [NaN, NaN];
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      if (lon < freiburg.box[0] || lon > freiburg.box[2]) continue;
      if (lat < freiburg.box[1] || lat > freiburg.box[3]) continue;
      toilets.push({
        id: `freiburg-${p.gid}`,
        from: "list",
        name: (p.ort ?? "").trim() || "Öffentliche Toilette",
        where: p.lage?.trim() || null,
        lon,
        lat,
        kind: "other",
        // The list has no column for a toilet that is shut or out of order.
        working: true,
        note: null,
        hours: freiburgHours(p.oeffnet, p.schliesst, p.bemerkung),
        access: "public",
        urinalOnly: false,
        free: null,
        price: null,
        // behindertengerecht: "suitable for disabled people", not documented as step-free,
        // so only a "true" is taken and "false" stays null.
        stepFree: p.behindertengerecht === true ? true : null,
        baby: null,
        touched: null,
        link: null,
      });
    }
    return { toilets, changed: modified ? modified.slice(0, 10) : null };
  },
};
