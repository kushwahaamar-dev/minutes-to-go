export const know = {
  city: {
    title: (name: string) =>
      `Öffentliche Toiletten in ${name}, die laut\u00a0Liste spät noch geöffnet sind`,
    description: (name: string, count: string, time: string, day: string) =>
      `Laut der Liste, die ${name} selbst führt, sind am ${day} um ${time}\u00a0Uhr ${count} öffentliche Toiletten geöffnet. Die Zahl für jede Stunde dieses Tages, dazu jede Toilette mit Adresse und Öffnungszeiten.`,
    heading: (name: string) =>
      `Öffentliche Toiletten in ${name}, die laut\u00a0Liste spät noch geöffnet sind`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `Die Liste von ${name}, geführt von ${owner}, enthält ${listed} öffentliche Toiletten. Die Tabellen unten zeigen, was darin für ${day} steht, den nächsten Mittwoch ohne Feiertag.`,
    howLink: "Woher wir das wissen",
    byHour: (day: string) =>
      `Laut\u00a0Liste geöffnete Toiletten, Stunde für Stunde, am ${day}`,
    hour: "Uhrzeit",
    listedAsOpen: "Laut\u00a0Liste geöffnet",
    hoursNotKnown: "Zeiten unbekannt",
    lateTitle: (time: string, day: string) =>
      `Am ${day} um ${time}\u00a0Uhr laut\u00a0Liste geöffnet`,
    nameCol: "Name",
    whereCol: "Ort",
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
