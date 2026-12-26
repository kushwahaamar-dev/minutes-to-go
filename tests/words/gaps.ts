import { en } from "../../src/words/en/index.ts";

type Leaf = string | ((...args: never[]) => unknown) | readonly unknown[];

const isLeaf = (v: unknown): v is Leaf =>
  typeof v === "string" || typeof v === "function" || Array.isArray(v);

/** Every string, function and list in a tree of words, by its path: "sentence.template". */
export function leaves(tree: unknown, path = ""): Map<string, Leaf> {
  const out = new Map<string, Leaf>();
  if (isLeaf(tree)) return out.set(path, tree);
  if (typeof tree !== "object" || tree === null) return out;
  for (const [key, value] of Object.entries(tree))
    for (const [p, v] of leaves(value, path ? `${path}.${key}` : key)) out.set(p, v);
  return out;
}

const kind = (v: Leaf) =>
  typeof v === "function" ? "function" : typeof v === "string" ? "string" : "list";

const english = leaves(en);

/** Where a language's words differ from English in shape: what it has too much of, what is missing, what is left in English. */
export function gaps(translation: unknown, same: readonly string[] = []) {
  const mine = leaves(translation);
  const stray: string[] = [];
  const wrong: string[] = [];
  const left: string[] = [];
  for (const [path, value] of mine) {
    const base = english.get(path);
    if (base === undefined) stray.push(path);
    else if (kind(base) !== kind(value))
      wrong.push(`${path}: a ${kind(value)}, English has a ${kind(base)}`);
    else if (typeof base === "function" && base.length !== (value as () => void).length)
      wrong.push(
        `${path}: takes ${(value as () => void).length} arguments, English takes ${base.length}`,
      );
    else if (typeof base === "string" && base === value && !same.includes(path))
      left.push(path);
  }
  const missing = [...english.keys()].filter((p) => !mine.has(p));
  return { stray, wrong, left, missing };
}
