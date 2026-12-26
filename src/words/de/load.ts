import type { Problem } from "../../load/fetch.ts";

export const load = {
  loading: (name: string) => `${name} wird geladen.`,
  failed: (problem: Problem, name: string) => {
    switch (problem) {
      case "unreachable":
        return `Der Server ist nicht erreichbar, und ${name} ist auf diesem Gerät noch nicht gespeichert.`;
      case "missing":
        return `Die Datei für ${name} liegt nicht auf dem Server.`;
      case "server":
        return `Der Server konnte die Datei für ${name} nicht senden.`;
      case "page":
        return `Der Server hat statt der Datei für ${name} eine Webseite geschickt.`;
      case "cut":
        return `Die Datei für ${name} ist nicht vollständig angekommen.`;
      case "damaged":
        return `Die Datei für ${name} ist beschädigt angekommen.`;
    }
  },
  retry: "Noch einmal versuchen",
  offline: (date: string, days: number) =>
    `Keine Verbindung. Die Liste auf diesem Gerät stammt vom ${date}${
      days > 0 ? ` und ist ${days} ${days === 1 ? "Tag" : "Tage"} alt` : ""
    }.`,
  map: "Eine Karte der Stadt. Die nächsten Toiletten stehen als Liste im Infofeld.",
};
