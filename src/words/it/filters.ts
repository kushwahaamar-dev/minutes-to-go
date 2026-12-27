import type { Format } from "../format.ts";

/** A walking speed in the units the reader uses: the number, and what it is a number of. */
const speed = (f: Format, metresPerSecond: number) => {
  const tenths = new Intl.NumberFormat(f.locale, { maximumFractionDigits: 1 });
  return f.units === "imperial"
    ? { n: tenths.format(metresPerSecond * 2.23694), unit: "miglia all'ora" }
    : { n: tenths.format(metresPerSecond), unit: "metri al secondo" };
};

export const filters = {
  title: "Solo bagni indicati come",
  stepFree: "Senza gradini",
  free: "Gratuiti",
  baby: "Dotati di fasciatoio",
  slow: "Camminata lenta",
  count: (on: string, off: string) => `${on} su ${off}`,
  notInList: "non nell'elenco",
  counting: (time: string) => `Bagni indicati come aperti alle ${time}.`,
  unknown:
    "Un bagno su cui l'elenco non dice nulla non viene contato quando chiedi quel requisito.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minuti sono ${slow} invece di ${normal}`,
  walkingLink: "Come si misura la camminata",
  walking: (f: Format, normal: number, slow: number) =>
    `Camminata a ${speed(f, normal).n} ${speed(f, normal).unit} lungo strade e sentieri, oppure a ${speed(f, slow).n} se è lenta. Non si aggiunge nulla per semafori, scale o code.`,
  active: {
    lead: "Solo bagni indicati come",
    stepFree: "senza gradini",
    free: "gratuiti",
    baby: "dotati di fasciatoio",
    slow: (f: Format, mps: number) =>
      `Camminata lenta, ${speed(f, mps).n} ${speed(f, mps).unit}.`,
    change: "Cambia",
  },
  dropped: {
    stepFree: "accesso senza gradini",
    free: "prezzi",
    baby: "fasciatoi",
    said: (what: string, n: number) =>
      `Questo elenco non dà informazioni su ${what}, quindi ${n === 1 ? "quel filtro è stato tolto" : "quei filtri sono stati tolti"}.`,
  },
};
