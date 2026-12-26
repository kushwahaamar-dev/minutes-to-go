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
  walking:
    "Si cammina a 1,2 metri al secondo lungo strade e sentieri, oppure a 0,8 con la camminata lenta. Non si aggiunge nulla per semafori, scale o code.",
  active: {
    lead: "Solo bagni",
    stepFree: "senza gradini",
    free: "gratuiti",
    baby: "con fasciatoio",
    slow: "Camminata lenta, 0,8 metri al secondo.",
    change: "Cambia",
  },
};
