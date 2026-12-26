import type { Problem } from "../../load/fetch.ts";
import { dateLabel } from "./clock.ts";

export const load = {
  loading: (name: string) => `Loading ${name}.`,
  failed: (problem: Problem, name: string) => {
    switch (problem) {
      case "unreachable":
        return `Could not reach the server, and ${name} is not saved on this device yet.`;
      case "missing":
        return `The file for ${name} is not on the server.`;
      case "server":
        return `The server could not send the file for ${name}.`;
      case "page":
        return `The server sent a web page where the file for ${name} should be.`;
      case "cut":
        return `The file for ${name} stopped arriving before it was whole.`;
      case "damaged":
        return `The file for ${name} arrived damaged.`;
    }
  },
  retry: "Try again",
  /** Shown over the map when the list on screen is the copy saved on this device. */
  offline: (date: string, days: number) =>
    `You are offline. The list on this device is from ${dateLabel(date)}${
      days > 0 ? ` and is ${days} ${days === 1 ? "day" : "days"} old` : ""
    }.`,
  map: "A map of the city. The nearest toilets are listed in the panel.",
};
