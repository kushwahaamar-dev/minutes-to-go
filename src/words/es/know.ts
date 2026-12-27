import type { Format } from "../format.ts";
import type { ToiletKind } from "../../core/types.ts";
import { At, at } from "./time.ts";

export const know = {
  places: {
    street: "en baños de calle",
    park: "en parques",
    library: "en bibliotecas",
    station: "en estaciones",
    market: "en mercados",
    cemetery: "en cementerios",
    building: "en edificios",
    petrol: "en gasolineras",
    snackbar: "en bares o quioscos",
    cafe: "en cafeterías o restaurantes",
    bus: "en estaciones o terminales de autobuses",
    plaza: "en plazas privadas",
    sports: "en instalaciones deportivas",
    other: "en lugares que la lista no nombra",
  } satisfies Record<ToiletKind, string>,
  kinds: {
    lead: (f: Format, n: number, total: number, place: string) =>
      n === total
        ? total === 1
          ? `El único está ${place}.`
          : `Los ${f.number(total)} están ${place}.`
        : `${f.number(n)} de los ${f.number(total)} están ${place}.`,
    part: (f: Format, n: number, place: string) => `${f.number(n)} ${place}`,
    rest: (parts: string) => `Los demás: ${parts}.`,
  },
  city: {
    title: (name: string) =>
      `Baños públicos que figuran como abiertos de noche en ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `La lista propia de ${name} tiene ${count} baños que figuran como abiertos ${at(time)} el ${day}. Incluye el recuento de cada hora de ese día y cada baño con su dirección y su horario.`,
    heading: (name: string) =>
      `Baños públicos que figuran como abiertos de noche en ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `La lista propia de ${name}, que mantiene ${owner}, tiene ${listed} entradas. Las tablas siguientes dicen qué figura en ella para el ${day}.`,
    today: (day: string) =>
      `El mapa muestra el día que elijas, y al principio el de hoy. Las tablas de esta página son siempre del ${day}, el próximo miércoles que no es festivo en ninguna de las ciudades de este sitio.`,
    hoursRead: (read: string, could: string, share: string) =>
      `Horario legible: ${read} de las ${could} entradas que podrían iluminar una calle, ${share}.`,
    howLink: "Cómo lo sabemos",
    byHour: (day: string) => `Baños que figuran como abiertos, hora a hora, el ${day}`,
    hour: "Hora",
    listedAsOpen: "Figuran como abiertos",
    hoursNotKnown: "Horario desconocido",
    lateTitle: (time: string, day: string) =>
      `Figuran como abiertos ${at(time)} el ${day}`,
    nameCol: "Nombre",
    kindCol: "Tipo de lugar",
    whereCol: "Dónde",
    near: (street: string) => `Cerca de ${street}`,
    position: (lat: string, lon: string) => `En ${lat}, ${lon}`,
    account: (
      f: Format,
      a: {
        named: number;
        open: number;
        contradicted: number;
        asked: number;
        other: number;
      },
      time: string,
    ) => {
      const out = (n: number) => (n === 1 ? "queda fuera" : "quedan fuera");
      const set = [
        a.contradicted &&
          `${f.number(a.contradicted)} ${out(a.contradicted)}, porque una segunda fuente que consultamos dice que ${a.contradicted === 1 ? "está cerrada entonces o que no es" : "están cerradas entonces o que no son"} lo que dice la lista`,
        a.asked &&
          `${f.number(a.asked)} ${out(a.asked)}, porque la lista dice que hay que pedir el acceso o que ${a.asked === 1 ? "es" : "son"} para clientes`,
        a.other &&
          `${f.number(a.other)} ${out(a.other)}, por un motivo que no es ninguno de estos`,
      ].filter(Boolean);
      return `${At(time)} la lista nombra ${f.number(a.named)} ${a.named === 1 ? "entrada cuyo horario incluye" : "entradas cuyo horario incluye"} ese momento. ${f.number(a.open)} ${a.open === 1 ? "se muestra como abierta" : "se muestran como abiertas"} según la lista.${set.length ? ` ${set.join(". ")}.` : ""}`;
    },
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
