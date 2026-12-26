import { useSpeech } from "../words/context.ts";
import type { LoadProps, OfflineProps } from "./props.ts";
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
          <p>{w.load.failed(p.problem, p.city)}</p>
          <button class="btn" type="button" onClick={p.onRetry}>
            {w.load.retry}
          </button>
        </>
      )}
    </div>
  );
}

/** One line on the map when the list is the copy saved on this device. */
export function Offline(p: OfflineProps) {
  const { w } = useSpeech();
  return (
    <p class="offline fact" role="status">
      {w.load.offline(p.date, p.days)}
    </p>
  );
}
