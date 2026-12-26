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
  walking:
    "Se camina a 1,2 metros por segundo por calles y caminos, o a 0,8 si eliges un paso lento. No se añade nada por semáforos, escaleras ni colas.",
  active: {
    lead: "Solo baños",
    stepFree: "sin escalones",
    free: "gratuitos",
    baby: "con cambiador",
    slow: "Caminando despacio, a 0,8 metros por segundo.",
    change: "Cambiar",
  },
};
