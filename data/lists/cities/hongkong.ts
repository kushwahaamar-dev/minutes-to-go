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

/** "Suspension Period: 15 June 2026 - 8 December 2026" is closed on the day the file was made. */
function suspended(remarks: string, today: string): boolean {
  const m = remarks.match(/Suspension Period: (\d+) (\w+) (\d{4}) - (\d+) (\w+) (\d{4})/);
  if (!m) return false;
  return dayOf(m[1]!, m[2]!, m[3]!) <= today && today <= dayOf(m[4]!, m[5]!, m[6]!);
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
      const open = suspended(r.remarks_e!, today);
      return {
        id: `hk-${r.mapID}`,
        from: "list",
        name: r.name_e!,
        where: r.address_e!,
        lon,
        lat,
        kind: "street",
        working: !open,
        note: remarks,
        hours: readHours(r.openHr_e === "N/A" ? null : r.openHr_e!, "en"),
        access: "public",
        urinalOnly: false,
        free: null,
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
