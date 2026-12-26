import type { Format } from "../format.ts";

const toilets = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "Toilette", other: "Toiletten" })}`;

export const clock = {
  countRest: (f: Format, open: number, listed: number) =>
    `von ${toilets(f, listed)} ${open === 1 ? "ist" : "sind"} laut Liste geöffnet um`,
  atTime: (time: string) => `${time} Uhr`,
  shareFrom: "Von",
  shareRest: (minutes: number) =>
    `der Straßen aus sind es höchstens ${minutes} Minuten zu Fuß bis zu einer dieser Toiletten.`,
  showOpen: (f: Format, open: number) =>
    open === 1
      ? "Die laut Liste geöffnete Toilette auf der Karte zeigen"
      : `Die ${f.number(open)} laut Liste geöffneten Toiletten auf der Karte zeigen`,
  legend: {
    open: "laut Liste geöffnet",
    unsure: "Zeiten unbekannt",
    rest: "laut Liste nichts geöffnet",
  },
  age: (days: number) => `Die Liste ist ${days} Tage alt.`,
  dead: (days: number) =>
    `Die Liste ist ${days} Tage alt, deshalb ist keine Straße hervorgehoben.`,
  slider: "Uhrzeit",
  sliderValue: (f: Format, time: string, open: number, listed: number) =>
    `${time} Uhr, ${f.number(open)} von ${toilets(f, listed)} laut Liste geöffnet`,
  play: "Tag abspielen",
  stop: "Stopp",
  now: "Jetzt",
  nowThere: (city: string, time: string) => `In ${city} ist es jetzt ${time} Uhr.`,
  filters: "Filter",
  here: "Der Tag an diesem Ort: durchgezogen, wenn in Reichweite eine Toilette laut Liste geöffnet ist, gestrichelt, wenn nur die Öffnungszeiten unbekannt sind",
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
  nothingAtAll: "An diesem Tag ist laut Liste keine Toilette geöffnet.",
  flat: (f: Format, low: number, high: number) =>
    low === high
      ? `${f.number(high)} ${high === 1 ? "ist" : "sind"} den ganzen Tag laut Liste geöffnet.`
      : `Im Lauf des Tages sind laut Liste zwischen ${f.number(low)} und ${f.number(high)} geöffnet.`,
  fewer: (f: Format, n: number, from: number, to: number) =>
    `Um ${f.time(to)} Uhr ${n === 1 ? "ist" : "sind"} laut Liste ${f.number(n)} weniger geöffnet als um ${f.time(from)} Uhr.`,
  more: (f: Format, n: number, from: number, to: number) =>
    `Um ${f.time(to)} Uhr ${n === 1 ? "ist" : "sind"} laut Liste ${f.number(n)} mehr geöffnet als um ${f.time(from)} Uhr.`,
  forward: (f: Format, from: number, to: number) =>
    `Um ${f.time(from)} Uhr werden die Uhren auf ${f.time(to)} Uhr vorgestellt: Die Zeit von ${f.time(from)} bis ${f.time(to)} Uhr gibt es nicht.`,
  back: (f: Format, from: number, to: number) =>
    `Um ${f.time(to)} Uhr werden die Uhren auf ${f.time(from)} Uhr zurückgestellt: Die Zeit von ${f.time(from)} bis ${f.time(to)} Uhr kommt zweimal vor und ist nur einmal gezeichnet.`,
};
