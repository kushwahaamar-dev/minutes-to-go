import type { Refused } from "../../find/locate.ts";

export const find = {
  title: "Chercher un lieu",
  label: "Gare, place, parc ou rue",
  locate: "Utiliser ma position",
  stays:
    "Votre position n’est demandée que lorsque vous appuyez sur ce bouton. Elle reste dans cette page et n’est envoyée nulle part.",
  looking: "Recherche de votre position.",
  loading: "La ville est encore en cours de chargement.",
  youAreIn: (city: string) => `Vous êtes à ${city}.`,
  openCity: (city: string) => `Ouvrir ${city}`,
  outsideAll: (city: string, distance: string) =>
    `Votre position est hors de toutes les villes de cette page. La plus proche est ${city}, à ${distance}.`,
  none: (city: string) => `Aucun lieu de ce nom à ${city}.`,
  found: (n: number) => `${n} ${n === 1 ? "lieu trouvé" : "lieux trouvés"}.`,
  refused: {
    outside: (city: string) =>
      `Vous n’êtes pas à ${city}, il n’y a donc pas d’endroit à montrer. Cherchez plutôt un lieu.`,
    denied:
      "Le navigateur ne nous a pas donné votre position. Cherchez plutôt un lieu, ou autorisez-la pour cette page et appuyez de nouveau sur le bouton.",
    unavailable:
      "Votre position est introuvable pour le moment. Cherchez plutôt un lieu.",
    slow: "La recherche de votre position a pris trop de temps. Appuyez sur le bouton pour réessayer, ou cherchez un lieu.",
    rough:
      "Votre position n’est connue qu’à un kilomètre près, ou moins bien, ce qui est trop vague pour désigner un endroit. Cherchez plutôt un lieu.",
    wrong:
      "La position donnée par votre appareil est incohérente. Cherchez plutôt un lieu.",
  } satisfies Record<Refused, string | ((city: string) => string)>,
  kinds: {
    station: "gare ou station",
    square: "place",
    park: "parc",
    sight: "site",
    street: "rue",
    quarter: "quartier",
  },
};
