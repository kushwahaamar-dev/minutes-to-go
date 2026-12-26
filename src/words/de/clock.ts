import type { Format } from "../format.ts";

const toilets = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "Toilette", other: "Toiletten" })}`;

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
  age: (days: number) => `Die Liste ist ${days} Tage alt.`,
  dead: (days: number) =>
    `Die Liste ist ${days} Tage alt, deshalb ist keine Straße hervorgehoben.`,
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
