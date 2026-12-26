import type { Status } from "../languages.ts";

/** Flip `finished` only when tests/words/languages.test.ts passes for this language with it on. */
export const status: Status = { finished: false, same: [] };
