import type { Adapter } from "../adapter.ts";
import { amsterdam } from "./amsterdam.ts";
import { bologna } from "./bologna.ts";
import { brisbane } from "./brisbane.ts";
import { cologne } from "./cologne.ts";
import { edmonton } from "./edmonton.ts";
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
  amsterdam,
  bologna,
  brisbane,
  cologne,
  edmonton,
  sanfrancisco,
  strasbourg,
  wellington,
};
