import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { day, expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";

const LAYER = "https://gis.wcc.govt.nz/arcgis/rest/services/Parks/Parks/MapServer/5";
const DATA = `${LAYER}/query?where=1%3D1&outFields=*&outSR=4326&f=json&resultRecordCount=2000`;
const ITEM =
  "https://www.arcgis.com/sharing/rest/content/items/5a9b41c54c914441af9b8c428b157e62?f=json";

/**
 * The list is the council's "Public Conveniences" asset layer. The only documentation is the
 * item description on the council's open data portal (read 2026-12-26): "Data is compiled and
 * maintained from Council asset records, GIS datasets, field verification, and information
 * supplied by operational teams", "Updated Weekly", "WCC = Wellington City Council ... rm = room".
 * It gives no table of codes, so every value below is mapped from what the 87 rows hold.
 */
interface Row {
  GlobalID: string;
  location: string | null;
  Address: string | null;
  suburb: string | null;
  type: string | null;
  open_hours: string | null;
  mobility_access: string | null;
  baby_change_table_YN: string | null;
  gender: string | null;
}

/**
 * open_hours is free text, with <br> between lines. What it holds, in all 87 rows:
 *  - one time range ("7am-9pm"), or "24 hours";
 *  - one line per weekday group ("Monday-Wednesday: 24 hours<br>Thursday-Sunday: 7am-9pm");
 *  - lines about the changing rooms, not the toilets ("Changing rooms closed 1 June-31 August",
 *    "Changing rooms open with bookings"), which are dropped;
 *  - "(winter)" and "(summer)" with no dates anywhere in the list: unread;
 *  - lines about cubicles ("One cubicle 24 hours<br>One cubicle 7am-9pm"): which cubicle is
 *    meant is not said, so unread;
 *  - a closure notice ("Closed until June 2027 due to ...").
 */
export function wellingtonHours(raw: string | null): Hours {
  if (raw === null || raw.trim() === "") return readHours(null, "en");
  const lines = raw
    .split(/<br\s*\/?>/i)
    .map((l) => l.trim())
    .filter((l) => l !== "" && !/^changing rooms?\b/i.test(l))
    .map((l) => l.replace(/^public toilets\s+/i, ""));
  const text = lines.join("; ");
  if (/cubicle/i.test(text) || /^closed\b/i.test(text))
    return { raw, read: "unread", seasons: [], holidays: null };
  const hours = readHours(text, "en");
  return { ...hours, raw };
}

const isClosedNotice = (raw: string | null): boolean =>
  /^closed\b/i.test(raw?.trim() ?? "");

function kindOf(place: string): ToiletKind {
  if (/library/i.test(place)) return "library";
  if (/cemetery/i.test(place)) return "cemetery";
  if (/interchange|station/i.test(place)) return "station";
  if (/park|reserve|garden|bush|beach|bay|picnic|lagoon|wharf|visitor/i.test(place))
    return "park";
  if (/pavilion|centre|center|hall|pool|boatshed|surf club|apartments/i.test(place))
    return "building";
  return "other";
}

export const wellington: Adapter = {
  city: "wellington",
  box: [174.6, -41.42, 174.95, -41.1],
  info: {
    title: "WCC Public Toilets",
    owner: "Wellington City Council",
    url: "https://data-wcc.opendata.arcgis.com/",
    licence: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    credit:
      "Source: Wellington City Council, WCC Public Toilets (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). Data changed: opening hours read into another format, entries at one spot merged.",
    report:
      "https://wellington.govt.nz/community-support-and-resources/resources-and-facilities/public-toilets",
  },
  async fetch(get) {
    return { data: await get(DATA), meta: await get(ITEM) };
  },
  parse(raw) {
    const rows = (
      JSON.parse(raw.data!) as { features: { attributes: Row }[] }
    ).features.map((f) => f.attributes);
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "GlobalID",
      "location",
      "Address",
      "suburb",
      "type",
      "open_hours",
      "mobility_access",
      "baby_change_table_YN",
    ]);
    const geometry = (
      JSON.parse(raw.data!) as { features: { geometry: { x: number; y: number } }[] }
    ).features;
    const modified = (JSON.parse(raw.meta!) as { modified?: number }).modified;
    const toilets: Toilet[] = [];
    rows.forEach((r, i) => {
      const { x: lon, y: lat } = geometry[i]!.geometry;
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
      const closed = isClosedNotice(r.open_hours);
      const name = r.location?.trim() || r.Address?.trim() || "Public toilet";
      // type: "Public Toilet", "Coastal Public Toilet", "Sports Changing Room + Public Toilet" ...
      // A row whose type names changing rooms and no public toilet is a changing room.
      const toiletType = r.type === null || /public toilet/i.test(r.type);
      toilets.push({
        id: `wel-${r.GlobalID.replace(/[{}]/g, "").toLowerCase()}`,
        from: "list",
        name,
        where:
          [r.Address, r.suburb]
            .map((s) => s?.trim())
            .filter(Boolean)
            .join(", ") || null,
        lon,
        lat,
        kind: kindOf(name),
        working: !closed,
        note: closed ? (r.open_hours ?? null) : null,
        hours: wellingtonHours(r.open_hours),
        access: toiletType ? "public" : "ask",
        urinalOnly: false,
        free: null,
        price: null,
        // mobility_access: "Yes", "No" and "Yes (toilets only)" (the toilets are, the building is not).
        stepFree: /^yes/i.test(r.mobility_access ?? "")
          ? true
          : /^no$/i.test(r.mobility_access ?? "")
            ? false
            : null,
        // baby_change_table_YN: "Yes" or "No"
        baby: /^yes$/i.test(r.baby_change_table_YN ?? "")
          ? true
          : /^no$/i.test(r.baby_change_table_YN ?? "")
            ? false
            : null,
        touched: null,
        link: null,
      });
    });
    return { toilets, changed: modified ? day(modified) : null };
  },
};
