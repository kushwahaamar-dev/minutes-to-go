import type { ToiletKind } from "../../core/types.ts";
import type { Format } from "../format.ts";
import { de } from "./typo.ts";

export const know = {
  places: {
    street: "dans la rue",
    park: "dans des parcs",
    library: "dans des bibliothèques",
    station: "dans des gares",
    market: "sur des marchés",
    cemetery: "dans des cimetières",
    building: "dans des bâtiments",
    petrol: "dans des stations-service",
    snackbar: "dans des snacks ou des kiosques",
    cafe: "dans des cafés ou des restaurants",
    bus: "dans des gares routières",
    plaza: "sur des esplanades privées",
    sports: "dans des équipements sportifs",
    other: "dans des lieux que la liste ne nomme pas",
  } satisfies Record<ToiletKind, string>,
  kinds: {
    lead: (f: Format, n: number, total: number, place: string) =>
      n === total
        ? total === 1
          ? `Il n’y en a qu’une : ${place}.`
          : `Les ${f.number(total)} sont ${place}.`
        : `${f.number(n)} des ${f.number(total)} sont ${place}.`,
    part: (f: Format, n: number, place: string) => `${f.number(n)} ${place}`,
    rest: (parts: string) => `Les autres : ${parts}.`,
  },
  city: {
    title: (name: string) =>
      `Toilettes publiques indiquées comme ouvertes tard à ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `La liste ${de(name)} compte ${count} toilettes indiquées comme ouvertes à ${time} le ${day}. Le décompte pour chaque heure de la journée, et chaque toilette avec son adresse et ses horaires.`,
    heading: (name: string) =>
      `Toilettes publiques indiquées comme ouvertes tard à ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `La liste ${de(name)}, tenue par ${owner}, compte ${listed} entrées. Les tableaux ci-dessous disent ce qu’elle indique pour le ${day}.`,
    today: (day: string) =>
      `La carte montre le jour que vous choisissez, aujourd’hui pour commencer. Les tableaux de cette page valent toujours pour le ${day}, le prochain mercredi qui n’est un jour férié dans aucune des villes de ce site.`,
    hoursRead: (read: string, could: string, share: string) =>
      `Horaires lisibles : ${read} des ${could} entrées qui pourraient éclairer une rue, soit ${share}.`,
    howLink: "Sources et méthode",
    byHour: (day: string) =>
      `Toilettes indiquées comme ouvertes, heure par heure, le ${day}`,
    hour: "Heure",
    listedAsOpen: "Indiquées comme ouvertes",
    hoursNotKnown: "Horaires inconnus",
    lateTitle: (time: string, day: string) =>
      `Indiquées comme ouvertes à ${time} le ${day}`,
    nameCol: "Nom",
    kindCol: "Type de lieu",
    whereCol: "Adresse",
    near: (street: string) => `Près de ${street}`,
    position: (lat: string, lon: string) => `Aux coordonnées ${lat}, ${lon}`,
    account: (
      f: Format,
      a: {
        named: number;
        open: number;
        contradicted: number;
        asked: number;
        other: number;
      },
      time: string,
    ) => {
      const set = [
        a.contradicted &&
          `${f.number(a.contradicted)} ${a.contradicted === 1 ? "ne l’est pas, parce qu’une seconde source que nous avons consultée dit qu’elle est fermée à ce moment-là ou qu’elle n’est pas ce que dit la liste" : "ne le sont pas, parce qu’une seconde source que nous avons consultée dit qu’elles sont fermées à ce moment-là ou qu’elles ne sont pas ce que dit la liste"}`,
        a.asked &&
          `${f.number(a.asked)} ${a.asked === 1 ? "ne l’est pas, parce que la liste dit qu’il faut demander ou qu’elle est réservée aux clients" : "ne le sont pas, parce que la liste dit qu’il faut demander ou qu’elles sont réservées aux clients"}`,
        a.other &&
          `${f.number(a.other)} ${a.other === 1 ? "ne l’est pas" : "ne le sont pas"}, pour une raison qui n’est aucune de celles-là`,
      ].filter(Boolean);
      return `À ${time}, la liste nomme ${f.number(a.named)} ${a.named === 1 ? "entrée" : "entrées"} dont les horaires comprennent cet instant. ${f.number(a.open)} ${a.open === 1 ? "est indiquée comme ouverte" : "sont indiquées comme ouvertes"}.${set.length ? ` ${set.join(". ")}.` : ""}`;
    },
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
