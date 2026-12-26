import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/** Real `opening` strings from the AWB Köln list, after the adapter's cleanHours. */
export const CASES: Case[] = [
  ["de", "Mo - So: durchgehend geöffnet", `${ALL} 00:00-24:00`],
  ["de", "rund um die Uhr", `${ALL} 00:00-24:00`],
  ["de", "Mo - So: Durchgehend geöffnet", `${ALL} 00:00-24:00`],
  ["de", "Montag - Sonntag: 24 Stunden geöffnet", `${ALL} 00:00-24:00`],
  ["de", "24 h geöffnet", `${ALL} 00:00-24:00`],
  ["de", "Durchgehend geöffnet.", `${ALL} 00:00-24:00`],
  ["de", "rund um dir Uhr", "unread"],
  [
    "de",
    "Mo, Mi, Fr: 7.30 - 12.00 Uhr\nDi: 9.30 - 18.00 Uhr\nDo: 7.30 - 16.00 Uhr",
    "Mo,We,Fr 07:30-12:00; Tu 09:30-18:00; Th 07:30-16:00",
  ],
  [
    "de",
    "Mo, Mi, Do: 8.00 - 16.00 Uhr\nDi: 8.00 - 18.00 Uhr\nFr: 8.00 - 12.00 Uhr",
    "Mo,We,Th 08:00-16:00; Tu 08:00-18:00; Fr 08:00-12:00",
  ],
  [
    "de",
    "Di - Fr: 17-22 Uhr / Sa. und So. 12-22 Uhr",
    "Tu-Fr 17:00-22:00; Sa-Su 12:00-22:00",
  ],
  // The reader does not take day-month dates; a person reads April to October.
  ["de", "vom 01.04. bis 31.10. rund um die Uhr", "unread"],
  [
    "de",
    "Mo - Fr: 09:00 - 19:00 Uhr\nSa: 09:00 – 18:00 Uhr",
    "Mo-Fr 09:00-19:00; Sa 09:00-18:00",
  ],
  ["de", "Mo - Fr 7:30-17 Uhr / Sa 9-17 Uhr", "Mo-Fr 07:30-17:00; Sa 09:00-17:00"],
  [
    "de",
    "Di, Mi, Do: 19:00 - 00:00 Uhr\nFr und Sa: 17:00 - 23:00 Uhr",
    "Tu-Th 19:00-24:00; Fr-Sa 17:00-23:00",
  ],
  [
    "de",
    "Mo bis Fr: 9:00 bis 01.00 Uhr\nSa: 09:00 - 03:00 Uhr",
    "Mo-Fr 09:00-25:00; Sa 09:00-27:00",
  ],
  ["de", "Mo-Fr: 13:00 bis 19:00 Uhr", "Mo-Fr 13:00-19:00"],
  ["de", "Mo - So 11:30-21:30 Uhr", `${ALL} 11:30-21:30`],
  [
    "de",
    "Mo - Fr 8-17 Uhr / Sa und So 10-18 Uhr",
    "Mo-Fr 08:00-17:00; Sa-Su 10:00-18:00",
  ],
  [
    "de",
    "Di - Fr 12-22 Uhr / Sa 12-24 Uhr / So 11-22 Uhr",
    "Tu-Fr 12:00-22:00; Sa 12:00-24:00; Su 11:00-22:00",
  ],
  [
    "de",
    "Mo – Fr: 17:00 bis 01:00\nSa + So: 15:00 bis 00:00",
    "Mo-Fr 17:00-25:00; Sa-Su 15:00-24:00",
  ],
  [
    "de",
    "Mi – Do: 12:00 bis 20:00\nFr – Sa: 12:00 bis 23:00\nSo: 12:00 bis 21:00",
    "We-Th 12:00-20:00; Fr-Sa 12:00-23:00; Su 12:00-21:00",
  ],
  ["de", "Mo - So: 08:00 - 21:00 Uhr (während der Öffnungszeiten Flora)", "unread"],
  ["de", "Täglich", "unread"],
  ["de", "Täglich von 7:00 bis 21:00 Uhr", `${ALL} 07:00-21:00`],
  ["de", "Täglich von 8:00 – 21:00 Uhr", `${ALL} 08:00-21:00`],
  [
    "de",
    "Montag bis Mittwoch: 11:00 – 18:30 Uhr\nDonnerstag & Freitag: 11:00 – 23:00 Uhr\nSamstag: 10:00 - 16:00 Uhr",
    "Mo-We 11:00-18:30; Th-Fr 11:00-23:00; Sa 10:00-16:00",
  ],
  ["de", "Donnerstag bis Sonntag: 17:00 bis 23:00 Uhr.", "Th-Su 17:00-23:00"],
  [
    "de",
    "April bis September, Mo bis Fr 15:00 bis 05:00 Uhr, Sa, So und Feiertage 12:00 bis 05:00 Uhr, Oktober bis März, Di bis Sa 19:00 bis 05:00 Uhr",
    "Apr-Sep Mo-Fr 15:00-29:00; Apr-Sep Sa-Su 12:00-29:00; Oct-Mar Tu-Sa 19:00-29:00",
  ],
  [
    "de",
    "Montag: 10:00 bis 13:00 Uhr\nMittwoch: 13:00 bis 16:30 Uhr\nDonnerstag: 10:00 bis 12:00 Uhr und 14:30 bis 16:30 Uhr\nFreitag: 13:00 bis 17:00 Uhr\nSonntag: 9:00 bis 11:00 Uhr",
    "Mo 10:00-13:00; We 13:00-16:30; Th 10:00-12:00,14:30-16:30; Fr 13:00-17:00; Su 09:00-11:00",
  ],
  [
    "de",
    "Mo - So: 8.00 - 20.00 Uhr\nNur geöffnet vom 01. Mai bis 15. September.",
    "unread",
  ],
  ["de", "Mo - So: 8.00 Uhr bis Eintritt der Dunkelheit", "unread"],
  ["de", "Nur zu Marktzeiten geöffnet.", "unread"],
  [
    "de",
    "Mo, Mi: 12.00 - 18.00 Uhr\nDo: 11.00 - 19.00 Uhr\nFr: 10.00 - 18.00 Uhr\nSa: 10.00 - 14.00 Uhr\nDienstag geschlossen",
    "Mo,We 12:00-18:00; Th 11:00-19:00; Fr 10:00-18:00; Sa 10:00-14:00",
  ],
  [
    "de",
    "Mo - Fr: 9.30 - 23.30 Uhr\nSa und So: 10.00 - 22.00 Uhr",
    "Mo-Fr 09:30-23:30; Sa-Su 10:00-22:00",
  ],
  [
    "de",
    "Mo - Do: durchgehend geöffnet\nFr: geöffnet bis 22:00 Uhr\nSa: 6:00 bis 22 Uhr\nSo: geöffnet ab 6:00 Uhr",
    "unread",
  ],
  [
    "de",
    "Während der Öffnungszeiten des Friedhofs.\nAusführliche Informationen zu den Öffnungszeiten finden Sie bei weitere Informationen.",
    "unread",
  ],
  ["de", "Während der Öffnungszeiten des Bezirksrathauses.", "unread"],
  [
    "de",
    "Mo - Sa: 06:00 - 02.00 Uhr\nSo: 08:00 - 02:00 Uhr",
    "Mo-Sa 06:00-26:00; Su 08:00-26:00",
  ],
  [
    "de",
    "Mo + Mi: 6.30 - 22.30 Uhr, Di + Do: 8.30 - 22.30 Uhr, Fr: 6.30 - 21.30\nSa: 9.30 - 17.30 Uhr, So: 9.30 - 15.30 Uhr",
    "Mo,We 06:30-22:30; Tu,Th 08:30-22:30; Fr 06:30-21:30; Sa 09:30-17:30; Su 09:30-15:30",
  ],
  ["de", "11.00 - 20.00 Uhr", `${ALL} 11:00-20:00`],
  ["de", "Mo - So: 9.00 - 24.00 Uhr", `${ALL} 09:00-24:00`],
  ["de", "Mon - Fr: 17:00 - 21:00 Uhr", "unread"],
  // Said by hand as "|ph=same"; the reader leaves holidays open here, which is safe.
  [
    "de",
    "Mo - Sa: 16:00 - 22:00 Uhr\nSo und Feiertage: 16:00 - 22:00 Uhr",
    `${ALL} 16:00-22:00`,
  ],
  [
    "de",
    "01.06. – 30.09.: Bei schönem Wetter 15:00 bis 23:00 Uhr Außengastronomie.\nAb 2024: 01.04. bis 30.09.\nMontags geschlossen.",
    "unread",
  ],
  ["de", "Mo - So: 11:30 – 21:30 Uhr", `${ALL} 11:30-21:30`],
  [
    "de",
    "Mo und Mi-Fr 9:30-22:30 / Sa 10-22:30 / So 10-16:30",
    "Mo,We-Fr 09:30-22:30; Sa 10:00-22:30; Su 10:00-16:30",
  ],
  ["de", "Di - So: 10.00 - 21:00 Uhr", "Tu-Su 10:00-21:00"],
];
