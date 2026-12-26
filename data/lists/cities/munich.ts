import type { Toilet } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";

const WFS =
  "https://geoportal.muenchen.de/geoserver/gsm_wfs/ows?service=WFS&version=1.1.0&request=GetFeature&typeName=gsm_wfs:wc_finder_opendata&outputFormat=application/json&srsName=EPSG:4326";
const CKAN = "https://opendata.muenchen.de/api/3/action/package_show?id=wc_finder";

interface Props {
  name: string | null;
  kategorie: string | null;
  strasse: string | null;
  hausnr: string | null;
  stadt: string | null;
  oeffnungszeiten: string | null;
  preis: number | null;
  zustand: string | null;
  wickeln: number | null;
  din_18040_1: number | null;
  erzeugt_bearbeitet: string | null;
  website: string | null;
}

const isoDate = (dmy: string) => dmy.split(".").reverse().join("-");

/**
 * One row is one room: the men's, the women's and the accessible room of one building are
 * three rows at one point with one set of hours and price. They are one toilet to a person
 * walking up, so rows with the same place, hours and price are joined.
 */
export const munich: Adapter = {
  city: "munich",
  box: [11.36, 48.06, 11.73, 48.25],
  info: {
    title: "WC-Standorte der Landeshauptstadt München",
    owner: "Landeshauptstadt München",
    url: "https://opendata.muenchen.de/dataset/wc_finder",
    licence: "Datenlizenz Deutschland Namensnennung 2.0",
    licenceUrl: "https://www.govdata.de/dl-de/by-2-0",
    credit:
      "Datenquelle: Landeshauptstadt München, WC-Standorte, https://opendata.muenchen.de/dataset/wc_finder (Datenlizenz Deutschland – Namensnennung – Version 2.0, https://www.govdata.de/dl-de/by-2-0). Daten geändert: Öffnungszeiten in ein anderes Format übertragen, Einträge am selben Ort zusammengeführt.",
    report: "https://opendata.muenchen.de/dataset/wc_finder",
  },
  async fetch(get) {
    return { data: await get(WFS), meta: await get(CKAN) };
  },
  parse(raw) {
    const features = (
      JSON.parse(raw.data!) as {
        features: {
          id: string;
          geometry: { coordinates: number[] };
          properties: Props;
        }[];
      }
    ).features.filter((f) => !f.properties.stadt || f.properties.stadt === "München");
    expectColumns(
      features.map((f) => f.properties as unknown as Record<string, unknown>),
      [
        "name",
        "kategorie",
        "strasse",
        "oeffnungszeiten",
        "preis",
        "zustand",
        "wickeln",
        "din_18040_1",
        "erzeugt_bearbeitet",
      ],
    );
    const sites = new Map<string, { first: (typeof features)[number]; rooms: Props[] }>();
    for (const f of features) {
      const [lon, lat] = f.geometry.coordinates as [number, number];
      const key = [
        lon.toFixed(4),
        lat.toFixed(4),
        f.properties.oeffnungszeiten,
        f.properties.preis,
      ].join("|");
      const site = sites.get(key);
      if (site) site.rooms.push(f.properties);
      else sites.set(key, { first: f, rooms: [f.properties] });
    }
    const toilets: Toilet[] = [...sites.values()].map(({ first, rooms }) => {
      const p =
        rooms.find((r) => !/^(?:männlich|weiblich)$/.test(r.kategorie ?? "")) ??
        first.properties;
      const [lon, lat] = first.geometry.coordinates as [number, number];
      const broken = rooms.every((r) => r.zustand === "defekt oder nicht zugänglich");
      const edits = rooms
        .flatMap((r) => (r.erzeugt_bearbeitet ?? "").split("/").map((s) => s.trim()))
        .filter((s) => /^\d\d\.\d\d\.\d{4}$/.test(s))
        .map(isoDate)
        .sort();
      const accessible = rooms.some(
        (r) => r.din_18040_1 === 1 || /barrierefrei/.test(r.kategorie ?? ""),
      );
      const notAccessible = rooms.some((r) => r.din_18040_1 === 0);
      const address = [p.strasse, p.hausnr].filter(Boolean).join(" ");
      const baby = rooms.some((r) => r.wickeln === 1)
        ? true
        : rooms.some((r) => r.wickeln === 0)
          ? false
          : null;
      return {
        id: `munich-${first.id}`,
        from: "list",
        name: p.name?.trim() || address || "WC",
        where: address || null,
        lon,
        lat,
        kind: /friedhof/i.test(`${p.name} ${p.oeffnungszeiten}`) ? "cemetery" : "street",
        working: !broken,
        note: broken ? "defekt oder nicht zugänglich" : null,
        hours: readHours(p.oeffnungszeiten, "de"),
        access: "public",
        urinalOnly: false,
        free: p.preis === null ? null : p.preis === 0,
        price: p.preis ? `${p.preis.toFixed(2)} EUR` : null,
        stepFree: accessible ? true : notAccessible ? false : null,
        baby,
        touched: edits.at(-1) ?? null,
        link: p.website || null,
      };
    });
    const meta = JSON.parse(raw.meta!) as { result?: { metadata_modified?: string } };
    return { toilets, changed: meta.result?.metadata_modified?.slice(0, 10) ?? null };
  },
};
