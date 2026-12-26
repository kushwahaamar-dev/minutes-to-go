export const filters = {
  title: "Only toilets that are",
  stepFree: "Step-free",
  free: "Free",
  baby: "With a changing table",
  slow: "Slower walk",
  count: (on: string, off: string) => `${on} of ${off}`,
  counting: (time: string) => `Toilets listed as open at ${time}.`,
  unknown: "A toilet whose list does not say is not counted once you ask for that.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minutes is ${slow} instead of ${normal}`,
  walking:
    "Walking at 1.2 metres a second along streets and paths, or 0.8 for a slow walk. Nothing is added for lights, stairs or queues.",
  /** The line on the main screen while a filter is on. */
  active: {
    lead: "Only toilets that are",
    stepFree: "step-free",
    free: "free",
    baby: "with a changing table",
    slow: "Walking slowly, 0.8 metres a second.",
    change: "Change",
  },
};
