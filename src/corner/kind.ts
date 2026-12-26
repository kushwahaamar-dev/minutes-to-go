import type { Toilet } from "../core/types.ts";
import type { Words } from "../words/languages.ts";

/** What kind of place a toilet is, in words, with the list's own word for it where it has one: "Street toilet (sanisette)". */
export function kindLine(w: Words["toilet"], toilet: Toilet): string {
  const kind = w.kinds[toilet.kind];
  return toilet.term ? w.kindWith(kind, toilet.term) : kind;
}
