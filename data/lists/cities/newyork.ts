import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { day, expectColumns, idFor, yesNo } from "../common.ts";
import { readHours } from "../hours.ts";

const DATA = "https://data.cityofnewyork.us/resource/i7jb-7jku.json?$limit=5000";
const META = "https://data.cityofnewyork.us/api/views/i7jb-7jku.json";

/**
 * The list gives most parks "8am-4pm, Open later seasonally" and no months. The Parks
 * Department says the same on https://www.nycgovparks.org/facilities/restrooms:
 *   "Most public restrooms in New York City are open from 8:00 a.m to 4:00 p.m daily.
 *    Public restrooms are open later seasonally."
 * The only dates the city gives for the season are in the Mayor's Management Report,
 * indicator definitions of the Parks Department
 * (https://www.nyc.gov/assets/operations/downloads/pdf/mmr2026/dpr_idf.pdf):
 *   "Public restrooms in service (in season only) (%) ... From April 1st to October 31st,
 *    the percent of public restrooms that are open and in service ..."
 * So: April to October, the hours outside 8am-4pm are unsure. November to March they are
 * shut. A restroom the list calls Seasonal is winterised: it is shut from November to March.
 */
const STANDARD = "8am-4pm, Open later seasonally";
const SEASON_FROM = "04-01";
const SEASON_TO = "10-31";

export function newYorkHours(raw: string | null, open: string | null): Hours {
  if (raw === STANDARD) {
    const week = readHours("8am-4pm", "en").seasons[0]!.week;
    const warm = { from: SEASON_FROM, to: SEASON_TO, week, outside: "unsure" as const };
    const cold = { from: "11-01", to: "03-31", week, outside: "shut" as const };
    return {
      raw,
      read: "read",
      seasons: open === "Seasonal" ? [warm] : [warm, cold],
      holidays: null,
    };
  }
  const hours = readHours(raw, "en");
  // A season the list names without saying when cannot be read.
  if (open === "Seasonal" && hours.read === "read")
    return { ...hours, read: "unread", seasons: [] };
  return hours;
}

const KINDS: Record<string, ToiletKind> = {
  Park: "park",
  Library: "library",
  "Public Plaza": "street",
  "Privately Owned Public Space": "plaza",
  Transit: "station",
  EDC: "other",
};

const NEEDS_KEY = /key is (?:needed|required)|accessible by key|security will grant/i;

interface Row {
  facility_name: string;
  location_type?: string;
  status?: string;
  open?: string;
  hours_of_operation?: string;
  accessibility?: string;
  changing_stations?: string;
  additional_notes?: string;
  website?: string | { url: string };
  latitude: string;
  longitude: string;
}

export const newyork: Adapter = {
  city: "newyork",
  box: [-74.3, 40.48, -73.69, 40.93],
  info: {
    title: "Public Restrooms",
    owner: "City of New York, NYC Open Data",
    url: "https://data.cityofnewyork.us/City-Government/Public-Restrooms/i7jb-7jku",
    licence: "NYC Open Data Terms of Use (the dataset's own page states no licence)",
    licenceUrl: "https://data.cityofnewyork.us/stories/s/Terms-of-Use/k9k7-3cje/",
    credit:
      "Public Restrooms, NYC Open Data, City of New York. The City does not warrant that the data are complete or accurate, and the dataset page says it may not reflect real-time conditions. Hours and places are shown as the list gives them.",
    report: null,
  },
  async fetch(get) {
    return { data: await get(DATA), meta: await get(META) };
  },
  parse(raw) {
    const rows = JSON.parse(raw.data!) as Row[];
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "facility_name",
      "location_type",
      "status",
      "open",
      "hours_of_operation",
      "accessibility",
      "changing_stations",
      "additional_notes",
      "latitude",
      "longitude",
    ]);
    const updated = (JSON.parse(raw.meta!) as { rowsUpdatedAt?: number }).rowsUpdatedAt;
    const taken = new Set<string>();
    const toilets: Toilet[] = [];
    for (const r of rows) {
      const lat = Number(r.latitude);
      const lon = Number(r.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const note = r.additional_notes ?? "";
      const staffOnly = /maintenance staff only/i.test(note);
      const working = r.status === "Operational" && r.open !== "Future" && !staffOnly;
      const website =
        typeof r.website === "string" ? r.website : (r.website?.url ?? null);
      const access = NEEDS_KEY.test(note) ? "ask" : "public";
      toilets.push({
        id: idFor("nyc", r.facility_name, lon, lat, taken),
        from: "list",
        name: r.facility_name,
        where: null,
        lon,
        lat,
        kind: KINDS[r.location_type ?? ""] ?? "other",
        working,
        note: working
          ? null
          : staffOnly
            ? "Maintenance staff only"
            : r.open === "Future"
              ? "Planned"
              : (r.status ?? null),
        hours: newYorkHours(r.hours_of_operation ?? null, r.open ?? null),
        access,
        urinalOnly: false,
        free: /free to use/i.test(note) ? true : null,
        price: null,
        stepFree: yesNo(r.accessibility, ["fully accessible"], ["not accessible"]),
        baby: /^yes/i.test(r.changing_stations ?? "")
          ? true
          : yesNo(r.changing_stations, [], ["no"]),
        touched: null,
        link: website,
      });
    }
    return { toilets, changed: updated ? day(updated * 1000) : null };
  },
};
