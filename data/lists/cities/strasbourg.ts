import type {
  Hours,
  Interval,
  Toilet,
  ToiletKind,
  Week,
} from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { day, expectColumns } from "../common.ts";

const EXPORT =
  "https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/lieux_toilettes_publiques/exports/json";

/**
 * "Lieux - Toilettes publiques", the city's own place records ("fiches lieux") of its public
 * toilets, republished every day. The dataset page documents no column. What each one means
 * was read from the city's page for the same place (the `friendlyurl` column), which shows
 * the same record in words:
 *
 * - `periods` is a JSON text: a list of {periodName, alwaysOpen, startDate?, endDate?,
 *   schedules: [{dayOfWeek, startHour, endHour}]}. `periodName` is an object by language;
 *   "Horaires habituels" is the usual week. `alwaysOpen` 1 is the page's "ouvert en
 *   permanence". `dayOfWeek` "0" is Monday and "6" is Sunday: the page for the Neudorf market
 *   toilets lists Tuesday and Saturday 06:00-13:30 and the record holds days 1 and 5.
 * - A period called "JOURS FERIES" holds the hours of public holidays.
 * - `accessforwheelchair` 1 is the page's step-free tick. 0 is an unticked box: the list does
 *   not say the place is inaccessible, so it stays null.
 * - `modification_date` is the last edit of the record, "YYYY-MM-DD HH:MM:SS".
 * - `access`, `accessfordisabled`, `serviceandactivities`, `phone`, `mail`, `websiteurl` and
 *   `exceptionalschedule` are empty in every row. The city's pages do show closures such as
 *   26 December and Good Friday; the export carries none of them.
 */

interface Schedule {
  dayOfWeek: string;
  startHour: string;
  endHour: string;
}

export interface Period {
  periodName: Record<string, string> | string;
  alwaysOpen: number;
  startDate?: string;
  endDate?: string;
  schedules?: Schedule[];
}

interface Row {
  name: string;
  address: string | null;
  friendlyurl: string;
  periods: string | null;
  accessforwheelchair: number | null;
  modification_date: string;
  point_geo: { lon: number; lat: number } | null;
}

const DAYS_FR = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"];
/** A dated period that ends sooner than this says nothing about what comes after it. */
const MARGIN_DAYS = 30;

const minutes = (hhmm: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const v = Number(m[1]) * 60 + Number(m[2]);
  return Number(m[2]) > 59 || v > 1440 ? null : v;
};

const nameOf = (p: Period): string =>
  typeof p.periodName === "string"
    ? p.periodName
    : (p.periodName.fr_FR ?? Object.values(p.periodName)[0] ?? "");

const isHolidays = (p: Period) => /jours?\s+f[ée]ri[ée]s?/i.test(nameOf(p));
/** A season by name, with no dates to say when it is. */
const isSeasonal = (p: Period) =>
  !p.startDate &&
  !p.endDate &&
  /estival|hivernal|saison|[ée]t[ée]\b|hiver|no[eë]l/i.test(nameOf(p));

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** "Lu-Ve 07:00-20:00, Sa 08:00-18:00" from the schedules of one period. */
function words(p: Period): string {
  if (p.alwaysOpen === 1) return "ouvert en permanence";
  const byTimes = new Map<string, number[]>();
  for (const s of p.schedules ?? []) {
    const key = `${s.startHour}-${s.endHour}`;
    byTimes.set(key, [...(byTimes.get(key) ?? []), Number(s.dayOfWeek)]);
  }
  return [...byTimes]
    .map(([times, days]) => {
      const sorted = [...days].sort((a, b) => a - b);
      const parts: string[] = [];
      for (let i = 0; i < sorted.length;) {
        let j = i;
        while (sorted[j + 1] === sorted[j]! + 1) j++;
        parts.push(
          j > i
            ? `${DAYS_FR[sorted[i]!]}-${DAYS_FR[sorted[j]!]}`
            : `${DAYS_FR[sorted[i]!]}`,
        );
        i = j + 1;
      }
      return `${parts.join(",")} ${times}`;
    })
    .join(", ");
}

/**
 * The hours the record gives for `today` ("YYYY-MM-DD"). Only a period that covers today
 * counts. An undated period covers every day. A dated one counts when it still has
 * MARGIN_DAYS to run and spans less than a year, and then it is a season of those
 * months. A period named "JOURS FERIES" is for public holidays: it is never the week, so
 * an entry whose only live period is that one is unread, though the city's own page shows
 * those hours for every day. A season named but not dated is unread. When no period or two
 * periods could be the week, the hours are unread.
 */
export function strasbourgHours(periodsText: string | null, today: string): Hours {
  if (!periodsText) return { raw: null, read: "none", seasons: [], holidays: null };
  let periods: Period[];
  try {
    periods = JSON.parse(periodsText) as Period[];
  } catch {
    throw new Error("periods is no longer JSON");
  }
  if (periods.length === 0)
    return { raw: null, read: "none", seasons: [], holidays: null };
  const raw = periods.map((p) => `${nameOf(p)} : ${words(p)}`).join(" ; ");
  const unread: Hours = { raw, read: "unread", seasons: [], holidays: null };

  const covering = periods.filter(
    (p) =>
      !isHolidays(p) &&
      (!p.startDate || p.startDate <= today) &&
      (!p.endDate || p.endDate >= today),
  );
  if (covering.length !== 1) return unread;
  const p = covering[0]!;
  if (isSeasonal(p)) return unread;

  const week: Week = [[], [], [], [], [], [], []];
  if (p.alwaysOpen === 1) {
    for (let d = 0; d < 7; d++) week[d] = [[0, 1440]];
  } else {
    if (!p.schedules || p.schedules.length === 0) return unread;
    for (const s of p.schedules) {
      const from = minutes(s.startHour);
      let to = minutes(s.endHour);
      const d = Number(s.dayOfWeek);
      if (from === null || to === null || !(d >= 0 && d <= 6)) return unread;
      if (to <= from) to += 1440;
      week[d]!.push([from, to]);
    }
    for (let d = 0; d < 7; d++) week[d] = merged(week[d]!);
  }

  if (!p.startDate && !p.endDate) {
    return { raw, read: "read", seasons: [{ week, outside: "shut" }], holidays: null };
  }
  const start = p.startDate ?? today;
  const end = p.endDate ?? null;
  if (end === null || daysBetween(start, end) >= 365) {
    return { raw, read: "read", seasons: [{ week, outside: "shut" }], holidays: null };
  }
  if (daysBetween(today, end) < MARGIN_DAYS) return unread;
  return {
    raw,
    read: "read",
    seasons: [{ from: start.slice(5), to: end.slice(5), week, outside: "shut" }],
    holidays: null,
  };
}

function merged(list: Interval[]): Interval[] {
  const out: Interval[] = [];
  for (const [a, b] of [...list].sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

/** The French name. The export cuts the field short, so the JSON text may not close. */
export function strasbourgName(field: string): string {
  const m = /"fr_FR":\s*("(?:[^"\\]|\\.)*")/.exec(field);
  if (!m) throw new Error(`no French name in ${field.slice(0, 60)}`);
  return JSON.parse(m[1]!) as string;
}

/** The list gives no type. The kind comes from the words of the name. */
export function strasbourgKind(name: string): ToiletKind {
  const n = name.toLowerCase();
  if (/march[ée]/.test(n)) return "market";
  if (/parking|p\+r|piscine|mairie|bowling/.test(n)) return "building";
  if (
    /parc|jardin|square|[ée]toile|orangerie|citadelle|plan d'eau|zoo|barrage|rives/.test(
      n,
    )
  )
    return "park";
  return "street";
}

/** Inside a bowling alley or a swimming pool you ask at the door. */
const insideAVenue = (name: string) => /\(dans l'|piscine/i.test(name);

export const strasbourg: Adapter = {
  city: "strasbourg",
  box: [7.6, 48.47, 7.88, 48.68],
  info: {
    title: "Lieux - Toilettes publiques",
    owner: "Ville et Eurométropole de Strasbourg",
    url: "https://data.strasbourg.eu/explore/dataset/lieux_toilettes_publiques/",
    licence: "Licence Ouverte (Etalab), version 1.0",
    licenceUrl:
      "https://www.etalab.gouv.fr/wp-content/uploads/2014/05/Licence_Ouverte.pdf",
    credit:
      "Source : Ville et Eurométropole de Strasbourg, Lieux - Toilettes publiques, Licence Ouverte (Etalab).",
    report:
      "https://data.strasbourg.eu/explore/dataset/lieux_toilettes_publiques/information/",
  },
  async fetch(get) {
    return { data: await get(EXPORT) };
  },
  parse(raw) {
    const rows = JSON.parse(raw.data!) as Row[];
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "name",
      "address",
      "friendlyurl",
      "periods",
      "accessforwheelchair",
      "modification_date",
      "point_geo",
    ]);
    const today = day(Date.now());
    const toilets: Toilet[] = [];
    let changed: string | null = null;
    for (const r of rows) {
      // A row with no position cannot be put on a street.
      if (!r.point_geo) continue;
      const name = strasbourgName(r.name);
      const id = /\/entity\/id\/(\d+)\//.exec(r.friendlyurl)?.[1];
      if (!id) throw new Error(`no id in ${r.friendlyurl}`);
      const touched = r.modification_date.slice(0, 10);
      if (changed === null || touched > changed) changed = touched;
      toilets.push({
        id: `strasbourg-${id}`,
        from: "list",
        name,
        where: r.address ? r.address.replace(/\s+France$/, "") : null,
        lon: r.point_geo.lon,
        lat: r.point_geo.lat,
        kind: strasbourgKind(name),
        working: true,
        note: null,
        hours: strasbourgHours(r.periods, today),
        access: insideAVenue(name) ? "ask" : "public",
        urinalOnly: false,
        free: null,
        price: null,
        stepFree: r.accessforwheelchair === 1 ? true : null,
        baby: null,
        touched,
        link: r.friendlyurl,
      });
    }
    return { toilets, changed };
  },
};
