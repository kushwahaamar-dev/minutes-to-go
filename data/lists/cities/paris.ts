import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns, idFor, yesNo } from "../common.ts";
import { readHours } from "../hours.ts";

const BASE =
  "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/sanisettesparis";

/**
 * The 2016 description of this list says: "Il existe actuellement 3 types d'horaires
 * d'ouverture : de 6 h à 22 h ; de 6 h à 1 h du matin ; 24 h / 24." The city's own pages
 * say the same ("ouvertes de 6h à 22h ... jusqu'à 1h du matin ou 24/24h", mairie18.paris.fr).
 * The list also holds ranges that cannot be a schedule: "21h59 - 22h00", "00h01 - 00h02",
 * "23h57 - 23h58", "06h00 - 06h02", "00h00 - 01h00" and "00h06 - 22h00". They sit on
 * sanisettes whose OpenStreetMap entries say 24/7, 06:00-22:00 or 06:00-01:00, so they are
 * not a second kind of hours but a broken field. A range is read only when it is one of the
 * three types, or at least two hours long and not starting in the middle of the night.
 */
export function parisHours(raw: string | null): Hours {
  const hours = readHours(raw, "fr");
  if (hours.read !== "read") return hours;
  const season = hours.seasons[0]!;
  const day = season.week[0]!;
  const only = day.length === 1 ? day[0]! : null;
  if (!only || (only[0] === 0 && only[1] === 1440)) return hours;
  const standard =
    (only[0] === 360 && only[1] === 1320) || (only[0] === 360 && only[1] === 1500);
  const plausible = only[1] - only[0] >= 120 && only[0] >= 300;
  return standard || plausible ? hours : { ...hours, read: "unread", seasons: [] };
}

const KINDS: Record<string, ToiletKind> = {
  Sanisette: "street",
  Urinoir: "street",
  "Urinoir femme": "street",
  Lavatory: "street",
  WC: "other",
};

interface Row {
  type: string;
  statut: string;
  adresse: string | null;
  arrondissement: string | null;
  horaire: string | null;
  acces_pmr: string | null;
  relais_bebe: string | null;
  url_fiche_equipement: string | null;
  geo_point_2d: { lon: number; lat: number };
}

export const paris: Adapter = {
  city: "paris",
  box: [2.22, 48.8, 2.48, 48.92],
  info: {
    title: "Toilettes publiques",
    owner: "Ville de Paris",
    url: "https://opendata.paris.fr/explore/dataset/sanisettesparis/",
    licence: "Open Database License (ODbL) 1.0",
    licenceUrl: "https://opendatacommons.org/licenses/odbl/1-0/",
    credit:
      "Source : Ville de Paris, Toilettes publiques (opendata.paris.fr), licence ODbL 1.0. Données modifiées : horaires lus dans un autre format, noms d'entrées écrits en toutes lettres, genre de lieu ajouté. This adapted list is made available under the ODbL.",
    report: null,
  },
  async fetch(get) {
    return { data: await get(`${BASE}/exports/json`), meta: await get(`${BASE}/`) };
  },
  parse(raw) {
    const rows = JSON.parse(raw.data!) as Row[];
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "type",
      "statut",
      "adresse",
      "arrondissement",
      "horaire",
      "acces_pmr",
      "relais_bebe",
      "geo_point_2d",
    ]);
    const meta = JSON.parse(raw.meta!) as { metas: { default: { modified?: string } } };
    const taken = new Set<string>();
    const toilets: Toilet[] = rows.map((r) => {
      const address = r.adresse
        ? r.adresse.charAt(0).toUpperCase() + r.adresse.slice(1)
        : null;
      const { lon, lat } = r.geo_point_2d;
      const working = r.statut === "En service";
      const urinal = r.type.startsWith("Urinoir");
      return {
        id: idFor("paris", `${r.type} ${r.adresse ?? ""}`, lon, lat, taken),
        from: "list",
        name: address ? `${r.type} ${address}` : r.type,
        where: address && r.arrondissement ? `${address}, ${r.arrondissement}` : address,
        lon,
        lat,
        kind: KINDS[r.type] ?? "other",
        working,
        note: working ? null : r.statut,
        hours: parisHours(r.horaire),
        access: "public",
        urinalOnly: urinal,
        // paris.fr: "La gratuité des sanisettes a été décidée en 2006." The list says that
        // a Lavatory is paid ("Toilettes à accès payant") and nothing about the park WC.
        free: r.type === "Sanisette" ? true : r.type === "Lavatory" ? false : null,
        price: null,
        stepFree: yesNo(r.acces_pmr, ["oui"], ["non"]),
        baby: yesNo(r.relais_bebe, ["oui"], ["non"]),
        touched: null,
        link: r.url_fiche_equipement,
      };
    });
    return { toilets, changed: meta.metas.default.modified?.slice(0, 10) ?? null };
  },
};
