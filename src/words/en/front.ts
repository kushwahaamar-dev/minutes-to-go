import type { Format } from "../format.ts";

export const front = {
  label: (f: Format, open: number, listed: number, time: string) =>
    `One window for each of ${f.number(listed)} listed toilets. ${f.number(open)} are listed as open at ${time}.`,
  /** Under the pointer, for one window. */
  state: {
    open: "listed as open",
    unsure: "hours not known",
    shut: "listed as shut",
    out: "listed as closed",
  },
  hint: "Point at a window to see which toilet it is. Select one to see it on the map.",
};
