import type { Here, Interval, Near } from "../core/types.ts";
import { walkMinutes } from "../core/walk.ts";
import { runs } from "./hours.ts";

export interface Answer {
  /** The nearest one listed as open that can be reached in time, wherever it is. */
  nearest: { toilet: number; minutes: number; until: number | null } | null;
  /** The nearest one is within the minutes that were set. */
  inTime: boolean;
  /** The last minute to set out (past 1440 is the next day) when something is within the minutes and that is near; otherwise null. */
  leaveBy: number | null;
  /** Something is listed as open within the minutes now, and no longer when you get there. */
  late: boolean;
  /** A toilet whose hours are not known and that is much nearer than the nearest one listed as open (or any, when there is none). */
  unsure: {
    toilet: number;
    minutes: number;
    silent?: NonNullable<Near["silent"]>;
  } | null;
  /** The whole day at this corner: when something is listed as open within the minutes. */
  spans: Interval[];
}

/** How soon the last minute to set out has to be before the page speaks of it. */
const SOON = 30;

/** An unsure toilet is "much nearer" when it is this many minutes nearer, and at most half as far. */
const MUCH_NEARER = 3;

export { walkMinutes };

/**
 * The corner's answer to the question of the page at the moment it was asked: how far the
 * nearest toilet listed as open is and until when, and what else is worth saying about it.
 */
export function answer(
  here: Here,
  minutes: number,
  pace: number,
  minute: number,
): Answer {
  const reach = minutes * 60 * pace;
  const first = here.near.find((n) => n.state === "open" && !n.late);
  const nearest = first
    ? {
        toilet: first.toilet,
        minutes: walkMinutes(first.metres, pace),
        until: first.until,
      }
    : null;
  const inTime = first !== undefined && first.metres <= reach;
  const late =
    !inTime && here.near.some((n) => n.state === "open" && n.late && n.metres <= reach);
  const leaveBy =
    here.within?.last != null && here.within.last - minute <= SOON
      ? here.within.last
      : null;
  const guess = here.near.find((n) => n.state === "unsure");
  const guessMinutes = guess ? walkMinutes(guess.metres, pace) : 0;
  const unsure =
    guess &&
    (!nearest ||
      (guessMinutes <= nearest.minutes - MUCH_NEARER &&
        guessMinutes * 2 <= nearest.minutes))
      ? {
          toilet: guess.toilet,
          minutes: guessMinutes,
          ...(guess.silent ? { silent: guess.silent } : {}),
        }
      : null;
  return { nearest, inTime, leaveBy, late, unsure, spans: runs(here.day, 2) };
}
