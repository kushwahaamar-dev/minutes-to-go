import type { Words } from "./languages.ts";

type Partially<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly unknown[]
    ? T
    : T extends object
      ? { [K in keyof T]?: Partially<T[K]> }
      : T;

/**
 * What a language has written so far: the shape of `en`, with any part left out. A language is
 * offered only when nothing is left out (`status.ts`, tests/words/languages.test.ts); until then
 * the English words stand in for what is missing.
 */
export type Translation = Partially<Words>;

const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** `base` with every leaf the translation has put in its place. */
export function overlay<T>(base: T, over: unknown): T {
  if (!isPlain(base) || !isPlain(over)) return (over === undefined ? base : over) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(over)) out[key] = overlay(out[key], value);
  return out as T;
}
