export const filters = {
  title: "Nur Toiletten mit:",
  stepFree: "Stufenloser Zugang",
  free: "Kostenlose Nutzung",
  baby: "Wickeltisch",
  slow: "Langsamer gehen",
  count: (on: string, off: string) => `${on} von ${off}`,
  counting: (time: string) =>
    `Toiletten, die um ${time}\u00a0Uhr laut\u00a0Liste geöffnet sind.`,
  unknown:
    "Eine Toilette, zu der die Liste nichts sagt, zählt bei eingeschaltetem Filter nicht mit.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes}\u00a0Minuten sind dann ${slow} statt ${normal}`,
  active: {
    lead: "Nur Toiletten mit",
    stepFree: "stufenlosem Zugang",
    free: "kostenloser Nutzung",
    baby: "Wickeltisch",
    change: "Ändern",
  },
};
