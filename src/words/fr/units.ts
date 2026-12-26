import type { Units } from "../en/units.ts";

export const fr: Units = {
  metre: "m",
  kilometre: "km",
  foot: "ft",
  mile: "mi",
  sunrise: "lever du soleil",
  sunset: "coucher du soleil",
  lessThan: (percent) => `moins de ${percent}`,
};
