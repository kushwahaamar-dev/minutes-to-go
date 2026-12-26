import type { Lang } from "../core/types.ts";

/** Figures, times, distances and plurals, said the way the language and the city say them. */
export interface Format {
  /** 1097 becomes "1,097". */
  number(n: number): string;
  /** A count in words under 20 where English reads better that way, otherwise figures. */
  count(n: number): string;
  /** Minutes after midnight: "23:00", or "11 pm" in American English. Past 1440 is the next day. */
  time(minute: number): string;
  /** Metres below a kilometre, kilometres above. */
  distance(metres: number): string;
  /** The form that goes with n. */
  plural(n: number, forms: { one: string; other: string }): string;
}

const SMALL = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];

/** Cities where English is American English. */
const AMERICAN = new Set(["newyork"]);

const LOCALE: Record<Lang, string> = { en: "en", fr: "fr", de: "de", es: "es" };

export function formatFor(lang: Lang, city: string): Format {
  const locale = lang === "en" && AMERICAN.has(city) ? "en-US" : LOCALE[lang];
  const numbers = new Intl.NumberFormat(locale);
  const decimals = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const rules = new Intl.PluralRules(locale);
  const twelve = locale === "en-US";

  const number = (n: number) => numbers.format(n);
  return {
    number,
    count: (n) => (lang === "en" && n >= 0 && n < 20 ? SMALL[n]! : number(n)),
    time(minute) {
      const m = ((Math.round(minute) % 1440) + 1440) % 1440;
      const h = Math.floor(m / 60);
      const mm = m % 60;
      if (!twelve) return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      const hour = h % 12 === 0 ? 12 : h % 12;
      return `${hour}${mm ? `:${String(mm).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
    },
    distance: (metres) =>
      metres < 1000
        ? `${number(Math.round(metres))} m`
        : `${decimals.format(metres / 1000)} km`,
    plural: (n, forms) => (rules.select(n) === "one" ? forms.one : forms.other),
  };
}

/** "fifteen" becomes "Fifteen". */
export const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
