import { de } from "./typo.ts";

export const know = {
  city: {
    title: (name: string) =>
      `Toilettes publiques indiquées comme ouvertes tard à ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `La liste ${de(name)} compte ${count} toilettes publiques indiquées comme ouvertes à ${time} le ${day}. Le décompte pour chaque heure de la journée, et chaque toilette avec son adresse et ses horaires.`,
    heading: (name: string) =>
      `Toilettes publiques indiquées comme ouvertes tard à ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `La liste ${de(name)}, tenue par ${owner}, compte ${listed} toilettes publiques. Les tableaux ci-dessous disent ce qu’elle indique pour le ${day}, le prochain mercredi qui n’est pas un jour férié.`,
    howLink: "Sources et méthode",
    byHour: (day: string) =>
      `Toilettes indiquées comme ouvertes, heure par heure, le ${day}`,
    hour: "Heure",
    listedAsOpen: "Indiquées comme ouvertes",
    hoursNotKnown: "Horaires inconnus",
    lateTitle: (time: string, day: string) =>
      `Indiquées comme ouvertes à ${time} le ${day}`,
    nameCol: "Nom",
    whereCol: "Adresse",
    hoursCol: "Horaires de la liste",
    none: "Aucune.",
  },
  home: {
    title:
      "Minutes to go : où vous pouvez être en ayant des toilettes indiquées comme ouvertes à proximité",
    description:
      "Choisissez une ville et une heure. Les rues proches à pied de toilettes que la liste de la ville donne comme ouvertes sont éclairées.",
    heading: "Minutes to go",
    text: "Choisissez une ville, une heure et le nombre de minutes que vous êtes prêt à marcher. Les rues situées à cette distance à pied de toilettes que la liste de la ville donne comme ouvertes sont éclairées.",
    cities: "Villes",
  },
  afterDark: {
    title:
      "Une fois la nuit tombée : toilettes publiques indiquées comme ouvertes la nuit, ville par ville",
    description:
      "Les villes à la même heure, sur une seule horloge. Chaque fenêtre est une toilette publique de la liste de la ville.",
    heading: "Une fois la nuit tombée",
    text: "Chaque ville avec sa propre liste, à la même heure. La page a besoin de JavaScript pour faire avancer l’horloge.",
  },
  how: {
    title:
      "Sources et méthode : les règles, les listes et les chiffres derrière Minutes to go",
    description:
      "Ce que veut dire « indiquée comme ouverte », comment une marche est mesurée, d’où vient la liste de chaque ville, quel âge elle a et ce qu’on y sait d’erroné.",
  },
};
