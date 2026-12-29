import type { Format } from "../format.ts";
import { beforeTime, laterDay } from "../later.ts";
import { NOTES } from "./notes.ts";

/** Das Ende einer Zeitspanne: der Tag endet um Mitternacht, nicht um "24:00 Uhr". */
const endText = (f: Format, end: number) =>
  end === 1440 ? "Mitternacht" : `${f.time(end)}\u00a0Uhr`;

const untilText = (f: Format, until: number, today: string) =>
  until > 1440
    ? `${beforeTime(laterDay(f, until, today) ?? "morgen")} ${f.time(until)}\u00a0Uhr`
    : endText(f, until);

const walk = (minutes: number, distance: string) => `${minutes}\u00a0Min., ${distance}`;

const minutesOf = (n: number) => `${n}\u00a0${n === 1 ? "Minute" : "Minuten"}`;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const corner = {
  title: "Dieser Ort",
  at: (first: string, second: string | null) =>
    second ? `${first} Ecke ${second}` : first,
  late: (minutes: number) =>
    `Bis man dort ankommt, ist laut\u00a0Liste innerhalb von ${minutes}\u00a0Minuten keine Toilette mehr geöffnet.`,
  leaveBy: (time: string) => `Spätester Aufbruch: ${time}, um rechtzeitig dort zu sein.`,
  nearest: (walk: number, name: string) =>
    `Die nächste laut\u00a0Liste geöffnete Toilette ist ${minutesOf(walk)} zu Fuß entfernt: ${name}.`,
  beyond: (minutes: number) =>
    `Das ist mehr als die eingestellten ${minutes}\u00a0Minuten.`,
  nearerUnsure: (walk: number, name: string) =>
    `Eine nähere Toilette, ${minutesOf(walk)} entfernt, hat unbekannte Öffnungszeiten: ${name}.`,
  nearerSilent: (walk: number, what: string, name: string) =>
    `Eine nähere Toilette, ${minutesOf(walk)} entfernt, ist laut\u00a0Liste geöffnet, aber über ${what} sagt die Liste nichts: ${name}.`,
  nothingNear:
    "Von hier aus ist keine laut\u00a0Liste geöffnete Toilette rechtzeitig zu Fuß zu erreichen.",
  withoutFilter: (filter: string, far: number, walk: number, name: string) =>
    `Mit dem Filter „${filter}“ ist laut\u00a0Liste innerhalb von ${far}\u00a0Minuten von hier keine Toilette geöffnet. Ohne ihn ist die nächste ${minutesOf(walk)} zu Fuß entfernt: ${name}.`,
  startsAway: (distance: string) =>
    `Der Weg beginnt an der nächsten Straße, ${distance} vom gewählten Ort entfernt.`,
  startsAwaySteps: (distance: string) =>
    `Bei eingeschaltetem Filter für stufenlosen Zugang führen die Straßen am gewählten Ort nirgendwohin. Der Weg beginnt ${distance} entfernt, an der nächsten Straße, die weiterführt.`,
  startsAwayIsland: (distance: string) =>
    `Die Straße am gewählten Ort ist von den übrigen abgeschnitten. Der Weg beginnt ${distance} entfernt, an der nächsten Straße, die mit dem Rest verbunden ist.`,
  noStreet: "In der Nähe dieses Ortes kennen wir keine Straße.",
  working: "Dieser Ort wird berechnet.",
  day: (minutes: number, spans: string) =>
    `Laut\u00a0Liste ist an diesem Tag ${spans} innerhalb von ${minutes}\u00a0Minuten eine Toilette geöffnet.`,
  span: (f: Format, from: number, to: number) =>
    from === 0 && to === 1440
      ? "rund um die Uhr"
      : `von ${f.time(from)} bis ${endText(f, to)}`,
  list: "Nächste Toiletten",
  walk,
  way: "Der Weg ist auf der Karte eingezeichnet.",
  wayWithSteps: "Der Weg ist auf der Karte eingezeichnet. Er hat Stufen.",
  ways: {
    title: "Der Weg in Worten",
    titleTo: (name: string) => `Der Weg zu ${name} in Worten`,
    compass: [
      "Norden",
      "Nordosten",
      "Osten",
      "Südosten",
      "Süden",
      "Südwesten",
      "Westen",
      "Nordwesten",
    ],
    on: (name: string) => `auf ${name}`,
    onKind: {
      street: "auf einer Straße ohne Namen",
      main: "auf einer Hauptstraße ohne Namen",
      path: "auf einem Weg",
      steps: "auf einer Treppe",
      square: "über einen Platz",
      bridge: "über eine Brücke",
    },
    into: (name: string) => `auf ${name}`,
    intoKind: {
      street: "in eine Straße ohne Namen",
      main: "auf eine Hauptstraße ohne Namen",
      path: "auf einen Weg",
      steps: "auf eine Treppe",
      square: "auf einen Platz",
      bridge: "auf eine Brücke",
    },
    start: (direction: string, where: string, distance: string) =>
      `${capital(where)} ${distance} nach ${direction} gehen.`,
    turns: {
      straight: "Weiter",
      slightLeft: "Leicht links halten",
      slightRight: "Leicht rechts halten",
      left: "Links abbiegen",
      right: "Rechts abbiegen",
      sharpLeft: "Scharf links abbiegen",
      sharpRight: "Scharf rechts abbiegen",
      back: "Umkehren",
    },
    then: (turn: string, where: string | null, distance: string) =>
      where ? `${turn} ${where}, ${distance}.` : `${turn}, ${distance}.`,
    steps: (turn: string | null, name: string | null, distance: string) =>
      `${turn ? `${turn} und die` : "Die"} Treppe${name ? ` auf ${name}` : ""} nehmen, ${distance}.`,
    side: { left: "links", right: "rechts", ahead: "geradeaus" },
    arrive: {
      left: "Sie liegt links.",
      right: "Sie liegt rechts.",
      ahead: "Sie liegt geradeaus.",
      here: "Das Ziel ist erreicht.",
    },
    door: (distance: string, side: string) =>
      `Der Eingang liegt ${distance} weiter, ${side}.`,
    close: (distance: string, side: string) =>
      `Sie liegt ${distance} von hier entfernt, ${side}.`,
  },
  state: {
    open: (until: string | null) =>
      until
        ? `Laut\u00a0Liste geöffnet bis ${until}`
        : "Laut\u00a0Liste rund um die Uhr geöffnet",
    unsure: "Öffnungszeiten unbekannt",
    shut: "Laut\u00a0Liste geschlossen",
    out: "Laut\u00a0Liste außer Betrieb",
  },
  silent: (what: string) => `Laut\u00a0Liste geöffnet. Nichts über ${what}`,
  openLate: (until: string) =>
    `Laut\u00a0Liste geöffnet bis ${until}, das reicht nicht bis zur Ankunft`,
  untilText,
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
    petrol: "Tankstelle",
    snackbar: "Imbiss oder Kiosk",
    cafe: "Café oder Restaurant",
    bus: "Busbahnhof",
    plaza: "Privater Platz",
    sports: "Sportstätte",
    other: "Toilette",
  },
  kindWith: (kind: string, term: string) => `${kind} (${term})`,
  kindNote: {
    plaza: "Ein öffentlicher Raum in einem privaten Gebäude.",
  },
  openUntil: (until: string) => `Laut\u00a0Liste geöffnet bis ${until}.`,
  openLate: (until: string) =>
    `Laut\u00a0Liste geöffnet bis ${until}, das reicht nicht für den Weg von hier.`,
  openAlways: "Laut\u00a0Liste rund um die Uhr geöffnet.",
  shutUntil: (at: string) =>
    `Laut\u00a0Liste geschlossen. Ab ${at} ist sie laut\u00a0Liste geöffnet.`,
  shut: "Laut\u00a0Liste geschlossen.",
  out: "Laut\u00a0Liste außer Betrieb.",
  unsure:
    "Für diesen Zeitpunkt nennt die Liste keine Öffnungszeiten, die wir lesen können.",
  onlyMapped:
    "Nur bei OpenStreetMap, nicht in der Liste der Stadt. Ihre Öffnungszeiten sind unbekannt.",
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
  listSays: { yes: "Ja, laut Liste", no: "Nein, laut Liste" },
  noList:
    "Keine Liste sagt, ob eine Toilette einen Schlüssel braucht oder heute außer Betrieb ist. Wir sagen es auch nicht.",
  free: "Kostenlos",
  notFree: "Kostenpflichtig",
  walk,
  access: {
    public: "Alle",
    ask: "Beim Personal nachfragen",
    customers: "Nur für Kundschaft",
  },
  accessUnsaid: "Die Liste sagt nicht, wer sie nutzen darf.",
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
      from === 0 && to === 1440
        ? "Rund um die Uhr"
        : `${f.time(from)} bis ${to > 1440 ? `${f.time(to)}\u00a0Uhr am nächsten Tag` : endText(f, to)}`,
    season: (f: Format, from: string, to: string) =>
      `${f.monthDay(from)} bis ${f.monthDay(to)}`,
    outsideShut: "Außerhalb dieser Zeiten ist sie laut\u00a0Liste geschlossen.",
    outsideUnsure:
      "Für diese Jahreszeit erwähnt die Liste spätere Öffnungszeiten, ohne zu sagen, wann.",
    holidays: {
      same: "Diese Zeiten gelten auch an Feiertagen.",
      shut: "An Feiertagen geschlossen.",
      none: "Die Liste sagt nicht, was an Feiertagen gilt. An diesen Tagen zeigen wir jede Toilette als „Öffnungszeiten unbekannt“, außer denen, die laut\u00a0Liste rund um die Uhr geöffnet sind.",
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
    note: (words: string) => NOTES[words] ?? "",
    verdicts: {
      confirmed: "hat die Öffnungszeiten bestätigt",
      contradicted:
        "nannte andere Zeiten, deshalb zählt diese Toilette nicht als laut\u00a0Liste geöffnet",
      "nothing found": "fand nichts, was sie bestätigt oder widerlegt",
    },
  },
  osm: {
    title: "OpenStreetMap",
    differs: (hours: string) =>
      `OpenStreetMap nennt für diesen Ort andere Zeiten: ${hours}. Die Hervorhebung folgt der Liste der Stadt.`,
    same: (hours: string) =>
      `OpenStreetMap nennt für diesen Ort dieselben Zeiten: ${hours}. Dort kann jeder mitschreiben, deshalb zählt es nicht als zweite Quelle.`,
    unread: (hours: string) =>
      `OpenStreetMap nennt für diesen Ort diese Zeiten: ${hours}. Mit der Liste vergleichen konnten wir sie nicht.`,
    link: "Bei OpenStreetMap ansehen",
  },
  listPage: "Seite der Liste zu diesem Eintrag",
  report: "Der Stadt einen Fehler melden",
  noReport:
    "Wir haben keine Seite gefunden, die jemanden erreicht, der diese Liste führt. Die Seite der Liste selbst:",
  back: "Zurück zu diesem Ort",
};
