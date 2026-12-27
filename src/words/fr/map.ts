import type { Format } from "../format.ts";

const COMPASS = [
  "au nord",
  "au nord-est",
  "à l’est",
  "au sud-est",
  "au sud",
  "au sud-ouest",
  "à l’ouest",
  "au nord-ouest",
];

export const map = {
  locate: "Votre position",
  wholeCity: "Toute la ville",
  heart: "Le centre de la ville",
  credit: "Données cartographiques : contributeurs d’OpenStreetMap",
  creditMore: "Rues, eau et parcs\u00a0",
  creditList: "Toilettes\u00a0",
  creditLicence: "Licence\u00a0",
  osm: "OpenStreetMap contributors, Open Database Licence",
  nothing: (time: string) => `À ${time}, rien ici n’est indiqué comme ouvert.`,
  none: (f: Format, nearest: string, metres: number, octant: number) =>
    `Aucune dans cette vue. La plus proche est ${nearest}, à ${f.distance(metres)} ${COMPASS[octant]}.`,
  showNearest: "L’afficher",
  showAll: (f: Format, count: number) => `Afficher les ${f.count(count)}`,
  region: "Carte de la ville",
  canvas:
    "La carte. Les flèches la déplacent, plus et moins zooment, Entrée choisit la rue du milieu, que marque une petite croix.",
  still:
    "Ce navigateur ne peut pas dessiner la carte animée : l’image reste fixe et suit l’heure.",
};
