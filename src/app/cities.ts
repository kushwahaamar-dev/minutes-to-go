import { addDays, dayNumber } from "../hours/index.ts";
import { now } from "../hours/index.ts";
import { DAYS_AHEAD, type CityInfo } from "./state.ts";

/** UTC offset of a city's wall clock at an instant, in minutes. */
function offset(city: string, at: number): number {
  const m = now(city, at);
  const wall = dayNumber(m.date) * 1440 + m.minute;
  return wall - Math.floor(at / 60000) - dayNumber("1970-01-01") * 1440;
}

/**
 * The city whose clock is nearest to the visitor's, among those that make a good first picture
 * (all of them when none is marked). A tie goes to the earlier one in the list.
 */
export function closestCity(
  cities: CityInfo[],
  visitorOffset = -new Date().getTimezoneOffset(),
  at = Date.now(),
): CityInfo {
  const showcase = cities.filter((c) => c.first);
  const choices = showcase.length > 0 ? showcase : cities;
  let best = choices[0]!;
  let gap = Infinity;
  for (const c of choices) {
    const d = Math.abs(offset(c.id, at) - visitorOffset);
    if (d < gap) {
      best = c;
      gap = d;
    }
  }
  return best;
}

/** Today and the days after it that can be chosen. */
export const datesFrom = (today: string): string[] =>
  Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => addDays(today, i));
