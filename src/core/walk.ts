/** Minutes of walking to cover this many metres, rounded up so that "within 10" is never 10.4. */
export const walkMinutes = (metres: number, pace: number) =>
  Math.max(1, Math.ceil(metres / (pace * 60) - 1e-9));

/** A toilet farther than this many minutes is left out of a corner's list, unless it is the only one listed as open. */
export const TOO_FAR = 45;
