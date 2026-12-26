import type { Hours, Interval, Toilet, Week } from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { expectColumns } from "../common.ts";
import { readHours } from "../hours.ts";

const PAGE = "https://www.toiletmap.org.uk/dataset";

/** Greater London: the 32 boroughs and the City, by the area name the list gives each entry. */
const LONDON = new Set([
  "Barking and Dagenham",
  "Barnet",
  "Bexley",
  "Brent",
  "Bromley",
  "Camden",
  "City of London",
  "Croydon",
  "Ealing",
  "Enfield",
  "Greenwich",
  "Hackney",
  "Hammersmith and Fulham",
  "Haringey",
  "Harrow",
  "Havering",
  "Hillingdon",
  "Hounslow",
  "Islington",
  "Kensington and Chelsea",
  "Kingston upon Thames",
  "Lambeth",
  "Lewisham",
  "Merton",
  "Newham",
  "Redbridge",
  "Richmond upon Thames",
  "Southwark",
  "Sutton",
  "Tower Hamlets",
  "Waltham Forest",
  "Wandsworth",
  "Westminster",
]);

type Day = [string, string] | [];

interface Row {
  id: string;
  name: string | null;
  notes: string | null;
  active: boolean;
  accessible: boolean | null;
  baby_change: boolean | null;
  no_payment: boolean | null;
  payment_details: string | null;
  urinal_only: boolean | null;
  opening_times: Day[] | null;
  updated_at: string | null;
  verified_at: string | null;
  location: { coordinates: [number, number] };
  areas: { name: string } | null;
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return h * 60 + m;
};

const NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Seven days of ["09:00","17:00"] or [] for closed, written out for the card. */
function weekText(times: Day[]): string {
  const days = times.map((d) => (d.length === 0 ? "closed" : `${d[0]}-${d[1]}`));
  const out: string[] = [];
  for (let i = 0; i < 7;) {
    let j = i;
    while (j + 1 < 7 && days[j + 1] === days[i]) j++;
    out.push(`${i === j ? NAMES[i] : `${NAMES[i]}-${NAMES[j]}`} ${days[i]}`);
    i = j + 1;
  }
  return out.join(", ");
}

/**
 * The Toilet Map's own code (src/lib/openingTimes.ts in public-convenience-ltd/toiletmap)
 * says: an empty day is closed, and "if times are the same we can assume 24 hour opening".
 * Where the free-text notes of an entry also talk about hours and say something else, the
 * entry contradicts itself (09:00-17:00 on every day next to notes giving 11:00-23:00),
 * and we read nothing from it.
 */
const TALKS_ABOUT_HOURS =
  /\d{1,2}[:.]\d\d|\b\d{1,2}\s?(?:am|pm)\b|\b\d{1,2}\s?-\s?\d{1,2}\b|midnight|\b24\s?(?:h|hr|hrs|hours)|24\/7|\bclos|\bopen|\bhours|\bdusk|\bdaily|\b(?:mon|tue|wed|thu|fri|sat|sun)/i;

export function londonHours(times: Day[] | null, notes: string | null): Hours {
  if (!times || times.length !== 7)
    return { raw: null, read: "none", seasons: [], holidays: null };
  const raw = weekText(times);
  const week = times.map((d): Interval[] => {
    if (d.length === 0) return [];
    const from = minutes(d[0]);
    const to = minutes(d[1]);
    return from === to ? [[0, 1440]] : [[from, to > from ? to : to + 1440]];
  }) as Week;
  if (notes && TALKS_ABOUT_HOURS.test(notes)) {
    const said = readHours(notes, "en");
    const agree =
      said.read === "read" &&
      said.seasons.length === 1 &&
      !said.seasons[0]!.from &&
      JSON.stringify(said.seasons[0]!.week) === JSON.stringify(week);
    if (!agree) return { raw, read: "unread", seasons: [], holidays: null };
  }
  return { raw, read: "read", seasons: [{ week, outside: "shut" }], holidays: null };
}

const SCHEME =
  /toilet scheme|toilet network|comfort scheme|open london|\bask\b|\bstaff\b|member of staff/i;
const CUSTOMERS =
  /customers? only|for customers|paying customers|patrons|purchase|if you buy|must buy/i;
const NO_MORE =
  /\bnot a customer|non-?customers? (?:are )?(?:welcome|allowed|can)|without (?:buying|purchas)/i;

export const london: Adapter = {
  city: "london",
  box: [-0.52, 51.28, 0.34, 51.7],
  info: {
    title: "The Great British Public Toilet Map",
    owner: "Public Convenience Ltd (Toilet Map)",
    url: "https://www.toiletmap.org.uk/dataset",
    licence: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    credit:
      "Contains data from the Toilet Map © 2025 – CC BY 4.0. Cut to Greater London and changed to our format.",
    report: "https://www.toiletmap.org.uk/",
  },
  async fetch(get) {
    const page = await get(PAGE);
    const link = /href="(https:\/\/[^"]+\.json\?download=1)"/.exec(page);
    if (!link) throw new Error("no JSON export link on the dataset page");
    return { data: await get(link[1]!), link: link[1]! };
  },
  parse(raw) {
    const rows = (JSON.parse(raw.data!) as Row[]).filter(
      (r) => r.areas && LONDON.has(r.areas.name),
    );
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "id",
      "name",
      "notes",
      "active",
      "accessible",
      "baby_change",
      "no_payment",
      "payment_details",
      "urinal_only",
      "opening_times",
      "updated_at",
      "verified_at",
      "location",
      "areas",
    ]);
    const toilets: Toilet[] = rows
      .filter((r) => r.active)
      .map((r) => {
        const [lon, lat] = r.location.coordinates;
        const notes = r.notes ?? "";
        const edits = [r.updated_at, r.verified_at]
          .filter(Boolean)
          .map((s) => s!.slice(0, 10))
          .sort();
        const access =
          CUSTOMERS.test(notes) && !NO_MORE.test(notes)
            ? "customers"
            : SCHEME.test(notes)
              ? "ask"
              : "public";
        const paid = r.no_payment === false;
        return {
          id: `gb-${r.id}`,
          from: "list",
          name: r.name?.trim() || `Public toilet, ${r.areas!.name}`,
          where: r.areas!.name,
          lon,
          lat,
          kind: "other",
          working: true,
          note: null,
          hours: londonHours(r.opening_times, notes),
          access,
          urinalOnly: r.urinal_only === true,
          free: r.no_payment,
          price: paid ? r.payment_details?.trim() || null : null,
          stepFree: r.accessible,
          baby: r.baby_change,
          touched: edits.at(-1) ?? null,
          link: `https://www.toiletmap.org.uk/loos/${r.id}`,
        };
      });
    const stamp = /exports\/toilets-(\d{4}-\d\d-\d\d)T/.exec(
      decodeURIComponent(raw.link!),
    );
    return { toilets, changed: stamp?.[1] ?? null };
  },
};
