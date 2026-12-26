import type { Format } from "../format.ts";

/** Das Ende einer Zeitspanne: der Tag endet um Mitternacht, nicht um "24:00 Uhr". */
const endText = (f: Format, end: number) =>
  end === 1440 ? "Mitternacht" : `${f.time(end)} Uhr`;

const untilText = (f: Format, until: number) =>
  until > 1440 ? `morgen ${f.time(until)} Uhr` : endText(f, until);

const walk = (minutes: number, distance: string) => `${minutes} Min., ${distance}`;

const minutesOf = (n: number) => `${n} ${n === 1 ? "Minute" : "Minuten"}`;

export const corner = {
  title: "Dieser Ort",
  at: (first: string, second: string | null) =>
    second ? `${first} Ecke ${second}` : first,
  open: (f: Format, minutes: number, until: number | null) =>
    until === null
      ? `Von hier aus ist in höchstens ${minutes} Minuten zu Fuß eine Toilette zu erreichen, die laut Liste rund um die Uhr geöffnet ist.`
      : `Von hier aus ist in höchstens ${minutes} Minuten zu Fuß eine Toilette zu erreichen, die laut Liste bis ${untilText(f, until)} geöffnet ist.`,
  none: (minutes: number, time: string) =>
    `Um ${time} Uhr ist laut Liste in höchstens ${minutes} Minuten zu Fuß von hier keine Toilette geöffnet.`,
  late: (minutes: number) =>
    `Bis man dort ankommt, ist laut Liste keine Toilette im Umkreis von ${minutes} Minuten mehr geöffnet.`,
  leaveBy: (time: string) => `Spätester Aufbruch: ${time}, um rechtzeitig dort zu sein.`,
  nearest: (walk: number, name: string) =>
    `Die nächste laut Liste geöffnete Toilette ist ${minutesOf(walk)} zu Fuß entfernt: ${name}.`,
  nothingNear:
    "Von hier aus ist keine laut Liste geöffnete Toilette rechtzeitig zu Fuß zu erreichen.",
  noStreet: "In der Nähe dieses Ortes kennen wir keine Straße.",
  working: "Dieser Ort wird berechnet.",
  day: (minutes: number, spans: string) =>
    `An diesem Tag gibt es ${spans} eine Toilette, die laut Liste geöffnet und von hier aus in höchstens ${minutes} Minuten zu Fuß zu erreichen ist.`,
  dayNever: (minutes: number) =>
    `An diesem Tag ist laut Liste in höchstens ${minutes} Minuten zu Fuß von hier keine Toilette geöffnet.`,
  dayAll: "ganztägig",
  span: (f: Format, from: number, to: number) =>
    `von ${f.time(from)} bis ${endText(f, to)}`,
  list: "Nächste Toiletten",
  walk,
  way: "Der Weg ist auf der Karte eingezeichnet.",
  wayWithSteps: "Der Weg ist auf der Karte eingezeichnet. Er hat Stufen.",
  state: {
    open: (until: string | null) =>
      until ? `Laut Liste geöffnet bis ${until}` : "Laut Liste rund um die Uhr geöffnet",
    unsure: "Öffnungszeiten unbekannt",
    shut: "Laut Liste geschlossen",
    out: "Laut Liste außer Betrieb",
  },
  openLate: (until: string) =>
    `Laut Liste geöffnet bis ${until}, das reicht nicht bis zur Ankunft`,
  untilText,
  nextDay: "morgen",
  onlyMapped: "Nur bei OpenStreetMap",
};

export const toilet = {
  kinds: {
    street: "Straßentoilette",
    park: "Park",
    library: "Bibliothek",
    station: "Bahnhof",
    market: "Markt",
    cemetery: "Friedhof",
    building: "Gebäude",
    other: "Toilette",
  },
  openUntil: (until: string) => `Laut Liste geöffnet bis ${until}.`,
  openLate: (until: string) =>
    `Laut Liste geöffnet bis ${until}, das reicht nicht für den Weg von hier.`,
  openAlways: "Laut Liste rund um die Uhr geöffnet.",
  shutUntil: (at: string) =>
    `Laut Liste geschlossen. Ab ${at} ist sie laut Liste geöffnet.`,
  shut: "Laut Liste geschlossen.",
  out: "Laut Liste außer Betrieb.",
  unsure:
    "Für diesen Zeitpunkt nennt die Liste keine Öffnungszeiten, die wir lesen können.",
  onlyMapped:
    "Nur bei OpenStreetMap, nicht in der Liste der Stadt. Wann sie geöffnet ist, steht in keiner Liste.",
  facts: {
    walk: "Fußweg von hier",
    price: "Preis",
    stepFree: "Stufenloser Zugang",
    baby: "Wickeltisch",
    who: "Wer sie nutzen darf",
  },
  yes: "Ja",
  no: "Nein",
  unknown: "Die Liste sagt dazu nichts",
  free: "Kostenlos",
  notFree: "Kostenpflichtig",
  walk,
  access: {
    public: "Alle",
    ask: "Beim Personal nachfragen",
    customers: "Nur für Kundschaft",
  },
  takeMe: {
    label: "Route öffnen",
    says: {
      apple:
        "Öffnet Apple Karten mit einer Fußgängerroute zu dieser Toilette. Vor dem Antippen wird nichts gesendet.",
      phone:
        "Öffnet die Karten-App des Telefons an dieser Toilette. Vor dem Antippen wird nichts gesendet.",
      osm: "Öffnet OpenStreetMap an dieser Toilette. Vor dem Antippen wird nichts gesendet.",
    },
  },
  hours: {
    title: "Öffnungszeiten",
    cityWords: "So steht es bei der Stadt",
    ourReading: "So lesen wir es",
    none: "Die Liste nennt keine Öffnungszeiten.",
    unread: "Diese Zeiten konnten wir nicht lesen, deshalb werden sie nicht verwendet.",
    shut: "Geschlossen",
    unclear: "Die Liste sagt dazu nichts",
    days: (f: Format, from: number, to: number) =>
      from === to ? f.weekday(from) : `${f.weekday(from)} bis ${f.weekday(to)}`,
    span: (f: Format, from: number, to: number) =>
      `${f.time(from)} bis ${to > 1440 ? `${f.time(to)} Uhr am nächsten Tag` : endText(f, to)}`,
    season: (f: Format, from: string, to: string) =>
      `${f.monthDay(from)} bis ${f.monthDay(to)}`,
    outsideShut: "Außerhalb dieser Zeiten ist sie laut Liste geschlossen.",
    outsideUnsure:
      "Für diese Jahreszeit erwähnt die Liste spätere Öffnungszeiten, ohne zu sagen, wann.",
    holidays: {
      same: "Diese Zeiten gelten auch an Feiertagen.",
      shut: "An Feiertagen geschlossen.",
      none: "Die Liste sagt nicht, was an Feiertagen gilt. An diesen Tagen zeigen wir jede Toilette mit „Öffnungszeiten unbekannt“, außer denen, die laut Liste rund um die Uhr geöffnet sind.",
    },
    noSeason:
      "Für dieses Datum nennt die Liste keine Zeiten, deshalb gilt die Toilette als geschlossen.",
  },
  sourceTitle: "Woher das stammt",
  urinal: "Nur ein Urinal. Wird nicht mitgezählt.",
  unjoined: "Diese Toilette ließ sich mit keiner begehbaren Straße verbinden.",
  from: (f: Format, title: string, owner: string, fetched: string) =>
    `Aus der Liste „${title}“, geführt von ${owner}. Abgerufen am ${f.date(fetched)}.`,
  touched: (f: Format, date: string) =>
    `Dieser Eintrag wurde zuletzt am ${f.date(date)} geändert.`,
  second: {
    title: "Eine zweite Quelle",
    checked: (f: Format, date: string) => `Geprüft am ${f.date(date)}:`,
    verdicts: {
      confirmed: "hat die Öffnungszeiten bestätigt",
      contradicted:
        "nannte andere Zeiten, deshalb zählt diese Toilette nicht als laut Liste geöffnet",
      "nothing found": "fand nichts, was sie bestätigt oder widerlegt",
    },
  },
  osm: {
    title: "OpenStreetMap",
    differs: (hours: string) =>
      `OpenStreetMap nennt für diesen Ort andere Zeiten: ${hours}. Die Hervorhebung folgt der Liste der Stadt.`,
    same: (hours: string) =>
      `OpenStreetMap nennt für diesen Ort dieselben Zeiten: ${hours}.`,
    unread: (hours: string) =>
      `OpenStreetMap nennt für diesen Ort diese Zeiten: ${hours}. Mit der Liste vergleichen konnten wir sie nicht.`,
    link: "Bei OpenStreetMap ansehen",
  },
  listPage: "Seite der Liste zu diesem Eintrag",
  report: "Der Stadt einen Fehler melden",
  noReport:
    "Diese Liste hat keine Seite für Korrekturen. Sie gehören an die Stelle der Stadt, die die Liste führt.",
  back: "Zurück zu diesem Ort",
};
