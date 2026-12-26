import type { Format } from "../format.ts";

/** A walking speed in the units the reader uses: the number, and what it is a number of. */
const speed = (f: Format, metresPerSecond: number) => {
  const tenths = new Intl.NumberFormat(f.locale, { maximumFractionDigits: 1 });
  return f.units === "imperial"
    ? { n: tenths.format(metresPerSecond * 2.23694), unit: "miles an hour" }
    : { n: tenths.format(metresPerSecond), unit: "metres a second" };
};

export const filters = {
  title: "Only toilets listed as",
  stepFree: "Step-free",
  free: "Free",
  baby: "Having a changing table",
  slow: "Slower walk",
  count: (on: string, off: string) => `${on} of ${off}`,
  /** Where the figure would stand, when no entry of the city's list says anything about it. */
  notInList: "not in this list",
  counting: (time: string) => `Toilets listed as open at ${time}.`,
  unknown: "A toilet whose list does not say is not counted once you ask for that.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minutes is ${slow} instead of ${normal}`,
  /** The link that opens the sentence about the walk. */
  walkingLink: "How the walk is measured",
  walking: (f: Format, normal: number, slow: number) =>
    `Walking at ${speed(f, normal).n} ${speed(f, normal).unit} along streets and paths, or ${speed(f, slow).n} for a slow walk. Nothing is added for lights, stairs or queues.`,
  /** The line on the main screen while a filter is on. */
  active: {
    lead: "Only toilets listed as",
    stepFree: "step-free",
    free: "free",
    baby: "having a changing table",
    slow: (f: Format, mps: number) =>
      `Walking slowly, ${speed(f, mps).n} ${speed(f, mps).unit}.`,
    change: "Change",
  },
  /** Said once when a link or this device asked for filters that the city's list cannot answer. */
  dropped: {
    stepFree: "step-free access",
    free: "prices",
    baby: "changing tables",
    said: (what: string, n: number) =>
      `This list says nothing about ${what}, so ${n === 1 ? "that filter was" : "those filters were"} left out.`,
  },
};
