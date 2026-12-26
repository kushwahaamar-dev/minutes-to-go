import type { Toilet } from "../core/types.ts";
import type { Words } from "../words/index.ts";
import { Named, Said } from "./Named.tsx";
import { say } from "./names.ts";
import { toiletTitle } from "./street.ts";

/** The name of a corner: its streets, or a plain "This corner". */
export function CornerTitle(p: {
  w: Words;
  streets: string[];
  tongue?: string | undefined;
}) {
  const at = p.w.corner.at;
  return p.streets.length === 0 ? (
    <>{p.w.corner.title}</>
  ) : (
    <Said
      parts={say((first, second) => at(first!, second ?? null), p.streets)}
      tongue={p.tongue}
    />
  );
}

/** The name of a toilet, or its kind when it has none. */
export function ToiletName(p: { w: Words; toilet: Toilet; tongue?: string | undefined }) {
  return (
    <Named
      name={toiletTitle(p.w, p.toilet)}
      tongue={p.toilet.name ? p.tongue : undefined}
    />
  );
}
