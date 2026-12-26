import type { Adapter } from "../adapter.ts";
import { hongkong } from "./hongkong.ts";
import { berlin } from "./berlin.ts";
import { london } from "./london.ts";
import { lyon } from "./lyon.ts";
import { munich } from "./munich.ts";
import { newyork } from "./newyork.ts";
import { paris } from "./paris.ts";
import { vienna } from "./vienna.ts";

export const ADAPTERS: Record<string, Adapter> = {
  newyork,
  london,
  paris,
  berlin,
  vienna,
  munich,
  lyon,
  hongkong,
};
