import type { CityList, Here, Moment, Near, Toilet } from "../core/types.ts";

export interface CornerProps {
  /** Null while the corner's answer is being worked out. */
  here: Here | null;
  /** Every toilet of the city, `Near.toilet` indexes into this. */
  toilets: Toilet[];
  minutes: number;
  pace: number;
  moment: Moment;
  /** The toilet whose way is drawn. */
  chosen: number | null;
  onChoose(toilet: number): void;
}

export interface ToiletProps {
  toilet: Toilet;
  list: CityList;
  moment: Moment;
  /** What the corner said about this toilet, when there is a corner. */
  near: Near | null;
  pace: number;
  /** False when no street on foot reaches it. */
  joined: boolean;
}
