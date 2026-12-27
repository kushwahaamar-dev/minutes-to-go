import type { Refused } from "../../find/locate.ts";

export const find = {
  title: "Cerca un luogo",
  label: "Stazione, piazza, parco o via",
  locate: "Usa la mia posizione",
  stays:
    "La tua posizione viene chiesta solo quando premi questo pulsante. Resta in questa pagina e non viene inviata da nessuna parte.",
  looking: "Cerco la tua posizione.",
  loading: "La città si sta ancora caricando.",
  youAreIn: (city: string) => `Sei a ${city}.`,
  openCity: (city: string) => `Apri ${city}`,
  outsideAll: (city: string, distance: string) =>
    `La tua posizione è fuori da tutte le città di questa pagina. La più vicina è ${city}, a ${distance}.`,
  none: (city: string) => `Nessun luogo con questo nome a ${city}.`,
  found: (n: number) => `${n} ${n === 1 ? "luogo trovato" : "luoghi trovati"}.`,
  refused: {
    outside: (city: string) =>
      `La tua posizione è fuori da ${city}, quindi non c'è nessun angolo da mostrare. Cerca invece un luogo.`,
    denied:
      "Il browser non ci ha dato la tua posizione. Cerca invece un luogo, oppure consentila per questa pagina e premi di nuovo il pulsante.",
    unavailable:
      "Per ora non siamo riusciti a trovare la tua posizione. Cerca invece un luogo.",
    slow: "Trovare la tua posizione ha richiesto troppo tempo. Premi il pulsante per riprovare, oppure cerca un luogo.",
    rough:
      "La tua posizione è nota solo con un margine di un chilometro o più, troppo largo per indicare un angolo. Cerca invece un luogo.",
    wrong:
      "La posizione fornita dal tuo dispositivo non ha senso. Cerca invece un luogo.",
  } satisfies Record<Refused, string | ((city: string) => string)>,
  kinds: {
    station: "stazione",
    square: "piazza",
    park: "parco",
    sight: "attrazione",
    street: "via",
    quarter: "quartiere",
  },
};
