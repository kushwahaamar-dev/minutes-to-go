import type { Format } from "../format.ts";
import type { ToiletKind } from "../../core/types.ts";

export const know = {
  /** Where a toilet of each kind is, as a sentence says it: "at petrol stations". */
  places: {
    street: "at street toilets",
    park: "in parks",
    library: "in libraries",
    station: "at stations",
    market: "at markets",
    cemetery: "at cemeteries",
    building: "in buildings",
    petrol: "at petrol stations",
    snackbar: "at snack bars or kiosks",
    cafe: "at cafés or restaurants",
    bus: "at bus stations or terminals",
    plaza: "at private plazas",
    sports: "at sports venues",
    other: "at places the list does not name",
  } satisfies Record<ToiletKind, string>,
  kinds: {
    lead: (f: Format, n: number, total: number, place: string) =>
      n === total
        ? total === 1
          ? `The one is ${place}.`
          : `All ${f.number(total)} are ${place}.`
        : `${f.number(n)} of the ${f.number(total)} are ${place}.`,
    part: (f: Format, n: number, place: string) => `${f.number(n)} ${place}`,
    rest: (parts: string) => `The others: ${parts}.`,
  },
  city: {
    title: (name: string) => `Public toilets listed as open late in ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `${name}'s own list has ${count} toilets listed as open at ${time} on ${day}. The count for every hour of that day, and each toilet with its address and hours.`,
    heading: (name: string) => `Public toilets listed as open late in ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `${name}'s own list, kept by ${owner}, has ${listed} entries. The tables below say what it lists for ${day}.`,
    today: (day: string) =>
      `The map shows the day you choose, and today to begin with. The tables on this page are always for ${day}, the next Wednesday that is not a public holiday in any of the cities on this site.`,
    hoursRead: (read: string, could: string, share: string) =>
      `Hours we can read: ${read} of the ${could} entries that could light a street, ${share}.`,
    howLink: "How we know",
    byHour: (day: string) => `Toilets listed as open, hour by hour, on ${day}`,
    hour: "Hour",
    listedAsOpen: "Listed as open",
    hoursNotKnown: "Hours not known",
    lateTitle: (time: string, day: string) => `Listed as open at ${time} on ${day}`,
    nameCol: "Name",
    kindCol: "Kind of place",
    whereCol: "Where",
    near: (street: string) => `Near ${street}`,
    position: (lat: string, lon: string) => `At ${lat}, ${lon}`,
    /** Where the entries whose hours include the evening hour went: shown as open, or set aside and why. */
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
          `${f.number(a.contradicted)} ${a.contradicted === 1 ? "is" : "are"} not, because a second source we checked says ${a.contradicted === 1 ? "it is" : "they are"} shut then or ${a.contradicted === 1 ? "is" : "are"} not what the list says`,
        a.asked &&
          `${f.number(a.asked)} ${a.asked === 1 ? "is" : "are"} not, because the list says to ask or that ${a.asked === 1 ? "it is" : "they are"} for customers`,
        a.other &&
          `${f.number(a.other)} ${a.other === 1 ? "is" : "are"} not, for a reason that is none of these`,
      ].filter(Boolean);
      return `At ${time} the list names ${f.number(a.named)} ${a.named === 1 ? "entry" : "entries"} whose hours include that time. ${f.number(a.open)} ${a.open === 1 ? "is" : "are"} shown as listed as open.${set.length ? ` ${set.join(". ")}.` : ""}`;
    },
    hoursCol: "Hours on the list",
    none: "None.",
  },
  home: {
    title:
      "Minutes to go: where you can be and still have a toilet listed as open nearby",
    description:
      "Choose a city and a time. Streets within a short walk of a toilet that the city's own list gives as open are lit.",
    heading: "Minutes to go",
    text: "Choose a city, an hour and how many minutes you will walk. Streets within that walk of a toilet the city's own list gives as open are lit.",
    cities: "Cities",
  },
  afterDark: {
    title: "After dark: public toilets listed as open at night, city by city",
    description:
      "The cities at the same hour on one clock. Each window is a public toilet on the city's own list.",
    heading: "After dark",
    text: "Each city on its own list, at the same hour. The page needs JavaScript to move the clock.",
  },
  how: {
    title: "How we know: the rules, the lists and the numbers behind Minutes to go",
    description:
      "What listed as open means, how a walk is measured, where each city's list comes from, how old it is and what is known to be wrong with it.",
  },
};
