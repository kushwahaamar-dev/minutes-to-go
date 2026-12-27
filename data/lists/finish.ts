import {
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { CityList, Streets, Toilet, ToiletKind } from "../../src/core/types.ts";
import { readStreets } from "../../src/city/index.ts";
import { serialise } from "./common.ts";
import { withSecondStreets } from "./street.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Letters in any script. `\b` does not know that "é" is one. */
const word = (source: string) => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, "iu");

/**
 * What a name says about the place, first match wins. Only where the name says so: a petrol station
 * is called "Gas Station" or carries a brand, a snack bar says "Snack". Libraries and cemeteries are
 * left as the list typed them.
 */
const BY_NAME: [ToiletKind, RegExp][] = [
  [
    "petrol",
    word(
      "gas station|parkway gas|tankstelle|(?:bp|ampol|caltex|puma|shell|liberty|7-eleven|freedom fuels?)(?= )|(?:woolworths|coles)(?= (?:ampol|caltex|express))|(?:ampol|caltex)(?= woolworths)",
    ),
  ],
  ["snackbar", word("snacks?|kiosk|concession")],
  ["cafe", /caf[eé]|bistro|brasserie|restaurant|biergarten|gaststätte|gasthaus/i],
  ["cafe", word("pub|bar|pizza|burger|coffee|trattoria|osteria|imbiss")],
  ["bus", word("bus (?:terminal|station|pavilion|interchange)|omnibusbahnhof|zob")],
  ["plaza", word("pops")],
  [
    "sports",
    word(
      "tennis|golf|driving range|stadium|swimming|(?<!wading )pool|rink|ballfields?|skate ?park|sports?|rec(?:reation)? (?:center|centre)|surf club|piscine|olympic",
    ),
  ],
  [
    "station",
    word(
      "u-?bahnhof|s-?bahnhof|s-bhf\\.?|u-bhf\\.?|bahnhof|hauptbahnhof|tramstation|gare",
    ),
  ],
];

/** Kinds a name never overrides. */
const KEPT: ToiletKind[] = ["library", "cemetery"];

export function kindOf(name: string, was: ToiletKind): ToiletKind {
  if (KEPT.includes(was)) return was;
  for (const [kind, re] of BY_NAME) if (re.test(name)) return kind;
  return was;
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’'\-.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** How Paris abbreviates the kind of street in the addresses of its list. */
const ABBREVIATIONS: Record<string, string> = {
  av: "avenue",
  bd: "boulevard",
  pl: "place",
  qu: "quai",
  all: "allee",
  imp: "impasse",
  fg: "faubourg",
  sq: "square",
  crs: "cours",
  pte: "porte",
  rte: "route",
  pass: "passage",
  vla: "villa",
  ch: "chemin",
  esp: "esplanade",
  pt: "pont",
  gal: "general",
  mal: "marechal",
  st: "saint",
  ste: "sainte",
};

const SMALL = new Set([
  "de",
  "du",
  "des",
  "la",
  "le",
  "les",
  "et",
  "en",
  "sur",
  "sous",
  "au",
  "aux",
  "a",
]);

/** A street name in capitals as French writes them, for a street the street file does not have. */
function titled(words: string[]): string {
  const joined: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if ((w === "l" || w === "d") && i + 1 < words.length)
      joined.push(`${w}'${words[++i]!}`);
    else joined.push(w);
  }
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  return joined
    .map((w, i) => {
      if (/[\d/]/.test(w)) return w.toUpperCase();
      if (i > 0 && SMALL.has(w)) return w;
      if (/^[ld]'/.test(w)) return `${w.slice(0, 2)}${cap(w.slice(2))}`;
      return w.split("-").map(cap).join("-");
    })
    .join(" ");
}

/**
 * "73 qu jacques chirac" as a stranger reads it: "73 Quai Jacques Chirac". The abbreviation is
 * written out, and the street's capitals and accents come from the city's own street file where
 * it knows the street. The list's text is kept as `listName`. Null where the address is not of
 * the usual shape, and the list's words stay.
 */
export function parisName(address: string, streets: Map<string, string>): string | null {
  const m = /^(?:(\d+[a-z]*)(?: ([a-z]))? )?(.+)$/i.exec(address.trim());
  if (!m || /^[a-z]\d /i.test(m[3]!)) return null;
  const words = m[3]!.split(/\s+/);
  const first = ABBREVIATIONS[norm(words[0]!)];
  const written = first ? [first, ...words.slice(1)] : words;
  const street =
    streets.get(norm(written.join(" "))) ?? titled(written.map((w) => w.toLowerCase()));
  return m[1] ? `${m[1]}${m[2] ?? ""} ${street}` : street;
}

const PARIS_TERMS = /^(Sanisette|Urinoir femme|Urinoir|Lavatory|WC)\b/;

/** One list's toilets, with the kind of place that their names say, and the names a stranger can read. */
export function finish(city: string, toilets: Toilet[], streetNames: string[]): Toilet[] {
  const streets = new Map(streetNames.map((n) => [norm(n), n]));
  return toilets.map((t) => {
    const raw = t.listName ?? t.name;
    let name = raw;
    let term = t.term;
    let where = t.where;
    if (city === "paris") {
      const type = PARIS_TERMS.exec(raw)?.[1];
      if (type) {
        term = type.toLowerCase().replace(" femme", "");
        const address = (t.where ?? "").split(",")[0]!;
        name = parisName(address, streets) ?? raw;
        if (name !== raw) where = `${name}${t.where!.slice(address.length)}`;
      }
    }
    if (city === "cologne" && /^City-Toilette\b/i.test(raw)) term = "City-Toilette";
    if (city === "newyork" && /\bPOPS$/.test(raw)) term = "POPS";
    const kind =
      city === "newyork" && /\bPOPS$/.test(raw) ? "plaza" : kindOf(raw, t.kind);
    const { listName: _old, term: _term, ...rest } = t;
    return {
      ...rest,
      name,
      where,
      ...(name !== raw && { listName: raw }),
      kind,
      ...(term && { term }),
    };
  });
}

async function streetsOf(city: string, root: string): Promise<Streets | null> {
  const folder = join(root, "public", "streets");
  if (!existsSync(folder)) return null;
  const bin = readdirSync(folder).find(
    (f) => f.startsWith(`${city}.`) && f.endsWith(".bin"),
  );
  return bin ? readStreets(new Uint8Array(readFileSync(join(folder, bin)))) : null;
}

const DATED = / Dernière mise à jour du jeu de données : [\d-]+\.$/;

/** The Licence Ouverte asks for the source and the day of the last update of the data. */
function credited(list: CityList): CityList["list"] {
  if (!list.list.licenceUrl.includes("etalab") || !list.list.changed) return list.list;
  const base = list.list.credit.replace(DATED, "").replace(/\.?$/, ".");
  return {
    ...list.list,
    credit: `${base} Dernière mise à jour du jeu de données : ${list.list.changed}.`,
  };
}

/** Applies `finish` to a list as it comes from an adapter, and finds the toilets that are on two streets. */
export async function finished(list: CityList, root = ROOT): Promise<CityList> {
  const streets = await streetsOf(list.city, root);
  const toilets = finish(list.city, list.toilets, streets?.names ?? []);
  return {
    ...list,
    list: credited(list),
    toilets: streets ? withSecondStreets(toilets, streets) : toilets,
  };
}

/** Applies `finish` to the lists on disk, for lists written before it existed. */
async function main() {
  const dir = join(ROOT, "lists");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const file = join(dir, f);
    const next = await finished(JSON.parse(readFileSync(file, "utf8")));
    writeFileSync(`${file}.tmp`, serialise(next));
    renameSync(`${file}.tmp`, file);
    console.log(`${f}: ${next.toilets.length}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
