import type { LineKind, State, ToiletKind } from "../../core/types.ts";
import type { Format } from "../format.ts";
import { laterDay } from "../later.ts";
import { NOTES } from "./notes.ts";
import { hour } from "./time.ts";

/** The end of a stretch of hours: the end of the day is midnight, not 24:00. */
const endText = (f: Format, end: number) => (end === 1440 ? "medianoche" : f.time(end));

/** A moment with its article, so that "hasta", "desde" and "antes de" can stand in front: "las 22:00", "la medianoche". */
const later = (day: string | null) => (day ? `del ${day}` : "de mañana");

const untilText = (f: Format, until: number, today: string) =>
  until > 1440
    ? `${hour(f.time(until))} ${later(laterDay(f, until, today))}`
    : until === 1440
      ? "la medianoche"
      : hour(f.time(until));

const walk = (minutes: number, distance: string) => `${minutes} min, ${distance}`;

export const corner = {
  title: "Este punto",
  at: (first: string, second: string | null) =>
    second ? `${first} con ${second}` : first,
  late: (minutes: number) =>
    `Ningún baño a menos de ${minutes} minutos de aquí sigue figurando como abierto cuando llegues.`,
  leaveBy: (time: string) => `Sal antes de ${time} para llegar a tiempo.`,
  nearest: (walk: number, name: string) =>
    `El baño más cercano que figura como abierto está a ${walk} ${walk === 1 ? "minuto" : "minutos"} a pie: ${name}.`,
  beyond: (minutes: number) =>
    `Queda más lejos de los ${minutes} minutos que has elegido.`,
  nearerUnsure: (walk: number, name: string) =>
    `Uno más cercano, a ${walk} ${walk === 1 ? "minuto" : "minutos"} a pie, tiene un horario desconocido: ${name}.`,
  nearerSilent: (walk: number, what: string, name: string) =>
    `Uno más cercano, a ${walk} ${walk === 1 ? "minuto" : "minutos"} a pie, figura como abierto, pero la lista no dice nada sobre ${what}: ${name}.`,
  nothingNear:
    "Desde aquí no se llega a tiempo a pie a ningún baño que figure como abierto.",
  withoutFilter: (filter: string, far: number, walk: number, name: string) =>
    `Con «${filter}» activado, ningún baño figura como abierto a menos de ${far} minutos de aquí. Sin ese filtro, el más cercano está a ${walk} ${walk === 1 ? "minuto" : "minutos"} a pie: ${name}.`,
  startsAway: (distance: string) =>
    `El recorrido empieza en la calle más cercana, a ${distance} del lugar que elegiste.`,
  startsAwaySteps: (distance: string) =>
    `Con «sin escalones» activado, las calles del lugar que elegiste no llevan a ningún sitio. El recorrido empieza a ${distance}, en la calle más cercana desde la que sí se puede seguir.`,
  startsAwayIsland: (distance: string) =>
    `La calle del lugar que elegiste está aislada de las demás. El recorrido empieza a ${distance}, en la calle más cercana que está unida al resto.`,
  noStreet: "No conocemos ninguna calle cerca de este lugar.",
  working: "Calculando el alcance desde este punto.",
  day: (minutes: number, spans: string) =>
    `Este día, a menos de ${minutes} minutos de aquí hay un baño que figura como abierto: ${spans}.`,
  span: (f: Format, from: number, to: number) =>
    from === 0 && to === 1440
      ? "durante las 24 horas"
      : `de ${f.time(from)} a ${endText(f, to)}`,
  list: "Baños más cercanos",
  walk,
  way: "El camino está dibujado en el mapa.",
  wayWithSteps: "El camino está dibujado en el mapa. Tiene escalones.",
  ways: {
    title: "El camino con palabras",
    titleTo: (name: string) => `El camino a ${name} con palabras`,
    compass: [
      "norte",
      "noreste",
      "este",
      "sureste",
      "sur",
      "suroeste",
      "oeste",
      "noroeste",
    ],
    on: (name: string) => `por ${name}`,
    onKind: {
      street: "por una calle sin nombre",
      main: "por una vía principal sin nombre",
      path: "por un camino",
      steps: "por unas escaleras",
      square: "cruzando una plaza",
      bridge: "por un puente",
    } satisfies Record<LineKind, string>,
    into: (name: string) => `hacia ${name}`,
    intoKind: {
      street: "hacia una calle sin nombre",
      main: "hacia una vía principal sin nombre",
      path: "hacia un camino",
      steps: "hacia unas escaleras",
      square: "hacia una plaza",
      bridge: "hacia un puente",
    } satisfies Record<LineKind, string>,
    start: (direction: string, where: string, distance: string) =>
      `Camina ${distance} hacia el ${direction} ${where}.`,
    turns: {
      straight: "Sigue",
      slightLeft: "Gira ligeramente a la izquierda",
      slightRight: "Gira ligeramente a la derecha",
      left: "Gira a la izquierda",
      right: "Gira a la derecha",
      sharpLeft: "Gira en ángulo cerrado a la izquierda",
      sharpRight: "Gira en ángulo cerrado a la derecha",
      back: "Da media vuelta",
    },
    then: (turn: string, where: string | null, distance: string) =>
      where
        ? `${turn} ${where}, ${distance}.`
        : turn === "Sigue"
          ? `${turn} ${distance}.`
          : `${turn} y sigue ${distance}.`,
    steps: (turn: string | null, name: string | null, distance: string) =>
      `${turn ? `${turn} y toma` : "Toma"} las escaleras${name ? ` de ${name}` : ""}, ${distance}.`,
    side: { left: "a la izquierda", right: "a la derecha", ahead: "de frente" },
    arrive: {
      left: "Está a la izquierda.",
      right: "Está a la derecha.",
      ahead: "Está justo delante.",
      here: "Ya has llegado.",
    },
    door: (distance: string, side: string) =>
      `La puerta está ${distance} más allá, ${side}.`,
    close: (distance: string, side: string) => `Está a ${distance} de aquí, ${side}.`,
  },
  state: {
    open: (until: string | null) =>
      until ? `Figura como abierto hasta ${until}` : "Figura como abierto las 24 horas",
    unsure: "Horario desconocido",
    shut: "Figura como cerrado",
    out: "Figura como fuera de servicio",
  } satisfies Record<State, string | ((until: string | null) => string)>,
  silent: (what: string) => `Figura como abierto. Nada sobre ${what}`,
  openLate: (until: string) =>
    `Figura como abierto hasta ${until}, pero no llegarías a tiempo`,
  untilText,
  onlyMapped: "Solo en OpenStreetMap",
};

export const toilet = {
  kinds: {
    street: "Baño de calle",
    park: "Parque",
    library: "Biblioteca",
    station: "Estación",
    market: "Mercado",
    cemetery: "Cementerio",
    building: "Edificio",
    petrol: "Gasolinera",
    snackbar: "Bar o quiosco",
    cafe: "Cafetería o restaurante",
    bus: "Estación o terminal de autobuses",
    plaza: "Plaza privada",
    sports: "Instalación deportiva",
    other: "Baño",
  } satisfies Record<ToiletKind, string>,
  kindWith: (kind: string, term: string) => `${kind} (${term})`,
  kindNote: {
    plaza: "Un espacio público dentro de un edificio privado.",
  } as Partial<Record<ToiletKind, string>>,
  openUntil: (until: string) => `Figura como abierto hasta ${until}.`,
  openLate: (until: string) =>
    `Figura como abierto hasta ${until}, pero desde este punto no llegarías a tiempo.`,
  openAlways: "Figura como abierto las 24 horas.",
  shutUntil: (from: string) => `Figura como cerrado. Figura como abierto desde ${from}.`,
  shut: "Figura como cerrado.",
  out: "Figura como fuera de servicio.",
  unsure: "La lista no da un horario que podamos leer para este momento.",
  onlyMapped:
    "Solo figura en OpenStreetMap, no en la lista de la ciudad. Su horario es desconocido.",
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
  listSays: { yes: "Sí, según la lista", no: "No, según la lista" },
  noList:
    "Ninguna lista dice si un baño exige llave o hoy está fuera de servicio, y nosotros tampoco lo sabemos.",
  free: "Gratis",
  notFree: "De pago",
  walk,
  access: {
    public: "Cualquier persona",
    ask: "Hay que pedirlo al personal",
    customers: "Solo clientes",
  },
  accessUnsaid: "La lista no dice quién puede usarlo.",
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
      from === 0 && to === 1440
        ? "Las 24 horas"
        : `${f.time(from)} a ${to > 1440 ? `${f.time(to)} del día siguiente` : endText(f, to)}`,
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
    note: (words: string) => NOTES[words] ?? "",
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
      `OpenStreetMap da el mismo horario para este lugar: ${hours}. Cualquiera puede editarlo, así que no cuenta como segunda fuente.`,
    unread: (hours: string) =>
      `OpenStreetMap da este horario para este lugar: ${hours}. No hemos podido compararlo con la lista.`,
    link: "Verlo en OpenStreetMap",
  },
  listPage: "La página de la lista para esta entrada",
  report: "Avisar a la ciudad de que hay un error",
  noReport:
    "No hemos encontrado ninguna página que llegue a quien mantiene esta lista. La página de la propia lista:",
  back: "Volver al punto",
};
