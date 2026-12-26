import type { State } from "../core/types.ts";

export interface FrontProps {
  /** One state for each toilet on the city's own list, in the list's order. */
  states: readonly State[];
  /** 0 in day, 1 in night. */
  dark: number;
  /** What a screen reader hears instead of the picture. */
  label: string;
}
