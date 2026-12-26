import { at } from "./time.ts";

export const filters = {
  title: "Solo baños",
  stepFree: "Sin escalones",
  free: "Gratis",
  baby: "Con cambiador",
  slow: "Paso lento",
  count: (on: string, off: string) => `${on} de ${off}`,
  counting: (time: string) => `Baños que figuran como abiertos ${at(time)}.`,
  unknown: "Si pides esa condición, no se cuenta un baño cuya lista no lo dice.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minutos son ${slow} en lugar de ${normal}`,
  active: {
    lead: "Solo baños",
    stepFree: "sin escalones",
    free: "gratuitos",
    baby: "con cambiador",
    change: "Cambiar",
  },
};
