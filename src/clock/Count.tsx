import { useSpeech } from "../words/context.ts";
import type { CountProps } from "./props.ts";
import "./clock.css";

/** How many are listed as open at the chosen moment, and what that means for the streets. */
export function Count(p: CountProps) {
  const { w, f } = useSpeech();
  const { count, metres } = p.reach ?? {};
  const share =
    metres && metres.all > 0 ? Math.round((metres.open / metres.all) * 100) : 0;
  return (
    <div class="count">
      <p aria-live="polite">
        <b class="figure">{f.number(count?.open ?? 0)}</b>
        <span>
          {w.clock.countRest(f, p.listed, f.time(p.minute), p.date)}
          {". "}
          <b>{w.clock.share(share, p.minutes)}</b>
        </span>
      </p>
      {p.age && (
        <p class="age mute">
          {p.age.dead ? w.clock.dead(p.age.days) : w.clock.age(p.age.days)}
        </p>
      )}
    </div>
  );
}
