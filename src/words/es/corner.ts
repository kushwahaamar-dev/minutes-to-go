import { toilet as english } from "../en/corner.ts";
import type { State, ToiletKind } from "../../core/types.ts";
import type { Format } from "../format.ts";
import { At, hour } from "./time.ts";

/** The end of a stretch of hours: the end of the day is midnight, not 24:00. */
const endText = (f: Format, end: number) => (end === 1440 ? "medianoche" : f.time(end));

/** A moment with its article, so that "hasta", "desde" and "antes de" can stand in front: "las 22:00", "la medianoche". */
const untilText = (f: Format, until: number) =>
  until > 1440
    ? `${hour(f.time(until))} de mañana`
    : until === 1440
      ? "la medianoche"
      : hour(f.time(until));

const walk = (minutes: number, distance: string) => `${minutes} min, ${distance}`;

export const corner = {
  title: "Este punto",
  at: (first: string, second: string | null) =>
    second ? `${first} con ${second}` : first,
  open: (f: Format, minutes: number, until: number | null) =>
    until === null
      ? `Un baño figura como abierto a menos de ${minutes} minutos de aquí, las 24 horas.`
      : `Un baño figura como abierto a menos de ${minutes} minutos de aquí hasta ${untilText(f, until)}.`,
  none: (minutes: number, time: string) =>
    `${At(time)}, ningún baño a menos de ${minutes} minutos de aquí figura como abierto.`,
  late: (minutes: number) =>
    `Ningún baño a menos de ${minutes} minutos de aquí sigue figurando como abierto cuando llegues.`,
  leaveBy: (time: string) => `Sal antes de ${time} para llegar a tiempo.`,
  nearest: (walk: number, name: string) =>
    `El más cercano que figura como abierto está a ${walk} ${walk === 1 ? "minuto" : "minutos"} a pie, en ${name}.`,
  nothingNear:
    "Desde aquí no se llega a tiempo a pie a ningún baño que figure como abierto.",
  noStreet: "No conocemos ninguna calle cerca de este lugar.",
  working: "Calculando el alcance desde este punto.",
  day: (minutes: number, spans: string) =>
    `Este día, a menos de ${minutes} minutos de aquí hay un baño que figura como abierto: ${spans}.`,
  dayNever: (minutes: number) =>
    `Este día, ningún baño a menos de ${minutes} minutos de aquí figura como abierto.`,
  dayAll: "todo el día",
  span: (f: Format, from: number, to: number) => `de ${f.time(from)} a ${endText(f, to)}`,
  list: "Baños más cercanos",
  walk,
  way: "El camino está dibujado en el mapa.",
  wayWithSteps: "El camino está dibujado en el mapa. Tiene escalones.",
  state: {
    open: (until: string | null) =>
      until ? `Figura como abierto hasta ${until}` : "Figura como abierto las 24 horas",
    unsure: "Horario desconocido",
    shut: "Figura como cerrado",
    out: "Figura como fuera de servicio",
  } satisfies Record<State, string | ((until: string | null) => string)>,
  openLate: (until: string) =>
    `Figura como abierto hasta ${until}, pero no llegarías a tiempo`,
  untilText,
  nextDay: "mañana",
  onlyMapped: "Solo en OpenStreetMap",
};

export const toilet = {
  kinds: {
    ...english.kinds, // English until translated
    street: "Baño de calle",
    park: "Parque",
    library: "Biblioteca",
    station: "Estación",
    market: "Mercado",
    cemetery: "Cementerio",
    building: "Edificio",
    other: "Baño",
  } satisfies Record<ToiletKind, string>,
  openUntil: (until: string) => `Figura como abierto hasta ${until}.`,
  openLate: (until: string) =>
    `Figura como abierto hasta ${until}, pero desde este punto no llegarías a tiempo.`,
  openAlways: "Figura como abierto las 24 horas.",
  shutUntil: (from: string) => `Figura como cerrado. Figura como abierto desde ${from}.`,
  shut: "Figura como cerrado.",
  out: "Figura como fuera de servicio.",
  unsure: "La lista no da un horario que podamos leer para este momento.",
  onlyMapped:
    "Solo figura en OpenStreetMap, no en la lista de la ciudad. Ninguna lista indica su horario.",
  facts: {
    walk: "Camino desde este punto",
    price: "Precio",
    stepFree: "Sin escalones",
    baby: "Cambiador de bebés",
    who: "Quién puede usarlo",
  },
  yes: "Sí",
  no: "No",
  unknown: "La lista no lo dice",
  free: "Gratis",
  notFree: "De pago",
  walk,
  access: {
    public: "Cualquier persona",
    ask: "Hay que pedirlo al personal",
    customers: "Solo clientes",
  },
  takeMe: {
    label: "Cómo llegar",
    says: {
      apple:
        "Abre este baño en Apple Maps con indicaciones a pie. No se envía nada antes de que pulses el botón.",
      phone:
        "Abre este baño en la aplicación de mapas de tu teléfono. No se envía nada antes de que pulses el botón.",
      osm: "Abre este baño en OpenStreetMap. No se envía nada antes de que pulses el botón.",
    },
  },
  hours: {
    title: "Horario",
    cityWords: "Lo que escribe la ciudad",
    ourReading: "Cómo lo leemos",
    none: "La lista no da horario.",
    unread: "No hemos podido leer este horario, así que no se usa.",
    shut: "Cerrado",
    unclear: "La lista no lo dice",
    days: (f: Format, from: number, to: number) =>
      from === to ? f.weekday(from) : `${f.weekday(from)} a ${f.weekday(to)}`,
    span: (f: Format, from: number, to: number) =>
      `${f.time(from)} a ${to > 1440 ? `${f.time(to)} del día siguiente` : endText(f, to)}`,
    season: (f: Format, from: string, to: string) =>
      `del ${f.monthDay(from)} al ${f.monthDay(to)}`,
    outsideShut: "Fuera de este horario figura como cerrado.",
    outsideUnsure:
      "La lista menciona horarios más tardíos en esta temporada, pero no dice cuáles.",
    holidays: {
      same: "Este horario no cambia en los días festivos.",
      shut: "Cerrado en los días festivos.",
      none: "La lista no dice qué pasa en los días festivos. Esos días mostramos todos los baños con horario desconocido, salvo los que figuran como abiertos las 24 horas.",
    },
    noSeason: "En esta fecha la lista no da horario, así que figura como cerrado.",
  },
  sourceTitle: "De dónde sale esto",
  urinal: "Solo urinario. No se cuenta.",
  unjoined:
    "No hemos podido asociar este baño a ninguna calle por la que se pueda caminar.",
  from: (f: Format, title: string, owner: string, fetched: string) =>
    `De la lista «${title}», que mantiene ${owner}. La tomamos el ${f.date(fetched)}.`,
  touched: (f: Format, date: string) =>
    `Esta entrada se modificó por última vez el ${f.date(date)}.`,
  second: {
    title: "Una segunda fuente",
    checked: (f: Format, date: string) => `Consultada el ${f.date(date)}:`,
    verdicts: {
      confirmed: "confirmó el horario",
      contradicted:
        "dio otro horario, así que este baño no se cuenta entre los que figuran como abiertos",
      "nothing found": "no encontró nada que lo confirme ni lo contradiga",
    },
  },
  osm: {
    title: "OpenStreetMap",
    differs: (hours: string) =>
      `OpenStreetMap da otro horario para este lugar: ${hours}. Las calles iluminadas siguen la lista de la ciudad.`,
    same: (hours: string) =>
      `OpenStreetMap da el mismo horario para este lugar: ${hours}.`,
    unread: (hours: string) =>
      `OpenStreetMap da este horario para este lugar: ${hours}. No hemos podido compararlo con la lista.`,
    link: "Verlo en OpenStreetMap",
  },
  listPage: "La página de la lista para esta entrada",
  report: "Avisar a la ciudad de que hay un error",
  noReport:
    "Esta lista no tiene página para correcciones. Escribe a la oficina de la ciudad que la mantiene.",
  back: "Volver al punto",
};
