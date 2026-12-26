import type { CityList, Here, Moment, Near, Path, Toilet } from "../core/types.ts";

export interface CornerProps {
  /** Null while the corner's answer is being worked out. */
  here: Here | null;
  /** What `here` was worked out for: the clock and the minutes it answers. */
  asked: { moment: Moment; minutes: number; pace: number } | null;
  /** Every toilet of the city, `Near.toilet` indexes into this. */
  toilets: Toilet[];
  /** The toilet whose way is drawn, and the way. */
  chosen: number | null;
  way: Path | null;
  onChoose(toilet: number): void;
  /** The language the names of the city's streets and toilets are in. */
  tongue?: string | undefined;
  /** Set when the walk begins on another street than the one the finger was on: how far that is, and why. */
  moved: { metres: number; because: Here["because"] } | null;
}

export interface ToiletProps {
  toilet: Toilet;
  list: CityList;
  moment: Moment;
  /** What the corner said about this toilet, when there is a corner and this toilet is among its nearest. */
  near: Near | null;
  pace: number;
  /** False when no street on foot reaches it. */
  joined: boolean;
  /** The OpenStreetMap toilet that stands in the same place, if the extract has one. */
  osm: Toilet | null;
}
