import type { Spot } from "../core/types.ts";

export interface FindProps {
  spots: Spot[];
  /** Said under the box: why the position did not work. */
  message: "outside" | "denied" | "looking" | null;
  onPick(spot: Spot): void;
  onLocate(): void;
}
