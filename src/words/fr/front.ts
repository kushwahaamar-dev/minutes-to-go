import type { Format } from "../format.ts";

export const front = {
  label: (f: Format, open: number, listed: number, time: string) =>
    `Une fenêtre pour chacune des ${f.number(listed)} toilettes de la liste. ${f.number(open)} ${open < 2 ? "est indiquée comme ouverte" : "sont indiquées comme ouvertes"} à ${time}.`,
  state: {
    open: "ouvert selon la liste",
    unsure: "horaires inconnus",
    shut: "fermé selon la liste",
    out: "fermé selon la liste",
  },
  hint: "Pointez une fenêtre pour voir de quelles toilettes il s’agit. Sélectionnez-en une pour la voir sur la carte.",
};
