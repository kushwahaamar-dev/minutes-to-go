import type { Toilet } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns, mergeTwins } from "../common.ts";
import { readHours } from "../hours.ts";

const DATA = "https://geo.sv.rostock.de/download/opendata/toiletten/toiletten.json";
const META =
  "https://www.opendata-hro.de/api/3/action/package_show?id=aca0b5e5-d897-4ce3-8117-059cbd73d7e0";

interface Feature {
  properties: {
    uuid: string;
    art: string | null;
    behindertengerecht: boolean | null;
    wickelmoeglichkeit: boolean | null;
    oeffnungszeiten: string | null;
  };
  geometry: { coordinates: [number, number] } | null;
}

/**
 * `art` has four values on 2026-12-26 (sonstige Anlage, TC-Anlage, Großanlage,
 * vollautomatische Anlage). The service description (the WFS capabilities abstract) names
 * the column "Art" and explains none of its values, so nothing is read into them: every
 * toilet is "other", and the name carries the value as the city wrote it.
 */
/**
 * "oeffnungszeiten" is free text in the style of OpenStreetMap's opening_hours, written by
 * hand: "Mo-Sa 07:00-21:00; So 11:00-21:00", "Mai-Sep: 24/7", "ganzjährig 24/7". The reader
 * takes all of it except one wording, "24/7 saisonal von Mai bis Oktober" (5 entries), which
 * is turned into the form it knows. A month range with nothing about the other months is
 * read as shut in those months: the list gives no hours for them.
 */
export function rostockHours(raw: string | null): string | null {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.replace(/^24\/7 saisonal von (\p{L}+) bis (\p{L}+)$/u, "$1-$2: 24/7");
}

const OUT_OF_ORDER =
  /außer betrieb|ausser betrieb|defekt|gesperrt|dauerhaft geschlossen/i;

export const rostock: Adapter = {
  city: "rostock",
  // Hansestadt Rostock, Warnemünde to the north; the dataset's own bounding box is
  // 11.991 to 12.313 east, 54.039 to 54.262 north.
  box: [11.95, 54.0, 12.35, 54.3],
  info: {
    title:
      "Toiletten (Standorte der Toiletten in der Hanse- und Universitätsstadt Rostock)",
    owner: "Hanse- und Universitätsstadt Rostock (OpenData.HRO)",
    url: "https://www.opendata-hro.de/dataset/aca0b5e5-d897-4ce3-8117-059cbd73d7e0",
    licence: "Creative Commons Zero 1.0 (CC0 1.0)",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.de",
    credit:
      "Hanse- und Universitätsstadt Rostock, Toiletten, OpenData.HRO (CC0 1.0). The licence asks for no credit.",
    report: "mailto:geodienste@rostock.de",
  },
  async fetch(get) {
    return { data: await get(DATA), meta: await get(META) };
  },
  parse(raw) {
    const features = (JSON.parse(raw.data!) as { features: Feature[] }).features;
    expectColumns(
      features.map((f) => f.properties as unknown as Record<string, unknown>),
      ["uuid", "art", "behindertengerecht", "wickelmoeglichkeit", "oeffnungszeiten"],
    );
    const pkg = (
      JSON.parse(raw.meta!) as {
        result?: {
          metadata_modified?: string;
          extras?: { key: string; value: string }[];
        };
      }
    ).result;
    const updated =
      pkg?.extras?.find((e) => e.key === "date_updated")?.value ?? pkg?.metadata_modified;
    const toilets: Toilet[] = [];
    for (const f of features) {
      const p = f.properties;
      const [lon, lat] = f.geometry?.coordinates ?? [NaN, NaN];
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      if (lon < rostock.box[0] || lon > rostock.box[2]) continue;
      if (lat < rostock.box[1] || lat > rostock.box[3]) continue;
      const art = p.art ?? "";
      const text = rostockHours(p.oeffnungszeiten);
      const working = !OUT_OF_ORDER.test(text ?? "");
      toilets.push({
        id: `hro-${p.uuid}`,
        from: "list",
        name: art ? `Toilette (${art})` : "Toilette",
        where: null,
        lon,
        lat,
        kind: "other",
        working,
        note: working ? null : text,
        // The card shows the city's own words, not the tidied ones the reader was given.
        hours: { ...readHours(text, "de"), raw: p.oeffnungszeiten?.trim() || null },
        access: "public",
        urinalOnly: false,
        free: null,
        price: null,
        // behindertengerecht: "suitable for disabled people". The service does not say it
        // means step-free, so only a "true" is taken and "false" stays null.
        stepFree: p.behindertengerecht === true ? true : null,
        // wickelmoeglichkeit: "changing possible".
        baby: p.wickelmoeglichkeit,
        touched: null,
        link: null,
      });
    }
    // Three of the TC-Anlage entries share one point and one text: the city gives that spot
    // three uuids. They are indistinguishable on a map, so they count once.
    return {
      toilets: mergeTwins(toilets),
      changed: updated ? updated.slice(0, 10) : null,
    };
  },
};
