import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/**
 * Real strings from the "Openingstijden" column of Amsterdam's list, 2026-12-26. The answers
 * were written before the reader saw them. "unread" is for words that make the hours depend
 * on something else (weather, another place's hours, an exception) or that the reader has no
 * rule for.
 */
export const CASES: Case[] = [
  ["nld", "24 uur", `${ALL} 00:00-24:00`],
  ["nld", "24 uur per dag", `${ALL} 00:00-24:00`],
  ["nld", "24 uur per dag geopend", `${ALL} 00:00-24:00`],
  ["nld", "24/7 geopend", `${ALL} 00:00-24:00`],
  ["nld", "Openbaar toilet, 24/7 in gebruik", `${ALL} 00:00-24:00`],
  ["nld", "7 dagen per week, 24 uur per dag", `${ALL} 00:00-24:00`],
  ["nld", "24", "unread"],
  ["nld", "7 tot 23", `${ALL} 07:00-23:00`],
  [
    "nld",
    "Alle werkdagen geopend van 08.00 - 18.00 uur en op donderdagen tot 20.00 uur.",
    "Mo-We 08:00-18:00; Th 08:00-20:00; Fr 08:00-18:00",
  ],
  [
    "nld",
    "Maandag t/m vrijdag: 9.00 - 17.00 uur.\nZaterdag en zondag: 12.00 - 17.00 uur.",
    "Mo-Fr 09:00-17:00; Sa-Su 12:00-17:00",
  ],
  [
    "nld",
    "Maandag t/m donderdag 9.00 - 18.00 uur.\nVrijdag 9.00 - 18.00 uur.",
    "Mo-Fr 09:00-18:00",
  ],
  ["nld", "De openingstijden zijn van 10.00 - 17.00 uur.", `${ALL} 10:00-17:00`],
  ["nld", "Openingstijden zijn van 10.00 - 17.00 uur.", `${ALL} 10:00-17:00`],
  [
    "nld",
    "1 april tot 1 oktober: 08.00 - 22.00\r\n1 oktober tot 1 april: 08.00 - 20.00",
    `Apr-Sep ${ALL} 08:00-22:00; Oct-Mar ${ALL} 08:00-20:00`,
  ],
  [
    "nld",
    "1 april tot 1 oktober 08.00 – 22.00 uur\r\n1 oktober tot 1 april: 08.00 – 20.00 uur",
    `Apr-Sep ${ALL} 08:00-22:00; Oct-Mar ${ALL} 08:00-20:00`,
  ],
  [
    "nld",
    "Geopend van 07:00 tot 21:00, in de winter mogelijk iets eerder dicht",
    "unread",
  ],
  ["nld", "10:00-19:00, behalve bij vorst", "unread"],
  ["nld", "10:00 tot 19:00 uur, behalve bij vorst", "unread"],
  ["nld", "Open bij mooi weer van 08.30-16.00.", "unread"],
  [
    "nld",
    "Open bij mooi weer, tijdens openingstijden parkkiosk. Zie http://parkkiosk.nl/. Circa 8:00-18:00.",
    "unread",
  ],
  [
    "nld",
    "Alleen open als pierenbadje ook open is als het boven de 20 graden is en van mei tot en met september.",
    "unread",
  ],
  [
    "nld",
    "Geopend wanneer het pierenbadje open is: wanneer het zonnig is en warmer dan 20 graden, van mei t/m september van 10.00 tot 18.00 uur.",
    "unread",
  ],
  [
    "nld",
    "Donderdag tot en met zondag van 18.00 - 7.00 uur.\n\nTussen 15.30 - 18.00 uur verplaatsing naar bovengronds.\ntussen 7.00 - 9.00 uur verplaatsing naar ondergronds.",
    "unread",
  ],
  ["nld", "alleen tijdens nachtelijke uren", "unread"],
  ["nld", "Geopend tijdens de openingstijden van de Stopera.", "unread"],
  [
    "nld",
    "Open als de kinderboerderij open is\r\nDagelijks 10:00-15:30, hele jaar rond",
    "unread",
  ],
  [
    "nld",
    "Tijdens vakanties en in het hoogseizoen 7 dagen per week geopend.\r\nBuiten deze tijden op maandagen gesloten.\r\nOpeningstijden dagelijks 10:30-17:00.",
    "unread",
  ],
  [
    "nld",
    "Open wanneer het park open is\r\n07:00-18:00 in de winter (1 oktober tot 1 april)\r\n07:00-22:00 in de zomer (1 april tot 1 oktober)",
    "unread",
  ],
  ["nld", "Alleen geopend tijdens evenementen in de lente en (na) zomer", "unread"],
  ["nld", "Volgen", "unread"],
  ["nld", "", "none"],
];
