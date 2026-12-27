import type { Format } from "../format.ts";
import { holidayName } from "./holidays.ts";
import { At, at, hour } from "./time.ts";

const toilets = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "baño", other: "baños" })}`;

export const clock = {
  countRest: (f: Format, open: number, listed: number) =>
    `de ${toilets(f, listed)} ${open === 1 ? "figura como abierto" : "figuran como abiertos"}`,
  atTime: (time: string) => at(time),
  shareRest: (minutes: number) =>
    `de las calles, a menos de ${minutes} minutos a pie de un baño.`,
  shareFrom: "Alcance:",
  showOpen: (f: Format, open: number) =>
    `Mostrar en el mapa ${open === 1 ? "el baño que figura como abierto" : `los ${f.number(open)} baños que figuran como abiertos`}`,
  legend: {
    open: "figura como abierto",
    unsure: "horario desconocido",
    rest: "ninguno figura como abierto",
  },
  age: (days: number) =>
    `La lista tiene ${days.toLocaleString("es")} ${days === 1 ? "día" : "días"} de antigüedad.`,
  dead: (days: number) =>
    `La lista tiene ${days.toLocaleString("es")} ${days === 1 ? "día" : "días"} de antigüedad, así que no se ilumina nada.`,
  slider: "Hora del día",
  sliderValue: (f: Format, time: string, open: number, listed: number) =>
    `${time}, ${f.number(open)} de ${toilets(f, listed)} ${open === 1 ? "figura como abierto" : "figuran como abiertos"}`,
  play: "Reproducir el día",
  stop: "Detener",
  now: "Ahora",
  nowThere: (city: string, time: string) =>
    `Ahora en ${city} ${/^0?1:/.test(time) ? "es" : "son"} ${hour(time)}.`,
  filters: "Filtros",
  here: "El día de este punto: línea continua cuando un baño figura como abierto al alcance, línea discontinua cuando solo hay horarios desconocidos",
  unit: (f: Format, n: number) => `Cada cuadrado equivale a ${toilets(f, n)}.`,
  day: "Día",
  days: "Elegir un día",
  today: "Hoy",
  tomorrow: "Mañana",
  closeDays: "Cerrar",
  square: (day: string, holiday: string | null) =>
    holiday ? `${day}, ${holiday}` : day,
  holidayName,
  holidayOn: (day: string, name: string) => `${day}: ${name}.`,
  holiday: (name: string) => `Día festivo: ${name}.`,
  nothingAtAll: "Ningún baño figura como abierto este día.",
  flat: (f: Format, low: number, high: number) =>
    low === high
      ? `${f.number(high)} ${high === 1 ? "figura como abierto" : "figuran como abiertos"} todo el día.`
      : `Entre ${f.number(low)} y ${f.number(high)} figuran como abiertos a lo largo del día.`,
  fewer: (f: Format, n: number, from: number, to: number) =>
    `${At(f.time(to))} ${n === 1 ? "figura como abierto" : "figuran como abiertos"} ${toilets(f, n)} menos que ${at(f.time(from))}.`,
  more: (f: Format, n: number, from: number, to: number) =>
    `${At(f.time(to))} ${n === 1 ? "figura como abierto" : "figuran como abiertos"} ${toilets(f, n)} más que ${at(f.time(from))}.`,
  forward: (f: Format, from: number, to: number) =>
    `${At(f.time(from))} los relojes se adelantan: no existe el tramo de ${f.time(from)} a ${f.time(to)}.`,
  back: (f: Format, from: number, to: number) =>
    `${At(f.time(to))} los relojes se atrasan: el tramo de ${f.time(from)} a ${f.time(to)} se repite y se dibuja una sola vez.`,
};
