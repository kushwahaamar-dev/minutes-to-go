import type { LangDef } from "../hours.ts";

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [0, 1, 2, 3, 4];

/**
 * Dutch as the Dutch and Flemish cities write it on their toilet lists (Amsterdam, Antwerp).
 * The shared "nl" entry is left alone: this one knows "uur", "werkdagen", "feestdagen" and the
 * longer day abbreviations ("zat", "zon", "vrij"). Phrases the reader cannot take apart
 * ("tot en met", "9u30", "24/24") are first turned into plainer ones by `plainDutch`.
 */
export const nld: LangDef = {
  days: [
    ["maandag", "ma"],
    ["dinsdag", "din", "di"],
    ["woensdag", "woe", "wo"],
    ["donderdag", "don", "do"],
    ["vrijdag", "vrij", "vr"],
    ["zaterdag", "zat", "za"],
    ["zondag", "zon", "zo"],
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
  groups: [
    ["dagelijks", EVERY_DAY],
    ["elke dag", EVERY_DAY],
    ["iedere dag", EVERY_DAY],
    ["alle dagen", EVERY_DAY],
    ["7 dagen per week", EVERY_DAY],
    ["alle werkdagen", WEEKDAYS],
    ["alle weekdagen", WEEKDAYS],
    ["elke werkdag", WEEKDAYS],
    ["werkdagen", WEEKDAYS],
    ["weekdagen", WEEKDAYS],
    ["doordeweeks", WEEKDAYS],
    ["weekend", [5, 6]],
    ["weekends", [5, 6]],
    ["in het weekend", [5, 6]],
  ],
  closed: "dicht|niet geopend|niet open",
  holiday: "feestdagen|feestdag|wettelijke feestdagen",
  all: "dag en nacht|dag & nacht|24 op 24",
  filler:
    "uur|van|vanaf|op|het|zijn|is|geopend|toiletten|toilet|openbaar|per|dag|week|in|gebruik|hele|jaar|rond|openingsuren",
};

const MONTHS = [
  "januari",
  "februari",
  "maart",
  "april",
  "mei",
  "juni",
  "juli",
  "augustus",
  "september",
  "oktober",
  "november",
  "december",
];

/** "1 april tot 1 oktober" is April to September: the season ends the day before the second date. */
function seasonOfMonths(text: string): string {
  return text.replace(
    /\b1 (januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december) tot 1 (januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december)\b/gi,
    (_all, from: string, to: string) =>
      `${from} - ${MONTHS[(MONTHS.indexOf(to.toLowerCase()) + 11) % 12]}`,
  );
}

/** Turns the ways Dutch lists spell a range of days or a time into the ones the reader knows. */
export function plainDutch(text: string): string {
  return seasonOfMonths(text)
    .replace(/[\u200b\u202f]/g, "")
    .replace(/\s*\n\s*/g, "; ")
    .replace(/[*•]/g, " ")
    .replace(/\b24\s*(?:uur\s*)?\/\s*24(?:\s*uur)?\b/gi, "24 uur")
    .replace(/\bt\.?\s?e\.?\s?m\.?(?=\s)|\btot en met\b|\bt\/m\b/gi, "-")
    .replace(/(\d)\s*[uh]\s*(\d{2})\b/g, "$1:$2")
    .replace(/\b(?!24\b)(\d{1,2}(?:[.:]\d{2})?)\s*uur\b/gi, "$1u");
}
