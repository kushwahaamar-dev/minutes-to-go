import type { Units } from "../en/units.ts";

export const it: Units = {
  metre: "m",
  kilometre: "km",
  foot: "ft",
  mile: "mi",
  sunrise: "alba",
  sunset: "tramonto",
  lessThan: (percent) => `meno dell'${percent}`,
};
