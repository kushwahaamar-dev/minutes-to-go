import type { LangDef } from "../hours.ts";

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/**
 * Italian as the Comune di Bologna writes hours on its toilet list. The reader takes
 * "da lunedi a venerdi" and "da inizio ottobre a fine aprile" as ranges once `plainItalian`
 * has turned them into "lunedi - venerdi" and "ottobre - aprile". Words it does not know
 * ("prefestivi", "orario di negozio", "orari del Cimitero") leave the whole string unread.
 * "mar" is left out of both tables: it would be Tuesday and March at once.
 */
export const ita: LangDef = {
  days: [
    ["lunedi", "lunedì", "lun"],
    ["martedi", "martedì"],
    ["mercoledi", "mercoledì", "mer"],
    ["giovedi", "giovedì", "gio"],
    ["venerdi", "venerdì", "ven"],
    ["sabato", "sab"],
    ["domenica", "dom"],
  ],
  months: [
    ["gennaio", "gen"],
    ["febbraio", "feb"],
    ["marzo"],
    ["aprile", "apr"],
    ["maggio", "mag"],
    ["giugno", "giu"],
    ["luglio", "lug"],
    ["agosto", "ago"],
    ["settembre", "sett", "set"],
    ["ottobre", "ott"],
    ["novembre", "nov"],
    ["dicembre", "dic"],
  ],
  groups: [
    ["tutti i giorni", EVERY_DAY],
    ["ogni giorno", EVERY_DAY],
  ],
  closed: "chiuso|chiusi|chiusa|chiuse",
  holiday: "festivi|festivo|giorni festivi",
  all: "sempre aperto|sempre aperti|aperto sempre|aperto 24 ore|24 ore su 24",
  filler: "e|aperto|aperti|aperta|con|orario|invernale|estivo",
};

/** Turns "da X a Y" into "X - Y" and "18,30" into "18:30", the forms the reader knows. */
export function plainItalian(text: string): string {
  return text
    .replace(/\s*\n\s*/g, "; ")
    .replace(
      /\bda\s+(?:inizio\s+)?([a-zàèéìòù]+)\s+a\s+(?:fine\s+)?([a-zàèéìòù]+)/gi,
      "$1 - $2",
    )
    .replace(/(\d),(\d{2})\b/g, "$1:$2");
}
