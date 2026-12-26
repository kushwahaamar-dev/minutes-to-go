import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";
import { plainDutch } from "../langs/nld.ts";

const GEOJSON =
  "https://maps.amsterdam.nl/open_geodata/geojson_lnglat.php?KAARTLAAG=OPENBARE_TOILETTEN&THEMA=openbare_toiletten";

interface Props {
  Soort: string;
  Prijs_per_gebruik: number | null;
  Dagen_geopend: string | null;
  Openingstijden: string | null;
  Omschrijving: string | null;
  SELECTIE: string;
}

/**
 * SELECTIE is the kind of toilet. Where it is documented: the legend and the "Over deze kaart"
 * text of the city's own map, https://maps.amsterdam.nl/openbare_toiletten/.
 *   KRUL     "Amsterdamse krul", an open-air urinal (legend group "Urinoirs").
 *   URILIFT  "Verzinkbaar urinoir", a urinal that rises out of the street: "De uriliften
 *            (verzinkbare toiletvoorzieningen) zijn alleen 's nachts te gebruiken."
 *   OVERIG   "Overig urinoir" (legend group "Urinoirs").
 *   TOEGANG  "Openbaar toilet, rolstoeltoegankelijk" (legend: wheelchair accessible).
 *   OPENBAAR "Openbaar toilet". The legend does not say whether it is step-free: null.
 *   PARKEER  "Toilet in parkeergarage": "De toiletten in autoparkeergarages zijn alleen te
 *            bereiken met een parkeerkaart, dus niet volledig openbaar." So not public.
 *   ZORG     "Zorgtoilet" with a hoist and a changing table, for people who need to lie down.
 * The legend also has seasonal toilets ("Seizoenstoilet"); none is in the list today. A
 * code that is not here makes parse() throw, because the meaning would change.
 */
const KINDS: Record<
  string,
  {
    urinal: boolean;
    access: Toilet["access"];
    stepFree: boolean | null;
    kind: ToiletKind;
  }
> = {
  KRUL: { urinal: true, access: "public", stepFree: null, kind: "street" },
  URILIFT: { urinal: true, access: "public", stepFree: null, kind: "street" },
  OVERIG: { urinal: true, access: "public", stepFree: null, kind: "street" },
  TOEGANG: { urinal: false, access: "public", stepFree: true, kind: "other" },
  OPENBAAR: { urinal: false, access: "public", stepFree: null, kind: "other" },
  PARKEER: { urinal: false, access: "customers", stepFree: null, kind: "other" },
  ZORG: { urinal: false, access: "ask", stepFree: null, kind: "other" },
};

/**
 * Eight offices say "Alle werkdagen geopend van 08.00 - 18.00 uur en op donderdagen tot 20.00
 * uur." The reader cannot take "tot 20.00" without a start. The sentence says weekdays 8 to 6
 * and Thursdays until 8 in the evening, so this exact sentence, and only this one, is read so.
 */
const WORKDAYS_THURSDAY_LATE =
  "alle werkdagen geopend van 08.00 - 18.00 uur en op donderdagen tot 20.00 uur.";

export function amsterdamHours(openingstijden: string | null): Hours {
  const raw = openingstijden?.trim() || null;
  if (raw?.toLowerCase().replace(/\s+/g, " ") === WORKDAYS_THURSDAY_LATE) {
    const h = readHours("ma-wo 08:00-18:00; do 08:00-20:00; vr 08:00-18:00", "nld");
    return { ...h, raw };
  }
  return { ...readHours(raw === null ? null : plainDutch(raw), "nld"), raw };
}

const first = (s: string) => s.split(/\r?\n/)[0]!.trim();

export const amsterdam: Adapter = {
  city: "amsterdam",
  box: [4.72, 52.27, 5.08, 52.43],
  info: {
    title: "Openbare toiletten (Maps Data)",
    owner: "Gemeente Amsterdam",
    url: "https://maps.amsterdam.nl/openbare_toiletten/",
    licence: "Gebruiksvoorwaarden Maps Data, Gemeente Amsterdam",
    licenceUrl: "https://maps.amsterdam.nl/open_geodata/terms.php",
    credit:
      "Bron: Gemeente Amsterdam, Maps Data, Openbare toiletten (maps.amsterdam.nl).",
    report: "https://maps.amsterdam.nl/openbare_toiletten/",
  },
  async fetch(get) {
    return { data: await get(GEOJSON) };
  },
  parse(raw) {
    const features = (
      JSON.parse(raw.data!) as {
        features: {
          id: number;
          geometry: { coordinates: number[] };
          properties: Props;
        }[];
      }
    ).features;
    expectColumns(
      features.map((f) => f.properties as unknown as Record<string, unknown>),
      [
        "Soort",
        "Prijs_per_gebruik",
        "Dagen_geopend",
        "Openingstijden",
        "Omschrijving",
        "SELECTIE",
      ],
    );
    const toilets: Toilet[] = [];
    for (const { id, geometry, properties: p } of features) {
      const [lon, lat] = geometry.coordinates as [number, number];
      // Two entries have no position (0, 0) in the city's file: nothing to draw.
      if (!lon && !lat) continue;
      const k = KINDS[p.SELECTIE];
      if (!k) throw new Error(`Amsterdam: unknown SELECTIE ${p.SELECTIE}`);
      // The file does not name the currency; it is the city's price for one visit.
      const price = p.Prijs_per_gebruik;
      const place = (p.Omschrijving ?? "").trim();
      toilets.push({
        id: `ams-${id}`,
        from: "list",
        name: place ? first(place).slice(0, 80) : p.Soort,
        where: place || null,
        lon,
        lat,
        kind: k.kind,
        working: true,
        note: null,
        hours: amsterdamHours(p.Openingstijden),
        access: k.access,
        urinalOnly: k.urinal,
        free: price === null ? null : price === 0,
        price: price ? `${price.toFixed(2)} EUR` : null,
        stepFree: k.stepFree,
        baby: p.SELECTIE === "ZORG" ? true : null,
        touched: null,
        link: "https://maps.amsterdam.nl/openbare_toiletten/",
      });
    }
    return { toilets, changed: null };
  },
};
