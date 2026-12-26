import type { Format } from "../format.ts";

export const front = {
  label: (f: Format, open: number, listed: number, time: string) =>
    `One window for each of ${f.number(listed)} listed toilets. ${f.number(open)} are listed as open at ${time}.`,
};
