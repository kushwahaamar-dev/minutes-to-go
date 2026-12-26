import type { Case } from "../hours-cases.ts";

/**
 * Hours in this list are three columns, not a string, so the cases are rows:
 * [open, close, days, answer, entry]. Real rows from the list taken on 2026-12-26, with
 * the answer worked out by hand before the adapter read them.
 */
export type Row = [
  open: string | null,
  close: string | null,
  days: string | null,
  answer: string,
  entry: string,
];

const ALL = "Mo-Su";

export const ROWS: Row[] = [
  ["09:00:00", "17:00:00", "Daily", `${ALL} 09:00-17:00 |ph=same`, "Pier 70"],
  [
    "07:00:00",
    "15:00:00",
    "Daily",
    `${ALL} 07:00-15:00 |ph=same`,
    "Mission Pit Stop 344 14th St",
  ],
  ["07:00:00", "22:00:00", "Daily", `${ALL} 07:00-22:00 |ph=same`, "Pier 40"],
  ["07:00:00", "22:00:00", "Daily", `${ALL} 07:00-22:00 |ph=same`, "Pier 41"],
  ["07:00:00", "22:00:00", "Daily", `${ALL} 07:00-22:00 |ph=same`, "Pier 42"],
  ["07:00:00", "22:00:00", "Daily", `${ALL} 07:00-22:00 |ph=same`, "Pier 39"],
  ["07:00:00", "22:00:00", "Daily", `${ALL} 07:00-22:00 |ph=same`, "Ferry Building #2"],
  ["08:00:00", "17:30:00", "Daily", `${ALL} 08:00-17:30 |ph=same`, "Heron's Head Park"],
  [
    "07:00:00",
    "19:00:00",
    "Daily",
    `${ALL} 07:00-19:00 |ph=same`,
    "Tenderloin Pit Stop Myrtle and Larkin",
  ],
  [
    "07:00:00",
    "19:00:00",
    "Daily",
    `${ALL} 07:00-19:00 |ph=same`,
    "Civic Center Pit Stop",
  ],
  [
    "07:00:00",
    "19:00:00",
    "Daily",
    `${ALL} 07:00-19:00 |ph=same`,
    "Mid-Market Pit Stop Hallidie Plaza",
  ],
  [
    "07:00:00",
    "19:00:00",
    "Daily",
    `${ALL} 07:00-19:00 |ph=same`,
    "Mission Pit Stop Franklin Square",
  ],
  [
    "00:00:00",
    "24:00:00",
    "Daily",
    `${ALL} 00:00-24:00 |ph=same`,
    "Mission Pit Stop 16th and Mission",
  ],
  [
    "00:00:00",
    "24:00:00",
    "Daily",
    `${ALL} 00:00-24:00 |ph=same`,
    "Mid-Market Pit Stop U.N. Plaza",
  ],
  [
    "09:00:00",
    "17:00:00",
    "Daily",
    `${ALL} 09:00-17:00 |ph=same`,
    "Mission Pit Stop 24th and Mission",
  ],
  [
    "18:00:00",
    "06:00:00",
    "Daily",
    `${ALL} 18:00-06:00 |ph=same`,
    "Tenderloin Pit Stop Eddy and Larkin",
  ],
  [
    "07:00:00",
    "19:00:00",
    "Weekdays",
    "Mo-Fr 07:00-19:00",
    "Southeast Community Center Restroom",
  ],
  [
    "08:00:00",
    "20:00:00",
    "Daily",
    `${ALL} 08:00-20:00 |ph=same`,
    "Shipwright's Cottage",
  ],
  [
    "08:00:00",
    "20:00:00",
    "Daily",
    `${ALL} 08:00-20:00 |ph=same`,
    "Christopher Clubhouse",
  ],
  ["08:00:00", "20:00:00", "Daily", `${ALL} 08:00-20:00 |ph=same`, "Adam Rodgers Park"],
  [null, null, null, "none", "Tenderloin Pit Stop Eddy and Jones"],
  [null, null, null, "none", "Ocean Beach Pit Stop"],
  [null, null, null, "none", "Outer Sunset Pit Stop"],
  [null, null, "Close Time: 5pm", "unread", "Embarcadero Pit Stop"],
  [null, null, "Close Time: 5pm", "unread", "SoMa Pit Stop"],
  [null, null, "Daily", "none", "Pier 7, J C Decaux"],
  [null, null, "Daily", "none", "China Basin Park Restroom"],
  [null, null, "Special Events", "unread", "Oracle Park"],
];

export const CASES: Case[] = [];
