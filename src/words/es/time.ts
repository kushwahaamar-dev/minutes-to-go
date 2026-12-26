const ONE_OCLOCK = /^0?1:\d\d$/;

/** "las 14:00", "la 01:00", "la puesta del sol": Spanish says the hour in the plural, except for one o'clock. */
export const hour = (time: string): string =>
  /^\d/.test(time) ? `${ONE_OCLOCK.test(time) ? "la" : "las"} ${time}` : time;

/** "a las 14:00", "a la 01:00". */
export const at = (time: string): string => `a ${hour(time)}`;

/** "A las 14:00", for the start of a sentence. */
export const At = (time: string): string => `A ${hour(time)}`;
