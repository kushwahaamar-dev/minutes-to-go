import type { Toilet } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";

const XML = "https://www.fehd.gov.hk/english/map/fehd_map_e.xml";
const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

function entries(xml: string, tag: string): Record<string, string>[] {
  return [...xml.matchAll(new RegExp(`<${tag}>(.*?)</${tag}>`, "gs"))].map((m) =>
    Object.fromEntries(
      [...m[1]!.matchAll(/<(\w+)>(.*?)<\/\1>/gs)].map((f) => [f[1]!, unescape(f[2]!)]),
    ),
  );
}

const unescape = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&apos;/g, "'");

const dayOf = (d: string, mon: string, y: string) =>
  `${y}-${String(MONTHS.indexOf(mon.slice(0, 3).toLowerCase()) + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;

const DATE = String.raw`(\d+) (\w+) (\d{4})`;
const SUSPENSION = new RegExp(
  String.raw`Suspension Period: (?:From )?(?:${DATE}|until further notice)(?: - (?:${DATE}|until further notice))?`,
  "i",
);
const SUSPENDED_ON = new RegExp(
  String.raw`Suspended on ${DATE} until further notice`,
  "i",
);
const CLOSING = /permanently closed with effect from (\d+)\.(\d+)\.(\d{4})/i;
const NEVER = "9999-12-31";

/**
 * The first day and the last day of a suspension or closure the remarks announce, or null.
 * "Until Further Notice" without a start date has been going on already.
 */
function suspension(remarks: string, today: string): [string, string] | null {
  const m = SUSPENSION.exec(remarks);
  if (m) {
    const start = m[1] ? dayOf(m[1], m[2]!, m[3]!) : today;
    const end = m[4] ? dayOf(m[4], m[5]!, m[6]!) : NEVER;
    return [start, end];
  }
  const on = SUSPENDED_ON.exec(remarks);
  if (on) return [dayOf(on[1]!, on[2]!, on[3]!), NEVER];
  const closing = CLOSING.exec(remarks);
  if (closing) {
    const [, d, mo, y] = closing;
    return [`${y}-${mo!.padStart(2, "0")}-${d!.padStart(2, "0")}`, NEVER];
  }
  return null;
}

export const hongkong: Adapter = {
  city: "hongkong",
  box: [113.83, 22.15, 114.45, 22.57],
  info: {
    title: "FEHD facility and service locations (map type: Public Toilets)",
    owner: "Food and Environmental Hygiene Department, Hong Kong",
    url: "https://data.gov.hk/en-data/dataset/hk-fehd-fehdlocatn-fehd-facility-and-service-locations",
    licence: "DATA.GOV.HK Terms and Conditions of Use, version 1.2",
    licenceUrl: "https://data.gov.hk/en/terms-and-conditions",
    credit:
      "Source: Food and Environmental Hygiene Department, Hong Kong SAR Government, via DATA.GOV.HK.",
    report: null,
  },
  async fetch(get) {
    return { data: await get(XML) };
  },
  parse(raw) {
    const xml = raw.data!;
    const today = xml.match(/<generation_date>(\d{4}-\d{2}-\d{2})</)?.[1];
    if (!today) throw new Error("columns gone: generation_date");
    const rows = entries(xml, "map").filter((r) => r.map_type === "toilet");
    expectColumns(rows, [
      "mapID",
      "name_e",
      "address_e",
      "openHr_e",
      "map_coordinate",
      "updateDate",
      "remarks_e",
    ]);
    const toilets: Toilet[] = rows.map((r) => {
      const [lat, lon] = r.map_coordinate!.split(",").map(Number) as [number, number];
      const remarks = r.remarks_e === "N/A" ? null : r.remarks_e!;
      const closed = suspension(r.remarks_e!, today);
      const hours = readHours(r.openHr_e === "N/A" ? null : r.openHr_e!, "en");
      return {
        id: `hk-${r.mapID}`,
        from: "list",
        name: r.name_e!,
        where: r.address_e!,
        lon,
        lat,
        kind: "street",
        working: !(closed && closed[0] <= today && today <= closed[1]),
        note: remarks,
        // A suspension that starts later cannot be put on a calendar day by day, so the hours go unread until it does.
        hours:
          closed && closed[0] > today && hours.read === "read"
            ? { ...hours, read: "unread", seasons: [] }
            : hours,
        access: "public",
        urinalOnly: /\burinal\b/i.test(r.name_e!),
        // "All public toilets and aqua privies are open 24 hours daily for public use free of charge",
        // the department's paper to the Legislative Council, CB(2)1125/2023(03), December 2023.
        free: true,
        price: null,
        stepFree: null,
        baby: null,
        touched: r.updateDate!.slice(0, 10),
        link: null,
      };
    });
    return { toilets, changed: today };
  },
};
