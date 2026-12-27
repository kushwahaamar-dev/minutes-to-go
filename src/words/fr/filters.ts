import type { Format } from "../format.ts";

/** A walking speed in the units the reader uses: the number, and what it is a number of. */
const speed = (f: Format, metresPerSecond: number) => {
  const tenths = new Intl.NumberFormat(f.locale, { maximumFractionDigits: 1 });
  const value = f.units === "imperial" ? metresPerSecond * 2.23694 : metresPerSecond;
  const n = tenths.format(value);
  const one = Number(n) < 2;
  return f.units === "imperial"
    ? { n, unit: one ? "mille à l’heure" : "milles à l’heure" }
    : { n, unit: one ? "mètre par seconde" : "mètres par seconde" };
};

export const filters = {
  title: "Seulement les toilettes indiquées comme",
  stepFree: "De plain-pied",
  free: "Gratuites",
  baby: "Avec table à langer",
  slow: "Marche lente",
  count: (on: string, off: string) => `${on} sur ${off}`,
  notInList: "non renseigné",
  counting: (time: string) => `Toilettes indiquées comme ouvertes à ${time}.`,
  unknown:
    "Des toilettes dont la liste ne dit rien ne sont plus comptées dès que vous demandez cette option.",
  slowCount: (minutes: number, normal: string, slow: string) =>
    `${minutes} minutes font ${slow} au lieu de ${normal}`,
  walkingLink: "Comment la marche est mesurée",
  walking: (f: Format, normal: number, slow: number) =>
    `Marche à ${speed(f, normal).n} ${speed(f, normal).unit} le long des rues et des chemins, ou ${speed(f, slow).n} pour une marche lente. Rien n’est ajouté pour les feux, les escaliers ou les files d’attente.`,
  active: {
    lead: "Seulement les toilettes indiquées comme",
    stepFree: "de plain-pied",
    free: "gratuites",
    baby: "avec table à langer",
    slow: (f: Format, mps: number) =>
      `Marche lente : ${speed(f, mps).n} ${speed(f, mps).unit}.`,
    change: "Modifier",
  },
  dropped: {
    stepFree: "l’accès de plain-pied",
    free: "les tarifs",
    baby: "les tables à langer",
    said: (what: string, n: number) =>
      `Cette liste ne dit rien sur ${what} : ${n === 1 ? "ce filtre a été écarté" : "ces filtres ont été écartés"}.`,
  },
};
