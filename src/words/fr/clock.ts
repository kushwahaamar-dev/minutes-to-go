import type { Format } from "../format.ts";
import { holiday as named } from "./holidays.ts";

const few = (n: number) => n < 2;

export const clock = {
  countRest: (f: Format, open: number, listed: number) =>
    `sur ${f.number(listed)} toilettes ${few(open) ? "est indiquée comme ouverte" : "sont indiquées comme ouvertes"} à`,
  atTime: (time: string) => time,
  shareRest: (minutes: number) =>
    `des rues, on en atteint une à pied en moins de ${minutes} minutes.`,
  shareFrom: "Depuis",
  showOpen: (f: Format, open: number) =>
    open === 1
      ? "Afficher sur la carte celle qui est indiquée comme ouverte"
      : `Afficher sur la carte les ${f.number(open)} indiquées comme ouvertes`,
  legend: {
    open: "indiquées ouvertes",
    unsure: "horaires inconnus",
    rest: "rien d’indiqué ouvert",
  },
  age: (days: number) => `La liste a ${days.toLocaleString("fr")} jours.`,
  dead: (days: number) =>
    `La liste a ${days.toLocaleString("fr")} jours : aucune rue n’est éclairée.`,
  slider: "Heure de la journée",
  sliderValue: (f: Format, time: string, open: number, listed: number) =>
    `${time}, ${f.number(open)} sur ${f.number(listed)} toilettes indiquées comme ouvertes`,
  play: "Lecture",
  stop: "Arrêter",
  now: "Maintenant",
  nowThere: (city: string, time: string) => `À ${city}, il est ${time}.`,
  filters: "Filtres",
  here: "La journée de cet endroit : trait plein quand des toilettes sont indiquées comme ouvertes à portée, trait brisé quand leurs horaires sont seulement inconnus",
  unit: (f: Format, n: number) =>
    n === 1
      ? "Chaque carré représente un seul lieu."
      : `Chaque carré représente ${f.number(n)} toilettes.`,
  day: "Jour",
  days: "Choisir un jour",
  today: "Aujourd’hui",
  tomorrow: "Demain",
  closeDays: "Fermer",
  square: (day: string, holiday: string | null) =>
    holiday ? `${day}, ${holiday}` : day,
  holidayName: named,
  holidayOn: (day: string, name: string) => `${day} : ${name}.`,
  holiday: (name: string) => `Jour férié : ${name}.`,
  nothingAtAll: "Rien n’est indiqué comme ouvert ce jour-là.",
  flat: (f: Format, low: number, high: number) =>
    low === high
      ? high === 1
        ? "Une seule est indiquée comme ouverte toute la journée."
        : `${f.number(high)} toilettes sont indiquées comme ouvertes toute la journée.`
      : `Entre ${f.number(low)} et ${f.number(high)} toilettes sont indiquées comme ouvertes au fil de la journée.`,
  fewer: (f: Format, n: number, from: number, to: number) =>
    n === 1
      ? `Une de moins est indiquée comme ouverte à ${f.time(to)} qu’à ${f.time(from)}.`
      : `${f.number(n)} toilettes de moins sont indiquées comme ouvertes à ${f.time(to)} qu’à ${f.time(from)}.`,
  more: (f: Format, n: number, from: number, to: number) =>
    n === 1
      ? `Une de plus est indiquée comme ouverte à ${f.time(to)} qu’à ${f.time(from)}.`
      : `${f.number(n)} toilettes de plus sont indiquées comme ouvertes à ${f.time(to)} qu’à ${f.time(from)}.`,
  forward: (f: Format, from: number, to: number) =>
    `Les horloges avancent à ${f.time(from)} : il n’y a pas de ${f.time(from)} à ${f.time(to)}.`,
  back: (f: Format, from: number, to: number) =>
    `Les horloges reculent à ${f.time(to)} : la plage de ${f.time(from)} à ${f.time(to)} revient deux fois et n’est dessinée qu’une fois.`,
};
