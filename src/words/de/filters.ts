import type { Format } from "../format.ts";

/** Gehtempo in den Einheiten der Leserin oder des Lesers: die Zahl und das, wovon es eine Zahl ist. */
const speed = (f: Format, metresPerSecond: number) => {
  const tenths = new Intl.NumberFormat(f.locale, { maximumFractionDigits: 1 });
  return f.units === "imperial"
    ? { n: tenths.format(metresPerSecond * 2.23694), unit: "Meilen pro Stunde" }
    : { n: tenths.format(metresPerSecond), unit: "Metern pro Sekunde" };
};

export const filters = {
  title: "Nur Toiletten mit diesen Angaben in der Liste:",
  stepFree: "Stufenloser Zugang",
  free: "Kostenlose Nutzung",
  baby: "Wickeltisch",
  slow: "Langsamer gehen",
  count: (on: string, off: string) => `${on} von ${off}`,
  notInList: "nicht in dieser Liste",
  counting: (time: string) =>
    `Toiletten, die um ${time}\u00a0Uhr laut\u00a0Liste geöffnet sind.`,
  unknown:
    "Eine Toilette, zu der die Liste nichts sagt, zählt bei eingeschaltetem Filter nicht mit.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes}\u00a0Minuten sind dann ${slow} statt ${normal}`,
  walkingLink: "So wird der Fußweg gemessen",
  walking: (f: Format, normal: number, slow: number) =>
    `Gerechnet wird mit ${speed(f, normal).n} ${speed(f, normal).unit} auf Straßen und Wegen, beim langsamen Gehen mit ${speed(f, slow).n}. Für Ampeln, Treppen und Warteschlangen wird nichts aufgeschlagen.`,
  active: {
    lead: "Nur Toiletten mit diesen Angaben in der Liste:",
    stepFree: "stufenloser Zugang",
    free: "kostenlose Nutzung",
    baby: "Wickeltisch",
    slow: (f: Format, mps: number) =>
      `Langsames Gehen mit ${speed(f, mps).n} ${speed(f, mps).unit}.`,
    change: "Ändern",
  },
  dropped: {
    stepFree: "stufenlosen Zugang",
    free: "Preise",
    baby: "Wickeltische",
    said: (what: string, n: number) =>
      `Über ${what} sagt diese Liste nichts, deshalb ${n === 1 ? "wurde dieser Filter" : "wurden diese Filter"} weggelassen.`,
  },
};
