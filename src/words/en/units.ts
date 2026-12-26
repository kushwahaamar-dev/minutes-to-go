/** The small words that figures, times and distances are written with. */
export const units = {
  metre: "m",
  kilometre: "km",
  foot: "ft",
  mile: "mi",
  am: "am",
  pm: "pm",
  sunrise: "sunrise",
  sunset: "sunset",
  /** Said of a share that is more than nothing and under one percent. */
  lessThan: (percent: string) => `less than ${percent}`,
};

/** What a language that has no twelve-hour clock writes. */
export type Units = Omit<typeof units, "am" | "pm">;
