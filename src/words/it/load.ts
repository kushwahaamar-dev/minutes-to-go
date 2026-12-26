import type { Problem } from "../../load/fetch.ts";

export const load = {
  loading: (name: string) => `Caricamento di ${name}.`,
  failed: (problem: Problem, name: string) => {
    switch (problem) {
      case "unreachable":
        return `Il server non è raggiungibile e i dati di ${name} non sono ancora su questo dispositivo.`;
      case "missing":
        return `Il file di ${name} non è sul server.`;
      case "server":
        return `Il server non è riuscito a inviare il file di ${name}.`;
      case "page":
        return `Il server ha inviato una pagina web al posto del file di ${name}.`;
      case "cut":
        return `Il file di ${name} ha smesso di arrivare prima di essere completo.`;
      case "damaged":
        return `Il file di ${name} è arrivato danneggiato.`;
    }
  },
  retry: "Riprova",
  offline: (date: string, days: number) =>
    `Sei offline. L'elenco salvato su questo dispositivo è quello di ${date}${
      days > 0 ? `, vecchio di ${days} ${days === 1 ? "giorno" : "giorni"}` : ""
    }.`,
  map: "Una mappa della città. I bagni più vicini sono elencati nel pannello.",
};
