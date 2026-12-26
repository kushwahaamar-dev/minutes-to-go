import type { Format } from "../format.ts";

export const front = {
  label: (f: Format, open: number, listed: number, time: string) =>
    `Una finestra per ogni bagno dell'elenco, ${f.number(listed)} in tutto. ${
      open === 1
        ? "Uno è indicato come aperto"
        : `${f.number(open)} sono indicati come aperti`
    } alle ${time}.`,
  state: {
    open: "indicato come aperto",
    unsure: "orari non noti",
    shut: "indicato come chiuso",
    out: "indicato come fuori servizio",
  },
  hint: "Passa su una finestra per vedere di quale bagno si tratta. Selezionala per vederlo sulla mappa.",
};
