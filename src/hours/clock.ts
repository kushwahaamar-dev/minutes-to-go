import type { Moment } from "../core/types.ts";
import { cityRules } from "./holidays.ts";

const formats = new Map<string, Intl.DateTimeFormat>();

/** The city's own wall clock at an instant, whatever zone the device is in. */
export function now(city: string, at: Date | number = Date.now()): Moment {
  const zone = cityRules(city).zone;
  let format = formats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    formats.set(zone, format);
  }
  const p: Record<string, string> = {};
  for (const part of format.formatToParts(at)) p[part.type] = part.value;
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    minute: Number(p.hour) * 60 + Number(p.minute),
  };
}
