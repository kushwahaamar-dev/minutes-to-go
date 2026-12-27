import type { Format } from "../format.ts";
import { alle } from "./time.ts";

const bagni = (f: Format, n: number) => f.plural(n, { one: "bagno", other: "bagni" });

export const clock = {
  countRest: (f: Format, open: number, listed: number) =>
    `su ${f.number(listed)} ${bagni(f, listed)} ${open === 1 ? "è indicato come aperto" : "sono indicati come aperti"}`,
  // "alle" goes with the time, so that a line never ends on it.
  atTime: (time: string) => alle(time).replace(" ", "\u00a0"),
  // Italian cannot put "dal" in front of "meno dell'1%", so the share opens its own sentence.
  shareRest: (minutes: number) =>
    `delle strade è a ${minutes} minuti a piedi o meno da uno.`,
  shareFrom: "",
  showOpen: (f: Format, open: number) =>
    open === 1
      ? "Mostra sulla mappa il bagno indicato come aperto"
      : `Mostra sulla mappa i ${f.number(open)} bagni indicati come aperti`,
  legend: {
    open: "aperto in elenco",
    unsure: "orari non noti",
    rest: "nessuno aperto in elenco",
  },
  age: (days: number) => `L'elenco ha ${days.toLocaleString("it")} giorni.`,
  dead: (days: number) =>
    `L'elenco ha ${days.toLocaleString("it")} giorni, quindi nessuna strada viene evidenziata.`,
  slider: "Ora del giorno",
  sliderValue: (f: Format, time: string, open: number, listed: number) =>
    `${time}, ${f.number(open)} su ${f.number(listed)} ${bagni(f, listed)} indicati come aperti`,
  play: "Fai scorrere il giorno",
  stop: "Ferma",
  now: "Adesso",
  nowThere: (city: string, time: string) => `Adesso a ${city} sono le ${time}.`,
  filters: "Filtri",
  here: "Il giorno di questo angolo: linea piena quando entro la distanza c'è un bagno indicato come aperto, tratteggiata quando ce ne sono solo con orari non noti",
  unit: (f: Format, n: number) =>
    `1 quadrato corrisponde a ${f.number(n)} ${bagni(f, n)}.`,
  day: "Giorno",
  days: "Scegli un giorno",
  today: "Oggi",
  tomorrow: "Domani",
  closeDays: "Chiudi",
  square: (day: string, holiday: string | null) => (holiday ? `${day}, ${holiday}` : day),
  holidayOn: (day: string, name: string) =>
    `${day.charAt(0).toLocaleUpperCase("it")}${day.slice(1)}: ${name}.`,
  holiday: (name: string) => `Giorno festivo: ${name}.`,
  holidayName: (name: string) => HOLIDAYS[name] ?? name,
  nothingAtAll: "In questo giorno nessun bagno è indicato come aperto.",
  flat: (f: Format, low: number, high: number) =>
    low === high
      ? `${f.number(high)} ${bagni(f, high)} ${high === 1 ? "è indicato come aperto" : "sono indicati come aperti"} tutto il giorno.`
      : `Nel corso del giorno i bagni indicati come aperti vanno da ${f.number(low)} a ${f.number(high)}.`,
  fewer: (f: Format, n: number, from: number, to: number) =>
    n === 1
      ? `Alle ${f.time(to)} è indicato come aperto un bagno in meno rispetto alle ${f.time(from)}.`
      : `Alle ${f.time(to)} sono indicati come aperti ${f.number(n)} bagni in meno rispetto alle ${f.time(from)}.`,
  more: (f: Format, n: number, from: number, to: number) =>
    n === 1
      ? `Alle ${f.time(to)} è indicato come aperto un bagno in più rispetto alle ${f.time(from)}.`
      : `Alle ${f.time(to)} sono indicati come aperti ${f.number(n)} bagni in più rispetto alle ${f.time(from)}.`,
  forward: (f: Format, from: number, to: number) =>
    `Alle ${f.time(from)} le lancette vanno avanti: l'intervallo tra le ${f.time(from)} e le ${f.time(to)} non esiste.`,
  back: (f: Format, from: number, to: number) =>
    `Alle ${f.time(to)} le lancette tornano indietro: l'intervallo tra le ${f.time(from)} e le ${f.time(to)} si ripete, e il disegno lo mostra una volta sola.`,
};

/** Public holidays as the code names them in English, in the words an Italian reader knows them by. */
const HOLIDAYS: Record<string, string> = {
  "New Year's Day": "Capodanno",
  "Day after New Year's Day": "Giorno dopo Capodanno",
  Epiphany: "Epifania",
  "Good Friday": "Venerdì Santo",
  "Day after Good Friday": "Giorno dopo il Venerdì Santo",
  "Easter Sunday": "Pasqua",
  "Easter Monday": "Lunedì dell'Angelo",
  "Labour Day": "Festa del Lavoro",
  "Labor Day": "Festa del Lavoro",
  Christmas: "Natale",
  "Victory in Europe Day": "Giorno della Vittoria in Europa",
  "Ascension Day": "Ascensione",
  "Whit Sunday": "Pentecoste",
  "Whit Monday": "Lunedì di Pentecoste",
  "Corpus Christi": "Corpus Domini",
  "Bastille Day": "Presa della Bastiglia",
  Assumption: "Assunzione",
  "All Saints' Day": "Ognissanti",
  "Armistice Day": "Anniversario dell'armistizio",
  "Immaculate Conception": "Immacolata Concezione",
  "Christmas Day": "Natale",
  "Second Christmas Day": "Secondo giorno di Natale",
  "St Stephen's Day": "Santo Stefano",
  "Boxing Day": "Santo Stefano",
  "Reformation Day": "Giorno della Riforma",
  "German Unity Day": "Giorno dell'Unità tedesca",
  "National Day": "Festa nazionale",
  "State Holiday": "Festa statale",
  "International Women's Day": "Giornata internazionale della donna",
  "Martin Luther King Jr. Day": "Giorno di Martin Luther King",
  "Washington's Birthday": "Compleanno di Washington",
  "Presidents' Day": "Giorno dei Presidenti",
  "Memorial Day": "Memorial Day",
  Juneteenth: "Juneteenth",
  "Independence Day": "Giorno dell'Indipendenza",
  "Columbus Day": "Columbus Day",
  "Indigenous Peoples Day and Italian American Heritage Day":
    "Giorno dei popoli indigeni e dell'eredità italoamericana",
  "Veterans Day": "Giorno dei Veterani",
  "Thanksgiving Day": "Giorno del Ringraziamento",
  "Day after Thanksgiving": "Giorno dopo il Ringraziamento",
  "Election Day": "Giorno delle elezioni",
  "King's Birthday": "Compleanno del Re",
  "Australia Day": "Australia Day",
  "Anzac Day": "Anzac Day",
  "Waitangi Day": "Waitangi Day",
  Matariki: "Matariki",
  "Wellington Anniversary Day": "Anniversario di Wellington",
};
