export const filters = {
  title: "Solo bagni",
  stepFree: "Senza gradini",
  free: "Gratuiti",
  baby: "Con fasciatoio",
  slow: "Camminata lenta",
  count: (on: string, off: string) => `${on} su ${off}`,
  counting: (time: string) => `Bagni indicati come aperti alle ${time}.`,
  unknown:
    "Un bagno su cui l'elenco non dice nulla non viene contato quando chiedi quel requisito.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minuti sono ${slow} invece di ${normal}`,
  active: {
    lead: "Solo bagni",
    stepFree: "senza gradini",
    free: "gratuiti",
    baby: "con fasciatoio",
    change: "Cambia",
  },
};
