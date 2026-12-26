/** One piece of a sentence: words, or the place where a control or a figure stands. */
export type Piece = string | { slot: string };

const SLOT = /\{(\w+)\}/g;

/**
 * Cuts a template such as "Within {minutes} of a toilet in {city}" at its slots. Languages put
 * the slots where their grammar wants them, so the pieces come out in the template's own order.
 */
export function pieces(template: string): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  for (const m of template.matchAll(SLOT)) {
    if (m.index > last) out.push(template.slice(last, m.index));
    out.push({ slot: m[1]! });
    last = m.index + m[0].length;
  }
  if (last < template.length) out.push(template.slice(last));
  return out;
}

/** The names of the slots of a template, in order. */
export const slotsOf = (template: string): string[] =>
  pieces(template).flatMap((p) => (typeof p === "string" ? [] : [p.slot]));

/** The template as one string, for a label or a title. */
export const fill = (template: string, values: Record<string, string>): string =>
  template.replace(SLOT, (_, name: string) => values[name] ?? "");
