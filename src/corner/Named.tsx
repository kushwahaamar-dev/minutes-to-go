import type { Part } from "./names.ts";

/** A name of a street or a toilet, set in the language of its city. */
export function Named(p: { name: string; tongue?: string | undefined }) {
  return p.tongue ? <span lang={p.tongue}>{p.name}</span> : <>{p.name}</>;
}

/** A sentence in which the names are set in their own language. */
export function Said(p: { parts: Part[]; tongue?: string | undefined }) {
  return (
    <>
      {p.parts.map((part) =>
        typeof part === "string" ? part : <Named name={part.name} tongue={p.tongue} />,
      )}
    </>
  );
}
