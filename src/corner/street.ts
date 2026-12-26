import { LINE_KINDS, type Network } from "../core/types.ts";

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
    .map(([n]) => names[n]!)
    .filter((n, i, all) => all.indexOf(n) === i);
}

/** The name of a corner: its streets, or a plain "This corner". */
export function cornerTitle(
  title: string,
  at: (first: string, second: string | null) => string,
  streets: string[],
): string {
  return streets.length === 0 ? title : at(streets[0]!, streets[1] ?? null);
}
