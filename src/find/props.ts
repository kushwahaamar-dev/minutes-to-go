import type { Spot, Streets } from "../core/types.ts";
import type { Refused } from "./locate.ts";

/** What the position said when it was in no part of this city: which city it is in, or how far it is from the nearest. */
export type Beyond =
  | { kind: "in"; city: string; onOpen(): void }
  | { kind: "near"; city: string; metres: number };

export interface FindProps {
  /** Null while the city loads. */
  streets: Streets | null;
  /** The middle of the city, in world units: of equal matches the nearer comes first. */
  centre: { x: number; y: number };
  /** The city's name, for the sentences that need it. */
  city: string;
  /** Said under the button: why the position did not work, or that it is being looked for. */
  message: Refused | "looking" | null;
  beyond: Beyond | null;
  onPick(spot: Spot): void;
  onLocate(): void;
}
