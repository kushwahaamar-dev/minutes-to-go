import type { Format } from "../format.ts";
import { At } from "./time.ts";

export const dark = {
  title: "Al caer la noche",
  intro: (cities: string) =>
    `${cities} ciudades a la misma hora local, con un solo reloj. Va primero la que tiene más ventanas que cambian entre las 14:00 y las 23:00.`,
  when: (day: string) => `${day}.`,
  key: {
    lead: "Una ventana por cada baño de la lista.",
    open: "figura como abierto",
    unsure: "horario desconocido",
    shut: "figura como cerrado",
  },
  play: "Reproducir desde las 14:00",
  stop: "Detener",
  clock: "Hora, la misma en todas las ciudades",
  of: (f: Format, open: number, listed: number) =>
    `${f.count(open)} de ${f.number(listed)}`,
  ofListed: (listed: string) => `de ${listed}, abiertos según la lista`,
  streets: (percent: string, time: string) =>
    `${At(time)}, ${/^\d/.test(percent) ? `el ${percent}` : percent} de sus calles quedan a menos de 10 minutos a pie de un baño.`,
  loading: "Cargando las listas.",
  failed: "No se han podido cargar las listas.",
  table: {
    title: "Las mismas cifras en una tabla",
    caption: (day: string, time: string) =>
      `${day}, ${time}. Las calles se cuentan a la hora en punto.`,
    city: "Ciudad",
    listed: "En la lista",
    known: "Horario legible",
    open: "Figuran como abiertos",
    streets: "Calles a menos de 10 minutos",
    change: "Ventanas que cambian, de 14:00 a 23:00",
    changed: (changed: string, readable: string, percent: string) =>
      `${changed} de ${readable}, ${percent}`,
  },
  files: {
    title: "Las cifras como archivos",
    text: "Todas las ciudades y todas las horas del día, tal como se contaron para esta página.",
    csv: "CSV",
    json: "JSON",
    full: "El archivo completo de cifras",
  },
  how: {
    title: "Cómo se contó",
    counted: (day: string) =>
      `Contamos un baño cuando la lista de la propia ciudad dice que funciona, que puede usarlo cualquiera, que no es solo un urinario y que su horario del ${day} incluye ese minuto. Las entradas sin horario, las que tienen un horario que no podemos leer y los baños solo para clientes quedan fuera de ese recuento. El porcentaje de calles se mide sobre la longitud de calles transitables a pie de OpenStreetMap, a 1,2 metros por segundo, a menos de 10 minutos de un baño contado de ese modo. No se añade nada por semáforos, escaleras ni colas.`,
    sentences:
      "La frase que hay bajo cada ciudad dice solo lo que comprobamos con una segunda fuente. Donde no comprobamos nada, no hay frase.",
  },
  ranking: {
    title: "Cómo se ordenan las ciudades",
    text: "Una ventana cambia cuando la lista da un baño como abierto a una de las dos horas y no a la otra. Solo se cuentan las entradas cuyo horario podemos leer, y va primera la ciudad con más ventanas cambiadas. Una lista larga cambia más ventanas que una corta, por eso la tabla da también el porcentaje. Las listas no son iguales: unas nombran solo los baños que gestiona la ciudad, otras añaden estaciones, parques y bibliotecas. Una lista corta puede hacer que una ciudad parezca a oscuras, y una lista que dice 24 horas para todo puede hacer que parezca iluminada.",
  },
  pictureRule: (shown: string, all: string) =>
    `La imagen muestra ${shown} de las ${all} ciudades, las que más se diferencian entre sí. Empieza por la ciudad cuyas ventanas más cambian. Cada una de las siguientes es la ciudad cuyos porcentajes de ventanas que figuran como abiertas a las 14:00 y a las 23:00 están más lejos de los de todas las ciudades ya elegidas.`,
  nights: {
    newyork:
      "Casi toda la lista está formada por baños de parques (Parks) con horario de 8:00 a 16:00. De las 26 entradas cuyo horario incluye las 23:00 de un miércoles de diciembre, una segunda fuente confirmó 12 y contradijo 8.",
    paris:
      "La lista tiene 156 sanisettes que figuran como abiertas las 24 horas. Según la oficina de turismo, unas 150 de unas 400 están abiertas las 24 horas. No pudimos comprobar ninguna de ellas una por una.",
    berlin:
      "Ninguna página que no sea la de la propia ciudad da el horario de un solo baño. Su archivo dice que algunos baños de 24 horas cierran con heladas fuertes.",
    vienna:
      "De 25 entradas que comprobamos, 2 fueron contradichas. El baño de Donauinsel figura cerrado en invierno en el registro de la propia ciudad, y el de Stephansplatz está atendido por personal solo hasta las 23:00.",
    munich:
      "Un informe del ayuntamiento de octubre de 2025 da los baños de las estaciones principales de U-Bahn como abiertos de 6:00 a 24:00, y dice que el operador se negó a abrirlos las 24 horas. De 25 entradas que comprobamos, 2 tenían una segunda fuente.",
    lyon: "De 25 entradas que comprobamos, 1 tenía una segunda fuente y 1 fue contradicha: la oficina de turismo indica de 6:00 a 22:00 para la Place Guichard, y la lista dice de 6:00 a 2:00.",
  } as Record<string, string>,
  off: "Hong Kong no se dibuja aquí por las condiciones de sus datos abiertos. Su departamento de higiene dijo al Consejo Legislativo en diciembre de 2023 que todos sus baños públicos están abiertos las 24 horas del día (documento CB(2)1125/2023(03)).",
  picture: "Una imagen de esta hora",
};
