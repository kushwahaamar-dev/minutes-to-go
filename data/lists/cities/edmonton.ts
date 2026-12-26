import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { day, expectColumns, idFor } from "../common.ts";
import { readHours } from "../hours.ts";

const DATA = "https://data.edmonton.ca/resource/fw8s-c5qn.json?$limit=5000";
const META = "https://data.edmonton.ca/api/views/fw8s-c5qn.json";

/**
 * The dataset's own column descriptions (data.edmonton.ca, "Public Washrooms", read
 * 2026-12-26) are quoted where a value is mapped below. The list is "a listing of publicly
 * accessible washrooms complete with a description of the location, geo location and hours of
 * operation/availability". It "lists COE assets or those of other governmental agencies, but
 * not washrooms in private buildings", and takes in the River Valley washrooms of Devon, Fort
 * Saskatchewan and Parkland County.
 */
interface Row {
  location_name: string;
  address: string | null;
  description: string | null;
  accessibility_notes: string | null;
  hours_of_operation: string | null;
  seasonal_variability_hours: string | null;
  web_link: string | null;
  latitude: string;
  longitude: string;
}

/**
 * hours_of_operation: "List the days of the week and hours (24 hour clock) that the washroom is
 * available to the public and include any potential seasonal differences. E.g. Mon - Fri 7:00 -
 * 22:00 Sat & Sun 9:00 - 18:00; E.g. Mon - Sun 6:00 - 23:00 Closed from Oct 1 to Apr 30".
 * The column is typed by hand. What the adapter does before and after the reader:
 *  - "Park Hours - 5:00 - 23:00 daily" names the park's hours before the numbers; the prefix is
 *    dropped and the numbers read as they stand.
 *  - A trailing "Hours may vary." or "Hours may vary on holidays" is the city hedging its own
 *    numbers. The numbers are still what the list gives, and the card shows the hedge in the
 *    city's words, so they are read. "Closed Sat & Sun" at the end adds nothing to a list of
 *    weekdays. "Closed Holidays" at the end is the list speaking about holidays: shut.
 *  - A 24 hour clock never runs past midnight ("Mon-Fri 8:30-4:30" is 4:30 pm), so any day the
 *    reader carries past midnight is unread.
 *  - seasonal_variability_hours is "Same hours year round", "Seasonal variability hours" or
 *    "Winter closure" (also spelled "Winter Closure"), or empty once. "Winter closure" says
 *    the text is not true in winter, the list gives no dates for winter, and the hours are
 *    unread. The other two leave the text as it is.
 */
export function edmontonHours(raw: string | null, seasonal: string | null): Hours {
  let holidaysShut = false;
  const text = (raw ?? "")
    .replace(/\s*\n\s*/g, "; ")
    .replace(/^park hours\s*-\s*/i, "")
    .replace(/[.\s]*hours may vary(?: on holidays)?\.?$/i, "")
    .replace(/\s+closed sat(?:urday)?\s*(?:&|and)\s*sun(?:day)?\.?$/i, "")
    .replace(/\s+closed holidays$/i, () => {
      holidaysShut = true;
      return "";
    })
    .trim();
  const hours = readHours(text === "" ? null : text, "en");
  if (hours.read !== "read") return { ...hours, raw };
  const past = hours.seasons.some((s) =>
    s.week.some((d) => d.some(([, to]) => to > 1440)),
  );
  if (past || /^winter closure$/i.test((seasonal ?? "").trim()))
    return { raw, read: "unread", seasons: [], holidays: null };
  return { ...hours, raw, holidays: holidaysShut ? "shut" : hours.holidays };
}

const CLOSED =
  /temporar(?:y|ily) closed|permanent(?:ly)? closed|currently closed|closed for renovation/i;

const PAY_TO_ENTER = /payment only|paid entry/i;

/** description: "Combination of facility type and location type". Values seen on 2026-12-26. */
function kindOf(description: string | null): ToiletKind {
  const d = description ?? "";
  if (/library/i.test(d)) return "library";
  if (/transit/i.test(d)) return "station";
  if (/portable|outhouse|park|washroom building/i.test(d)) return "park";
  if (/arena|recreation|leisure|pool|building|facility|city hall/i.test(d))
    return "building";
  return "other";
}

/**
 * accessibility_notes: "General rating of physical accessibility (fully accessible, limited
 * access, etc.) and optional specifics". Only a plain yes or no is taken; "somewhat" and
 * "partially" are left null.
 */
export function stepFreeOf(note: string | null): boolean | null {
  const n = note ?? "";
  if (/somewhat|partially|some /i.test(n)) return null;
  if (/poor accessib|not accessible|limited access|not barrier free/i.test(n))
    return false;
  if (/fully accessible|barrier free|accessible (?:public )?washrooms?/i.test(n))
    return true;
  return null;
}

export const edmonton: Adapter = {
  city: "edmonton",
  box: [-113.8, 53.3, -113.1, 53.75],
  info: {
    title: "Public Washrooms",
    owner: "City of Edmonton",
    url: "https://data.edmonton.ca/Facilities-and-Structures/Public-Washrooms/fw8s-c5qn",
    licence: "City of Edmonton Open Data Terms of Use, version 2.1",
    licenceUrl:
      "https://www.edmonton.ca/sites/default/files/public-files/assets/Web-version2.1-OpenDataAgreement.pdf",
    credit:
      "Public Washrooms, City of Edmonton Open Data, available under the City of Edmonton Open Data Terms of Use (https://www.edmonton.ca/sites/default/files/public-files/assets/Web-version2.1-OpenDataAgreement.pdf). Hours and places are shown as the list gives them.",
    report: "https://www.edmonton.ca/contact_311",
  },
  async fetch(get) {
    return { data: await get(DATA), meta: await get(META) };
  },
  parse(raw) {
    const rows = JSON.parse(raw.data!) as Row[];
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "location_name",
      "address",
      "description",
      "accessibility_notes",
      "hours_of_operation",
      "seasonal_variability_hours",
      "web_link",
      "latitude",
      "longitude",
    ]);
    const updated = (JSON.parse(raw.meta!) as { rowsUpdatedAt?: number }).rowsUpdatedAt;
    const [west, south, east, north] = edmonton.box;
    const taken = new Set<string>();
    const toilets: Toilet[] = [];
    for (const r of rows) {
      const lat = Number(r.latitude);
      const lon = Number(r.longitude);
      // One row has a longitude of 3.0 (Victoria Park Pavilion): not Edmonton, so not drawn.
      if (!(lon >= west && lon <= east && lat >= south && lat <= north)) continue;
      const hoursText = r.hours_of_operation ?? "";
      const closed = CLOSED.test(hoursText);
      const link = r.web_link?.trim();
      toilets.push({
        id: idFor("edm", r.location_name, lon, lat, taken),
        from: "list",
        name: r.location_name.trim(),
        where: r.address?.trim() || null,
        lon,
        lat,
        kind: kindOf(r.description),
        working: !closed,
        note: closed ? hoursText.replace(/\s+/g, " ").trim() : null,
        hours: edmontonHours(r.hours_of_operation, r.seasonal_variability_hours),
        access: PAY_TO_ENTER.test(hoursText) ? "customers" : "public",
        urinalOnly: false,
        free: null,
        price: null,
        stepFree: stepFreeOf(r.accessibility_notes),
        baby: null,
        touched: null,
        link: link ? (/^https?:/i.test(link) ? link : `https://${link}`) : null,
      });
    }
    return { toilets, changed: updated ? day(updated * 1000) : null };
  },
};
