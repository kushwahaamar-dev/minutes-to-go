import type { Refused } from "../../find/locate.ts";

export const find = {
  title: "Buscar un lugar",
  label: "Estación, plaza, parque o calle",
  locate: "Usar mi ubicación",
  stays:
    "Tu ubicación solo se pide cuando pulsas este botón. Se queda en esta página y no se envía a ninguna parte.",
  looking: "Buscando tu ubicación.",
  loading: "La ciudad aún se está cargando.",
  youAreIn: (city: string) => `Estás en ${city}.`,
  openCity: (city: string) => `Abrir ${city}`,
  outsideAll: (city: string, distance: string) =>
    `Tu ubicación está fuera de todas las ciudades de aquí. La más cercana es ${city}, a ${distance}.`,
  none: (city: string) => `No hay ningún lugar con ese nombre en ${city}.`,
  found: (n: number) => `${n} ${n === 1 ? "lugar encontrado" : "lugares encontrados"}.`,
  refused: {
    outside: (city: string) =>
      `Tu ubicación está fuera de ${city}, así que no hay ningún punto que mostrar. Busca un lugar.`,
    denied:
      "No hemos podido obtener tu ubicación porque el navegador no la ha compartido. Busca un lugar, o permítela para esta página y vuelve a pulsar el botón.",
    unavailable: "No hemos podido encontrar tu ubicación ahora mismo. Busca un lugar.",
    slow: "Encontrar tu ubicación ha tardado demasiado. Vuelve a pulsar el botón o busca un lugar.",
    rough:
      "Tu ubicación solo se conoce con un kilómetro o más de margen, y eso es demasiado impreciso para señalar un punto. Busca un lugar.",
    wrong: "La ubicación que ha dado tu dispositivo no tiene sentido. Busca un lugar.",
  } satisfies Record<Refused, string | ((city: string) => string)>,
  kinds: {
    station: "estación",
    square: "plaza",
    park: "parque",
    sight: "lugar de interés",
    street: "calle",
    quarter: "barrio",
  },
};
