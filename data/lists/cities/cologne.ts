import type { Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";

const XML = "https://www.awbkoeln.de/geodaten/toiletten/";
const PAGE = "https://offenedaten-koeln.de/dataset/oeffentliche-toiletten-koeln";

const unescape = (s: string) =>
  s
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

function entries(xml: string): Record<string, string>[] {
  return [...xml.matchAll(/<address>(.*?)<\/address>/gs)].map((m) =>
    Object.fromEntries(
      [...m[1]!.matchAll(/<(\w+)>(.*?)<\/\1>/gs)].map((f) => [f[1]!, unescape(f[2]!)]),
    ),
  );
}

/**
 * The `opening` field is free text with HTML line breaks, tabs, non-breaking spaces and the
 * odd closing "!". The reader gets plain lines.
 */
export function cleanHours(s: string | undefined): string | null {
  const text = (s ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/[\u00a0\t]/g, " ")
    .split("\n")
    .map((line) => line.replace(/ {2,}/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .replace(/!+$/, "");
  return text || null;
}

/**
 * `type`, as the list names it. Each value is a kind of site; the AWB portal toiletten.koeln
 * and the Offene Daten Köln record list the same groups.
 */
export function cologneKind(type: string): ToiletKind {
  switch (type) {
    case "City-Toilette":
      return "street";
    case "Toilette in Grünanlagen":
      return "park";
    case "Toilette in öffentlichen Einrichtungen":
      return "building";
    case "Friedhofstoilette":
      return "cemetery";
    case "HappyToilet Köln":
      return "other";
    default:
      throw new Error(`unknown type: ${type}`);
  }
}

/**
 * `infrastructure` is a comma list of codes. Documented on the Offene Daten Köln record for
 * the XML file: "1 = Barrierefrei 2 = 24 h geöffnet 3 = Baby-Wickeltisch 4 = Urinal
 * 5 = City-Toilette 6 = Toilette in öffentlichen Einrichtungen 7 = HappyToilet Köln
 * 8 = Toilette in Grünanlagen 9 = Kostenpflichtig 10 = Euro WC-Schlüssel 11 = Kostenlos".
 * 4 says a urinal is among the facilities, not that it is the only one. 2, 5, 6, 7, 8 and 10
 * say what the opening text and `type` say already, or how the room is opened.
 */
export function cologneCodes(infrastructure: string): Set<number> {
  const codes = new Set<number>();
  for (const part of infrastructure.split(",")) {
    const n = Number(part.trim());
    if (part.trim() === "") continue;
    if (!Number.isInteger(n) || n < 1 || n > 11) throw new Error(`unknown code: ${part}`);
    codes.add(n);
  }
  return codes;
}

/** "Nutzungsgebühr: 0,50 €" in `description`; the urinal beside it can be free. */
function price(description: string): string | null {
  const m = /Nutzungsgebühr:\s*(\d+),(\d\d)\s*€/.exec(description);
  return m ? `${m[1]}.${m[2]} EUR` : null;
}

/** "Urinal Trimbornstraße" is a urinal and nothing else; a name saying "außer Betrieb" is shut. */
export const isUrinal = (name: string) => /^(?:urinal|pissoir)\b/i.test(name.trim());
export const isOutOfOrder = (name: string) => /außer betrieb/i.test(name);

export const cologne: Adapter = {
  city: "cologne",
  box: [6.77, 50.83, 7.16, 51.09],
  info: {
    title: "Öffentliche Toiletten Köln",
    owner: "AWB Abfallwirtschaftsbetriebe Köln",
    url: "https://offenedaten-koeln.de/dataset/oeffentliche-toiletten-koeln",
    licence: "Datenlizenz Deutschland Zero 2.0",
    licenceUrl: "https://www.govdata.de/dl-de/zero-2-0",
    credit: "Öffentliche Toiletten Köln, AWB Köln (Datenlizenz Deutschland Zero 2.0).",
    report: "https://www.awbkoeln.de/toiletten/",
  },
  async fetch(get) {
    return { data: await get(XML), page: await get(PAGE) };
  },
  parse(raw) {
    const rows = entries(raw.data!);
    if (rows.length === 0) throw new Error("no entries");
    expectColumns(rows, [
      "uid",
      "type",
      "name",
      "street",
      "coordinates",
      "www",
      "opening",
      "infrastructure",
      "description",
    ]);
    const [west, south, east, north] = cologne.box;
    const toilets: Toilet[] = rows.flatMap((r) => {
      const [lat, lon] = r.coordinates!.split(",").map(Number) as [number, number];
      // One entry has had "6815849" for its longitude: a point outside the city is left out
      // rather than corrected by guessing where the list meant it to be.
      if (!(lon >= west && lon <= east && lat >= south && lat <= north)) return [];
      const codes = cologneCodes(r.infrastructure!);
      const name = r.name!.trim();
      const broken = isOutOfOrder(name);
      const partner = r.type === "HappyToilet Köln";
      const toilet: Toilet = {
        id: `cologne-${r.uid}`,
        from: "list",
        name,
        where: r.street!.trim() || null,
        lon,
        lat,
        kind: cologneKind(r.type!),
        working: !broken,
        note: broken ? "außer Betrieb" : null,
        hours: readHours(cleanHours(r.opening), "de"),
        access: partner ? "ask" : "public",
        urinalOnly: isUrinal(name),
        free: codes.has(9) ? false : codes.has(11) ? true : null,
        price: price(r.description ?? ""),
        stepFree: codes.has(1) ? true : null,
        baby: codes.has(3) ? true : null,
        touched: null,
        link: r.www!.trim() || null,
      };
      return [toilet];
    });
    const page = /Aktualisierung:<\/strong>\s*(\d\d)\.(\d\d)\.(\d{4})/.exec(
      raw.page ?? "",
    );
    return { toilets, changed: page ? `${page[3]}-${page[2]}-${page[1]}` : null };
  },
};
