import type { Format } from "../format.ts";

const toilets = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "Toilette", other: "Toiletten" })}`;

/** Namen der Feiertage. Was kein deutsches Wort hat, bleibt, wie es die Stadt nennt. */
const HOLIDAYS: Record<string, string> = {
  "New Year's Day": "Neujahr",
  "Martin Luther King Jr. Day": "Martin-Luther-King-Tag",
  "Washington's Birthday": "Washingtons Geburtstag",
  "Presidents' Day": "Presidents' Day",
  "Memorial Day": "Memorial Day",
  Juneteenth: "Juneteenth",
  "Independence Day": "Unabhängigkeitstag",
  "Labor Day": "Labor Day",
  "Columbus Day": "Columbus Day",
  "Veterans Day": "Veterans Day",
  "Thanksgiving Day": "Thanksgiving",
  "Christmas Day": "1. Weihnachtstag",
  Christmas: "Weihnachten",
  "Election Day": "Wahltag",
  "Easter Monday": "Ostermontag",
  "Labour Day": "Tag der Arbeit",
  "Victory in Europe Day": "Tag des Sieges 1945",
  "Ascension Day": "Christi Himmelfahrt",
  "Whit Monday": "Pfingstmontag",
  "Bastille Day": "Nationalfeiertag",
  Assumption: "Mariä Himmelfahrt",
  "All Saints' Day": "Allerheiligen",
  "Armistice Day": "Waffenstillstand 1918",
  "Good Friday": "Karfreitag",
  "German Unity Day": "Tag der Deutschen Einheit",
  "Second Christmas Day": "2. Weihnachtstag",
  "International Women's Day": "Internationaler Frauentag",
  Epiphany: "Heilige Drei Könige",
  "Corpus Christi": "Fronleichnam",
  "Easter Sunday": "Ostersonntag",
  "State Holiday": "Staatsfeiertag",
  "Whit Sunday": "Pfingstsonntag",
  "National Day": "Nationalfeiertag",
  "Immaculate Conception": "Mariä Empfängnis",
  "St Stephen's Day": "Stephanitag",
  "Reformation Day": "Reformationstag",
  "Indigenous Peoples Day and Italian American Heritage Day":
    "Indigenous Peoples Day und Italian American Heritage Day",
  "Day after Thanksgiving": "Tag nach Thanksgiving",
  "Day after New Year's Day": "Tag nach Neujahr",
  "Wellington Anniversary Day": "Wellington Anniversary Day",
  "Waitangi Day": "Waitangi Day",
  "Anzac Day": "Anzac Day",
  "King's Birthday": "Geburtstag des Königs",
  Matariki: "Matariki",
  "Boxing Day": "Boxing Day",
  "Australia Day": "Australia Day",
  "Day after Good Friday": "Karsamstag",
  "Royal Queensland Show Day (Brisbane)": "Royal Queensland Show (Brisbane)",
  Capodanno: "Neujahr",
  Epifania: "Heilige Drei Könige",
  Pasqua: "Ostersonntag",
  "Lunedì dell'Angelo": "Ostermontag",
  "Anniversario della Liberazione": "Tag der Befreiung",
  "Festa del Lavoro": "Tag der Arbeit",
  "Festa della Repubblica": "Tag der Republik",
  Assunzione: "Mariä Himmelfahrt",
  "San Francesco d'Assisi e San Petronio": "Franz von Assisi und Petronius",
  Ognissanti: "Allerheiligen",
  "Immacolata Concezione": "Mariä Empfängnis",
  Natale: "Weihnachten",
  "Santo Stefano": "Stephanitag",
};

export const clock = {
  countRest: (f: Format, open: number, listed: number) =>
    `von ${toilets(f, listed)} ${open === 1 ? "ist" : "sind"} laut\u00a0Liste geöffnet um`,
  atTime: (time: string) => `${time}\u00a0Uhr`,
  shareFrom: "Von",
  shareRest: (minutes: number) =>
    `der Straßen aus sind es höchstens ${minutes}\u00a0Minuten zu Fuß bis zu einer dieser Toiletten.`,
  showOpen: (f: Format, open: number) =>
    open === 1
      ? "Die laut\u00a0Liste geöffnete Toilette auf der Karte zeigen"
      : `Die ${f.number(open)} laut\u00a0Liste geöffneten Toiletten auf der Karte zeigen`,
  legend: {
    open: "laut\u00a0Liste geöffnet",
    unsure: "Zeiten unbekannt",
    rest: "laut\u00a0Liste nichts geöffnet",
  },
  age: (days: number) => `Die Liste ist ${days.toLocaleString("de")} Tage alt.`,
  dead: (days: number) =>
    `Die Liste ist ${days.toLocaleString("de")} Tage alt, deshalb ist keine Straße hervorgehoben.`,
  slider: "Uhrzeit",
  sliderValue: (f: Format, time: string, open: number, listed: number) =>
    `${time}\u00a0Uhr, ${f.number(open)} von ${toilets(f, listed)} laut\u00a0Liste geöffnet`,
  play: "Tag abspielen",
  stop: "Stopp",
  now: "Jetzt",
  nowThere: (city: string, time: string) => `In ${city} ist es jetzt ${time}\u00a0Uhr.`,
  filters: "Filter",
  here: "Der Tag an diesem Ort: durchgezogen, wenn in Reichweite eine Toilette laut\u00a0Liste geöffnet ist, gestrichelt, wenn nur die Öffnungszeiten unbekannt sind",
  unit: (f: Format, n: number) =>
    `1 Quadrat steht für ${f.plural(n, { one: "eine Toilette", other: `${f.number(n)} Toiletten` })}.`,
  day: "Tag",
  days: "Tag wählen",
  today: "Heute",
  tomorrow: "Morgen",
  closeDays: "Schließen",
  square: (day: string, holiday: string | null) => (holiday ? `${day}, ${holiday}` : day),
  holidayName: (name: string) => HOLIDAYS[name] ?? name,
  holidayOn: (day: string, name: string) => `${day}: ${name}.`,
  holiday: (name: string) => `Feiertag: ${name}.`,
  nothingAtAll: "An diesem Tag ist laut\u00a0Liste keine Toilette geöffnet.",
  flat: (f: Format, low: number, high: number) =>
    low === high
      ? `${f.number(high)} ${high === 1 ? "ist" : "sind"} den ganzen Tag laut\u00a0Liste geöffnet.`
      : `Im Lauf des Tages sind laut\u00a0Liste zwischen ${f.number(low)} und ${f.number(high)} geöffnet.`,
  fewer: (f: Format, n: number, from: number, to: number) =>
    `Um ${f.time(to)}\u00a0Uhr ${n === 1 ? "ist" : "sind"} laut\u00a0Liste ${f.number(n)} weniger geöffnet als um ${f.time(from)}\u00a0Uhr.`,
  more: (f: Format, n: number, from: number, to: number) =>
    `Um ${f.time(to)}\u00a0Uhr ${n === 1 ? "ist" : "sind"} laut\u00a0Liste ${f.number(n)} mehr geöffnet als um ${f.time(from)}\u00a0Uhr.`,
  forward: (f: Format, from: number, to: number) =>
    `Um ${f.time(from)}\u00a0Uhr werden die Uhren auf ${f.time(to)}\u00a0Uhr vorgestellt: Die Zeit von ${f.time(from)} bis ${f.time(to)}\u00a0Uhr gibt es nicht.`,
  back: (f: Format, from: number, to: number) =>
    `Um ${f.time(to)}\u00a0Uhr werden die Uhren auf ${f.time(from)}\u00a0Uhr zurückgestellt: Die Zeit von ${f.time(from)} bis ${f.time(to)}\u00a0Uhr kommt zweimal vor und ist nur einmal gezeichnet.`,
};
