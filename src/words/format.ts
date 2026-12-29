import { SUNRISE, SUNSET, type Lang } from "../core/types.ts";
import { units as en } from "./en/units.ts";
import { de } from "./de/units.ts";
import { es } from "./es/units.ts";
import { fr } from "./fr/units.ts";
import { it } from "./it/units.ts";

/** Figures, times, distances and plurals, said the way the language, the city and the reader say them. */
export interface Format {
  /** The language tag the figures are written in, for sorting names. */
  locale: string;
  /** Which units distances are in. */
  units: "metric" | "imperial";
  /** 1097 becomes "1,097". */
  number(n: number): string;
  /** A count. Always figures: "15", never "fifteen". */
  count(n: number): string;
  /** A share from 0 to 1. Anything lit below one percent is "less than 1%", never "0%". `atStart` is for the start of a sentence: "Less than 1%". */
  percent(share: number, atStart?: boolean): string;
  /** Minutes after midnight: "23:00", or "11 pm" where English is written that way. Past 1440 is the next day. SUNRISE and SUNSET are named. */
  time(minute: number): string;
  /** "720 m" and "0.7 km", or "700 ft" and "0.4 mi", rounded so that nothing looks more exact than it is, and never to nothing. */
  distance(metres: number): string;
  /** A length that was measured, as it is: "370 m" or "1,210 ft", rounded only to the nearest 10 of them. */
  measure(metres: number): string;
  /** "YYYY-MM-DD" as "26 December 2026". */
  date(iso: string): string;
  /** "Wed 23 Dec". */
  dayShort(iso: string): string;
  /** "Wednesday 23 December". */
  dayLong(iso: string): string;
  /** "Wednesday". */
  dayName(iso: string): string;
  /** "MM-DD" as "1 April". */
  monthDay(md: string): string;
  /** Monday is 0: "Mon". */
  weekday(day: number): string;
  /** The form that goes with n, among the forms the language has. */
  plural(n: number, forms: Forms): string;
}

/** Every form Intl.PluralRules can name; `other` is always needed. */
export type Forms = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

const UNITS = { en, fr, de, es, it } as const;

const AMERICAN = new Set(["newyork", "sanfrancisco"]);
const AUSTRALIAN = new Set(["brisbane"]);
const NEW_ZEALAND = new Set(["wellington"]);

/** English is written with a twelve-hour clock in these cities. */
const TWELVE_HOUR = new Set([...AMERICAN, ...AUSTRALIAN, ...NEW_ZEALAND]);

const FOOT = 3.28084;
const MILE = 1609.344;

function localeOf(lang: Lang, city: string): string {
  if (lang !== "en") return lang;
  if (AMERICAN.has(city)) return "en-US";
  if (AUSTRALIAN.has(city)) return "en-AU";
  if (NEW_ZEALAND.has(city)) return "en-NZ";
  return "en-GB";
}

/**
 * The format of a language in a city. `region` is the visitor's own country from the browser
 * ("US"): feet and miles when it is the United States, or when it is not known and the city is in
 * the United States; metres and kilometres otherwise.
 */
export function formatFor(lang: Lang, city: string, region?: string): Format {
  const locale = localeOf(lang, city);
  const words = UNITS[lang];
  const twelve = lang === "en" && TWELVE_HOUR.has(city);
  const imperial = region ? region.toUpperCase() === "US" : AMERICAN.has(city);
  // French, Spanish and Italian leave out the separator in four-figure numbers by default; the other languages and the tables write it, so these do too: "1 097", "1.097".
  const grouping =
    lang === "fr" || lang === "es" ? "always" : lang === "it" ? true : undefined;
  const numbers = new Intl.NumberFormat(locale, {
    useGrouping: grouping as unknown as boolean | undefined,
  });
  const tenths = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    useGrouping: grouping as unknown as boolean | undefined,
  });
  const percents = new Intl.NumberFormat(locale, { style: "percent" });
  const rules = new Intl.PluralRules(locale);
  const at = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  const dates = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  const long = dates({ day: "numeric", month: "long", year: "numeric" });
  const monthDay = dates({ day: "numeric", month: "long" });
  const short = dates({ weekday: "short", day: "numeric", month: "short" });
  const full = dates({ weekday: "long", day: "numeric", month: "long" });
  const days = dates({ weekday: "short" });
  const names = dates({ weekday: "long" });

  // Intl's French mark is a narrow no-break space, which is a hair wide in the small figures: use the ordinary no-break one.
  const number = (n: number) => numbers.format(n).replace(/\u202f/g, "\u00a0");
  const gap = lang === "fr" ? "\u00a0" : " ";
  const space = (n: number, unit: string) => `${number(n)}${gap}${unit}`;
  // en-GB writes "Wed 23 Dec" and "Wednesday 23 December" with no commas, and so does Spanish; Intl puts them in.
  const plainDay = (s: string) =>
    (lang === "en" && locale !== "en-US") || lang === "es" ? s.replace(",", "") : s;
  // French keeps the day, the month and the year together, and writes the first of the month "1er".
  const french = (s: string) =>
    lang === "fr"
      ? s
          .replace(/(\d) (?=\p{L})/gu, `$1\u00a0`)
          .replace(/ (\d{4})$/, "\u00a0$1")
          .replace(/\b1\u00a0/, "1er\u00a0")
      : s;

  // Italian writes the first of the month "1°".
  const italian = (s: string) =>
    lang === "it" ? s.replace(/\b1 (?=\p{L})/u, "1\u00b0 ") : s;

  return {
    locale,
    units: imperial ? "imperial" : "metric",
    number,
    count: number,
    percent(share, atStart = false) {
      if (share > 0 && share < 0.01) {
        const text = words.lessThan(percents.format(0.01));
        return atStart ? text.charAt(0).toLocaleUpperCase(locale) + text.slice(1) : text;
      }
      const whole = Math.round(share * 100);
      return percents.format((share < 1 ? Math.min(whole, 99) : whole) / 100);
    },
    time(minute) {
      if (minute === SUNRISE) return words.sunrise;
      if (minute === SUNSET) return words.sunset;
      const m = ((Math.round(minute) % 1440) + 1440) % 1440;
      const h = Math.floor(m / 60);
      const mm = m % 60;
      if (!twelve) return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      const hour = h % 12 === 0 ? 12 : h % 12;
      return `${hour}${mm ? `:${String(mm).padStart(2, "0")}` : ""} ${h < 12 ? en.am : en.pm}`;
    },
    distance(metres) {
      if (imperial) {
        const feet = metres * FOOT;
        return feet < 1000
          ? space(Math.max(1, Math.round(feet / 50)) * 50, words.foot)
          : `${tenths.format(metres / MILE)}${gap}${words.mile}`;
      }
      return metres < 300
        ? space(Math.max(1, Math.round(metres / 10)) * 10, words.metre)
        : `${tenths.format(metres / 1000)}${gap}${words.kilometre}`;
    },
    measure: (metres) =>
      imperial
        ? space(Math.round((metres * FOOT) / 10) * 10, words.foot)
        : space(Math.round(metres / 10) * 10, words.metre),
    date: (iso) => italian(french(long.format(at(iso)))),
    dayShort: (iso) => italian(french(plainDay(short.format(at(iso))))),
    dayLong: (iso) => italian(french(plainDay(full.format(at(iso))))),
    dayName: (iso) => names.format(at(iso)),
    monthDay: (md) => italian(french(monthDay.format(new Date(`2001-${md}T12:00:00Z`)))),
    // 1 January 2001 was a Monday.
    weekday: (day) => days.format(new Date(Date.UTC(2001, 0, 1 + day, 12))),
    plural: (n, forms) => forms[rules.select(n)] ?? forms.other,
  };
}
