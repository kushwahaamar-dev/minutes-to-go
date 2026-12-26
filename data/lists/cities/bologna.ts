import type { Hours, Toilet, ToiletKind } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";
import { plainItalian } from "../langs/ita.ts";

const BASE =
  "https://opendata.comune.bologna.it/api/explore/v2.1/catalog/datasets/bagni-pubblici";

/** The reader sees plain Italian, the card keeps the city's own words. */
export function bolognaHours(orari: string | null): Hours {
  if (orari === null || orari.trim() === "") return readHours(orari, "ita");
  return { ...readHours(plainItalian(orari), "ita"), raw: orari };
}

/**
 * `tipologia`, `costo` and `accessibile` have no description in the dataset (its metadata
 * gives only a title and one sentence: "Elenco dei servizi igienici coperti presidiati e
 * automatizzati, con orari di apertura e indicazioni di accessibilità"). The values below
 * are every value the list uses on 2026-12-26; their meaning is read from the words.
 * A new value is null, not a guess.
 */
const URINALS = ["Vespasiani vecchi", "Vespasiani nuovi"];
const TYPES = [
  ...URINALS,
  "Bagni presidiati",
  "Bagni presidiati accessibili",
  "Bagni automatizzati",
  "Bagni chimici",
];

export function bolognaFree(costo: string | null): {
  free: boolean | null;
  price: string | null;
} {
  const c = (costo ?? "").trim().toLowerCase();
  if (c === "gratuito") return { free: true, price: null };
  if (c === "a pagamento") return { free: false, price: null };
  const fee = /^a pagamento \(([^)]+)\)$/.exec(c);
  if (fee) return { free: false, price: fee[1]! };
  // "a pagamento (50 centesimi) dalle 9 alle 20, gratuito dalle 20 alle 6": paid by day, free at night.
  if (c.startsWith("a pagamento") && c.includes("gratuito"))
    return { free: null, price: costo!.trim() };
  return { free: null, price: null };
}

const stepFree = (v: string | null): boolean | null =>
  v === "SI" ? true : v === "NO" ? false : null;

export function bolognaKind(posizione: string, descrizione: string | null): ToiletKind {
  if (/cimitero/i.test(posizione)) return "cemetery";
  if (/stazione|autostazione/i.test(posizione)) return "station";
  if (/mercato/i.test(posizione)) return "market";
  if (/sala borsa|biblioteca/i.test(posizione)) return "library";
  if (/giardin|parco/i.test(posizione)) return "park";
  return descrizione === "Servizio igienico in struttura" ? "building" : "street";
}

interface Row {
  tipologia: string;
  note: string | null;
  costo: string | null;
  posizione: string;
  geo_point_2d: { lon: number; lat: number };
  descrizione: string | null;
  orari: string | null;
  accessibile: string | null;
  localizzazione: string | null;
  sito_web: string | null;
  geo_id: string;
}

export function bolognaToilet(r: Row): Toilet {
  const note = r.note ?? "";
  // "I bagni si trovano all'interno del bar": a bar's toilet, so you ask.
  const inBar = /all'interno del bar/i.test(note);
  const { free, price } = bolognaFree(r.costo);
  // "Il bagno per i disabili e' temporaneamente chiuso": the list says SI and its note takes it back.
  const stepFreeNow = /disabili e' temporaneamente chiuso/i.test(note)
    ? null
    : stepFree(r.accessibile);
  return {
    id: `bo-${r.geo_id}`,
    from: "list",
    name: r.posizione,
    where: r.localizzazione,
    lon: r.geo_point_2d.lon,
    lat: r.geo_point_2d.lat,
    kind: bolognaKind(r.posizione, r.descrizione),
    working: true,
    note: null,
    hours: bolognaHours(r.orari),
    access: inBar ? "ask" : "public",
    urinalOnly: URINALS.includes(r.tipologia),
    free,
    price,
    stepFree: TYPES.includes(r.tipologia) ? stepFreeNow : null,
    baby: null,
    touched: null,
    link: r.sito_web && r.sito_web !== "-" ? r.sito_web : null,
  };
}

export const bologna: Adapter = {
  city: "bologna",
  box: [11.2, 44.4, 11.46, 44.58],
  info: {
    title: "Bagni pubblici",
    owner: "Comune di Bologna",
    url: "https://opendata.comune.bologna.it/explore/dataset/bagni-pubblici/",
    licence: "Creative Commons Attribution 4.0 (CC BY 4.0)",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    credit:
      "Fonte: Comune di Bologna, Bagni pubblici (opendata.comune.bologna.it), CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Data changed: opening hours read into another format, entries at one spot merged.",
    report:
      "https://opendata.comune.bologna.it/explore/dataset/bagni-pubblici/information/",
  },
  async fetch(get) {
    return { data: await get(`${BASE}/exports/json`), meta: await get(BASE) };
  },
  parse(raw) {
    const rows = JSON.parse(raw.data!) as Row[];
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "tipologia",
      "note",
      "costo",
      "posizione",
      "geo_point_2d",
      "descrizione",
      "orari",
      "accessibile",
      "localizzazione",
      "sito_web",
      "geo_id",
    ]);
    const meta = JSON.parse(raw.meta!) as { metas?: { default?: { modified?: string } } };
    return {
      toilets: rows.map(bolognaToilet),
      changed: meta.metas?.default?.modified?.slice(0, 10) ?? null,
    };
  },
};
