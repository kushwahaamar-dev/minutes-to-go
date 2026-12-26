import type { Problem } from "../../load/fetch.ts";

export const load = {
  loading: (name: string) => `Cargando ${name}.`,
  failed: (problem: Problem, name: string) => {
    switch (problem) {
      case "unreachable":
        return `No se ha podido contactar con el servidor, y ${name} aún no está guardada en este dispositivo.`;
      case "missing":
        return `El archivo de ${name} no está en el servidor.`;
      case "server":
        return `El servidor no ha podido enviar el archivo de ${name}.`;
      case "page":
        return `El servidor ha enviado una página web en lugar del archivo de ${name}.`;
      case "cut":
        return `La descarga del archivo de ${name} se interrumpió antes de completarse.`;
      case "damaged":
        return `El archivo de ${name} ha llegado dañado.`;
    }
  },
  retry: "Volver a intentarlo",
  offline: (date: string, days: number) =>
    `Estás sin conexión. La lista de este dispositivo es del ${date}${
      days > 0 ? ` y tiene ${days} ${days === 1 ? "día" : "días"} de antigüedad` : ""
    }.`,
  map: "Un mapa de la ciudad. Los baños más cercanos aparecen en el panel.",
};
