export const filters = {
  title: "Seulement les toilettes",
  stepFree: "De plain-pied",
  free: "Gratuites",
  baby: "Avec table à langer",
  slow: "Marche lente",
  count: (on: string, off: string) => `${on} sur ${off}`,
  counting: (time: string) => `Toilettes indiquées comme ouvertes à ${time}.`,
  unknown:
    "Des toilettes dont la liste ne dit rien ne sont plus comptées dès que vous demandez cette option.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minutes font ${slow} au lieu de ${normal}`,
  walking:
    "Marche à 1,2 mètre par seconde le long des rues et des chemins, ou 0,8 pour une marche lente. Rien n’est ajouté pour les feux, les escaliers ou les files d’attente.",
  active: {
    lead: "Seulement les toilettes",
    stepFree: "de plain-pied",
    free: "gratuites",
    baby: "avec table à langer",
    slow: "Marche lente, 0,8 mètre par seconde.",
    change: "Modifier",
  },
};
