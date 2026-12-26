import type { Translation } from "../translation.ts";
import { cities } from "./cities.ts";
import { sentence } from "./sentence.ts";

/** Add each part of `src/words/en` here as it is translated, in the same shape. */
export const words: Translation = { sentence, cities };
