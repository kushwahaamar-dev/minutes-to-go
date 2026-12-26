import type { Problem } from "../../load/fetch.ts";
import { de } from "./typo.ts";

export const load = {
  loading: (name: string) => `Chargement ${de(name)}.`,
  failed: (problem: Problem, name: string) => {
    switch (problem) {
      case "unreachable":
        return `Le serveur est injoignable, et les données ${de(name)} ne sont pas encore enregistrées sur cet appareil.`;
      case "missing":
        return `Le fichier ${de(name)} est absent du serveur.`;
      case "server":
        return `Le serveur n’a pas pu envoyer le fichier ${de(name)}.`;
      case "page":
        return `Le serveur a renvoyé une page web à la place du fichier ${de(name)}.`;
      case "cut":
        return `Le fichier ${de(name)} a cessé d’arriver avant d’être complet.`;
      case "damaged":
        return `Le fichier ${de(name)} est arrivé endommagé.`;
    }
  },
  retry: "Réessayer",
  offline: (date: string, days: number) =>
    `Vous êtes hors connexion. La liste enregistrée sur cet appareil date du ${date}${
      days > 0 ? ` et a ${days} ${days === 1 ? "jour" : "jours"}` : ""
    }.`,
  map: "Une carte de la ville. Les toilettes les plus proches figurent dans le panneau.",
};
