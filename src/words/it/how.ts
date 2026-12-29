import type { Format } from "../format.ts";
import type { CityFacts } from "../../know/facts.ts";

/** Figures that come from the code or from the lists are passed in; none is typed here. */
export interface Rules {
  staleDays: number;
  deadDays: number;
  minReadable: number;
  pace: number;
  slowPace: number;
  snapMetres: number;
  sameMetres: number;
}

const rule = (r: Rules, f: Format) =>
  `Una città viene presa in considerazione solo quando almeno il ${f.number(Math.round(r.minReadable * 100))}% dei bagni del suo elenco che funzionano, che l'elenco non segna come riservati ai clienti o come posti dove si chiede, e che sono più di un semplice orinatoio ha orari che sappiamo leggere.`;

/** The sentences we added to a credit line, in Italian. The rest of a credit line is the owner's and stays as it is. */
const CREDIT_SENTENCES: Record<string, string> = {
  "Data changed: opening hours read into another format, entries at one spot merged.":
    "Dati modificati: orari letti in un altro formato, voci nello stesso punto unite.",
  "Hours and places are shown as the list gives them.":
    "Orari e luoghi sono mostrati come li dà l'elenco.",
  "The City does not warrant that the data are complete or accurate, and the dataset page says it may not reflect real-time conditions.":
    "La città non garantisce che i dati siano completi o esatti, e la pagina dei dati dice che possono non riflettere la situazione in tempo reale.",
  "This adapted list is made available under the ODbL.":
    "Questo elenco adattato è reso disponibile con licenza ODbL.",
  "The licence asks for no credit.": "La licenza non richiede alcun credito.",
  "Licence of the council's list:": "Licenza dell'elenco del comune:",
};

const minuti = (n: number, f: Format) =>
  `${f.number(n)} ${n === 1 ? "minuto" : "minuti"}`;

export const how = {
  title: "Come lo sappiamo",
  loading: "Caricamento degli elenchi.",
  intro: (date: string) =>
    `Questa pagina spiega come la mappa decide che cosa evidenziare, come si misura una camminata, da dove viene l'elenco di ogni città e che cosa si sa che non va. Ogni numero in questa pagina è contato dagli elenchi quando il sito viene costruito, oppure nel tuo browser quando gli elenchi sono stati caricati. Gli elenchi sono stati scaricati il ${date}.`,
  contents: "In questa pagina",
  sections: {
    rules: "Che cosa significa indicato come aperto",
    walk: "Come si misura la camminata",
    lists: "Gli elenchi, uno per uno",
    night: "La notte, controllata",
    privacy: "Che cosa fa la pagina con la tua posizione",
    wrong: "Dire a una città che una voce è sbagliata",
    numbers: "I numeri come file",
    credits: "Crediti e licenze",
    missing: "La tua città non c'è",
  },
  rules: {
    lead: "La mappa riferisce ciò che dice un elenco e nient'altro. Un bagno è indicato come aperto in un certo minuto quando valgono tutte queste condizioni:",
    all: [
      "È nell'elenco della città stessa, e non soltanto su OpenStreetMap.",
      "L'elenco non lo dà come chiuso né fuori servizio.",
      "L'elenco non dice che è riservato ai clienti né che bisogna chiedere. Dove l'elenco non dice nulla su chi può usarlo, lo contiamo e la scheda dice che l'elenco non lo dice. Alcuni di questi bagni sono in luoghi che servono clienti, come distributori di benzina, snack bar e impianti sportivi. Sono nell'elenco della città stessa, quindi restano nella cifra, e la scheda dice di che tipo di luogo si tratta.",
      "Non è solo un orinatoio.",
      "Gli orari dell'elenco, per quella data e quel minuto, lo comprendono.",
      "Nessuna seconda fonte tra quelle che abbiamo controllato dice il contrario.",
    ],
    shutTitle: "Indicato come chiuso e indicato come fuori servizio",
    shut: "Un bagno è indicato come chiuso quando i suoi orari sono leggibili ed escludono quel minuto. È indicato come fuori servizio quando l'elenco lo dà come chiuso o fuori servizio. Né l'uno né l'altro evidenzia una strada.",
    unknownTitle: "Orari non noti",
    unknownLead:
      "Un bagno è disegnato con orari non noti quando l'elenco non risolve la questione. Succede quando:",
    unknown: (r: Rules) => [
      "L'elenco non dà alcun orario.",
      "L'elenco dà orari in parole che non sappiamo leggere. Li contiamo nella tabella qui sotto.",
      "L'elenco dice che è un bar, un banco di accoglienza o un altro posto dove si chiede, oppure un bagno per i clienti.",
      "È su OpenStreetMap e non nell'elenco della città.",
      "La data è un giorno festivo in quella città. I bagni che l'elenco dà aperti 24 ore su 24 restano indicati come aperti, e così quelli per cui l'elenco dice che cosa succede nei festivi. Tutti gli altri hanno orari non noti.",
      `L'elenco ha più di ${r.staleDays} giorni a quella data, contati dal giorno in cui l'abbiamo letto e non dall'ultima modifica di chi lo cura. Dopo ${r.deadDays} giorni nessuna strada viene evidenziata e ogni bagno ha orari non noti.`,
      "È attivo un filtro (senza gradini, gratuiti o con fasciatoio) e l'elenco non dice nulla. Un bagno per cui l'elenco dice che non ha quella caratteristica esce dal conteggio.",
    ],
    newYork:
      'Una regola di New York merita una frase a parte. L\'elenco dei parchi dà la maggior parte dei bagni come "8am-4pm, Open later seasonally" (dalle 8 alle 16, più tardi in alcune stagioni) e non nomina nessun mese. Le definizioni degli indicatori del dipartimento dei parchi, nel Mayor\'s Management Report, contano i bagni in servizio "from April 1st to October 31st" (dal 1° aprile al 31 ottobre), e le pagine dei parchi non dicono altro che "open later seasonally". Perciò dal 1° aprile al 31 ottobre trattiamo gli orari fuori dalle 8-16 come orari non noti, e dal 1° novembre al 31 marzo il bagno è indicato come chiuso. I mesi sono nostri, presi da quella relazione.',
    newYorkSource: "Le definizioni degli indicatori del dipartimento dei parchi",
    dark: "La parte scura della mappa significa che entro i minuti scelti nessun bagno è indicato come aperto. Non significa che lì non ci sia un bagno. Anche gli orinatoi sono negli elenchi, e non vengono mai contati.",
    tableTitle: "Che cosa contiene ogni elenco",
    columns: [
      "Città",
      "Voci",
      "Fuori servizio",
      "Possono evidenziare una strada",
      "Orari leggibili",
    ],
    rule,
    caption: (r: Rules, f: Format) =>
      `Le voci che sono solo orinatoi sono escluse da ogni colonna. «Fuori servizio» conta le voci che l'elenco dà come chiuse o fuori servizio. «Possono evidenziare una strada» conta le voci che funzionano e che l'elenco non segna come riservate ai clienti o come posti dove si chiede: i bar convenzionati e i bagni riservati ai clienti non ci sono. «Orari leggibili» è la quota di quelle voci di cui sappiamo leggere gli orari. ${rule(r, f)}`,
    share: (n: number, of: number, f: Format) => f.percent(of > 0 ? n / of : 0),
  },
  walk: {
    pace: (r: Rules, f: Format, minutes: number) =>
      `La camminata si misura lungo le strade e i sentieri di OpenStreetMap, a ${f.number(r.pace)} metri al secondo, oppure a ${f.number(r.slowPace)} se scegli la camminata lenta. Una camminata di ${minuti(minutes, f)} sono ${f.number(Math.round(minutes * 60 * r.pace))} metri, o ${f.number(Math.round(minutes * 60 * r.slowPace))} metri piano. Lo stesso passo vale per tutti.`,
    join: (r: Rules) =>
      `Un bagno è collegato alla strada più vicina entro ${r.snapMetres} metri, mai attraverso l'acqua e mai attraverso una strada dove nessuno può camminare, come un'autostrada. Se il suo indirizzo nomina un'altra strada che passa quasi altrettanto vicino, è collegato anche a quella. Conta anche il tratto dalla porta a quella strada. Un bagno di OpenStreetMap a meno di ${r.sameMetres} metri da uno dell'elenco viene considerato lo stesso bagno.`,
    inTime:
      "L'orologio corre mentre cammini. Una strada è evidenziata solo se il bagno resta indicato come aperto fino al tuo arrivo. Negli ultimi minuti prima dell'ora di chiusura indicata le strade evidenziate si ritirano verso la porta.",
    leftOutTitle: "Che cosa la camminata non considera",
    leftOut: [
      "Semafori e attese agli attraversamenti.",
      "Code davanti alla porta.",
      "Scale e pendenze. I gradini che OpenStreetMap ha mappato vengono usati, e non si aggiunge tempo per loro.",
      "La strada dietro un bagno. Da una strada accanto che il suo indirizzo non nomina, il percorso mostrato può essere più lungo di quello reale.",
      "Se il percorso stesso è privo di gradini. Il filtro «senza gradini» riguarda il bagno, come lo descrive l'elenco. La camminata evita poi i gradini che OpenStreetMap conosce. Non sa nulla di marciapiedi alti, forti pendenze o ascensori fuori servizio: un bagno senza gradini può quindi avere un percorso che ne ha.",
      "Il tempo, l'ora della giornata per strada e se una strada dà o no sicurezza.",
    ],
    unjoined:
      "Alcuni bagni dell'elenco non si sono potuti collegare a una strada percorribile a piedi. Sono negli elenchi e nei conteggi, e non evidenziano mai una strada.",
    figure: {
      label: "Un angolo, un bagno e una strada che finisce tra i due",
      corner: "Il tuo angolo",
      toilet: "Indicato come aperto",
      end: "La strada finisce",
      block: "Edifici",
      minutes: (n: number, f: Format) => minuti(n, f),
      line: "Linea retta",
      route: "La camminata",
      caption: (straight: string, walk: string, straightMin: string, walkMin: string) =>
        `In linea retta il bagno è a ${straight} dall'angolo, circa ${straightMin}. La strada su cui si trova l'angolo finisce prima di arrivarci, quindi la camminata torna all'ultima traversa, sale e prosegue: ${walk}, circa ${walkMin}. La mappa usa la camminata. Per questo un bagno che sembra vicino può lasciare buia la tua strada.`,
    },
    distanceTable: {
      columns: [
        "Città",
        "Estratto di OpenStreetMap del",
        "Lunghezza delle strade",
        "Bagni dell'elenco che nessuna strada raggiunge",
      ],
      km: (km: number, f: Format) => `${f.number(km)} km`,
    },
  },
  lists: {
    intro:
      "Ogni elenco è curato dalla città o da chi gestisce i suoi bagni. Riduciamo ogni elenco a un unico formato: leggiamo gli orari, uniamo le voci che stanno nello stesso punto e ne segniamo una come chiusa quando lo dice la nota dell'elenco stesso. Non aggiungiamo nessun bagno e non cambiamo nessun orario. Gli elenchi vengono scaricati di nuovo ogni notte, e un file viene riscritto solo se qualcosa è cambiato. Ogni città è una riga. Aprila per vedere la fonte, la licenza, la riga di credito e che cosa si sa che non va.",
    row: {
      entries: (f: Format, n: number) =>
        `${f.number(n)} ${f.plural(n, { one: "voce", other: "voci" })}`,
      late: (f: Format, n: number, time: string) =>
        `${f.number(n)} indicati come aperti alle ${time}`,
      taken: (date: string) => `Scaricato il ${date}`,
    },
    short: (f: Format, n: number, atNight: number, time: string) =>
      `Questo elenco ha ${f.number(n)} ${f.plural(n, { one: "bagno che può", other: "bagni che possono" })} evidenziare una strada${
        atNight === 0
          ? `, e nessuno è indicato come aperto alle ${time}`
          : `, e ${f.number(atNight)} ${atNight === 1 ? "è indicato come aperto" : "sono indicati come aperti"} alle ${time}`
      }. Quello che la mappa mostra qui sono questi bagni e le strade intorno. Non è una mappa della città.`,
    kept: (owner: string) => `. Lo cura: ${owner}. Licenza: `,
    creditText: (text: string) =>
      Object.entries(CREDIT_SENTENCES).reduce(
        (done, [english, italian]) => done.replace(english, italian),
        text,
      ),
    credit: (text: string) => `Riga di credito: ${text}`,
    taken: (fetched: string, changed: string | null) =>
      changed
        ? `L'abbiamo scaricato il ${fetched}. Chi lo cura l'ha modificato l'ultima volta il ${changed}.`
        : `L'abbiamo scaricato il ${fetched}. L'elenco non ha una data di modifica, quindi non possiamo dimostrare che chi lo cura l'abbia modificato nell'ultimo anno.`,
    old: (days: number) =>
      `Al momento della lettura questo elenco ha ${days.toLocaleString("it")} giorni.`,
    counts: (f: Format, c: CityFacts, day: string, late: string, early: string) =>
      `${f.number(c.listed)} voci. Per ${day} ne indica ${f.number(c.openAt23)} come aperte alle ${late} e ${f.number(c.openAt4)} alle ${early}.`,
    wrongTitle: "Errori e lacune note",
    report: "Segnala a chi cura l'elenco che una voce è sbagliata:",
    noReport:
      "Non abbiamo trovato nessun indirizzo per scrivere a chi cura questo elenco. La pagina dell'elenco stesso:",
    known: {
      newyork: (c: CityFacts, f: Format) => [
        `${f.number(c.contradictedLibraries)} filiali delle biblioteche pubbliche stampano gli orari del martedì e del giovedì come "10:00 pm - 7:00 pm", dove si intendevano le 10:00 del mattino. Abbiamo aperto la pagina di ognuna: il mercoledì chiudono tra le 18 e le 20. Il nostro lettore rifiuta un intervallo così e ognuna di queste voci è segnata come smentita.`,
        "Hudson River Park dà ai bagni di Pier 45 e di Chelsea Waterside, sulla propria pagina, orari più brevi di quelli dell'elenco della città.",
        'La maggior parte dei bagni dei parchi dice "8am-4pm, Open later seasonally" (dalle 8 alle 16, più tardi in alcune stagioni). Nessuna pagina diversa da quella della città dice che in inverno chiudono dopo le quattro. La pagina di Bryant Park dà orari più tardi, quindi lì l\'elenco sbaglia.',
        "Grand Central Terminal e Moynihan Train Hall hanno bagni pubblici che questo elenco non riporta con gli orari.",
        "I circoli di tennis e di golf sono luoghi per i clienti. A un estraneo possono chiedere di pagare o possono mandarlo via.",
        "Un bagno che l'elenco segna come \"Seasonal\" (stagionale) e per cui dà orari semplici è contato come orari non noti, perché l'elenco nomina una stagione e non dice mai quando sia.",
      ],
      paris: () => [
        'In un campione di voci, 2 hanno un intervallo segnaposto: "00h00 - 01h00" e "06h00 - 06h02".',
        "Nessuna sanisette si è potuta controllare una per una, perché nessun altro scrive di una singola.",
      ],
      berlin: () => [
        "Il file della città dice che alcuni bagni aperti 24 ore su 24 chiudono con il gelo forte. L'elenco non ha un campo per questo, quindi restano indicati come aperti.",
      ],
      vienna: () => [
        'Un bagno sull\'isola del Danubio è indicato come aperto 24 ore su 24, e la scheda della città lo segna "Wintersperre" (chiusura invernale) in una colonna che non leggiamo.',
        "Il bagno con personale di Stephansplatz è indicato come aperto 24 ore su 24. Wiener Linien dice che l'orario con il personale finisce prima e che di notte resta in uso solo una cabina accessibile con la chiave Euro.",
        'L\'elenco segna molti bagni come "Wintersperre" (chiusura invernale) e non indica i mesi. Il servizio bagni della città dice che la chiusura va più o meno da novembre alla fine di febbraio (MA 48, citata da meinbezirk.at il 6 gennaio 2026). Indichiamo quei bagni come chiusi da dicembre a febbraio, come aperti da giugno ad agosto e con orari non noti nei mesi in mezzo.',
      ],
      munich: () => [
        "Il gestore ha rifiutato l'apertura 24 ore su 24 dei bagni nelle stazioni centrali della U-Bahn. Una relazione del consiglio comunale ne dà gli orari dalle 6 a mezzanotte e non nomina quelli che abbiamo campionato.",
        "L'elenco dà come righe separate il bagno degli uomini e quello delle donne di uno stesso posto. Li contiamo come un solo bagno quando posizione, orari e prezzo coincidono, quindi l'elenco ha più righe di quanti bagni abbia la mappa.",
      ],
      cologne: () => [
        "La modifica più recente di chi cura l'elenco è del 27 novembre 2025. L'elenco viene servito in tempo reale, quindi lo leggiamo come se da allora non fosse cambiato nulla, e la regola dell'età conta dal giorno in cui l'abbiamo scaricato.",
      ],
      lyon: () => [
        "Place Guichard è indicata dalle 6 alle 2. L'ufficio del turismo dà dalle 6 alle 22.",
      ],
      hongkong: () => [
        'Ogni voce con orari dice "24 hours". Il dipartimento ha detto al Consiglio legislativo nel dicembre 2023 che i suoi bagni pubblici sono in uso 24 ore su 24 e gratuiti. L\'elenco non ha un prezzo, quindi "gratuito" si basa su quel documento.',
        "Molte voci sono state modificate l'ultima volta anni fa. Il dipartimento gestisce i bagni e pubblica lui stesso il registro, perciò una voce non modificata conta ancora, e la data è mostrata insieme al bagno.",
        "Per Hong Kong non sono impostati giorni festivi, perché ogni voce con orari dice 24 ore su 24.",
      ],
    } as Record<string, (c: CityFacts, f: Format) => string[]>,
  },
  night: {
    lead: "Una strada evidenziata alle 23:00 poggia su una riga di un elenco. Il 26 dicembre 2026 abbiamo cercato una seconda fonte per i bagni che gli elenchi danno come aperti a tarda ora.",
    method: [
      "A New York abbiamo guardato ogni voce indicata come aperta alle 23:00 o alle 04:00 di un mercoledì di dicembre, e un campione dei bagni dei parchi indicati dalle 8 alle 16. Nelle altre città abbiamo estratto a caso 25 voci tra quelle attive, con un seme fisso, così che l'estrazione si possa ripetere. Il file dei verdetti di Vienna contiene 22 voci e non 25. Non abbiamo traccia di che fine abbiano fatto le altre tre, quindi la tabella ne conta 22.",
      "Una seconda fonte è una pagina scritta da chi gestisce il bagno, o dal luogo che dà gli orari in cui un visitatore può raggiungerlo: l'ente del parco, il terminal, il comune che gestisce i bagni in strada. Non contano un elenco di luoghi, la pagina del negozio accanto né una pagina che non dice nulla sul bagno, qualunque orario dia la stazione o il locale. Abbiamo annotato l'indirizzo, la data e poche parole.",
      "Un verdetto è «confermata» quando una pagina così dà orari che comprendono quel momento. È «smentita» quando dice che in quel momento il bagno è chiuso, o che la voce non è ciò che dice l'elenco. È «nulla trovato» quando una pagina così non c'è, oppure le pagine non concordano. Un ufficio del turismo o un elenco di luoghi che non concorda con un elenco non è una seconda fonte; dove succede, lo diciamo tra gli errori noti.",
      "OpenStreetMap non è stato usato come seconda fonte. Non abbiamo contato nemmeno le mappe dei bagni che copiano i dati aperti della città.",
    ],
    tableTitle: "Che cosa è venuto fuori",
    columns: ["Città", "Voci controllate", "Confermate", "Smentite", "Nulla trovato"],
    nightTitle: "Indicati come aperti a tarda ora",
    nightColumns: [
      "Città",
      "Voci i cui orari comprendono le 23:00",
      "Mostrate: indicate come aperte",
      "Di queste, confermate da una seconda fonte",
      "Messe da parte: una seconda fonte le smentisce",
      "Messe da parte: l'elenco dice di chiedere, o solo clienti",
      "Messe da parte: un altro motivo",
    ],
    nightCaption: (date: string) =>
      `Per ${date}. In ogni riga la seconda colonna è la somma della terza, della quinta, della sesta e della settima. La quarta è una parte della terza. I numeri vengono dagli elenchi quando la pagina viene costruita.`,
    limits: [
      "Nessuno è andato a una porta. Un verdetto dice che cosa diceva una pagina il 26 dicembre.",
      "Molti locali hanno orari speciali tra il 24 dicembre e il 1° gennaio. Una pagina per quei giorni è stata usata solo quando mostrava un normale mercoledì.",
      "Per la maggior parte delle voci campionate non si è trovato nulla. Una frase che dice che un bagno a Parigi, Berlino, Vienna, Monaco o Lione è indicato come aperto di notte poggia soltanto sull'elenco.",
    ],
  },
  privacy: {
    lead: "Questo sito è fatto di file statici. Nessun server prende niente da te. Ecco che cosa fa la pagina con il luogo in cui ti trovi:",
    items: [
      "Chiede la tua posizione al browser solo quando premi il pulsante apposito, e prima il browser lo chiede a te.",
      "Trasforma la posizione in un angolo della mappa dentro il tuo browser. Se sei fuori dalla città, lo dice e non fa altro.",
      "Non invia la posizione da nessuna parte. Dopo il caricamento della pagina chiede soltanto il file delle strade e l'elenco di una città quando cambi città, e gli elenchi e numbers.json in questa pagina e in «Dopo il tramonto». Tutti ricevono gli stessi file. La politica di sicurezza dei contenuti della pagina (CSP) consente connessioni solo a questo sito.",
      "Non imposta cookie e non ha account né statistiche. Il browser salva una copia dei file del sito, delle città e degli elenchi che hai guardato, così la pagina si apre anche senza rete. Niente di tutto questo riguarda te.",
      "Questo dispositivo ricorda l'ultima città che hai usato, con i suoi minuti e i filtri, nella memoria del browser, così la pagina si apre su quelli e può stare sulla schermata iniziale. Non conserva mai una posizione, un angolo o un'ora, e non viene inviato nulla. Il menu ha un pulsante che li fa dimenticare, e una finestra privata non conserva nulla.",
      "L'angolo che scegli, toccando, cercando o con la posizione, viene scritto nell'indirizzo dopo il #, insieme ai minuti, all'ora e ai filtri. I browser non inviano ciò che viene dopo il #. Un link che copi porta con sé quell'angolo, quindi mandalo solo se sei tranquillo all'idea di mandare quel luogo.",
      "Le immagini che puoi salvare mostrano la città, l'ora e il conteggio. Non mostrano mai una posizione.",
    ],
  },
  wrong: {
    text: "Ogni bagno sulla mappa ha un link alla pagina dove chi lo cura raccoglie le segnalazioni. Dove non ne abbiamo trovata nessuna, il link porta alla pagina dell'elenco stesso, e la scheda lo dice. Chi cura ogni elenco è nominato sopra. Questo sito non raccoglie segnalazioni e non ne conserva. Quando scrivi, indica il nome del bagno, il giorno e l'ora e che cosa hai visto.",
  },
  numbers: {
    text: (wednesday: string, saturday: string, sunday: string) =>
      `I conteggi e le quote di questo sito stanno in un unico file, per ${wednesday}, ${saturday} e ${sunday}, ora per ora, con e senza il filtro «senza gradini». È fatto con gli stessi file che il sito serve. Ogni tabella di questo sito che non riguarda il tuo giorno usa il mercoledì: il primo dopo la costruzione del sito che non è festivo in nessuna delle città.`,
    link: "numbers.json",
  },
  credits: {
    osm: "Strade, acqua, parchi e nomi vengono da OpenStreetMap, © collaboratori di OpenStreetMap, con licenza Open Database Licence.",
    fonts:
      "I caratteri sono Newsreader e Schibsted Grotesk, entrambi con licenza SIL Open Font Licence.",
    code: "Il codice è con licenza MIT. I file delle strade sono con licenza Open Database Licence. Ogni elenco mantiene la licenza di chi lo cura, indicata nella sua sezione qui sopra.",
    madeBy: "Realizzato da",
    author: "Amar Kushwaha",
    authorUrl: "https://amarkushwaha.com",
  },
  missing: {
    lead: "Una città viene presa in considerazione quando valgono tutte queste condizioni:",
    needs: (r: Rules, f: Format) => [
      "Il suo elenco copre tutta la città.",
      rule(r, f),
      "La sua licenza consente il riuso.",
      "È stato modificato nell'ultimo anno, oppure è un registro tenuto aggiornato in tempo reale.",
      "È curato dalla città o da chi gestisce i bagni, e non da volontari.",
    ],
    small: (items: string, most: string) =>
      `La prima di queste condizioni non è soddisfatta da tutti gli elenchi che abbiamo preso. Quelli brevi, con meno di ${most} bagni che possono evidenziare una strada, sono: ${items} (il numero tra parentesi). Li abbiamo presi per i bagni che elencano, e ognuno dice nella sua riga e nella sua pagina che non è una mappa della città. Sulla mappa sono disegnati solo quei bagni e le strade intorno.`,
    none: "Non esiste una modalità per tutte le altre città. Senza un elenco non c'è una città.",
    leftTitle: "Città guardate e lasciate fuori",
    leftDate: "Al 26 dicembre 2026:",
    left: [
      "Londra: orari leggibili per 638 voci su 1.919 che funzionano, il 33%. Edimburgo e York venivano dalla stessa fonte, con orari per circa un quarto.",
      "Amsterdam: le condizioni della città consentono il riuso e il registro è aggiornato in tempo reale, ma solo 21 delle 43 voci che possono evidenziare una strada hanno orari leggibili, il 49%.",
      'Edmonton: 79 delle 135 voci che possono evidenziare una strada hanno orari leggibili, il 58,5%, perché una voce per cui l\'elenco dice "Hours may vary" (gli orari possono variare) non viene letta. La mappa della città dice ancora "Accurate as of March 22, 2018" (aggiornata al 22 marzo 2018).',
      "Ottawa: 76 delle 186 voci che possono evidenziare una strada hanno orari leggibili, il 40,9%. Gli edifici dei parchi sono segnati come stagionali senza alcun mese.",
      "Toronto: l'elenco dice ogni giorno quali bagni sono chiusi per la stagione, ma solo 66 delle sue 221 voci che funzionano, il 29,9%, danno gli orari. In primavera potrebbe passare.",
      "L'Aia: il registro non ha alcuna licenza.",
      'Canberra: la licenza non è confermata, e 106 voci su 229 dicono "during sport bookings/reserve hours" (durante le prenotazioni sportive o gli orari della riserva), il che lascia leggibile circa il 54%.',
      "Melbourne, Helsinki, Adelaide, Barcellona e Taipei: gli elenchi non hanno orari di apertura.",
      "Seul: la voce più recente del file nazionale è del 2020, quindi non è tenuto aggiornato.",
      "Sydney: l'unica copia che siamo riusciti a raggiungere non ha alcuna licenza.",
      "Zurigo e Amburgo: i server non hanno risposto, quindi gli elenchi non sono stati letti.",
    ],
    letterTitle: "Un testo da mandare a un'amministrazione",
    letterNote: "Fai clic sul testo per selezionarlo tutto.",
    letter: [
      "Oggetto: Bagni pubblici come dati aperti",
      "Gentili colleghi,",
      "Minutes to go è una mappa gratuita che mostra, ora per ora, quali strade sono a pochi minuti a piedi da un bagno pubblico. Può usare solo elenchi che una città pubblica in proprio.",
      "Vi chiediamo di pubblicare i bagni pubblici della città come file di dati aperti, con una riga per ogni bagno: nome, indirizzo e posizione, se funziona, chi può usarlo e gli orari di apertura per ogni giorno della settimana, comprese le notti e i giorni festivi. Vi chiediamo di aggiungere una licenza che consenta il riuso e la data dell'ultima modifica, e di tenere il file aggiornato.",
      "Grazie.",
    ],
  },
};
