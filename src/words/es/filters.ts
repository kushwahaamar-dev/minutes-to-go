import type { Format } from "../format.ts";
import { at } from "./time.ts";

/** A walking speed in the units the reader uses: the number, and what it is a number of. */
const speed = (f: Format, metresPerSecond: number) => {
  const tenths = new Intl.NumberFormat(f.locale, { maximumFractionDigits: 1 });
  return f.units === "imperial"
    ? { n: tenths.format(metresPerSecond * 2.23694), unit: "millas por hora" }
    : { n: tenths.format(metresPerSecond), unit: "metros por segundo" };
};

export const filters = {
  title: "Solo baños, según la lista:",
  stepFree: "Sin escalones",
  free: "Gratis",
  baby: "Con cambiador",
  slow: "Paso lento",
  count: (on: string, off: string) => `${on} de ${off}`,
  notInList: "no figura en esta lista",
  counting: (time: string) => `Baños que figuran como abiertos ${at(time)}.`,
  unknown: "Si pides esa condición, no se cuenta un baño cuya lista no lo dice.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minutos son ${slow} en lugar de ${normal}`,
  walkingLink: "Cómo se mide el recorrido",
  walking: (f: Format, normal: number, slow: number) =>
    `Caminando a ${speed(f, normal).n} ${speed(f, normal).unit} por calles y caminos, o a ${speed(f, slow).n} a paso lento. No se añade nada por semáforos, escaleras ni colas.`,
  active: {
    lead: "Solo baños, según la lista,",
    stepFree: "sin escalones",
    free: "gratuitos",
    baby: "con cambiador",
    slow: (f: Format, mps: number) =>
      `Caminando despacio, a ${speed(f, mps).n} ${speed(f, mps).unit}.`,
    change: "Cambiar",
  },
  dropped: {
    stepFree: "el acceso sin escalones",
    free: "los precios",
    baby: "los cambiadores",
    said: (what: string, n: number) =>
      `Esta lista no dice nada sobre ${what}, así que ${n === 1 ? "ese filtro se ha dejado fuera" : "esos filtros se han dejado fuera"}.`,
  },
};
