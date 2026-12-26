import type { Format } from "../format.ts";
import { at } from "./time.ts";

export const front = {
  label: (f: Format, open: number, listed: number, time: string) =>
    `Una ventana por cada uno de los ${f.number(listed)} baños de la lista. ${f.number(open)} ${open === 1 ? "figura como abierto" : "figuran como abiertos"} ${at(time)}.`,
  state: {
    open: "figura como abierto",
    unsure: "horario desconocido",
    shut: "figura como cerrado",
    out: "figura como cerrado",
  },
  hint: "Acerca el cursor a una ventana para ver de qué baño se trata. Púlsala para verlo en el mapa.",
};
