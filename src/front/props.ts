import type { State } from "../core/types.ts";

export interface FrontToilet {
  name: string;
  where: string | null;
  lon: number;
  lat: number;
}

export interface FrontProps {
  /** The toilets on the city's own list. Their windows stand west to east, whatever the hour. */
  toilets: readonly FrontToilet[];
  /** One state for each of them, in the same order. */
  states: readonly State[];
  /** 0 in day, 1 in night. */
  dark: number;
  /** What a screen reader hears instead of the picture. */
  label: string;
  /** Window height in CSS pixels: one of the steps in `HEIGHTS`. The front is as high as that needs. */
  size: number;
  /** Tapping or pressing enter on a window: the index into `toilets`. */
  onPick?(toilet: number): void;
}
