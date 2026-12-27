import type { Format } from "../format.ts";

export const know = {
  places: {
    street: "an Straßen",
    park: "in Parks",
    library: "in Bibliotheken",
    station: "an Bahnhöfen",
    market: "auf Märkten",
    cemetery: "auf Friedhöfen",
    building: "in Gebäuden",
    petrol: "an Tankstellen",
    snackbar: "an Imbissen oder Kiosken",
    cafe: "in Cafés oder Restaurants",
    bus: "an Busbahnhöfen",
    plaza: "auf privaten Plätzen",
    sports: "in Sportstätten",
    other: "an Orten, die die Liste nicht nennt",
  },
  kinds: {
    lead: (f: Format, n: number, total: number, place: string) =>
      n === total
        ? total === 1
          ? `Die eine gehört zu den Toiletten ${place}.`
          : `Alle ${f.number(total)} liegen ${place}.`
        : `${f.number(n)} der ${f.number(total)} ${n === 1 ? "liegt" : "liegen"} ${place}.`,
    part: (f: Format, n: number, place: string) => `${f.number(n)} ${place}`,
    rest: (parts: string) => `Die übrigen: ${parts}.`,
  },
  city: {
    title: (name: string) =>
      `Öffentliche Toiletten in ${name}, die laut\u00a0Liste spät noch geöffnet sind`,
    description: (name: string, count: string, time: string, day: string) =>
      `Laut der Liste, die ${name} selbst führt, sind am ${day} um ${time}\u00a0Uhr ${count} Toiletten geöffnet. Die Zahl für jede Stunde dieses Tages, dazu jede Toilette mit Adresse und Öffnungszeiten.`,
    heading: (name: string) =>
      `Öffentliche Toiletten in ${name}, die laut\u00a0Liste spät noch geöffnet sind`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `Die Liste von ${name}, geführt von ${owner}, enthält ${listed} Einträge. Die Tabellen unten zeigen, was darin für ${day} steht.`,
    today: (day: string) =>
      `Die Karte zeigt den Tag, den man wählt, zu Beginn den heutigen. Die Tabellen auf dieser Seite gelten immer für ${day}, den nächsten Mittwoch, der in keiner der Städte dieser Seite ein Feiertag ist.`,
    hoursRead: (read: string, could: string, share: string) =>
      `Lesbare Öffnungszeiten: ${read} der ${could} Einträge, die eine Straße hervorheben könnten, ${share}.`,
    howLink: "Woher wir das wissen",
    byHour: (day: string) =>
      `Laut\u00a0Liste geöffnete Toiletten, Stunde für Stunde, am ${day}`,
    hour: "Uhrzeit",
    listedAsOpen: "Laut\u00a0Liste geöffnet",
    hoursNotKnown: "Zeiten unbekannt",
    lateTitle: (time: string, day: string) =>
      `Am ${day} um ${time}\u00a0Uhr laut\u00a0Liste geöffnet`,
    nameCol: "Name",
    kindCol: "Art des Ortes",
    whereCol: "Ort",
    near: (street: string) => `In der Nähe von ${street}`,
    position: (lat: string, lon: string) => `Position ${lat}, ${lon}`,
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
      const be = (n: number) => (n === 1 ? "sei" : "seien");
      const not = (n: number, why: string) =>
        `${f.number(n)} ${n === 1 ? "wird" : "werden"} nicht gezeigt, weil ${why}`;
      const set = [
        a.contradicted &&
          not(
            a.contradicted,
            `eine zweite Quelle, die wir geprüft haben, sagt, sie ${be(a.contradicted)} dann geschlossen oder nicht das, was die Liste sagt`,
          ),
        a.asked &&
          not(
            a.asked,
            `die Liste sagt, man müsse nachfragen oder sie ${be(a.asked)} nur für Kundschaft`,
          ),
        a.other && not(a.other, "ein Grund vorliegt, der keiner dieser ist"),
      ].filter(Boolean);
      return `Um ${time}\u00a0Uhr nennt die Liste ${f.number(a.named)} ${a.named === 1 ? "Eintrag" : "Einträge"}, deren Zeiten diese Uhrzeit einschließen. ${f.number(a.open)} davon ${a.open === 1 ? "wird" : "werden"} als laut\u00a0Liste geöffnet gezeigt.${set.length ? ` ${set.join(". ")}.` : ""}`;
    },
    hoursCol: "Zeiten laut\u00a0Liste",
    none: "Keine.",
  },
  home: {
    title:
      "Minutes to go: Wo man sein kann und trotzdem eine laut\u00a0Liste geöffnete Toilette in der Nähe hat",
    description:
      "Stadt und Uhrzeit wählen. Hervorgehoben sind die Straßen, von denen aus eine Toilette, die laut der Liste der Stadt geöffnet ist, zu Fuß schnell zu erreichen ist.",
    heading: "Minutes to go",
    text: "Stadt, Uhrzeit und Gehminuten wählen. Hervorgehoben sind die Straßen, von denen aus eine Toilette zu erreichen ist, die laut der Liste der Stadt geöffnet ist.",
    cities: "Städte",
  },
  afterDark: {
    title:
      "Nach Einbruch der Dunkelheit: öffentliche Toiletten, die laut\u00a0Liste nachts geöffnet sind, Stadt für Stadt",
    description:
      "Die Städte zur selben Uhrzeit auf einer Uhr. Jedes Fenster ist eine öffentliche Toilette aus der Liste der jeweiligen Stadt.",
    heading: "Nach Einbruch der Dunkelheit",
    text: "Jede Stadt mit ihrer eigenen Liste, zur selben Stunde. Um die Uhr zu bewegen, braucht die Seite JavaScript.",
  },
  how: {
    title:
      "Woher wir das wissen: die Regeln, die Listen und die Zahlen hinter Minutes to go",
    description:
      "Was „laut\u00a0Liste geöffnet“ heißt, wie ein Fußweg gemessen wird, woher die Liste jeder Stadt kommt, wie alt sie ist und was daran bekanntermaßen nicht stimmt.",
  },
};
