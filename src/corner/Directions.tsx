import type { Path } from "../core/types.ts";
import { useSpeech } from "../words/context.ts";
import { directions } from "./directions.ts";
import { Said } from "./Named.tsx";
import { say } from "./names.ts";

/** The way to a toilet in words, folded behind one line: the streets in order, with the turns and the metres. */
export function Directions(p: {
  way: Path;
  to: string | null;
  tongue?: string | undefined;
}) {
  const { w, f } = useSpeech();
  const steps = directions(w.corner.ways, f, p.way);
  return (
    <details class="ways">
      <summary>
        {p.to ? (
          <Said
            parts={say((name) => w.corner.ways.titleTo(name!), [p.to])}
            tongue={p.tongue}
          />
        ) : (
          w.corner.ways.title
        )}
      </summary>
      <ol>
        {steps.map((parts, i) => (
          <li key={i}>
            <Said parts={parts} tongue={p.tongue} />
          </li>
        ))}
      </ol>
    </details>
  );
}
