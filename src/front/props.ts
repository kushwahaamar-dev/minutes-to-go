import type { State } from "../core/types.ts";
import type { Size } from "./layout.ts";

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
  /** The size of every window, in device pixels (`sizeOf`). */
  size: Size;
  /** Windows in a row: the house is as wide and as high as its windows need. */
  cols: number;
  /** Tapping or pressing enter on a window: the index into `toilets`. */
  onPick?(toilet: number): void;
}
