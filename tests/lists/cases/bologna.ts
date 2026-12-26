import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/**
 * Every distinct `orari` string of the Comune di Bologna list of 2026-12-26 (15 of them for
 * 34 entries; the brief asks for 25, the list does not have more). Answers worked out by
 * hand first. Run them through `bolognaHours`, which turns "da X a Y" into "X - Y" first.
 */
export const CASES: Case[] = [
  ["ita", "Sempre aperto", `${ALL} 00:00-24:00`],
  ["ita", "Aperto tutti i giorni con orario 10-20", `${ALL} 10:00-20:00`],
  [
    "ita",
    "INVERNALE (da inizio ottobre a fine aprile): 19-22; ESTIVO (da inizio maggio a fine settembre): 19-24; prefestivi: 10-01; sabato mattina tutto l'anno: 8,30-12,30",
    "unread",
  ],
  [
    "ita",
    "Da lunedi a venerdi 9-19, sabato 9-14, domenica e festivi chiuso",
    "Mo-Fr 09:00-19:00; Sa 09:00-14:00 |ph=shut",
  ],
  [
    "ita",
    "INVERNALE (da inizio novembre a fine aprile): venerdi e sabato 9-21, da domenica a giovedi 10-18; ESTIVO (da inizio maggio a fine ottobre): tutti i giorni 9-24",
    "Nov-Apr Fr-Sa 09:00-21:00; Nov-Apr Su-Th 10:00-18:00; May-Oct Mo-Su 09:00-24:00",
  ],
  ["ita", "Aperto tutti i giorni con orario di negozio", "unread"],
  [
    "ita",
    "Aperto con gli orari del Cimitero: INVERNALE (dal 3 novembre al 28 febbraio): 8-17; ESTIVO (dal 1 marzo al 2 novembre): 8-18",
    "unread",
  ],
  [
    "ita",
    "Da lunedi a giovedi aperto con orario di negozio; venerdi, sabato e prefestivi 22,30-02,30",
    "unread",
  ],
  [
    "ita",
    "Martedi e mercoledi 14-19, giovedi 14-10, venerdi, sabato, domenica e festivi 10-19",
    "unread",
  ],
  [
    "ita",
    "Lunedi, martedi, mercoledi e domenica 7-24, giovedi, venerdi e sabato 9-1",
    "unread",
  ],
  [
    "ita",
    "Martedi, mercoledi e giovedi 10-15, venerdi 14-18, sabato, domenica e festivi 10-18,30",
    "Tu-Th 10:00-15:00; Fr 14:00-18:00; Sa-Su 10:00-18:30",
  ],
  [
    "ita",
    "INVERNALE (da inizio ottobre a fine aprile): 10-22; ESTIVO (da inizio maggio a fine settembre):10-24; prefestivi: 10-24",
    "unread",
  ],
  [
    "ita",
    "INVERNALE (da inizio ottobre a fine aprile): 9-22; ESTIVO (da inizio maggio a fine settembre): 10-24; prefestivi: 9-24",
    "unread",
  ],
  [
    "ita",
    "Lunedi 14-20, da martedi a venerdi 9-20, sabato 9-19, domenica chiuso",
    "Mo 14:00-20:00; Tu-Fr 09:00-20:00; Sa 09:00-19:00",
  ],
  [
    "ita",
    "INVERNALE (da inizio ottobre a fine aprile): tutti i giorni con orario 10-19; ESTIVO (da inizio maggio a fine settembre): tutti i giorni 10-21",
    "Oct-Apr Mo-Su 10:00-19:00; May-Sep Mo-Su 10:00-21:00",
  ],
];
