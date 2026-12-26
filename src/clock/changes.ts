import { dayNumber, now } from "../hours/index.ts";

/**
 * A night the clocks change has 23 or 25 hours. The clock always shows the 24 hours of the
 * wall clock, because that is how every list writes its hours. On the night they go forward
 * the hour that does not exist is `from` to `to`; on the night they go back, `from` to `to`
 * is the hour that comes twice.
 */
export interface Change {
  kind: "forward" | "back";
  from: number;
  to: number;
}

const STEP = 15 * 60_000;

/** The change of the city's clocks on this date, or null on an ordinary day. */
export function changeOn(city: string, date: string): Change | null {
  const midnight = dayNumber(date) * 86_400_000;
  const wall = (at: number) => {
    const m = now(city, at);
    return dayNumber(m.date) * 1440 + m.minute;
  };
  let before = wall(midnight - 14 * 3_600_000);
  for (
    let at = midnight - 14 * 3_600_000 + STEP;
    at < midnight + 38 * 3_600_000;
    at += STEP
  ) {
    const after = wall(at);
    const jump = after - before - 15;
    if (jump !== 0 && Math.floor(before / 1440) === dayNumber(date)) {
      const start = (before % 1440) + 15;
      return jump > 0
        ? { kind: "forward", from: start, to: start + jump }
        : { kind: "back", from: start + jump, to: start };
    }
    before = after;
  }
  return null;
}

/** Where the flag may rest: a minute inside the hour that does not exist moves out of it. */
export function land(minute: number, change: Change | null, towards: 1 | -1 = 1): number {
  if (change?.kind !== "forward" || minute < change.from || minute >= change.to)
    return minute;
  return towards > 0 ? change.to : change.from - 15;
}
