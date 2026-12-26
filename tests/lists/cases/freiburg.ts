import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/**
 * All 15 rows of the Freiburg list of 2026-12-26, as "oeffnet | schliesst | bemerkung", with
 * the answers worked out by hand first. The list has only seven different combinations, so
 * the 25-string rule cannot be met with real rows; the rest of the tests use the sample.
 */
export const CASES: Case[] = [
  ["de", "10:00 | 23:00 | ganzjährig", `${ALL} 10:00-23:00`],
  ["de", "10:00 | 21:00 | 15.05. - 15.10.", `May-Oct ${ALL} 10:00-21:00`],
  ["de", "10:00 | 23:00 | ganzjährig", `${ALL} 10:00-23:00`],
  ["de", "09:00 | 23:00 | ganzjährig", `${ALL} 09:00-23:00`],
  ["de", "09:00 | 23:00 | ganzjährig", `${ALL} 09:00-23:00`],
  ["de", "10:00 | 23:00 | ganzjährig", `${ALL} 10:00-23:00`],
  ["de", "09:00 | 23:00 | ganzjährig", `${ALL} 09:00-23:00`],
  ["de", "09:00 | 23:00 | ganzjährig", `${ALL} 09:00-23:00`],
  ["de", "08:00 | 20:00 | ganzjährig", `${ALL} 08:00-20:00`],
  ["de", "09:00 | 20:00 | ganzjährig", `${ALL} 09:00-20:00`],
  ["de", "06:00 | 23:00 | ganzjährig", `${ALL} 06:00-23:00`],
  ["de", "07:00 | 23:00 | ganzjährig", `${ALL} 07:00-23:00`],
  ["de", "09:00 | 23:00 | ganzjährig", `${ALL} 09:00-23:00`],
  ["de", "10:00 | 23:00 | ganzjährig", `${ALL} 10:00-23:00`],
  ["de", "09:00 | 20:00 | ganzjährig", `${ALL} 09:00-20:00`],
];

/** Wordings the list does not have today but the adapter has to handle without guessing. */
export const INVENTED: Case[] = [
  ["de", "10:00 | 00:00 | ganzjährig", `${ALL} 10:00-24:00`],
  ["de", "18:00 | 02:00 | ganzjährig", `${ALL} 18:00-26:00`],
  ["de", "10:00 | 23:00 | Winter", "unread"],
  ["de", "10:00 | 23:00 | 15.05. - 15.10", "unread"],
  ["de", "zehn | 23:00 | ganzjährig", "unread"],
  ["de", "  |  | ", "none"],
];
