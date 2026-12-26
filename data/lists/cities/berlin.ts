import type { Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns, yesNo } from "../common.ts";
import { readHours } from "../hours.ts";

const WFS =
  "https://gdi.berlin.de/services/wfs/toiletten?service=WFS&version=2.0.0&request=GetFeature&typeNames=toiletten:toiletten&outputFormat=application/json&srsName=EPSG:4326";
const RECORD =
  "https://gdi.berlin.de/geonetwork/srv/api/records/d2c21f9d-3bdf-44d5-bc6e-5edf4b305fbe/formatters/xml";

/**
 * The list's own description (Oeffentliche_Toiletten.pdf, gdi.berlin.de) names the groups:
 * the Wall GmbH modules ("Berliner Toilette", the "Café Achteck" urinals), toilets "in
 * privaten Betrieben, die im Rahmen des Berlin WC Kooperationsprogramms entgeltfrei zur
 * Verfügung gestellt werden", toilets in public buildings, "Pissoirs und eingeschränkt
 * nutzbare Toiletten (Veranstaltungstoiletten)". A "BT 1 Platz mit 2 Pissoirs" is a toilet
 * with two urinals next to it, not a urinal, so only the category Pissoir is urinal-only.
 */
const KINDS: Record<string, ToiletKind> = {
  Friedhof: "cemetery",
  "WC in Bahnhof": "station",
  "öffentliches Gebäude": "building",
  "WC in Gebäude": "building",
  "Gastronomie/Einzelhandel": "building",
  Kooperationstoilette: "building",
  "Park oder autarke": "park",
  Sanitärcontainer: "park",
  Forsten: "park",
  Veranstaltungstoilette: "other",
};
const ASK = new Set([
  "Kooperationstoilette",
  "Gastronomie/Einzelhandel",
  "Veranstaltungstoilette",
]);

interface Props {
  fid: number;
  standort: string;
  kategorie: string | null;
  betreiber: string | null;
  modelltyp: string | null;
  oeffnungszeiten: string | null;
  nutzungsentgelt: number | null;
  barrierefrei: string | null;
  wickeltisch: string | null;
  raucherlokal: string | null;
}

export const berlin: Adapter = {
  city: "berlin",
  box: [13.08, 52.33, 13.77, 52.68],
  info: {
    title: "Öffentliche Toiletten",
    owner: "Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin",
    url: "https://daten.berlin.de/datensaetze/offentliche-toiletten-wfs-ad2c0c24",
    licence: "Datenlizenz Deutschland Zero 2.0",
    licenceUrl: "https://www.govdata.de/dl-de/zero-2-0",
    credit:
      "Öffentliche Toiletten, Land Berlin (Datenlizenz Deutschland Zero 2.0), gdi.berlin.de.",
    report:
      "https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/infrastruktur/oeffentliche-toiletten/",
  },
  async fetch(get) {
    return { data: await get(WFS), meta: await get(RECORD) };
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
        "fid",
        "standort",
        "kategorie",
        "betreiber",
        "modelltyp",
        "oeffnungszeiten",
        "nutzungsentgelt",
        "barrierefrei",
        "wickeltisch",
        "raucherlokal",
      ],
    );
    const revision = [...raw.meta!.matchAll(/<gmd:CI_Date>(.*?)<\/gmd:CI_Date>/gs)]
      .find((m) => /codeListValue="revision"/.test(m[1]!))?.[1]
      ?.match(/<gco:Date[^>]*>(\d{4}-\d\d-\d\d)</)?.[1];
    const toilets: Toilet[] = features.map(({ geometry, properties: p }) => {
      const [lon, lat] = geometry.coordinates as [number, number];
      const category = p.kategorie ?? "";
      const fee = p.nutzungsentgelt;
      const ask = ASK.has(category) || p.raucherlokal === "ja";
      return {
        id: `berlin-${p.fid}`,
        from: "list",
        name:
          category === "Kooperationstoilette" && p.betreiber
            ? `${p.betreiber}, ${p.standort}`
            : p.standort,
        where: p.standort,
        lon,
        lat,
        kind: p.modelltyp === "Bibliothek" ? "library" : (KINDS[category] ?? "street"),
        working: true,
        note: null,
        hours: readHours(p.oeffnungszeiten, "de"),
        access: ask ? "ask" : "public",
        urinalOnly: category === "Pissoir",
        free: fee === null ? null : fee === 0,
        price: fee ? `${fee.toFixed(2)} EUR` : null,
        stepFree: yesNo(p.barrierefrei, ["ja"], ["nein"]),
        baby: yesNo(p.wickeltisch, ["ja"], ["nein"]),
        touched: null,
        link: null,
      };
    });
    return { toilets, changed: revision ?? null };
  },
};
