import { LINE_KINDS, type Network, type Toilet } from "../core/types.ts";
import { streetName } from "../core/streetName.ts";
import type { Words } from "../words/index.ts";

/** Bigger streets name a corner before smaller ones. */
const IMPORTANCE: Record<(typeof LINE_KINDS)[number], number> = {
  main: 5,
  street: 4,
  square: 3,
  bridge: 2,
  path: 1,
  steps: 0,
};

/** Up to two names of the streets that meet at a joint, the bigger one first. Empty when none has a name. */
export function streetsAt(
  network: Network,
  names: readonly string[],
  joint: number,
): string[] {
  const { a, b, name, kind, metres } = network.lines;
  const found = new Map<number, number>();
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== joint && b[i] !== joint) continue;
    const n = name[i]!;
    if (n === 0) continue;
    const weight =
      IMPORTANCE[LINE_KINDS[kind[i]!]!] * 10_000 + Math.min(metres[i]!, 9999);
    found.set(n, Math.max(found.get(n) ?? 0, weight));
  }
  return [...found.entries()]
    .sort((p, q) => q[1] - p[1])
    .slice(0, 2)
    .map(([n]) => streetName(names[n]!))
    .filter((n, i, all) => all.indexOf(n) === i);
}

/** What a toilet is called: its name, or its kind when the list gives none. */
export const toiletTitle = (w: Words, toilet: Toilet): string =>
  toilet.name || w.toilet.kinds[toilet.kind];
