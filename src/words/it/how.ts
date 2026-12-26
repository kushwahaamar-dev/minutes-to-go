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
  `Una città viene presa in considerazione solo quando almeno il ${f.number(Math.round(r.minReadable * 100))}% dei bagni del suo elenco che chiunque può usare, che funzionano e che sono più di un semplice orinatoio ha orari che sappiamo leggere.`;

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
      "Chiunque può usarlo. Non è riservato ai clienti e non è un posto dove bisogna chiedere.",
      "Non è solo un orinatoio.",
      "Gli orari dell'elenco, per quella data e quel minuto, lo comprendono.",
      "Nessuna seconda fonte tra quelle che abbiamo controllato dice il contrario.",
    ],
    shutTitle: "Indicato come chiuso e indicato come fuori servizio",
    shut: "Un bagno è indicato come chiuso quando i suoi orari sono leggibili e escludono quel minuto. È indicato come fuori servizio quando l'elenco lo dà come chiuso o fuori servizio. Né l'uno né l'altro evidenzia una strada.",
    unknownTitle: "Orari non noti",
    unknownLead:
      "Un bagno è disegnato con orari non noti quando l'elenco non risolve la questione. Succede quando:",
    unknown: (r: Rules) => [
      "L'elenco non dà alcun orario.",
      "L'elenco dà orari in parole che non sappiamo leggere. Li contiamo nella tabella qui sotto.",
      "È un bar, un banco di accoglienza o un altro posto dove si chiede, oppure un bagno per i clienti.",
      "È su OpenStreetMap e non nell'elenco della città.",
      "La data è un giorno festivo in quella città. I bagni che l'elenco dà aperti 24 ore su 24 restano indicati come aperti, e così quelli per cui l'elenco dice che cosa succede nei festivi. Tutti gli altri hanno orari non noti.",
      `L'elenco ha più di ${r.staleDays} giorni a quella data. Dopo ${r.deadDays} giorni nessuna strada viene evidenziata e ogni bagno ha orari non noti.`,
      "È attivo un filtro (senza gradini, gratuiti o con fasciatoio) e l'elenco non dice nulla. Un bagno per cui l'elenco dice che non ha quella caratteristica esce dal conteggio.",
    ],
    newYork:
      'Una regola di New York merita una frase a parte. L\'elenco dei parchi dà la maggior parte dei bagni come "8am-4pm, Open later seasonally" (dalle 8 alle 16, più tardi in alcune stagioni). Dal 1° aprile al 31 ottobre trattiamo gli orari fuori dalle 8-16 come orari non noti. Dal 1° novembre al 31 marzo li trattiamo come indicati come chiusi. La divisione segue la definizione che il dipartimento dei parchi dà dei propri bagni di stagione.',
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
      `Le voci che sono solo orinatoi sono escluse da ogni colonna. «Fuori servizio» conta le voci che l'elenco dà come chiuse o fuori servizio. «Possono evidenziare una strada» conta le voci che funzionano e che chiunque può usare: i bar convenzionati e i bagni riservati ai clienti non ci sono. «Orari leggibili» è la quota di quelle voci di cui sappiamo leggere gli orari. ${rule(r, f)}`,
    share: (n: number, of: number, f: Format) => f.percent(of > 0 ? n / of : 0),
  },
  walk: {
    pace: (r: Rules, f: Format, minutes: number) =>
      `La camminata si misura lungo le strade e i sentieri di OpenStreetMap, a ${f.number(r.pace)} metri al secondo, oppure a ${f.number(r.slowPace)} se scegli la camminata lenta. Una camminata di ${minuti(minutes, f)} sono ${f.number(Math.round(minutes * 60 * r.pace))} metri, o ${f.number(Math.round(minutes * 60 * r.slowPace))} metri piano. Lo stesso passo vale per tutti.`,
    join: (r: Rules) =>
      `Un bagno è collegato alla strada più vicina entro ${r.snapMetres} metri, mai attraverso l'acqua e mai attraverso una strada dove nessuno può camminare, come un'autostrada. Conta anche il tratto dalla porta a quella strada. Un bagno di OpenStreetMap a meno di ${r.sameMetres} metri da uno dell'elenco viene considerato lo stesso bagno.`,
    inTime:
      "L'orologio corre mentre cammini. Una strada è evidenziata solo se il bagno resta indicato come aperto fino al tuo arrivo. Negli ultimi minuti prima dell'ora di chiusura indicata le strade evidenziate si ritirano verso la porta.",
    leftOutTitle: "Che cosa la camminata non considera",
    leftOut: [
      "Semafori e attese agli attraversamenti.",
      "Code davanti alla porta.",
      "Scale e pendenze. I gradini che OpenStreetMap ha mappato vengono usati, e non si aggiunge tempo per loro.",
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
    kept: (owner: string) => `, a cura di ${owner}. Licenza: `,
    credit: (text: string) => `Riga di credito: ${text}`,
    taken: (fetched: string, changed: string | null) =>
      changed
        ? `L'abbiamo scaricato il ${fetched}. Chi lo cura l'ha modificato l'ultima volta il ${changed}.`
        : `L'abbiamo scaricato il ${fetched}. L'elenco non ha una data di modifica, quindi non possiamo dimostrare che chi lo cura l'abbia modificato nell'ultimo anno.`,
    old: (days: number) => `Al momento della lettura questo elenco ha ${days} giorni.`,
    counts: (f: Format, c: CityFacts, day: string, late: string, early: string) =>
      `${f.number(c.listed)} voci. Per ${day} ne indica ${f.number(c.openAt23)} come aperte alle ${late} e ${f.number(c.openAt4)} alle ${early}.`,
    wrongTitle: "Errori e lacune note",
    report: "Segnala a chi cura l'elenco che una voce è sbagliata:",
    noReport: "L'elenco non dà un indirizzo per le segnalazioni. La sua pagina:",
    known: {
      newyork: (c: CityFacts, f: Format) => [
        `${f.number(c.contradictedLibraries)} filiali delle biblioteche pubbliche stampano gli orari del martedì e del giovedì come "10:00 pm - 7:00 pm", dove si intendevano le 10:00 del mattino. Abbiamo aperto la pagina di ognuna: il mercoledì chiudono tra le 18 e le 20. Il nostro lettore rifiuta un intervallo così e ognuna di queste voci è segnata come smentita.`,
        "Hudson River Park dà ai bagni di Pier 45 e di Chelsea Waterside, sulla propria pagina, orari più brevi di quelli dell'elenco della città.",
        'La maggior parte dei bagni dei parchi dice "8am-4pm, Open later seasonally" (dalle 8 alle 16, più tardi in alcune stagioni). Nessuna pagina diversa da quella della città dice che in inverno chiudono dopo le quattro. La pagina di Bryant Park dà orari più tardi, quindi lì l\'elenco sbaglia.',
        "Grand Central Terminal e Moynihan Train Hall hanno bagni pubblici che questo elenco non riporta con gli orari.",
        "I circoli di tennis e di golf sono luoghi per i clienti. A un estraneo possono chiedere di pagare o possono mandarlo via.",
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
      ],
      munich: () => [
        "Il gestore ha rifiutato l'apertura 24 ore su 24 dei bagni nelle stazioni centrali della U-Bahn. Una relazione del consiglio comunale ne dà gli orari dalle 6 a mezzanotte e non nomina quelli che abbiamo campionato.",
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
      "A New York abbiamo guardato ogni voce indicata come aperta alle 23:00 o alle 04:00 di un mercoledì di dicembre, e un campione dei bagni dei parchi indicati dalle 8 alle 16. Nelle altre città abbiamo estratto a caso 25 voci tra quelle attive, con un seme fisso, così che l'estrazione si possa ripetere.",
      "Per ogni voce abbiamo cercato una pagina scritta da qualcuno che non fosse chi cura l'elenco: il gestore, il parco o la stazione, una pagina del comune, un articolo di cronaca o un elenco di luoghi con gli orari. Abbiamo annotato l'indirizzo, la data e poche parole.",
      "Un verdetto è «confermata» quando una seconda fonte dà orari che comprendono quel momento. È «smentita» quando una seconda fonte dice che in quel momento è chiuso, o che la voce non è ciò che dice l'elenco. È «nulla trovato» quando non c'è una pagina utilizzabile, oppure le pagine non concordano.",
      "OpenStreetMap non è stato usato come seconda fonte. Non abbiamo contato nemmeno le mappe dei bagni che copiano i dati aperti della città.",
    ],
    tableTitle: "Che cosa è venuto fuori",
    columns: ["Città", "Voci controllate", "Confermate", "Smentite", "Nulla trovato"],
    nightTitle: "Indicati come aperti a tarda ora",
    nightColumns: ["Città", "Alle 23:00", "Alle 04:00"],
    nightCaption: (date: string) =>
      `Bagni indicati come aperti il mercoledì ${date}, messe da parte le voci smentite.`,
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
      "Non imposta cookie e non conserva impostazioni, account né statistiche. Il browser salva una copia dei file del sito, delle città e degli elenchi che hai guardato, così la pagina si apre anche senza rete. Niente di tutto questo riguarda te.",
      "L'angolo che scegli, toccando, cercando o con la posizione, viene scritto nell'indirizzo dopo il #, insieme ai minuti, all'ora e ai filtri. I browser non inviano ciò che viene dopo il #. Un link che copi porta con sé quell'angolo, quindi mandalo solo se sei tranquillo all'idea di mandare quel luogo.",
      "Le immagini che puoi salvare mostrano la città, l'ora e il conteggio. Non mostrano mai una posizione.",
    ],
  },
  wrong: {
    text: "Ogni bagno sulla mappa ha un link alla pagina dove chi lo cura raccoglie le segnalazioni. Chi cura ogni elenco è nominato sopra, con quell'indirizzo dove esiste. Questo sito non raccoglie segnalazioni e non ne conserva. Quando scrivi, indica il nome del bagno, il giorno e l'ora e che cosa hai visto.",
  },
  numbers: {
    text: (monday: string, saturday: string, sunday: string) =>
      `I conteggi e le quote di questo sito stanno in un unico file, per mercoledì ${monday}, sabato ${saturday} e domenica ${sunday}, ora per ora, con e senza il filtro «senza gradini». È fatto con gli stessi file che il sito serve.`,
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
