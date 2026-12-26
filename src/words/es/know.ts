import { at } from "./time.ts";

export const know = {
  city: {
    title: (name: string) =>
      `Baños públicos que figuran como abiertos de noche en ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `La lista propia de ${name} tiene ${count} baños públicos que figuran como abiertos ${at(time)} el ${day}. Incluye el recuento de cada hora de ese día y cada baño con su dirección y su horario.`,
    heading: (name: string) =>
      `Baños públicos que figuran como abiertos de noche en ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `La lista propia de ${name}, que mantiene ${owner}, tiene ${listed} baños públicos. Las tablas siguientes dicen qué figura en ella para el ${day}, el próximo miércoles que no es festivo.`,
    howLink: "Cómo lo sabemos",
    byHour: (day: string) => `Baños que figuran como abiertos, hora a hora, el ${day}`,
    hour: "Hora",
    listedAsOpen: "Figuran como abiertos",
    hoursNotKnown: "Horario desconocido",
    lateTitle: (time: string, day: string) =>
      `Figuran como abiertos ${at(time)} el ${day}`,
    nameCol: "Nombre",
    whereCol: "Dónde",
    hoursCol: "Horario en la lista",
    none: "Ninguno.",
  },
  home: {
    title:
      "Minutes to go: dónde puedes estar y tener cerca un baño que figura como abierto",
    description:
      "Elige una ciudad y una hora. Se iluminan las calles que quedan a poca distancia a pie de un baño que figura como abierto en la lista de la propia ciudad.",
    heading: "Minutes to go",
    text: "Elige una ciudad, una hora y cuántos minutos vas a caminar. Se iluminan las calles que quedan a esa distancia a pie de un baño que figura como abierto en la lista de la propia ciudad.",
    cities: "Ciudades",
  },
  afterDark: {
    title:
      "Al caer la noche: baños públicos que figuran como abiertos, ciudad por ciudad",
    description:
      "Las ciudades a la misma hora, con un solo reloj. Cada ventana es un baño público de la lista de su ciudad.",
    heading: "Al caer la noche",
    text: "Cada ciudad según su propia lista, a la misma hora. Para mover el reloj hace falta JavaScript.",
  },
  how: {
    title: "Cómo lo sabemos: las reglas, las listas y las cifras de Minutes to go",
    description:
      "Qué significa «figura como abierto», cómo se mide un recorrido a pie, de dónde sale la lista de cada ciudad, qué antigüedad tiene y qué errores se le conocen.",
  },
};
