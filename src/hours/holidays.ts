import { easter, fixed, nthWeekday, weekday } from "./dates.ts";

/** Public holidays by rule, year by year. The rules are checked against official calendars in tests. */
type Rule = (year: number) => [day: number, name: string][];

const MON = 0;
const THU = 3;
const FRI = 4;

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

/** North Rhine-Westphalia (Cologne): Feiertagsgesetz NW, section 2. */
const cologne: Rule = (y) => [
  ...germanyCommon(y),
  [easterBased(y, 60), "Corpus Christi"],
  [fixed(y, 11, 1), "All Saints' Day"],
];

/** Alsace-Moselle: the French holidays, and Good Friday and 26 December. */
const alsaceMoselle: Rule = (y) => [
  ...france(y),
  [easterBased(y, -2), "Good Friday"],
  [fixed(y, 12, 26), "Second Christmas Day"],
];

const italy: Rule = (y) => [
  [fixed(y, 1, 1), "Capodanno"],
  [fixed(y, 1, 6), "Epifania"],
  [easterBased(y, 0), "Pasqua"],
  [easterBased(y, 1), "Lunedì dell'Angelo"],
  [fixed(y, 4, 25), "Anniversario della Liberazione"],
  [fixed(y, 5, 1), "Festa del Lavoro"],
  [fixed(y, 6, 2), "Festa della Repubblica"],
  [fixed(y, 8, 15), "Assunzione"],
  [fixed(y, 10, 4), "San Francesco d'Assisi e San Petronio"],
  [fixed(y, 11, 1), "Ognissanti"],
  [fixed(y, 12, 8), "Immacolata Concezione"],
  [fixed(y, 12, 25), "Natale"],
  [fixed(y, 12, 26), "Santo Stefano"],
];

/** King's Day is 27 April, or 26 April when the 27th is a Sunday. */
const kingsDay = (y: number): number => {
  const day = fixed(y, 4, 27);
  return weekday(day) === 6 ? day - 1 : day;
};

const netherlands: Rule = (y) => [
  [fixed(y, 1, 1), "Nieuwjaarsdag"],
  [easterBased(y, -2), "Goede Vrijdag"],
  [easterBased(y, 0), "Eerste Paasdag"],
  [easterBased(y, 1), "Tweede Paasdag"],
  [kingsDay(y), "Koningsdag"],
  [fixed(y, 5, 5), "Bevrijdingsdag"],
  [easterBased(y, 39), "Hemelvaartsdag"],
  [easterBased(y, 49), "Eerste Pinksterdag"],
  [easterBased(y, 50), "Tweede Pinksterdag"],
  [fixed(y, 12, 25), "Eerste Kerstdag"],
  [fixed(y, 12, 26), "Tweede Kerstdag"],
];

/** City and County of San Francisco holidays. Columbus Day is Indigenous Peoples Day and Italian American Heritage Day. */
const sanFrancisco: Rule = (y) => [
  ...fixedUs(y, 1, 1, "New Year's Day"),
  ...(weekday(fixed(y + 1, 1, 1)) === 5
    ? [[fixed(y, 12, 31), "New Year's Day"] as [number, string]]
    : []),
  [nthWeekday(y, 1, MON, 3), "Martin Luther King Jr. Day"],
  [nthWeekday(y, 2, MON, 3), "Presidents' Day"],
  [nthWeekday(y, 5, MON, -1), "Memorial Day"],
  ...fixedUs(y, 6, 19, "Juneteenth"),
  ...fixedUs(y, 7, 4, "Independence Day"),
  [nthWeekday(y, 9, MON, 1), "Labor Day"],
  [nthWeekday(y, 10, MON, 2), "Indigenous Peoples Day and Italian American Heritage Day"],
  ...fixedUs(y, 11, 11, "Veterans Day"),
  [nthWeekday(y, 11, THU, 4), "Thanksgiving Day"],
  [nthWeekday(y, 11, THU, 4) + 1, "Day after Thanksgiving"],
  ...fixedUs(y, 12, 25, "Christmas"),
];

/** Holidays Act 2003: a weekend day is the holiday and so is the weekday that takes its place. */
function nzFixed(
  y: number,
  month: number,
  d: number,
  name: string,
  mondayise: boolean,
): [number, string][] {
  const day = fixed(y, month, d);
  const wd = weekday(day);
  if (wd < 5) return [[day, name]];
  // Waitangi and Anzac go to the Monday; the others to the Monday (from Saturday) or the Tuesday (from Sunday).
  const to = mondayise ? day + (wd === 5 ? 2 : 1) : day + 2;
  return [
    [day, name],
    [to, name],
  ];
}
const MATARIKI: Record<number, [number, number]> = {
  2026: [7, 10],
  2027: [6, 25],
  2028: [7, 14],
  2029: [7, 6],
  2030: [6, 21],
};
const wellington: Rule = (y) => {
  // Wellington Anniversary Day: the Monday nearest 22 January.
  const jan22 = fixed(y, 1, 22);
  const back = jan22 - ((weekday(jan22) - MON + 7) % 7);
  const anniversary = jan22 - back <= 3 ? back : back + 7;
  const m = MATARIKI[y];
  return [
    ...nzFixed(y, 1, 1, "New Year's Day", false),
    ...nzFixed(y, 1, 2, "Day after New Year's Day", false),
    [anniversary, "Wellington Anniversary Day"],
    ...nzFixed(y, 2, 6, "Waitangi Day", true),
    [easterBased(y, -2), "Good Friday"],
    [easterBased(y, 1), "Easter Monday"],
    ...nzFixed(y, 4, 25, "Anzac Day", true),
    [nthWeekday(y, 6, MON, 1), "King's Birthday"],
    ...(m ? [[fixed(y, m[0], m[1]), "Matariki"] as [number, string]] : []),
    [nthWeekday(y, 10, MON, 4), "Labour Day"],
    ...nzFixed(y, 12, 25, "Christmas Day", false),
    ...nzFixed(y, 12, 26, "Boxing Day", false),
  ];
};

const alberta: Rule = (y) => {
  const jul1 = fixed(y, 7, 1);
  const may25 = fixed(y, 5, 25);
  return [
    [fixed(y, 1, 1), "New Year's Day"],
    [nthWeekday(y, 2, MON, 3), "Alberta Family Day"],
    [easterBased(y, -2), "Good Friday"],
    // Victoria Day: the Monday before 25 May.
    [may25 - ((weekday(may25) - MON + 7) % 7 || 7), "Victoria Day"],
    [weekday(jul1) === 6 ? jul1 + 1 : jul1, "Canada Day"],
    [nthWeekday(y, 9, MON, 1), "Labour Day"],
    [nthWeekday(y, 10, MON, 2), "Thanksgiving Day"],
    [fixed(y, 11, 11), "Remembrance Day"],
    [fixed(y, 12, 25), "Christmas Day"],
  ];
};

/** Holidays Act 1983 (Qld): New Year's, Christmas and Boxing Day that fall on a weekend add a weekday. */
function extraWeekday(
  y: number,
  month: number,
  d: number,
  name: string,
  skipMonday = false,
): [number, string][] {
  const day = fixed(y, month, d);
  const wd = weekday(day);
  if (wd < 5) return [[day, name]];
  const monday = day + (wd === 5 ? 2 : 1);
  return [
    [day, name],
    [skipMonday ? monday + 1 : monday, name],
  ];
}
const queensland: Rule = (y) => {
  const aus = fixed(y, 1, 26);
  const ausWd = weekday(aus);
  const anzac = fixed(y, 4, 25);
  // The RNA Show starts on the first Friday of August, or the second when the first is before 5 August.
  const firstFri = nthWeekday(y, 8, FRI, 1);
  const showStart = firstFri < fixed(y, 8, 5) ? firstFri + 7 : firstFri;
  const xmas = weekday(fixed(y, 12, 25));
  const ny = extraWeekday(y, 1, 1, "New Year's Day");
  return [
    ...ny,
    [ausWd >= 5 ? aus + (ausWd === 5 ? 2 : 1) : aus, "Australia Day"],
    [easterBased(y, -2), "Good Friday"],
    [easterBased(y, -1), "Day after Good Friday"],
    [easterBased(y, 0), "Easter Sunday"],
    [easterBased(y, 1), "Easter Monday"],
    // A Sunday Anzac Day moves to the Monday; a Saturday one does not move.
    [weekday(anzac) === 6 ? anzac + 1 : anzac, "Anzac Day"],
    [nthWeekday(y, 5, MON, 1), "Labour Day"],
    [showStart + 5, "Royal Queensland Show Day (Brisbane)"],
    [nthWeekday(y, 10, MON, 1), "King's Birthday"],
    ...extraWeekday(y, 12, 25, "Christmas Day", xmas === 6),
    // Boxing Day on a Saturday adds the Monday after, on a Sunday the Tuesday (Monday is Christmas's) -- except when Christmas is a Sunday, where Boxing Day is the Monday itself.
    ...(xmas === 6
      ? [[fixed(y, 12, 26), "Boxing Day"] as [number, string]]
      : extraWeekday(y, 12, 26, "Boxing Day", xmas === 5)),
  ];
};

/** Mecklenburg-Vorpommern (Rostock): Feiertagsgesetz M-V, section 2. */
const mecklenburgVorpommern: Rule = (y) => [
  ...germanyCommon(y),
  [fixed(y, 3, 8), "International Women's Day"],
  [fixed(y, 10, 31), "Reformation Day"],
];

/** Baden-Württemberg (Freiburg): Feiertagsgesetz Baden-Württemberg, section 1. */
const badenWuerttemberg: Rule = (y) => [
  ...germanyCommon(y),
  [fixed(y, 1, 6), "Epiphany"],
  [easterBased(y, 60), "Corpus Christi"],
  [fixed(y, 11, 1), "All Saints' Day"],
];

export interface CityRules {
  zone: string;
  holidays: Rule;
  /** Latitude and longitude of the centre, for sunrise and sunset. Only cities whose list needs them. */
  at?: [lat: number, lon: number];
}

/** Everything that depends on which city a list belongs to. A new city is one line here. */
export const CITIES: Record<string, CityRules> = {
  "new-york": { zone: "America/New_York", holidays: newYorkCity },
  newyork: { zone: "America/New_York", holidays: newYorkCity },
  paris: { zone: "Europe/Paris", holidays: france },
  lyon: { zone: "Europe/Paris", holidays: france },
  berlin: { zone: "Europe/Berlin", holidays: berlin },
  vienna: { zone: "Europe/Vienna", holidays: vienna },
  munich: { zone: "Europe/Berlin", holidays: munich },
  cologne: { zone: "Europe/Berlin", holidays: cologne, at: [50.94, 6.96] },
  strasbourg: { zone: "Europe/Paris", holidays: alsaceMoselle, at: [48.58, 7.75] },
  bologna: { zone: "Europe/Rome", holidays: italy, at: [44.49, 11.34] },
  amsterdam: { zone: "Europe/Amsterdam", holidays: netherlands, at: [52.37, 4.9] },
  sanfrancisco: {
    zone: "America/Los_Angeles",
    holidays: sanFrancisco,
    at: [37.77, -122.42],
  },
  wellington: { zone: "Pacific/Auckland", holidays: wellington, at: [-41.29, 174.78] },
  edmonton: { zone: "America/Edmonton", holidays: alberta, at: [53.55, -113.49] },
  brisbane: { zone: "Australia/Brisbane", holidays: queensland, at: [-27.47, 153.03] },
  rostock: { zone: "Europe/Berlin", holidays: mecklenburgVorpommern, at: [54.09, 12.14] },
  freiburg: { zone: "Europe/Berlin", holidays: badenWuerttemberg, at: [48.0, 7.85] },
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
