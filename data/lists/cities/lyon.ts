import type { Hours, Interval, Toilet, Week } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";

const WFS =
  "https://data.grandlyon.com/geoserver/ville-de-lyon/ows?SERVICE=WFS&VERSION=2.0.0&request=GetFeature&typename=ville-de-lyon:lyon.toilettepublique_latest&outputFormat=application/json&SRSNAME=EPSG:4326";
const RECORD =
  "https://www.data.gouv.fr/api/1/datasets/toilettes-publiques-de-la-commune-de-lyon/";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

interface Spec {
  opens: string;
  closes: string;
  dayOfWeek: string[];
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return h * 60 + m;
};

/** schema.org openingHoursSpecification, which is how this list writes hours. */
export function lyonHours(specs: Spec[] | null): Hours {
  if (!specs || specs.length === 0)
    return { raw: null, read: "none", seasons: [], holidays: null };
  const week: Week = [[], [], [], [], [], [], []];
  for (const s of specs) {
    const from = minutes(s.opens);
    let to = minutes(s.closes);
    if (to <= from) to += 1440;
    for (const d of s.dayOfWeek)
      week[DAYS.indexOf(d.split("/").pop()!)]!.push([from, to] as Interval);
  }
  const raw = specs.map((s) => `${s.opens}-${s.closes}`).join(", ");
  return { raw, read: "read", seasons: [{ week, outside: "shut" }], holidays: null };
}

interface Props {
  uid: string;
  nom: string;
  num: string;
  adresse: string | null;
  codepost: number;
  gestnet: string | null;
  openinghoursspecification: Spec[] | null;
}

export const lyon: Adapter = {
  city: "lyon",
  box: [4.76, 45.69, 4.9, 45.83],
  info: {
    title: "Toilettes publiques de la commune de Lyon",
    owner: "Ville de Lyon",
    url: "https://www.data.gouv.fr/datasets/toilettes-publiques-de-la-commune-de-lyon/",
    licence: "Licence Ouverte / Open Licence version 2.0",
    licenceUrl: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
    credit:
      "Source : Ville de Lyon, Toilettes publiques de la commune de Lyon, Licence Ouverte 2.0.",
    report:
      "https://www.data.gouv.fr/datasets/toilettes-publiques-de-la-commune-de-lyon/",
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
      ["uid", "nom", "adresse", "codepost", "openinghoursspecification"],
    );
    const toilets: Toilet[] = features.map(({ geometry, properties: p }) => {
      const [lon, lat] = geometry.coordinates as [number, number];
      return {
        id: p.uid,
        from: "list",
        name: p.nom,
        where: p.adresse ? `${p.adresse}, ${p.codepost}` : null,
        lon,
        lat,
        kind: "street",
        working: true,
        note: null,
        hours: lyonHours(p.openinghoursspecification),
        access: "public",
        urinalOnly: false,
        free: null,
        price: null,
        stepFree: null,
        baby: null,
        touched: null,
        link: null,
      };
    });
    const meta = JSON.parse(raw.meta!) as { last_update?: string };
    return { toilets, changed: meta.last_update?.slice(0, 10) ?? null };
  },
};
