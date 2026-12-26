import { easter, fixed, nthWeekday, weekday } from "./dates.ts";

/** Public holidays by rule, year by year. The rules are checked against official calendars in tests. */
type Rule = (year: number) => [day: number, name: string][];

const MON = 0;
const THU = 3;

const easterBased = (year: number, offset: number): number => easter(year) + offset;

/**
 * A fixed-date holiday is off on the day itself and, when that is a weekend, on the weekday
 * the government gives instead (Saturday to Friday, Sunday to Monday). Both days count:
 * the weekend day is still the holiday for anyone who keeps the hours.
 */
function fixedUs(y: number, month: number, dayOfMonth: number, name: string) {
  const day = fixed(y, month, dayOfMonth);
  const wd = weekday(day);
  const observed = wd === 5 ? day - 1 : wd === 6 ? day + 1 : day;
  return observed === day
    ? [[day, name] as [number, string]]
    : [[day, name] as [number, string], [observed, name] as [number, string]];
}

const newYorkCity: Rule = (y) => [
  ...fixedUs(y, 1, 1, "New Year's Day"),
  // When 1 January is a Saturday the Friday before, in the previous year, is the day off.
  ...(weekday(fixed(y + 1, 1, 1)) === 5
    ? [[fixed(y, 12, 31), "New Year's Day"] as [number, string]]
    : []),
  [nthWeekday(y, 1, MON, 3), "Martin Luther King Jr. Day"],
  [nthWeekday(y, 2, MON, 3), "Washington's Birthday"],
  [nthWeekday(y, 5, MON, -1), "Memorial Day"],
  ...fixedUs(y, 6, 19, "Juneteenth"),
  ...fixedUs(y, 7, 4, "Independence Day"),
  [nthWeekday(y, 9, MON, 1), "Labor Day"],
  [nthWeekday(y, 10, MON, 2), "Columbus Day"],
  ...fixedUs(y, 11, 11, "Veterans Day"),
  [nthWeekday(y, 11, THU, 4), "Thanksgiving Day"],
  ...fixedUs(y, 12, 25, "Christmas Day"),
  // First Tuesday after the first Monday: a city holiday.
  [nthWeekday(y, 11, MON, 1) + 1, "Election Day"],
];

/** England and Wales. A bank holiday that falls on a weekend moves to the next weekday. */
const london: Rule = (y) => {
  const taken = new Set<number>();
  const substitute = (day: number): number => {
    let d = day;
    while (weekday(d) >= 5 || taken.has(d)) d++;
    taken.add(d);
    return d;
  };
  const jan1 = fixed(y, 1, 1);
  const out: [number, string][] = [
    [substitute(jan1), "New Year's Day"],
    [easterBased(y, -2), "Good Friday"],
    [easterBased(y, 1), "Easter Monday"],
    [nthWeekday(y, 5, MON, 1), "Early May bank holiday"],
    [nthWeekday(y, 5, MON, -1), "Spring bank holiday"],
    [nthWeekday(y, 8, MON, -1), "Summer bank holiday"],
  ];
  out.push([substitute(fixed(y, 12, 25)), "Christmas Day"]);
  out.push([substitute(fixed(y, 12, 26)), "Boxing Day"]);
  return out;
};

const france: Rule = (y) => [
  [fixed(y, 1, 1), "New Year's Day"],
  [easterBased(y, 1), "Easter Monday"],
  [fixed(y, 5, 1), "Labour Day"],
  [fixed(y, 5, 8), "Victory in Europe Day"],
  [easterBased(y, 39), "Ascension Day"],
  [easterBased(y, 50), "Whit Monday"],
  [fixed(y, 7, 14), "Bastille Day"],
  [fixed(y, 8, 15), "Assumption"],
  [fixed(y, 11, 1), "All Saints' Day"],
  [fixed(y, 11, 11), "Armistice Day"],
  [fixed(y, 12, 25), "Christmas Day"],
];

const germanyCommon = (y: number): [number, string][] => [
  [fixed(y, 1, 1), "New Year's Day"],
  [easterBased(y, -2), "Good Friday"],
  [easterBased(y, 1), "Easter Monday"],
  [fixed(y, 5, 1), "Labour Day"],
  [easterBased(y, 39), "Ascension Day"],
  [easterBased(y, 50), "Whit Monday"],
  [fixed(y, 10, 3), "German Unity Day"],
  [fixed(y, 12, 25), "Christmas Day"],
  [fixed(y, 12, 26), "Second Christmas Day"],
];

const berlin: Rule = (y) => [
  ...germanyCommon(y),
  [fixed(y, 3, 8), "International Women's Day"],
];

/** Bavaria, with the Catholic holidays that apply in Munich. */
const munich: Rule = (y) => [
  ...germanyCommon(y),
  [fixed(y, 1, 6), "Epiphany"],
  [easterBased(y, 60), "Corpus Christi"],
  [fixed(y, 8, 15), "Assumption"],
  [fixed(y, 11, 1), "All Saints' Day"],
];

const vienna: Rule = (y) => [
  [fixed(y, 1, 1), "New Year's Day"],
  [fixed(y, 1, 6), "Epiphany"],
  [easterBased(y, 0), "Easter Sunday"],
  [easterBased(y, 1), "Easter Monday"],
  [fixed(y, 5, 1), "State Holiday"],
  [easterBased(y, 39), "Ascension Day"],
  [easterBased(y, 49), "Whit Sunday"],
  [easterBased(y, 50), "Whit Monday"],
  [easterBased(y, 60), "Corpus Christi"],
  [fixed(y, 8, 15), "Assumption"],
  [fixed(y, 10, 26), "National Day"],
  [fixed(y, 11, 1), "All Saints' Day"],
  [fixed(y, 12, 8), "Immaculate Conception"],
  [fixed(y, 12, 25), "Christmas Day"],
  [fixed(y, 12, 26), "St Stephen's Day"],
];

export interface CityRules {
  zone: string;
  holidays: Rule;
}

/** Everything that depends on which city a list belongs to. A new city is one line here. */
export const CITIES: Record<string, CityRules> = {
  "new-york": { zone: "America/New_York", holidays: newYorkCity },
  newyork: { zone: "America/New_York", holidays: newYorkCity },
  london: { zone: "Europe/London", holidays: london },
  paris: { zone: "Europe/Paris", holidays: france },
  lyon: { zone: "Europe/Paris", holidays: france },
  berlin: { zone: "Europe/Berlin", holidays: berlin },
  vienna: { zone: "Europe/Vienna", holidays: vienna },
  munich: { zone: "Europe/Berlin", holidays: munich },
  // Hong Kong's list says "24 hours" for every working entry, which a holiday never changes,
  // and its holidays follow the lunar calendar, which nothing here has checked.
  hongkong: { zone: "Asia/Hong_Kong", holidays: () => [] },
};

export function cityRules(city: string): CityRules {
  const rules = CITIES[city];
  if (!rules) throw new Error(`No holidays or time zone are known for "${city}"`);
  return rules;
}

const cache = new Map<string, Map<number, string>>();

/** The name of the public holiday on this day number, or null. */
export function holidayOn(city: string, day: number): string | null {
  const year = new Date(day * 86_400_000).getUTCFullYear();
  const key = `${city}/${year}`;
  let map = cache.get(key);
  if (!map) {
    map = new Map(cityRules(city).holidays(year));
    cache.set(key, map);
  }
  return map.get(day) ?? null;
}
