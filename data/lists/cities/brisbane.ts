import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { day, expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";

const DATA =
  "https://data.brisbane.qld.gov.au/api/explore/v2.1/catalog/datasets/public-toilets-in-brisbane/exports/json";
const META =
  "https://data.brisbane.qld.gov.au/api/explore/v2.1/catalog/datasets/public-toilets-in-brisbane";

/**
 * Brisbane City Council republishes the Commonwealth's National Public Toilet Map for its
 * own area (the council's text: "sourced from the National Public Toilet Map dataset
 * published on data.gov.au ... filtered to State = QLD and geographically to only include
 * toilets in the Brisbane City Council Local Government Area"). The column meanings are the
 * council's own field descriptions on the dataset page, quoted below where a code is mapped.
 * Every flag column holds the text "True" or "False".
 */
interface Row {
  facilityid: string;
  name: string;
  facilitytype: string | null;
  address1: string | null;
  town: string | null;
  latitude: number;
  longitude: number;
  keyrequired: string | null;
  mlak24: string | null;
  paymentrequired: string | null;
  accessnote: string | null;
  babychange: string | null;
  openinghours: string | null;
  openinghoursnote: string | null;
  accessible: string | null;
  toiletnote: string | null;
  url: string | null;
}

/** "facilitytype: Where the facility is located; airport, beach, ..." Values seen on 2026-12-26. */
const KINDS: Record<string, ToiletKind> = {
  "Park or reserve": "park",
  "Park or Reserve": "park",
  Beach: "park",
  "Camping ground": "park",
  "Caravan park": "park",
  Cemetery: "cemetery",
  "Train station": "station",
  "Train Station": "station",
  "Bus station": "station",
  Airport: "station",
  "Shopping centre": "building",
  "Community building": "building",
  "Sporting facility": "building",
  "Swimming pool": "building",
  "Food outlet": "building",
  "Car park": "other",
  "Service station": "other",
  Jetty: "other",
  Other: "other",
};

/** Places where the working day is long on purpose: a train station runs from before 5am to past 1am. */
const LONG_DAYS = new Set(["Train station", "Train Station", "Bus station", "Airport"]);

const flag = (v: string | null | undefined): boolean | null =>
  v === "True" ? true : v === "False" ? false : null;

const CLOSED_ALL_PH = /^closed on (?:all )?public holidays\.?$/im;

/**
 * "openinghours: When is the facility open", "openinghoursnote: Notes about the opening
 * hours". The reader copes with the "OPEN: " prefix. What it cannot read stays unread:
 * "OPEN: Daylight hours" (about 44 percent of entries), "OPEN: Variable hours", "OPEN: Venue
 * hours". "Currently closed" is the council's way of saying the toilet is shut: the caller
 * marks it not working.
 *
 * A span from morning to the small hours is real for a station (trains run until 1am or 2am)
 * and a typo anywhere else ("9am-5:30am" for a shopping centre), so outside stations a day
 * longer than 16 hours that ends after midnight is left unread.
 */
export function brisbaneHours(
  raw: string | null,
  note: string | null,
  kind: string | null,
): Hours {
  const hours = readHours(raw, "en");
  if (hours.read !== "read") return hours;
  const longDay = hours.seasons.some((s) =>
    s.week.some((d) => d.some(([a, b]) => b > 1440 && b - a > 16 * 60)),
  );
  if (longDay && !LONG_DAYS.has(kind ?? ""))
    return { ...hours, read: "unread", seasons: [] };
  // "Closed on public holidays." is the list speaking about holidays. "Closed Good Friday and
  // Christmas Day" is not enough to say anything about the rest.
  if (note && CLOSED_ALL_PH.test(note.trim())) return { ...hours, holidays: "shut" };
  return hours;
}

const OUT_OF_ORDER =
  /out of order|currently closed|temporarily closed|permanently closed/i;
const URINAL_ONLY = /urinal(?:s)? only|only (?:a )?urinal/i;
const CUSTOMERS =
  /customers? only|patrons? only|for customers|paying customers|members only/i;

export const brisbane: Adapter = {
  city: "brisbane",
  box: [152.65, -27.75, 153.5, -27.0],
  info: {
    title: "Public Toilets in Brisbane",
    owner:
      "Brisbane City Council (from the National Public Toilet Map, Australian Government Department of Health, Disability and Ageing)",
    url: "https://data.brisbane.qld.gov.au/explore/dataset/public-toilets-in-brisbane/",
    licence:
      "Creative Commons Attribution 4.0 (council's licence); source: Creative Commons Attribution 3.0 Australia",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    credit:
      "Data source: Department of Health and Aged Care, Australia, National Public Toilet Map, under a Creative Commons Attribution 3.0 Australia Licence, https://data.gov.au/data/dataset/national-public-toilet-map. © Brisbane City Council 2026 (the council filtered the source to Queensland and to the Brisbane City Council area, and updated the suburbs from the coordinates, based on Australian Bureau of Statistics data). Licence of the council's list: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Data changed: opening hours read into another format, entries at one spot merged.",
    report: "https://toiletmap.gov.au/",
  },
  async fetch(get) {
    return { data: await get(DATA), meta: await get(META) };
  },
  parse(raw) {
    const rows = JSON.parse(raw.data!) as Row[];
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "facilityid",
      "name",
      "facilitytype",
      "address1",
      "town",
      "latitude",
      "longitude",
      "keyrequired",
      "mlak24",
      "paymentrequired",
      "accessnote",
      "babychange",
      "openinghours",
      "openinghoursnote",
      "accessible",
      "toiletnote",
      "url",
    ]);
    const modified = (
      JSON.parse(raw.meta!) as { metas?: { default?: { modified?: string } } }
    ).metas?.default?.modified;
    const toilets: Toilet[] = [];
    for (const r of rows) {
      if (!Number.isFinite(r.latitude) || !Number.isFinite(r.longitude)) continue;
      const notes = [r.toiletnote, r.openinghoursnote, r.accessnote]
        .filter(Boolean)
        .join(" ");
      const closedByHours = /^currently closed$/i.test((r.openinghours ?? "").trim());
      const outOfOrder = OUT_OF_ORDER.test(
        `${r.toiletnote ?? ""} ${r.openinghoursnote ?? ""}`,
      );
      const working = !closedByHours && !outOfOrder;
      // keyrequired: "Is a key required"; mlak24: "Is Master Locksmiths Access Key (MLAK) required
      // to access the facility at any time". Either way it is not a door anyone can walk through.
      // A food outlet is a venue's toilet, so it is "ask".
      const access = CUSTOMERS.test(notes)
        ? "customers"
        : flag(r.keyrequired) || flag(r.mlak24) || r.facilitytype === "Food outlet"
          ? "ask"
          : "public";
      const paid = flag(r.paymentrequired);
      toilets.push({
        id: `bne-${r.facilityid}`,
        from: "list",
        name: r.name,
        where: [r.address1, r.town].filter(Boolean).join(", ") || null,
        lon: r.longitude,
        lat: r.latitude,
        kind: KINDS[r.facilitytype ?? ""] ?? "other",
        working,
        note: working
          ? null
          : [closedByHours ? "Currently closed" : null, r.openinghoursnote, r.toiletnote]
              .filter((x) => x && (closedByHours || OUT_OF_ORDER.test(x)))
              .join(". ")
              .replace(/\s+/g, " ")
              .trim(),
        hours: brisbaneHours(r.openinghours, r.openinghoursnote, r.facilitytype),
        access,
        urinalOnly: URINAL_ONLY.test(notes),
        // paymentrequired: "Is there a fee to use the facility". False is the list saying free.
        free: paid === null ? null : !paid,
        price: null,
        // accessible: "Is there an accessible toilet available". The list has no step-free column.
        stepFree: flag(r.accessible) ? true : null,
        // babychange: "Does this include a baby change facility"
        baby: flag(r.babychange),
        touched: null,
        link: r.url,
      });
    }
    return { toilets, changed: modified ? day(Date.parse(modified)) : null };
  },
};
