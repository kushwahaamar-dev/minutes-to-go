import { useSpeech } from "../words/context.ts";
import type { LoadProps } from "./props.ts";
import "./load.css";

/** Stands over the map while a city's files come in, or when they did not. */
export function Load(p: LoadProps) {
  const { w } = useSpeech();
  return (
    <div class="load" role="status">
      {p.status === "loading" ? (
        <>
          <p>{w.load.loading(p.city)}</p>
          <div class="bar" aria-hidden="true" />
        </>
      ) : (
        <>
          <p>{w.load.failed(p.city)}</p>
          <button class="btn" type="button" onClick={p.onRetry}>
            {w.load.retry}
          </button>
        </>
      )}
    </div>
  );
}
