import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/** Real `oeffnungszeiten` strings from the Rostock list (OpenData.HRO), the answers worked out by hand. */
export const CASES: Case[] = [
  ["de", "Mo-Sa 07:00-21:00; So 11:00-21:00", "Mo-Sa 07:00-21:00; Su 11:00-21:00"],
  ["de", "Juni-Sep: 24/7", `Jun-Sep ${ALL} 00:00-24:00`],
  [
    "de",
    "Okt-Apr: 10:00-17:00; Mai-Sep: 10:00-20:00",
    `Oct-Apr ${ALL} 10:00-17:00; May-Sep ${ALL} 10:00-20:00`,
  ],
  ["de", "Mo-Sa 07:00-20:00", "Mo-Sa 07:00-20:00"],
  ["de", "Mo-Fr 06:30-19:00; Sa 09:00-16:00", "Mo-Fr 06:30-19:00; Sa 09:00-16:00"],
  ["de", "Mo-Mi 07:00-20:00; Do-Sa 07:00-21:00", "Mo-We 07:00-20:00; Th-Sa 07:00-21:00"],
  [
    "de",
    "Apr-Okt,Weihnachtsmarkt: 09:00-22:00; Nov-Mär 10:00-22:00; 24/7 über behindertengerechtes WC",
    "unread",
  ],
  ["de", "Mo-Sa 08:00 - 20:00", "Mo-Sa 08:00-20:00"],
  [
    "de",
    "Mai-Sep: 10:00-18:00; Okt-Apr: 10:00-16:00",
    `May-Sep ${ALL} 10:00-18:00; Oct-Apr ${ALL} 10:00-16:00`,
  ],
  ["de", "24/7", `${ALL} 00:00-24:00`],
  ["de", "Mai-Sep: 10:00-18:00", `May-Sep ${ALL} 10:00-18:00`],
  ["de", "Mo-So 06:00-22:00", `${ALL} 06:00-22:00`],
  [
    "de",
    "Okt-Apr: 10:00-18:00; Mai-Sep: 10:00-22:00",
    `Oct-Apr ${ALL} 10:00-18:00; May-Sep ${ALL} 10:00-22:00`,
  ],
  ["de", "Mai-Sep: 24/7", `May-Sep ${ALL} 00:00-24:00`],
  ["de", "April-Sep: 24/7", `Apr-Sep ${ALL} 00:00-24:00`],
  ["de", "ganzjährig 24/7", `${ALL} 00:00-24:00`],
  ["de", "Apr-Sep: 24/7", `Apr-Sep ${ALL} 00:00-24:00`],
  [
    "de",
    "Mai-Sep: 08:00-22:00; Okt-Apr: 09:00-18:00;",
    `May-Sep ${ALL} 08:00-22:00; Oct-Apr ${ALL} 09:00-18:00`,
  ],
  [
    "de",
    "Apr-Okt: 10:00-21:00; Nov-Mär: Fr-So 10:00-19:00; Dusche Apr-Okt: 10:00-21:00",
    "unread",
  ],
  ["de", "09:00-20:00; 24/7 über behindertengerechtes WC", "unread"],
  ["de", "10.00 -20.00 Uhr", `${ALL} 10:00-20:00`],
  ["de", "April- September 24/7", `Apr-Sep ${ALL} 00:00-24:00`],
  ["de", "Juni- September 24/7", `Jun-Sep ${ALL} 00:00-24:00`],
  ["de", "24/7 saisonal von Mai bis Oktober", `May-Oct ${ALL} 00:00-24:00`],
  ["de", "Mo-Sa 10:00-20:00", "Mo-Sa 10:00-20:00"],
  ["de", "06:00-20:00", `${ALL} 06:00-20:00`],
  ["de", "Mo-Sa 09:30-19:00", "Mo-Sa 09:30-19:00"],
  ["de", "Apr-Okt: 09:00-19:00", `Apr-Oct ${ALL} 09:00-19:00`],
  ["de", "April-Sep: 24/7", `Apr-Sep ${ALL} 00:00-24:00`],
];
