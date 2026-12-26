import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";

const WFS =
  "https://data.wien.gv.at/daten/geo?outputFormat=json&request=GetFeature&service=WFS&srsName=EPSG%3A4326&typeName=ogdwien%3AWCANLAGE2OGD&version=1.1.0";

/**
 * A third of the list says "Wintersperre" and no months. The older layer of the same city
 * says it for six toilets: "Mo-So: 0-24 Uhr/ Wintersperre von November bis März". The
 * city's WC service says the closure holds for the frost ("circa von November bis Ende
 * Februar", MA 48 in meinbezirk.at, 6 January 2026). We take the longer, the list's own
 * November to March.
 */
const WINTER_TO_NEXT = "04-01";
const WINTER_FROM_PREV = "10-31";

interface Props {
  WC_ID: string;
  STRASSE: string;
  ORTSANGABE: string | null;
  AKTIV_TXT: string;
  OEFFNUNGSZEIT: string | null;
  EINSCHRAENKUNGEN: string | null;
  PERSONALBETREUUNG: string | null;
  KATEGORIE: string | null;
  AUSSTATTUNG: string | null;
  ABTEILUNG: string | null;
  INFORMATION: string | null;
}

export function viennaHours(
  p: Pick<Props, "OEFFNUNGSZEIT" | "EINSCHRAENKUNGEN" | "PERSONALBETREUUNG">,
): Hours {
  const limit = p.EINSCHRAENKUNGEN ?? "";
  const staff = p.PERSONALBETREUUNG ?? "";
  const night = /Nacht/.test(staff) ? staff : null;
  const raw =
    [p.OEFFNUNGSZEIT, limit === "ganzjährig ohne Einschränkungen" ? null : limit, night]
      .filter(Boolean)
      .join("; ") || null;
  const unread: Hours = { raw, read: "unread", seasons: [], holidays: null };
  // The night toilet is a different cabin with its own hours.
  if (/vorübergehend geschlossen|Nacht/i.test(`${limit} ${staff}`)) return unread;
  const hours = readHours(
    p.OEFFNUNGSZEIT === "siehe Personalbetreuung" ? staff : p.OEFFNUNGSZEIT,
    "de",
  );
  const holidays = /Sonn- und Feiertag geschlossen/.test(limit) ? "shut" : hours.holidays;
  if (hours.read !== "read") return { ...hours, raw, holidays };
  if (limit !== "Wintersperre") return { ...hours, raw, holidays };
  const only =
    hours.seasons.length === 1 && !hours.seasons[0]!.from ? hours.seasons[0]! : null;
  if (!only) return unread;
  return {
    ...hours,
    raw,
    holidays,
    seasons: [{ ...only, from: WINTER_TO_NEXT, to: WINTER_FROM_PREV }],
  };
}

export const vienna: Adapter = {
  city: "vienna",
  box: [16.18, 48.1, 16.58, 48.33],
  info: {
    title: "Öffentliche WC Anlagen Standorte Wien",
    owner: "Stadt Wien",
    url: "https://www.data.gv.at/katalog/dataset/oeffentliche-wc-anlagen-standorte-wien",
    licence: "Creative Commons Namensnennung 4.0 (CC BY 4.0)",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/deed.de",
    credit: "Datenquelle: Stadt Wien – data.wien.gv.at",
    report: "https://www.wien.gv.at/zusammenleben/oeffentliche-wc",
  },
  async fetch(get) {
    return { data: await get(WFS) };
  },
  parse(raw) {
    const features = (
      JSON.parse(raw.data!) as {
        features: { geometry: { coordinates: number[] }; properties: Props }[];
      }
    ).features;
    expectColumns(
      features.map((f) => f.properties as unknown as Record<string, unknown>),
      [
        "WC_ID",
        "STRASSE",
        "ORTSANGABE",
        "AKTIV_TXT",
        "OEFFNUNGSZEIT",
        "EINSCHRAENKUNGEN",
        "PERSONALBETREUUNG",
        "KATEGORIE",
        "AUSSTATTUNG",
        "ABTEILUNG",
      ],
    );
    const toilets: Toilet[] = features.map(({ geometry, properties: p }) => {
      const [lon, lat] = geometry.coordinates as [number, number];
      const parts = (p.KATEGORIE ?? "")
        .toLowerCase()
        .split(";")
        .map((s) => s.trim().replace(/\s*\d+$/, ""));
      const urinalOnly =
        parts.length > 0 && parts.every((s) => s === "pissoir" || s === "pissior");
      const staff = p.PERSONALBETREUUNG ?? "";
      const paid = /^(?:nein|ja) - ([\d,]+) €$/.exec(staff);
      const free = /^(?:nein|ja) - gratis$/.test(staff) ? true : paid ? false : null;
      const kind: ToiletKind =
        p.ABTEILUNG === "Wr. Linien"
          ? "station"
          : p.ABTEILUNG === "MA 45"
            ? "park"
            : "street";
      return {
        id: p.WC_ID,
        from: "list",
        name: p.STRASSE,
        where: p.ORTSANGABE,
        lon,
        lat,
        kind,
        working: p.AKTIV_TXT === "JA",
        note: p.AKTIV_TXT === "JA" ? null : "Not active",
        hours: viennaHours(p),
        access: p.ABTEILUNG === "Privat" ? "ask" : "public",
        urinalOnly,
        free,
        price: paid ? `${paid[1]} EUR` : null,
        stepFree: parts.includes("barrierefrei") ? true : null,
        baby: /Wickeltisch|Babywickelraum/.test(p.AUSSTATTUNG ?? "") ? true : null,
        touched: null,
        link: p.INFORMATION,
      };
    });
    return { toilets, changed: null };
  },
};
