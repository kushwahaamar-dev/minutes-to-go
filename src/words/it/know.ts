import type { Format } from "../format.ts";
import type { ToiletKind } from "../../core/types.ts";

export const know = {
  /** Where a toilet of each kind is, as a sentence says it: "nei distributori di benzina". */
  places: {
    street: "per strada",
    park: "nei parchi",
    library: "nelle biblioteche",
    station: "nelle stazioni",
    market: "nei mercati",
    cemetery: "nei cimiteri",
    building: "negli edifici",
    petrol: "nei distributori di benzina",
    snackbar: "negli snack bar o nei chioschi",
    cafe: "nei bar o nei ristoranti",
    bus: "nelle autostazioni o nei capolinea",
    plaza: "nelle piazze private",
    sports: "negli impianti sportivi",
    other: "in luoghi che l'elenco non nomina",
  } satisfies Record<ToiletKind, string>,
  kinds: {
    lead: (f: Format, n: number, total: number, place: string) =>
      n === total
        ? total === 1
          ? `L'unico si trova ${place}.`
          : `Tutti i ${f.number(total)} si trovano ${place}.`
        : `${f.number(n)} su ${f.number(total)} si trovano ${place}.`,
    part: (f: Format, n: number, place: string) => `${f.number(n)} ${place}`,
    rest: (parts: string) => `Gli altri: ${parts}.`,
  },
  city: {
    title: (name: string) => `Bagni pubblici indicati come aperti a tarda ora a ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `Secondo l'elenco della città stessa, a ${name} ${count} bagni sono indicati come aperti alle ${time} di ${day}. Il conteggio per ogni ora di quel giorno e ogni bagno con indirizzo e orari.`,
    heading: (name: string) =>
      `Bagni pubblici indicati come aperti a tarda ora a ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `L'elenco di ${name}, a cura di ${owner}, comprende ${listed} voci. Le tabelle qui sotto dicono che cosa indica per ${day}.`,
    today: (day: string) =>
      `La mappa mostra il giorno che scegli, e per cominciare oggi. Le tabelle di questa pagina sono sempre per ${day}, il prossimo mercoledì che non sia un giorno festivo in nessuna delle città di questo sito.`,
    hoursRead: (read: string, could: string, share: string) =>
      `Orari leggibili: ${read} delle ${could} voci che possono evidenziare una strada, ${share}.`,
    howLink: "Come lo sappiamo",
    byHour: (day: string) => `Bagni indicati come aperti, ora per ora, per ${day}`,
    hour: "Ora",
    listedAsOpen: "Indicati come aperti",
    hoursNotKnown: "Orari non noti",
    lateTitle: (time: string, day: string) =>
      `Indicati come aperti alle ${time} di ${day}`,
    nameCol: "Nome",
    kindCol: "Tipo di luogo",
    near: (street: string) => `Vicino a ${street}`,
    position: (lat: string, lon: string) => `A ${lat}, ${lon}`,
    account: (
      f: Format,
      a: {
        named: number;
        open: number;
        contradicted: number;
        asked: number;
        other: number;
      },
      time: string,
    ) => {
      const not = (n: number) => (n === 1 ? "non lo è" : "non lo sono");
      const set = [
        a.contradicted &&
          `${f.number(a.contradicted)} ${not(a.contradicted)}, perché una seconda fonte che abbiamo controllato dice che ${a.contradicted === 1 ? "in quel momento è chiusa" : "in quel momento sono chiuse"}, o che ${a.contradicted === 1 ? "non è" : "non sono"} ciò che dice l'elenco`,
        a.asked &&
          `${f.number(a.asked)} ${not(a.asked)}, perché l'elenco dice di chiedere o che ${a.asked === 1 ? "è riservata" : "sono riservate"} ai clienti`,
        a.other &&
          `${f.number(a.other)} ${not(a.other)}, per un motivo che non è nessuno di questi`,
      ].filter(Boolean);
      return `Alle ${time} l'elenco nomina ${f.number(a.named)} ${a.named === 1 ? "voce" : "voci"} i cui orari comprendono quell'ora. ${f.number(a.open)} ${a.open === 1 ? "è indicata come aperta" : "sono indicate come aperte"}.${set.length ? ` ${set.join(". ")}.` : ""}`;
    },
    whereCol: "Dove",
    hoursCol: "Orari nell'elenco",
    none: "Nessuno.",
  },
  home: {
    title:
      "Minutes to go: dove puoi essere e avere ancora vicino un bagno indicato come aperto",
    description:
      "Scegli una città e un'ora. Sono evidenziate le strade a pochi minuti a piedi da un bagno che l'elenco della città stessa dà come aperto.",
    heading: "Minutes to go",
    text: "Scegli una città, un'ora e quanti minuti sei disposto a camminare. Sono evidenziate le strade che distano quella camminata da un bagno che l'elenco della città stessa dà come aperto.",
    cities: "Città",
  },
  afterDark: {
    title:
      "Dopo il tramonto: bagni pubblici indicati come aperti di notte, città per città",
    description:
      "Le città alla stessa ora, su un unico orologio. Ogni finestra è un bagno pubblico dell'elenco della città.",
    heading: "Dopo il tramonto",
    text: "Ogni città secondo il proprio elenco, alla stessa ora. Per spostare l'orologio serve JavaScript.",
  },
  how: {
    title: "Come lo sappiamo: le regole, gli elenchi e i numeri dietro Minutes to go",
    description:
      "Che cosa significa indicato come aperto, come si misura una camminata, da dove viene l'elenco di ogni città, quanto è vecchio e che cosa si sa che non va.",
  },
};
