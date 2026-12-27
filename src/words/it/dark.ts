import type { Format } from "../format.ts";

export const dark = {
  title: "Dopo il tramonto",
  intro: (cities: string) =>
    `${cities} città alla stessa ora locale, su un unico orologio. Per prima viene quella con più finestre che cambiano tra le 14:00 e le 23:00.`,
  when: (day: string) => `${day.charAt(0).toLocaleUpperCase("it")}${day.slice(1)}.`,
  key: {
    lead: "Una finestra per ogni bagno dell'elenco.",
    open: "indicato come aperto",
    unsure: "orari non noti",
    shut: "indicato come chiuso",
  },
  play: "Parti dalle 14:00",
  stop: "Ferma",
  clock: "Ora, la stessa in ogni città",
  still:
    "Questo dispositivo chiede di evitare i movimenti, quindi niente si muove da solo e l'orologio resta alle 23:00. Premi «Parti dalle 14:00» per farlo correre, oppure sposta l'orologio a mano.",
  of: (f: Format, open: number, listed: number) =>
    `${f.count(open)} su ${f.number(listed)}`,
  streets: (percent: string, time: string) =>
    `Quota di strade a 10 minuti a piedi o meno da un bagno indicato come aperto, alle ${time}: ${percent}.`,
  loading: "Caricamento degli elenchi.",
  failed: "Non è stato possibile caricare gli elenchi.",
  lists:
    "Questa pagina confronta elenchi, non città. L'elenco di New York nomina i bagni dei parchi, le biblioteche e i distributori di benzina. Quello di Parigi nomina i bagni in strada. Ogni città è disegnata con ciò che nomina il suo elenco.",
  listsShort: "Ogni città è disegnata dal proprio elenco, e gli elenchi non sono uguali.",
  table: {
    title: "Gli stessi dati in una tabella",
    caption: (day: string, time: string) =>
      `${day.charAt(0).toLocaleUpperCase("it")}${day.slice(1)}, ${time}. Le strade sono contate all'ora piena.`,
    city: "Città",
    listed: "Nell'elenco",
    known: "Orari leggibili",
    open: "Indicati come aperti",
    streets: "Strade a 10 min",
    change: "Finestre cambiate, 14:00-23:00",
    changed: (changed: string, readable: string, percent: string) =>
      `${changed}\u00a0su\u00a0${readable}, ${percent}`,
  },
  files: {
    title: "I dati come file",
    text: "Ogni città, ogni ora del giorno, come è stata contata per questa pagina.",
    csv: "CSV",
    json: "JSON",
    full: "Il file con tutti i numeri",
  },
  how: {
    title: "Come abbiamo contato",
    counted: (day: string) =>
      `Contiamo un bagno quando l'elenco della città dice che funziona, non dice che è riservato ai clienti, non è solo un orinatoio e ha orari indicati per ${day} che comprendono quel minuto. Le voci senza orari, con orari che non sappiamo leggere e i bagni riservati ai clienti restano fuori da questo conteggio. La quota di strade è calcolata sulla lunghezza delle strade percorribili a piedi di OpenStreetMap, a 1,2 metri al secondo, entro 10 minuti da un bagno contato in questo modo. Non si aggiunge nulla per semafori, scale o code.`,
    sentences:
      "La frase sotto ogni città dice soltanto ciò che abbiamo controllato con una seconda fonte. Dove non abbiamo controllato, non c'è nessuna frase.",
  },
  ranking: {
    title: "Come sono ordinate le città",
    text: "Una finestra cambia quando l'elenco dà un bagno come aperto a una delle due ore e non all'altra. Si contano solo le voci di cui sappiamo leggere gli orari, e in cima c'è la città con più finestre cambiate. Un elenco lungo cambia più finestre di uno breve, perciò la tabella dà anche la quota. Gli elenchi non sono uguali: alcuni nominano solo i bagni gestiti dalla città, altri aggiungono stazioni, parchi e biblioteche. Un elenco breve può far sembrare buia una città, e uno che dice 24 ore su 24 per tutto può farla sembrare illuminata.",
  },
  pictureRule: (shown: string, all: string) =>
    `L'immagine mostra ${shown} delle ${all} città, quelle che si assomigliano meno. Parte dalla città le cui finestre cambiano di più. Ogni successiva è la città le cui quote di finestre indicate come aperte alle 14:00 e alle 23:00 sono più lontane da quelle di ogni città già scelta.`,
  nights: {
    newyork:
      "Gran parte dell'elenco sono bagni dei parchi indicati come aperti dalle 8 alle 16.",
    paris:
      "L'ufficio del turismo dà circa 150 sanisette su circa 400 come aperte 24 ore su 24. Non siamo riusciti a controllarne nemmeno una.",
    berlin:
      "Nessuna pagina diversa da quella della città dà gli orari di un singolo bagno. Il suo file dice che alcuni bagni aperti 24 ore su 24 chiudono con il gelo forte.",
    vienna:
      "Il bagno dell'isola del Danubio risulta chiuso per l'inverno nella scheda della città, e a Stephansplatz il personale c'è solo fino alle 23:00.",
    munich:
      "Una relazione del consiglio comunale dell'ottobre 2025 dà i bagni delle stazioni centrali della U-Bahn come aperti dalle 6:00 alle 24:00 e dice che il gestore ha rifiutato l'apertura 24 ore su 24.",
    lyon: "Una guida dell'ufficio del turismo dà Place Guichard dalle 6:00 alle 22:00, dove l'elenco dice dalle 6:00 alle 2:00.",
  } as Record<string, string>,
  around: (f: Format, n: number) =>
    `L'elenco ha ${f.number(n)} ${n === 1 ? "voce indicata come aperta" : "voci indicate come aperte"} 24 ore su 24.`,
  checked: (
    f: Format,
    c: { checked: number; confirmed: number; contradicted: number; nothing: number },
  ) =>
    `Per ${f.number(c.checked)} delle sue voci abbiamo cercato una seconda fonte: ${f.number(c.confirmed)} ${c.confirmed === 1 ? "confermata" : "confermate"}, ${f.number(c.contradicted)} ${c.contradicted === 1 ? "smentita" : "smentite"} e ${f.number(c.nothing)} senza nulla trovato.`,
  off: "Hong Kong non è disegnata qui a causa delle condizioni d'uso dei suoi dati aperti. In un documento del 18 dicembre 2023 (CB(2)1125/2023(03)) il suo dipartimento per l'igiene alimentare e ambientale ha detto al Consiglio legislativo che tutti i bagni pubblici che gestisce sono aperti 24 ore su 24 e gratuiti per il pubblico.",
  picture: "Un'immagine di quest'ora",
};
