import { addDays } from "../hours/dates.ts";
import type { Format } from "./format.ts";

/**
 * What to call the day of a minute that is past today (counted from today's midnight): null when it is
 * tomorrow, for which every language has its word, "Friday" within the week, "Friday 8 January" after it.
 */
export function laterDay(f: Format, minute: number, today: string): string | null {
  const days = Math.floor(minute / 1440);
  if (days < 2) return null;
  const date = addDays(today, days);
  return days < 7 ? f.dayName(date) : f.dayLong(date);
}

/** "Friday", and "Friday 8 January," with the comma that keeps the date from the time after it. */
export const beforeTime = (day: string) => (/\d/.test(day) ? `${day},` : day);
