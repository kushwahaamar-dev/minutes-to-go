import type { Format } from "../format.ts";
import { laterDay } from "../later.ts";

/**
 * Italian puts a small word before a time and the word changes with it: "alle 22:00", "a
 * mezzanotte", "all'alba", "al tramonto". The words of the page get a time as text (from
 * `f.time`, or "mezzanotte", or "01:00 di domani"), so the preposition is picked from the text.
 */
const FORMS = {
  at: { digits: "alle", midnight: "a", dawn: "all'", dusk: "al" },
  from: { digits: "dalle", midnight: "da", dawn: "dall'", dusk: "dal" },
  until: { digits: "fino alle", midnight: "fino a", dawn: "fino all'", dusk: "fino al" },
  by: { digits: "entro le", midnight: "entro", dawn: "entro l'", dusk: "entro il" },
} as const;

type Form = keyof typeof FORMS;

const ALBA = "alba";
const TRAMONTO = "tramonto";

function put(form: Form, time: string): string {
  const p = FORMS[form];
  if (/^\d/.test(time)) return `${p.digits} ${time}`;
  if (time === ALBA) return `${p.dawn}${time}`;
  if (time === TRAMONTO) return `${p.dusk} ${time}`;
  return `${p.midnight} ${time}`;
}

export const alle = (time: string) => put("at", time);
export const dalle = (time: string) => put("from", time);
export const fino = (time: string) => put("until", time);
export const entro = (time: string) => put("by", time);

/** The end of a stretch of hours: the end of the day is midnight. */
export const endText = (f: Format, end: number) =>
  end === 1440 ? "mezzanotte" : f.time(end);

/** A time, with "di domani" or "di venerdì" when it is past the end of the day. */
export const untilText = (f: Format, until: number, today: string) =>
  until > 1440
    ? `${f.time(until)} di ${laterDay(f, until, today) ?? "domani"}`
    : endText(f, until);
