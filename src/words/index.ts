import type { Lang } from "../core/types.ts";
import { en } from "./en/index.ts";

export { cityName } from "./en/cities.ts";
export { dateLabel, dayLabel, dayParts } from "./en/clock.ts";
export { capital, formatFor, type Format } from "./format.ts";

export type Words = typeof en;

/** The languages that have words. The others fall back to English until they are written. */
export const LANGUAGES: Lang[] = ["en"];

export const wordsFor = (_lang: Lang): Words => en;
