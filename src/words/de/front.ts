import type { Format } from "../format.ts";

export const front = {
  label: (f: Format, open: number, listed: number, time: string) =>
    `Ein Fenster für jede der ${f.number(listed)} aufgeführten Toiletten. ${f.number(open)} ${open === 1 ? "ist" : "sind"} um ${time}\u00a0Uhr laut\u00a0Liste geöffnet.`,
  state: {
    open: "laut\u00a0Liste geöffnet",
    unsure: "Zeiten unbekannt",
    shut: "laut\u00a0Liste geschlossen",
    out: "laut\u00a0Liste außer Betrieb",
  },
  hint: "Auf ein Fenster zeigen, um zu sehen, welche Toilette es ist. Eines auswählen, um sie auf der Karte zu sehen.",
};
