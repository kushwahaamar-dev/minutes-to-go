import type { Format } from "../format.ts";

const COMPASS = [
  "nord",
  "nord-est",
  "est",
  "sud-est",
  "sud",
  "sud-ovest",
  "ovest",
  "nord-ovest",
];

export const map = {
  locate: "La tua posizione",
  wholeCity: "Tutta la città",
  heart: "Il centro della città",
  credit: "Dati della mappa: collaboratori di OpenStreetMap",
  creditMore: "Strade, acqua e parchi",
  creditList: "Bagni",
  creditLicence: "Licenza",
  osm: "Collaboratori di OpenStreetMap, Open Database Licence",
  nothing: (time: string) => `Qui nessun bagno è indicato come aperto alle ${time}.`,
  none: (f: Format, nearest: string, metres: number, octant: number) =>
    `Nessuno in questa vista. Il più vicino è ${nearest}, a ${f.distance(metres)} verso ${COMPASS[octant]}.`,
  showNearest: "Mostralo",
  showAll: (f: Format, count: number) => `Mostra tutti i ${f.count(count)}`,
  region: "Mappa della città",
  canvas:
    "La mappa. I tasti freccia la spostano, più e meno ingrandiscono, Invio sceglie la strada al centro, che una piccola croce indica.",
  still:
    "Questo browser non riesce a disegnare la mappa in movimento: l'immagine resta ferma e segue l'ora.",
};
