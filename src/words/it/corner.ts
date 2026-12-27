import type { LineKind, State, ToiletKind } from "../../core/types.ts";
import type { Format } from "../format.ts";
import { dalle, endText, entro, fino, untilText } from "./time.ts";

/** How far a toilet is, in the corner's list and on the toilet's own card. */
const walk = (minutes: number, distance: string) => `${minutes} min, ${distance}`;

const minuti = (n: number) => `${n} ${n === 1 ? "minuto" : "minuti"}`;

export const corner = {
  title: "Questo angolo",
  at: (first: string, second: string | null) =>
    second ? `${first}, angolo ${second}` : first,
  late: (minutes: number) =>
    `Entro ${minuti(minutes)} a piedi da qui nessun bagno è ancora indicato come aperto quando ci arrivi.`,
  leaveBy: (time: string) => `Parti ${entro(time)} per arrivare in tempo.`,
  nearest: (walk: number, name: string) =>
    `Il bagno più vicino indicato come aperto è a ${minuti(walk)} a piedi: ${name}.`,
  beyond: (minutes: number) => `È oltre i ${minutes} minuti che hai scelto.`,
  nearerUnsure: (walk: number, name: string) =>
    `Uno più vicino, a ${minuti(walk)} a piedi, ha orari non noti: ${name}.`,
  nearerSilent: (walk: number, what: string, name: string) =>
    `Uno più vicino, a ${minuti(walk)} a piedi, è indicato come aperto, ma l'elenco non dice nulla su ${what}: ${name}.`,
  nothingNear: "Da qui nessun bagno indicato come aperto si raggiunge a piedi in tempo.",
  withoutFilter: (filter: string, far: number, walk: number, name: string) =>
    `Con «${filter}» attivo, entro ${minuti(far)} da qui nessun bagno è indicato come aperto. Senza, il più vicino è a ${minuti(walk)} a piedi: ${name}.`,
  startsAway: (distance: string) =>
    `Il percorso comincia sulla strada più vicina, a ${distance} dal punto che hai scelto.`,
  startsAwaySteps: (distance: string) =>
    `Con «senza gradini» attivo, le strade nel punto che hai scelto non portano da nessuna parte. Il percorso comincia a ${distance}, sulla strada più vicina che invece porta da qualche parte.`,
  startsAwayIsland: (distance: string) =>
    `La strada nel punto che hai scelto è isolata dalle altre. Il percorso comincia a ${distance}, sulla strada più vicina collegata al resto.`,
  noStreet: "Vicino a questo punto non conosciamo nessuna strada.",
  working: "Calcolo in corso.",
  day: (minutes: number, spans: string) =>
    `In questo giorno un bagno è indicato come aperto entro ${minuti(minutes)} a piedi da qui ${spans}.`,
  span: (f: Format, from: number, to: number) =>
    from === 0 && to === 1440
      ? "24 ore su 24"
      : `${dalle(f.time(from))} ${to === 1440 ? "a mezzanotte" : `alle ${f.time(to)}`}`,
  list: "Bagni più vicini",
  walk,
  way: "Il percorso è tracciato sulla mappa.",
  wayWithSteps: "Il percorso è tracciato sulla mappa. Ci sono dei gradini.",
  ways: {
    title: "Il percorso a parole",
    titleTo: (name: string) => `Il percorso verso ${name} a parole`,
    compass: [
      "nord",
      "nord-est",
      "est",
      "sud-est",
      "sud",
      "sud-ovest",
      "ovest",
      "nord-ovest",
    ],
    on: (name: string) => `su ${name}`,
    onKind: {
      street: "su una strada senza nome",
      main: "su una strada principale senza nome",
      path: "su un sentiero",
      steps: "sui gradini",
      square: "attraverso una piazza",
      bridge: "su un ponte",
    } satisfies Record<LineKind, string>,
    into: (name: string) => `su ${name}`,
    intoKind: {
      street: "su una strada senza nome",
      main: "su una strada principale senza nome",
      path: "su un sentiero",
      steps: "sui gradini",
      square: "in una piazza",
      bridge: "su un ponte",
    } satisfies Record<LineKind, string>,
    start: (direction: string, where: string, distance: string) =>
      `Vai verso ${direction} ${where} per ${distance}.`,
    turns: {
      straight: "Continua",
      slightLeft: "Svolta leggermente a sinistra",
      slightRight: "Svolta leggermente a destra",
      left: "Gira a sinistra",
      right: "Gira a destra",
      sharpLeft: "Gira bruscamente a sinistra",
      sharpRight: "Gira bruscamente a destra",
      back: "Torna indietro",
    },
    then: (turn: string, where: string | null, distance: string) =>
      where ? `${turn} ${where}, ${distance}.` : `${turn}, ${distance}.`,
    steps: (turn: string | null, name: string | null, distance: string) =>
      `${turn ? `${turn} e prendi` : "Prendi"} le scale${name ? ` su ${name}` : ""}, ${distance}.`,
    side: { left: "a sinistra", right: "a destra", ahead: "davanti a te" },
    arrive: {
      left: "Si trova a sinistra.",
      right: "Si trova a destra.",
      ahead: "È davanti a te.",
      here: "Sei sul posto.",
    },
    door: (distance: string, side: string) =>
      `La porta è ${distance} più avanti, ${side}.`,
    close: (distance: string, side: string) => `È a ${distance} da qui, ${side}.`,
  },
  state: {
    open: (until: string | null) =>
      until ? `Indicato come aperto ${fino(until)}` : "Indicato come aperto 24 ore su 24",
    unsure: "Orari non noti",
    shut: "Indicato come chiuso",
    out: "Indicato come fuori servizio",
  } satisfies Record<State, string | ((until: string | null) => string)>,
  silent: (what: string) => `Indicato come aperto. Niente su ${what}`,
  openLate: (until: string) =>
    `Indicato come aperto ${fino(until)}, cioè prima che tu possa arrivare`,
  untilText,
  nextDay: "domani",
  onlyMapped: "Solo su OpenStreetMap",
};

export const toilet = {
  kinds: {
    street: "Bagno in strada",
    park: "Parco",
    library: "Biblioteca",
    station: "Stazione",
    market: "Mercato",
    cemetery: "Cimitero",
    building: "Edificio",
    petrol: "Distributore di benzina",
    snackbar: "Chiosco o snack bar",
    cafe: "Bar o ristorante",
    bus: "Autostazione o capolinea",
    plaza: "Piazza privata",
    sports: "Impianto sportivo",
    other: "Bagno pubblico",
  } satisfies Record<ToiletKind, string>,
  kindWith: (kind: string, term: string) => `${kind} (${term})`,
  kindNote: {
    plaza: "Uno spazio pubblico dentro un edificio privato.",
  } as Partial<Record<ToiletKind, string>>,
  openUntil: (until: string) => `Indicato come aperto ${fino(until)}.`,
  openLate: (until: string) =>
    `Indicato come aperto ${fino(until)}, quindi prima che tu possa arrivarci dall'angolo.`,
  openAlways: "Indicato come aperto 24 ore su 24.",
  shutUntil: (at: string) =>
    `Indicato come chiuso. L'elenco lo dà come aperto ${dalle(at)}.`,
  shut: "Indicato come chiuso.",
  out: "Indicato come fuori servizio.",
  unsure: "L'elenco non dà, per questo momento, orari che sappiamo leggere.",
  onlyMapped:
    "Solo su OpenStreetMap, non nell'elenco della città. I suoi orari non sono noti.",
  facts: {
    walk: "A piedi dall'angolo",
    price: "Prezzo",
    stepFree: "Senza gradini",
    baby: "Fasciatoio",
    who: "Chi può usarlo",
  },
  yes: "Sì",
  no: "No",
  unknown: "L'elenco non lo dice",
  listSays: { yes: "Sì, dice l'elenco", no: "No, dice l'elenco" },
  noList:
    "Nessun elenco dice se un bagno richiede una chiave o se oggi è fuori servizio, e nemmeno noi.",
  free: "Gratuito",
  notFree: "A pagamento",
  walk,
  access: {
    public: "Chiunque",
    ask: "Chiedere al personale",
    customers: "Solo clienti",
  },
  accessUnsaid: "L'elenco non dice chi può usarlo.",
  takeMe: {
    label: "Portami lì",
    says: {
      apple:
        "Apre Apple Mappe con le indicazioni a piedi fino a questo bagno. Non viene inviato nulla prima che tu prema.",
      phone:
        "Apre l'app di mappe del tuo telefono su questo bagno. Non viene inviato nulla prima che tu prema.",
      osm: "Apre OpenStreetMap su questo bagno. Non viene inviato nulla prima che tu prema.",
    },
  },
  hours: {
    title: "Orari",
    cityWords: "Come li scrive la città",
    ourReading: "Come li leggiamo noi",
    none: "L'elenco non indica orari.",
    unread: "Non siamo riusciti a leggere questi orari, quindi non li usiamo.",
    shut: "Chiuso",
    unclear: "L'elenco non lo dice",
    days: (f: Format, from: number, to: number) =>
      from === to ? f.weekday(from) : `da ${f.weekday(from)} a ${f.weekday(to)}`,
    span: (f: Format, from: number, to: number) =>
      from === 0 && to === 1440
        ? "24 ore su 24"
        : `${dalle(f.time(from))} ${
            to > 1440
              ? `alle ${f.time(to)} del giorno dopo`
              : to === 1440
                ? "a mezzanotte"
                : `alle ${endText(f, to)}`
          }`,
    season: (f: Format, from: string, to: string) =>
      `dal ${f.monthDay(from)} al ${f.monthDay(to)}`,
    outsideShut: "Fuori da questi orari è indicato come chiuso.",
    outsideUnsure:
      "L'elenco accenna a orari più lunghi in questa stagione, ma non dice quali.",
    holidays: {
      same: "Questi orari restano gli stessi nei giorni festivi.",
      shut: "Chiuso nei giorni festivi.",
      none: "L'elenco non dice che cosa succede nei giorni festivi. In quei giorni gli orari risultano non noti per ogni bagno, tranne quelli indicati come aperti 24 ore su 24.",
    },
    noSeason: "Per questa data l'elenco non dà orari, quindi è indicato come chiuso.",
  },
  sourceTitle: "Da dove viene",
  urinal: "Solo orinatoio. Non viene contato.",
  unjoined:
    "Non siamo riusciti a collegare questo bagno a una strada percorribile a piedi.",
  from: (f: Format, title: string, owner: string, fetched: string) =>
    `Dall'elenco «${title}», a cura di ${owner}. Lo abbiamo scaricato il ${f.date(fetched)}.`,
  touched: (f: Format, date: string) =>
    `Questa voce è stata modificata l'ultima volta il ${f.date(date)}.`,
  second: {
    title: "Una seconda fonte",
    checked: (f: Format, date: string) => `Controllato il ${f.date(date)}:`,
    verdicts: {
      confirmed: "gli orari sono confermati",
      contradicted:
        "la fonte dà altri orari, quindi questo bagno non è contato tra quelli indicati come aperti",
      "nothing found": "non abbiamo trovato nulla che li confermi o li smentisca",
    },
    note: (words: string) => NOTES[words] ?? "",
  },
  osm: {
    title: "OpenStreetMap",
    differs: (hours: string) =>
      `OpenStreetMap dà altri orari per questo luogo: ${hours}. La mappa segue l'elenco della città.`,
    same: (hours: string) =>
      `OpenStreetMap dà gli stessi orari per questo luogo: ${hours}. Chiunque può modificare OpenStreetMap, quindi non conta come seconda fonte.`,
    unread: (hours: string) =>
      `OpenStreetMap dà questi orari per questo luogo: ${hours}. Non siamo riusciti a confrontarli con l'elenco.`,
    link: "Vedilo su OpenStreetMap",
  },
  listPage: "La pagina dell'elenco per questa voce",
  report: "Segnala alla città che c'è un errore",
  noReport:
    "Non abbiamo trovato nessuna pagina per scrivere a chi cura questo elenco. La pagina dell'elenco stesso:",
  back: "Torna all'angolo",
};

/** What each second-source check says, in Italian, by the English words the check file carries. */
const NOTES: Record<string, string> = {
  "The city list itself says 24 hours but closed in frost below about minus 4 to 5 degrees. No independent page found.":
    "L'elenco della città stesso dice 24 ore su 24 ma chiuso con gelo sotto circa meno 4 o 5 gradi. Nessuna pagina indipendente trovata.",
  "No page about this toilet found that does not repeat the city list.":
    "Non abbiamo trovato nessuna pagina su questo bagno che non ripeta l'elenco della città.",
  "The Lyon tourist office lists Place Guichard 6 am to 10 pm. The list says 6 am to 2 am.":
    "L'ufficio del turismo di Lione dà Place Guichard dalle 6 alle 22. L'elenco dice dalle 6 alle 2.",
  "The Lyon tourist office lists Place Carnot 6 am to 2 am. Agrees with the list.":
    "L'ufficio del turismo di Lione dà Place Carnot dalle 6 alle 2. Concorda con l'elenco.",
  "The 2nd arrondissement page says 6 am to 2 am, but it is the city's own page and is not counted.":
    "La pagina del 2º arrondissement dice dalle 6 alle 2, ma è una pagina della città stessa e non viene contata.",
  "The same council report says the city toilets in the main U-Bahn stations are open 6 am to midnight, and that the operator refused 24-hour opening. It names other stations, not this one.":
    "La stessa relazione del consiglio comunale dice che i bagni della città nelle principali stazioni della U-Bahn sono aperti dalle 6 a mezzanotte e che il gestore ha rifiutato l'apertura 24 ore su 24. Nomina altre stazioni, non questa.",
  "A council report of October 2025 gives Marienplatz Prunkhof as staffed Monday to Friday 8 am to 9 pm, Saturday 9 am to 8 pm. That agrees with the list. Council report, not the open-data file.":
    "Una relazione del consiglio comunale dell'ottobre 2025 dà il Prunkhof di Marienplatz con personale dal lunedì al venerdì dalle 8 alle 21, il sabato dalle 9 alle 20. Concorda con l'elenco. È una relazione del consiglio, non il file di dati aperti.",
  "Hudson River Park Trust lists Chelsea Waterside Wednesday 8 am to 10 pm. The city list says 10 am to midnight.":
    "Hudson River Park Trust dà Chelsea Waterside il mercoledì dalle 8 alle 22. L'elenco della città dice dalle 10 a mezzanotte.",
  "Hudson River Park Trust lists Pier 45 restrooms 9 am to 8 pm. The city list says until midnight.":
    "Hudson River Park Trust dà i bagni di Pier 45 dalle 9 alle 20. L'elenco della città dice fino a mezzanotte.",
  "Hudson River Park Trust lists Gansevoort Peninsula Monday to Wednesday 10 am to 12 am.":
    "Hudson River Park Trust dà Gansevoort Peninsula dal lunedì al mercoledì dalle 10 a mezzanotte.",
  "Hudson River Park Trust lists the Pier 40 courtyard tunnel restroom 6 am to 12 am. The second floor closes at 10 pm.":
    "Hudson River Park Trust dà il bagno del tunnel del cortile di Pier 40 dalle 6 a mezzanotte. Il secondo piano chiude alle 22.",
  "Hudson River Park Trust lists Pier 57 ground floor 6 am to 1 am. The rooftop closes at 10 pm.":
    "Hudson River Park Trust dà il piano terra di Pier 57 dalle 6 all'1. Il tetto chiude alle 22.",
  "The terminal says its public spaces are open sunrise to sunset every day. The list says Building A is open 24/7.":
    "Il terminal dice che i suoi spazi pubblici sono aperti dall'alba al tramonto ogni giorno. L'elenco dice che l'Edificio A è aperto 24 ore su 24, 7 giorni su 7.",
  "The terminal says its public spaces are open sunrise to sunset every day. The list says the Annex is open 24/7.":
    "Il terminal dice che i suoi spazi pubblici sono aperti dall'alba al tramonto ogni giorno. L'elenco dice che l'Annex è aperto 24 ore su 24, 7 giorni su 7.",
  "The terminal says its public spaces are open sunrise to sunset every day. The list says Building B is open 24/7.":
    "Il terminal dice che i suoi spazi pubblici sono aperti dall'alba al tramonto ogni giorno. L'elenco dice che l'Edificio B è aperto 24 ore su 24, 7 giorni su 7.",
  "MADE says its public spaces are open sunrise to sunset. The city list says Building A is open 24/7.":
    "MADE dice che i suoi spazi pubblici sono aperti dall'alba al tramonto. L'elenco della città dice che l'Edificio A è aperto 24 ore su 24, 7 giorni su 7.",
  "Mobil at 71 Major Deegan Expressway, 4 m from the listed point, is open 24 hours. A review says the restrooms are often out of order or limited to customers.":
    "Il Mobil al 71 di Major Deegan Expressway, a 4 m dal punto dell'elenco, è aperto 24 ore su 24. Una recensione dice che i bagni sono spesso fuori servizio o riservati ai clienti.",
  "Mobil at 70 Major Deegan Expressway is open 24 hours (about 100 m from the listed point). Restroom access is not mentioned.":
    "Il Mobil al 70 di Major Deegan Expressway è aperto 24 ore su 24 (a circa 100 m dal punto dell'elenco). L'accesso ai bagni non è menzionato.",
  "Gulf at 196-03 Grand Central Parkway, 13 m from the listed point, is listed open 24 hours on a place directory. No operator page found; restroom access not mentioned.":
    "Il Gulf al 196-03 di Grand Central Parkway, a 13 m dal punto dell'elenco, risulta aperto 24 ore su 24 in un elenco di luoghi. Nessuna pagina del gestore trovata; l'accesso ai bagni non è menzionato.",
  "The Dunkin at the Citgo on the northbound Hutchinson River Parkway, at the listed point, is open 4:30 am to 11 pm on weekdays. At 11 pm it is shut. The list says 24 hours.":
    "Il Dunkin presso il Citgo sulla Hutchinson River Parkway in direzione nord, nel punto dell'elenco, è aperto dalle 4:30 alle 23 nei giorni feriali. Alle 23 è chiuso. L'elenco dice 24 ore su 24.",
  "Same Citgo station as the Dunkin. The station itself has no page with hours.":
    "È la stessa stazione Citgo del Dunkin. La stazione stessa non ha una pagina con gli orari.",
  "Parks lists the concession but gives no hours. No station page found.":
    "Il dipartimento dei parchi dà la concessione ma non dà orari. Nessuna pagina della stazione trovata.",
  "Parks lists the Shore Parkway concession but gives no hours. No station page found.":
    "Il dipartimento dei parchi dà la concessione di Shore Parkway ma non dà orari. Nessuna pagina della stazione trovata.",
  "Parks lists a Wendy's as the concession in Keltch Park. No page with its hours or restroom access.":
    "Il dipartimento dei parchi dà un Wendy's come concessione a Keltch Park. Nessuna pagina con i suoi orari o con l'accesso ai bagni.",
  'The City Planning record says only "restricted hours" for 575 Fifth Avenue. No building page found.':
    "La scheda dell'urbanistica della città dice soltanto \"restricted hours\" (orari ridotti) per il 575 di Fifth Avenue. Nessuna pagina dell'edificio trovata.",
  "Alley Pond Golf Center says it is open 6 am to 12 am every day. The list says 6:30 am to 11:30 pm. Restrooms are inside a golf venue.":
    "Alley Pond Golf Center dice di essere aperto ogni giorno dalle 6 a mezzanotte. L'elenco dice dalle 6:30 alle 23:30. I bagni sono dentro un impianto da golf.",
  "McCarren Tennis Center says Monday to Sunday 6 am to 12 am. It is a paid tennis club, so a stranger may be asked to pay.":
    "McCarren Tennis Center dice dal lunedì alla domenica dalle 6 a mezzanotte. È un circolo di tennis a pagamento, quindi a un estraneo possono chiedere di pagare.",
  "MatchPoint says Monday to Friday 7 am to 12 am. It is a tennis club, so a stranger may be asked to pay.":
    "MatchPoint dice dal lunedì al venerdì dalle 7 a mezzanotte. È un circolo di tennis, quindi a un estraneo possono chiedere di pagare.",
  "The Port Authority says the terminal runs 24 hours and the South Wing closes from 1:00 to 5:30 am. That fits the list. 2021 document.":
    "La Port Authority dice che il terminal funziona 24 ore su 24 e che l'ala sud chiude dall'1:00 alle 5:30. Concorda con l'elenco. Documento del 2021.",
  "Same Port Authority document: terminal open 24 hours, South Wing closed 1:00 to 5:30 am. Level 2 toilets not named separately.":
    "Lo stesso documento della Port Authority: terminal aperto 24 ore su 24, ala sud chiusa dall'1:00 alle 5:30. I bagni del livello 2 non sono nominati a parte.",
  "Station open daily 5 am to 1 am, quoted from the Port Authority. Second-hand page; the Port Authority page was not read.":
    "Stazione aperta ogni giorno dalle 5 all'1, citata dalla Port Authority. Pagina di seconda mano; la pagina della Port Authority non è stata letta.",
  'The library page shows Wednesday 10 am to 7 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    'La pagina della biblioteca dà per il mercoledì dalle 10 alle 19. L\'elenco della città stampa per il martedì o il mercoledì un inizio alle "10:00 pm" o alle "10:30 pm", un errore per am, che si legge come aperto per tutta la notte.',
  'The library page shows Wednesday 10 am to 6 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    'La pagina della biblioteca dà per il mercoledì dalle 10 alle 18. L\'elenco della città stampa per il martedì o il mercoledì un inizio alle "10:00 pm" o alle "10:30 pm", un errore per am, che si legge come aperto per tutta la notte.',
  'The library page shows Wednesday 11 am to 7 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    'La pagina della biblioteca dà per il mercoledì dalle 11 alle 19. L\'elenco della città stampa per il martedì o il mercoledì un inizio alle "10:00 pm" o alle "10:30 pm", un errore per am, che si legge come aperto per tutta la notte.',
  'The library page shows Wednesday 10 am to 8 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    'La pagina della biblioteca dà per il mercoledì dalle 10 alle 20. L\'elenco della città stampa per il martedì o il mercoledì un inizio alle "10:00 pm" o alle "10:30 pm", un errore per am, che si legge come aperto per tutta la notte.',
  'The library page shows Wednesday 10:30 am to 6 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    'La pagina della biblioteca dà per il mercoledì dalle 10:30 alle 18. L\'elenco della città stampa per il martedì o il mercoledì un inizio alle "10:00 pm" o alle "10:30 pm", un errore per am, che si legge come aperto per tutta la notte.',
  'The library page shows Wednesday closed for renovation until 4 January. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    'La pagina della biblioteca dà per il mercoledì chiuso per lavori fino al 4 gennaio. L\'elenco della città stampa per il martedì o il mercoledì un inizio alle "10:00 pm" o alle "10:30 pm", un errore per am, che si legge come aperto per tutta la notte.',
  "The Parks page repeats the same 8 am to 4 pm line the list is built from. No park page, news report or review about this restroom in winter found.":
    "La pagina del dipartimento dei parchi ripete la stessa riga dalle 8 alle 16 su cui è costruito l'elenco. Nessuna pagina del parco, articolo o recensione su questo bagno in inverno trovata.",
  "Bryant Park Corporation lists the 40th Street restroom November to December Monday to Wednesday 7 am to 10 pm and Thursday to Sunday 7 am to midnight. The city list says 8 am to 4 pm.":
    "Bryant Park Corporation dà il bagno di 40th Street da novembre a dicembre dal lunedì al mercoledì dalle 7 alle 22 e dal giovedì alla domenica dalle 7 a mezzanotte. L'elenco della città dice dalle 8 alle 16.",
  "The city's own data marks this one Seasonal (open only part of the year). That is the same city data, so it is not counted. No independent page found.":
    "I dati della città stessa segnano questo bagno come stagionale (aperto solo per parte dell'anno). Sono gli stessi dati della città, quindi non vengono contati. Nessuna pagina indipendente trovata.",
  "Parks says its beaches are open from Memorial Day weekend. Nothing found that says whether this boardwalk comfort station is open in December.":
    "Il dipartimento dei parchi dice che le sue spiagge sono aperte dal fine settimana del Memorial Day. Non abbiamo trovato niente che dica se questo bagno del lungomare è aperto a dicembre.",
  "The listed hours are a two-hour or two-minute placeholder. No page found.":
    "Gli orari dell'elenco sono un segnaposto di due ore o di due minuti. Nessuna pagina trovata.",
  "No page about this unit. The tourist office says about 150 of the 400 sanisettes are open around the clock, which fits the count in the list, but it does not name this one.":
    "Nessuna pagina su questa unità. L'ufficio del turismo dice che circa 150 delle 400 sanisette sono aperte 24 ore su 24, il che concorda con il conteggio dell'elenco, ma non nomina questa.",
  'The city\'s own record (M45_FWC02) has "Wintersperre" in its restrictions column, which the list reader dropped. The MA 45 Danube Island map also marks some toilets closed in winter. Same city data, a column the list ignored.':
    "La scheda della città (M45_FWC02) ha \"Wintersperre\" (chiusura invernale) nella colonna delle restrizioni, che il lettore dell'elenco ha scartato. Anche la mappa dell'isola del Danubio di MA 45 segna alcuni bagni come chiusi d'inverno. Sono gli stessi dati della città, in una colonna che l'elenco ha ignorato.",
  "Wiener Linien says the attended toilet is open 6 am to 11 pm. After that only the accessible cabin is open as a night toilet, with a Euro key. The city data gives attended hours of 8 am to 8 pm. 2019 release.":
    "Wiener Linien dice che il bagno con personale è aperto dalle 6 alle 23. Dopo di allora è aperta come bagno notturno solo la cabina accessibile, con una chiave Euro. I dati della città danno orari con personale dalle 8 alle 20. Versione del 2019.",
  "The city's district page confirms an attended toilet at Irisgasse but gives no hours.":
    "La pagina del distretto della città conferma un bagno con personale a Irisgasse ma non dà orari.",
};
