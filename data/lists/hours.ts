import {
  SUNRISE,
  SUNSET,
  type Hours,
  type Interval,
  type Season,
  type Week,
} from "../../src/core/types.ts";
import { MORE_LANGS } from "./langs/index.ts";

/**
 * Reads the opening hours the cities write by hand. What it cannot read is "unread":
 * never open and never shut. Words it does not know make a whole string unread, because
 * "during the cemetery's hours" or "with the key" changes what the numbers mean.
 */

export type HoursLang = string;

/**
 * A language the reader knows beyond the first four: its own files in ./langs. Words are
 * lowercase; the regex parts are alternatives joined with "|" and added to the shared ones.
 */
export interface LangDef {
  days: string[][];
  months: string[][];
  groups: [string, number[]][];
  closed?: string;
  holiday?: string;
  all?: string;
  filler?: string;
  /** Whole phrases for sunrise to sunset, as in "bei tageslicht". */
  daylight?: string;
  /** Words between two times, as in "9 a 21". */
  sep?: string;
}

const LANGS: Record<string, { days: string[][]; months: string[][] }> = {
  en: {
    days: [
      ["monday", "mon"],
      ["tuesday", "tues", "tue"],
      ["wednesday", "weds", "wed"],
      ["thursday", "thurs", "thur", "thu"],
      ["friday", "fri"],
      ["saturday", "sat"],
      ["sunday", "sun"],
    ],
    months: [
      ["january", "jan"],
      ["february", "feb"],
      ["march", "mar"],
      ["april", "apr"],
      ["may"],
      ["june", "jun"],
      ["july", "jul"],
      ["august", "aug"],
      ["september", "sept", "sep"],
      ["october", "oct"],
      ["november", "nov"],
      ["december", "dec"],
    ],
  },
  fr: {
    days: [
      ["lundi", "lun"],
      ["mardi", "mar"],
      ["mercredi", "mer"],
      ["jeudi", "jeu"],
      ["vendredi", "ven"],
      ["samedi", "sam"],
      ["dimanche", "dim"],
    ],
    months: [
      ["janvier", "janv", "jan"],
      ["février", "févr", "fév"],
      ["mars"],
      ["avril", "avr"],
      ["mai"],
      ["juin"],
      ["juillet", "juil"],
      ["août"],
      ["septembre", "sept"],
      ["octobre", "oct"],
      ["novembre", "nov"],
      ["décembre", "déc"],
    ],
  },
  de: {
    days: [
      ["montag", "mo"],
      ["dienstag", "di"],
      ["mittwoch", "mi"],
      ["donnerstag", "do"],
      ["freitag", "fr"],
      ["samstag", "sa"],
      ["sonntag", "so"],
    ],
    months: [
      ["januar", "jänner", "jan"],
      ["februar", "feb"],
      ["märz", "maerz", "mär", "mrz", "mar"],
      ["april", "apr"],
      ["mai"],
      ["juni", "jun"],
      ["juli", "jul"],
      ["august", "aug"],
      ["september", "sept", "sep"],
      ["oktober", "okt"],
      ["november", "nov"],
      ["dezember", "dez"],
    ],
  },
  nl: {
    days: [
      ["maandag", "ma"],
      ["dinsdag", "di"],
      ["woensdag", "wo"],
      ["donderdag", "do"],
      ["vrijdag", "vr"],
      ["zaterdag", "za"],
      ["zondag", "zo"],
    ],
    months: [
      ["januari", "jan"],
      ["februari", "feb"],
      ["maart", "mrt"],
      ["april", "apr"],
      ["mei"],
      ["juni", "jun"],
      ["juli", "jul"],
      ["augustus", "aug"],
      ["september", "sep"],
      ["oktober", "okt"],
      ["november", "nov"],
      ["december", "dec"],
    ],
  },
};

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/** Words for groups of days, per language. They carry a plural or a longer form. */
const DAY_GROUPS: Record<string, [string, number[]][]> = {
  en: [
    ["everyday", EVERY_DAY],
    ["every day", EVERY_DAY],
    ["all days", EVERY_DAY],
    ["daily", EVERY_DAY],
    ["weekdays", [0, 1, 2, 3, 4]],
    ["weekends", [5, 6]],
    ["weekend", [5, 6]],
    ["m-f", [0, 1, 2, 3, 4]],
  ],
  fr: [
    ["tous les jours", EVERY_DAY],
    ["7j/7", EVERY_DAY],
    ["quotidien", EVERY_DAY],
  ],
  de: [
    ["täglich", EVERY_DAY],
    ["taeglich", EVERY_DAY],
    ["wochentags", [0, 1, 2, 3, 4]],
    ["tgl", EVERY_DAY],
    ["wochenende", [5, 6]],
    ["we", [5, 6]],
  ],
  nl: [
    ["dagelijks", EVERY_DAY],
    ["elke dag", EVERY_DAY],
  ],
};

for (const [code, def] of Object.entries(MORE_LANGS)) {
  LANGS[code] = { days: def.days, months: def.months };
  DAY_GROUPS[code] = def.groups;
}

const HOLIDAY =
  /(?:feiertage?|feiertags|ft|fenstertag|public holidays?|bank holidays?|holidays?|jours? fériés?|feestdagen)/;
const CLOSED = /(?:closed|geschlossen|gesperrt|fermé|ferme|gesloten)/;
const ALL_DAY =
  /(?:24\s*\/\s*24\s*h?|24\s*h\s*\/\s*24|24\s*\/\s*7|7\s*j\s*\/\s*7|24\s*(?:h|hours?|stunden|uur)(?![\p{L}\d])|rund um die uhr|durchgehend|ganztägig|ganztaegig|all day|round the clock|day and night|tag und nacht)/u;
const SEASON_NAME = /(?:frühling|herbst|sommer|winter|spring|fall|summer|autumn)/;
/** Words that change nothing about the hours. */
const FILLER =
  /(?:uhr|open|opens|opening|hours|from|and|on|at|et|und|en|de|du|des|le|les|ouvert|geöffnet|von|um|ganzjährig|ganzjaehrig|all year|year round|öffnungszeiten|horaires|openingstijden)/;

const word = (alt: string, flags = "uy") =>
  new RegExp(`(?<![\\p{L}\\d])(?:${alt})(?![\\p{L}\\d])`, flags);

function altOf(words: string[][]): string {
  return words
    .flat()
    .sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
}

const TIME = String.raw`(?:(\d{1,2})(?:[:.h]\s?(\d{2}))?\s?(a\.?m\.?|p\.?m\.?)?(?:\s?(?:uhr|h|u)(?![\p{L}\d]))?|(noon|midnight|mitternacht|midi|minuit))`;
const SEP = String.raw`\s*(?:-|to|until|till|bis|à|au|tot|t/m)\s*`;
const RANGE = new RegExp(`${TIME}${SEP}${TIME}`, "uy");
/**
 * Words that say light to dark, as a whole: "dawn to dusk", "sunrise - sunset", "daylight hours".
 * Only the whole phrase is read. "7am - dusk" is half a time and stays unread.
 */
const DAYLIGHT = String.raw`(?:(?:dawn|sunrise)\s*(?:-|to|until|till)\s*(?:dusk|sunset)|daylight(?:\s+hours)?)(?![\p{L}\d])`;
const daylight = (lang: string): string => {
  const more = MORE_LANGS[lang]?.daylight;
  return `(?<![\\p{L}\\d])(?:${DAYLIGHT}${more ? `|(?:${more})(?![\\p{L}\\d])` : ""})`;
};
const rangeFor = (lang: string): RegExp => {
  const sep = MORE_LANGS[lang]?.sep;
  return sep
    ? new RegExp(`${TIME}${SEP.replace("(?:-", `(?:-|${sep}`)}${TIME}`, "uy")
    : RANGE;
};
const extra = (
  lang: string,
  base: RegExp,
  key: "closed" | "holiday" | "all" | "filler",
) => {
  const more = MORE_LANGS[lang]?.[key];
  return more ? `${base.source}|(?:${more})` : base.source;
};
const LONE_TIME = new RegExp(TIME, "uy");

type Token =
  | { t: "range"; a: number; b: number }
  | { t: "all" }
  | { t: "days"; days: number[]; every: boolean }
  | { t: "ph" }
  | { t: "closed" }
  | { t: "months"; months: number[] }
  | { t: "winterclose" }
  | { t: "later" }
  | { t: "season" }
  | { t: "bad"; why: string };

function clock(
  h: string | undefined,
  m: string | undefined,
  ap: string | undefined,
  w: string | undefined,
) {
  if (w) return w === "noon" || w === "midi" ? 720 : 0;
  let hour = Number(h);
  const min = m === undefined ? 0 : Number(m);
  if (ap) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (ap.startsWith("p") ? 12 : 0);
  }
  if (min > 59 || hour > 24 || (hour === 24 && min > 0)) return null;
  return hour * 60 + min;
}

function tokenize(text: string, lang: HoursLang): Token[] {
  const tab = LANGS[lang];
  const dayWord = word(
    altOf(tab.days) + "|" + altOf(tab.days.map((d) => d.map((x) => x + "s"))),
  );
  const groupWords = DAY_GROUPS[lang];
  const groupRe = word(
    groupWords
      .map(([w]) => w)
      .sort((a, b) => b.length - a.length)
      .map((w) => w.replace(/[/.]/g, "\\$&"))
      .join("|"),
  );
  const monthWord = new RegExp(
    `(?<![\\p{L}\\d])(?:${altOf(tab.months)})\\.?(?![\\p{L}\\d])`,
    "uy",
  );
  const dayOf = (w: string): number => {
    const bare = w.replace(/\.$/, "");
    for (let i = 0; i < 7; i++) {
      for (const x of tab.days[i]!) if (bare === x || bare === x + "s") return i;
    }
    return -1;
  };
  const monthOf = (w: string): number => {
    const bare = w.replace(/\.$/, "");
    return tab.months.findIndex((m) => m.includes(bare));
  };
  const range = rangeFor(lang);
  const reDaylight = new RegExp(daylight(lang), "uy");
  const tokens: Token[] = [];
  const reAll = word(extra(lang, ALL_DAY, "all"));
  const reHoliday = word(extra(lang, HOLIDAY, "holiday"));
  const reClosed = word(extra(lang, CLOSED, "closed"));
  const reWinter = word("wintersperre");
  const reLater = word("open later seasonally");
  const reSeason = word(SEASON_NAME.source);
  const reFiller = word(extra(lang, FILLER, "filler"));
  const reWord = /[\p{L}][\p{L}\p{M}'`]*\.?/uy;
  const rePunct = /[\s,;:|/+&()\[\]\-–.•]+/uy;
  const reNum = /\d+(?:[:.]\d+)*/uy;
  const rangeOfDays = (a: number, b: number): number[] => {
    const out = [a];
    for (let d = a; d !== b;) {
      d = (d + 1) % 7;
      out.push(d);
    }
    return out;
  };
  let i = 0;
  const try_ = (re: RegExp): RegExpExecArray | null => {
    re.lastIndex = i;
    return re.exec(text);
  };
  while (i < text.length) {
    let m: RegExpExecArray | null;
    if ((m = try_(rePunct))) {
      i += m[0].length;
      continue;
    }
    if ((m = try_(reDaylight))) {
      tokens.push({ t: "range", a: SUNRISE, b: SUNSET });
      i += m[0].length;
      continue;
    }
    if ((m = try_(range))) {
      let a = clock(m[1], m[2], m[3], m[4]);
      let b = clock(m[5], m[6], m[7], m[8]);
      // "4:00-10:00pm": a start without am or pm takes the end's, unless that lands after it.
      if (a !== null && b !== null && !m[3] && !m[4] && m[7]) {
        const same = clock(m[1], m[2], m[7], undefined);
        a = same !== null && same < b ? same : clock(m[1], m[2], "am", undefined);
      }
      const bare = !/[:.hu]|am|pm|noon|midnight|mitternacht|midi|minuit/.test(m[0]);
      if (a === null || b === null) tokens.push({ t: "bad", why: `time ${m[0]}` });
      else if (b < a && (bare || b > 600))
        tokens.push({ t: "bad", why: `night ${m[0]}` });
      else {
        if (b <= a) b += 1440;
        tokens.push({ t: "range", a, b });
      }
      i += m[0].length;
      continue;
    }
    if ((m = try_(reAll))) {
      tokens.push({ t: "all" });
      i += m[0].length;
      continue;
    }
    if ((m = try_(reLater))) {
      tokens.push({ t: "later" });
      i += m[0].length;
      continue;
    }
    if ((m = try_(reWinter))) {
      tokens.push({ t: "winterclose" });
      i += m[0].length;
      continue;
    }
    if ((m = try_(reHoliday))) {
      tokens.push({ t: "ph" });
      i += m[0].length;
      continue;
    }
    if ((m = try_(reClosed))) {
      tokens.push({ t: "closed" });
      i += m[0].length;
      continue;
    }
    if ((m = try_(groupRe))) {
      const g = groupWords.find(([w]) => w === m![0])!;
      tokens.push({ t: "days", days: g[1], every: g[1].length === 7 });
      i += m[0].length;
      continue;
    }
    if ((m = try_(dayWord))) {
      const a = dayOf(m[0]);
      i += m[0].length;
      const tail = new RegExp(`${SEP}(${dayWord.source})`, "uy");
      tail.lastIndex = i;
      const r = tail.exec(text);
      if (r) {
        tokens.push({ t: "days", days: rangeOfDays(a, dayOf(r[1]!)), every: false });
        i += r[0].length;
      } else tokens.push({ t: "days", days: [a], every: false });
      continue;
    }
    if ((m = try_(monthWord))) {
      const a = monthOf(m[0]);
      i += m[0].length;
      const tail = new RegExp(
        `\\s*(?:-|to|bis|à|au|through)\\s*(${monthWord.source})`,
        "uy",
      );
      tail.lastIndex = i;
      const r = tail.exec(text);
      const months: number[] = [a];
      if (r) {
        const b = monthOf(r[1]!);
        for (let k = a; k !== b;) {
          k = (k + 1) % 12;
          months.push(k);
        }
        i += r[0].length;
      }
      tokens.push({ t: "months", months });
      continue;
    }
    if ((m = try_(reSeason))) {
      tokens.push({ t: "season" });
      i += m[0].length;
      continue;
    }
    if ((m = try_(reFiller))) {
      i += m[0].length;
      continue;
    }
    if ((m = try_(reWord))) {
      tokens.push({ t: "bad", why: m[0] });
      i += m[0].length;
      continue;
    }
    if ((m = try_(LONE_TIME)) || (m = try_(reNum))) {
      tokens.push({ t: "bad", why: `lone time ${m[0]}` });
      i += m[0].length;
      continue;
    }
    tokens.push({ t: "bad", why: text[i]! });
    i++;
  }
  return tokens;
}

interface Group {
  months: number[] | null;
  days: number[];
  every: boolean;
  ph: boolean;
  times: Interval[];
  closed: boolean;
  later: boolean;
}

const emptyGroup = (months: number[] | null): Group => ({
  months,
  days: [],
  every: false,
  ph: false,
  times: [],
  closed: false,
  later: false,
});

/** Groups of days, months and times, or the reason the words cannot be read. */
function group(tokens: Token[]): Group[] | string {
  const groups: Group[] = [];
  let months: number[] | null = null;
  let underMonths = false;
  let g = emptyGroup(null);
  let used = false;
  let pendingSeason = false;
  let closureNext = false;
  const flush = () => {
    if (used) groups.push(g);
    g = emptyGroup(months);
    used = false;
  };
  const contentAfter = (k: number) =>
    tokens
      .slice(k + 1)
      .some(
        (x) => x.t === "range" || x.t === "all" || x.t === "days" || x.t === "closed",
      );
  const timesAfter = (k: number) =>
    tokens.slice(k + 1).some((x) => x.t === "range" || x.t === "all");
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k]!;
    if (t.t === "bad") return t.why;
    if (t.t === "season") {
      pendingSeason = true;
    } else if (t.t === "months") {
      pendingSeason = false;
      if (closureNext) {
        flush();
        groups.push({ ...emptyGroup(t.months), closed: true });
        closureNext = false;
      } else if (g.times.length > 0 && !contentAfter(k)) {
        // "ganztägig, Mai bis Oktober": the months belong to the hours before them.
        g.months = t.months;
      } else {
        if (underMonths) {
          flush();
          months = null;
          underMonths = false;
        }
        months = [...new Set([...(months ?? []), ...t.months])];
        g.months = months;
      }
    } else if (t.t === "winterclose") {
      closureNext = true;
    } else {
      underMonths = true;
      if (pendingSeason && (t.t === "range" || t.t === "all"))
        return "season without months";
      if (t.t === "days" && g.times.length > 0 && g.days.length === 0 && !timesAfter(k)) {
        // "6:00am-8:00pm Daily": the days belong to the hours before them.
        g.days = t.days;
        g.every = t.every;
      } else if (t.t === "days" || t.t === "ph") {
        if (g.times.length > 0 || g.closed) flush();
        else if (g.every && t.t === "days") return "daily and then days";
        if (t.t === "ph") g.ph = true;
        else {
          g.days = [...new Set([...g.days, ...t.days])];
          g.every ||= t.every;
        }
        used = true;
      } else if (t.t === "range") {
        g.times.push([t.a, t.b]);
        used = true;
      } else if (t.t === "all") {
        g.times.push([0, 1440]);
        used = true;
      } else if (t.t === "closed") {
        g.closed = true;
        used = true;
      } else if (t.t === "later") {
        g.later = true;
      }
    }
  }
  flush();
  return groups;
}

const NO_WEEK = (): Week => [[], [], [], [], [], [], []];

function merge(list: Interval[]): Interval[] {
  const sun = list.filter(([a, b]) => a < 0 || b < 0);
  const sorted = list.filter(([a, b]) => a >= 0 && b >= 0).sort((p, q) => p[0] - q[0]);
  const out: Interval[] = [];
  for (const [a, b] of sorted) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  for (const iv of sun)
    if (!out.some((o) => o[0] === iv[0] && o[1] === iv[1])) out.push(iv);
  return out;
}

/** "6am - 1am, 7am - 10pm" could be two places or two seasons: two windows that cross say nothing sure. */
function overlap(list: Interval[]): boolean {
  const sun = new Set(list.filter(([a, b]) => a < 0 || b < 0).map((iv) => `${iv}`));
  const fixed = list.filter(([a, b]) => a >= 0 && b >= 0);
  // Daylight next to clock times, or two different sun spans, cannot be put together.
  if (sun.size > 1 || (sun.size === 1 && fixed.length > 0)) return true;
  let reach = 0;
  for (const [from, to] of [...fixed].sort((p, q) => p[0] - q[0])) {
    if (from < reach) return true;
    reach = Math.max(reach, to);
  }
  return false;
}

/**
 * Hours given for some months and not a word about the others: the others are hours not
 * known, which is a season with no hours whose outside is unsure, never a shut toilet.
 * Words that name months for every group and leave some months out are the only case;
 * a group with no month at all speaks for the whole year.
 */
function restOfYear(groups: Group[]): Season[] {
  if (groups.some((g) => g.months === null)) return [];
  const said = new Set(groups.flatMap((g) => g.months ?? []));
  const out: Season[] = [];
  for (let m = 0; m < 12; m++) {
    if (said.has(m)) continue;
    let last = m;
    while (last + 1 < 12 && !said.has(last + 1)) last++;
    out.push({
      from: `${mm(m)}-01`,
      to: `${mm(last)}-${LAST_DAY[last]}`,
      week: NO_WEEK(),
      outside: "unsure",
    });
    m = last;
  }
  return out;
}

const LAST_DAY = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const mm = (m: number) => String(m + 1).padStart(2, "0");

export function readHours(raw: string | null | undefined, lang: HoursLang): Hours {
  const none: Hours = { raw: null, read: "none", seasons: [], holidays: null };
  if (raw === null || raw === undefined || raw.trim() === "") return none;
  const unread: Hours = { raw, read: "unread", seasons: [], holidays: null };
  const text = raw
    .toLowerCase()
    .replace(/[\u00a0\r\t]/g, " ")
    .replace(/[–—−‑]/g, "-");
  const groups = group(tokenize(text, lang));
  if (typeof groups === "string" || groups.length === 0) return unread;

  // One cell per month and weekday. A second rule for the same cell must agree.
  const cell: (Interval[] | null)[][] = Array.from({ length: 12 }, () =>
    Array(7).fill(null),
  );
  const ex: (Interval[] | null)[][] = Array.from({ length: 12 }, () =>
    Array(7).fill(null),
  );
  const saidSame = new Set<number>();
  const saidShut = new Set<number>();
  let later = false;
  for (const g of groups) {
    const months = g.months ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const days = g.days.length > 0 ? g.days : g.ph ? [] : EVERY_DAY;
    if (!g.closed && g.times.length === 0 && days.length > 0) return unread;
    if (g.closed && g.times.length > 0) return unread;
    if (overlap(g.times)) return unread;
    const times = merge(g.times);
    later ||= g.later;
    if (g.ph) {
      const said = g.closed ? saidShut : g.every || days.length === 7 ? saidSame : null;
      for (const m of months) said?.add(m);
    }
    if (g.times.length === 0 && !g.closed) continue;
    for (const m of months) {
      for (const d of days) {
        const target = g.closed ? ex : cell;
        const had = target[m]![d];
        if (had && JSON.stringify(had) !== JSON.stringify(times)) return unread;
        target[m]![d] = times;
      }
    }
  }
  const week = (m: number): Week => {
    const w = NO_WEEK();
    for (let d = 0; d < 7; d++) w[d] = ex[m]![d] ? [] : (cell[m]![d] ?? []);
    return w;
  };
  const sig = (m: number) => JSON.stringify(week(m));
  const live = (m: number) => week(m).some((d) => d.length > 0);
  const liveMonths = Array.from({ length: 12 }, (_, m) => m).filter(live);
  const outside: Season["outside"] = later ? "unsure" : "shut";
  // One value for the whole year: only when every month with hours is covered by what the words say.
  const covered = (said: Set<number>) =>
    liveMonths.length > 0 && liveMonths.every((m) => said.has(m));
  const holidays: Hours["holidays"] = covered(saidShut)
    ? "shut"
    : covered(saidSame)
      ? "same"
      : null;

  const seasons: Season[] = [];
  const done = (): Hours => {
    seasons.push(...restOfYear(groups));
    return { raw, read: "read", seasons, holidays };
  };
  if (liveMonths.length === 0) return done();
  if (liveMonths.length === 12 && new Set(liveMonths.map(sig)).size === 1) {
    seasons.push({ week: week(0), outside });
    return done();
  }
  const start = liveMonths.find(
    (m) => !live((m + 11) % 12) || sig((m + 11) % 12) !== sig(m),
  );
  if (start === undefined) {
    seasons.push({ week: week(0), outside });
    return done();
  }
  for (let n = 0; n < 12;) {
    const m = (start + n) % 12;
    if (!live(m)) {
      n++;
      continue;
    }
    let len = 1;
    while (
      n + len < 12 &&
      live((start + n + len) % 12) &&
      sig((start + n + len) % 12) === sig(m)
    )
      len++;
    const last = (start + n + len - 1) % 12;
    seasons.push({
      from: `${mm(m)}-01`,
      to: `${mm(last)}-${LAST_DAY[last]}`,
      week: week(m),
      outside,
    });
    n += len;
  }
  return done();
}
