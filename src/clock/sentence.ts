import type { Day } from "../core/types.ts";
import type { Words } from "../words/index.ts";
import type { Format } from "../words/format.ts";
import type { Change } from "./changes.ts";
import { summarise } from "./summary.ts";

/** What the day does, for the line under the clock: the holiday, the change, and the clocks. */
export function daySentence(
  w: Words["clock"],
  f: Format,
  day: Day,
  change: Change | null,
) {
  const gap = change?.kind === "forward" ? change : null;
  const s = summarise(day, gap);
  const main =
    s.kind === "none"
      ? w.nothingAtAll
      : s.kind === "flat"
        ? w.flat(f, s.low, s.high)
        : s.kind === "fall"
          ? w.fewer(f, s.n, s.from, s.to)
          : w.more(f, s.n, s.from, s.to);
  const note = change
    ? change.kind === "forward"
      ? w.forward(f, change.from, change.to)
      : w.back(f, change.from, change.to)
    : null;
  return [day.holiday ? w.holiday(w.holidayName(day.holiday)) : null, main, note]
    .filter(Boolean)
    .join(" ");
}
