import { useSpeech } from "../words/context.ts";

/** What the three lines on the map are, once, drawn the way the map draws them. */
export function Legend() {
  const { w } = useSpeech();
  const l = w.clock.legend;
  return (
    <p class="legend">
      <span>
        <i class="line open" aria-hidden="true" />
        {l.open}
      </span>
      <span>
        <i class="line unsure" aria-hidden="true" />
        {l.unsure}
      </span>
      <span>
        <i class="line rest" aria-hidden="true" />
        {l.rest}
      </span>
    </p>
  );
}
