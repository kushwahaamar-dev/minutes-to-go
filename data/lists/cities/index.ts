import { publishedCities } from "../../streets/switch.ts";
import type { Adapter } from "../adapter.ts";
import { bologna } from "./bologna.ts";
import { brisbane } from "./brisbane.ts";
import { cologne } from "./cologne.ts";
import { sanfrancisco } from "./sanfrancisco.ts";
import { strasbourg } from "./strasbourg.ts";
import { wellington } from "./wellington.ts";
import { freiburg } from "./freiburg.ts";
import { rostock } from "./rostock.ts";
import { hongkong } from "./hongkong.ts";
import { berlin } from "./berlin.ts";
import { lyon } from "./lyon.ts";
import { munich } from "./munich.ts";
import { newyork } from "./newyork.ts";
import { paris } from "./paris.ts";
import { vienna } from "./vienna.ts";

export const ADAPTERS: Record<string, Adapter> = {
  newyork,
  paris,
  berlin,
  vienna,
  munich,
  lyon,
  hongkong,
  freiburg,
  rostock,
  bologna,
  brisbane,
  cologne,
  sanfrancisco,
  strasbourg,
  wellington,
};

/** The adapters of the cities that are switched on. A city that is off is refreshed only when it is named. */
export const published = (): Adapter[] => {
  const on = publishedCities();
  return Object.entries(ADAPTERS)
    .filter(([id]) => id in on)
    .map(([, adapter]) => adapter);
};
