export const know = {
  city: {
    title: (name: string) => `Bagni pubblici indicati come aperti a tarda ora a ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `Secondo l'elenco della città stessa, a ${name} ${count} bagni pubblici sono indicati come aperti alle ${time} di ${day}. Il conteggio per ogni ora di quel giorno e ogni bagno con indirizzo e orari.`,
    heading: (name: string) =>
      `Bagni pubblici indicati come aperti a tarda ora a ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `L'elenco di ${name}, a cura di ${owner}, comprende ${listed} bagni pubblici. Le tabelle qui sotto dicono che cosa indica per ${day}, il prossimo mercoledì che non sia un giorno festivo.`,
    howLink: "Come lo sappiamo",
    byHour: (day: string) => `Bagni indicati come aperti, ora per ora, per ${day}`,
    hour: "Ora",
    listedAsOpen: "Indicati come aperti",
    hoursNotKnown: "Orari non noti",
    lateTitle: (time: string, day: string) =>
      `Indicati come aperti alle ${time} di ${day}`,
    nameCol: "Nome",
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
