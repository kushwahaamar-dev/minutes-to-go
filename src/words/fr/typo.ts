const NB = "\u00a0";
const FINE = "\u202f";

/** Units and nouns that stay with the figure before them. */
const WITH_FIGURE =
  /(\d) (?=(?:min|m|km|ft|mi|h|%|minutes?|mètres?|jours?|toilettes?|rues?|villes?|entrées?)(?![\p{L}]))/gu;

/** French spacing: a fixed space before : ; ? ! » and after «, and between a figure and its unit. */
export const typeset = (s: string): string =>
  s
    .replace(/ ([;?!])/g, `${FINE}$1`)
    .replace(/ ([:»])/g, `${NB}$1`)
    .replace(/« /g, `«${NB}`)
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${FINE}`)
    .replace(WITH_FIGURE, `$1${NB}`);

/** Every string of a tree of words, and every string a function of it returns, set the French way. Arity is kept. */
export function typesetAll<T>(tree: T): T {
  if (typeof tree === "string") return typeset(tree) as T;
  if (typeof tree === "function") {
    const fn = tree as unknown as (...a: unknown[]) => unknown;
    const wrapped = (...a: unknown[]) => typesetAll(fn(...a));
    Object.defineProperty(wrapped, "length", { value: fn.length });
    return wrapped as T;
  }
  if (Array.isArray(tree)) return tree.map(typesetAll) as T;
  if (typeof tree === "object" && tree !== null)
    return Object.fromEntries(
      Object.entries(tree).map(([k, v]) => [k, typesetAll(v)]),
    ) as T;
  return tree;
}

/** "de Paris", "d’Avignon". */
export const de = (name: string): string =>
  /^[AEIOUYÉÈÂÎÔ]/.test(name) ? `d’${name}` : `de ${name}`;
