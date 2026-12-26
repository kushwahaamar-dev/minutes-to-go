import { useSpeech } from "../words/context.ts";
import type { FiltersProps } from "./props.ts";
import "./filters.css";

export function Filters(p: FiltersProps) {
  const { w } = useSpeech();
  const box = (label: string, on: boolean, set: (on: boolean) => void) => (
    <label class="check">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => set(e.currentTarget.checked)}
      />
      <span>{label}</span>
    </label>
  );
  return (
    <fieldset class="filters">
      <legend>{w.filters.title}</legend>
      {box(w.filters.stepFree, p.stepFree, p.onStepFree)}
      {box(w.filters.free, p.free, p.onFree)}
      {box(w.filters.baby, p.baby, p.onBaby)}
      {box(w.filters.slow, p.slow, p.onSlow)}
      <p class="mute note">{w.filters.walking}</p>
    </fieldset>
  );
}
