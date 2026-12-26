import type { Filter, FilterCount } from "./counts.ts";

export interface FiltersProps {
  stepFree: boolean;
  free: boolean;
  baby: boolean;
  slow: boolean;
  /** What each filter does to the count of toilets listed as open now. Null while there is no answer. */
  counts: { stepFree: FilterCount; free: FilterCount; baby: FilterCount } | null;
  /** Filters the city's list says nothing about: they cannot be ticked, and say so in the place of the figure. */
  silent: Filter[];
  /** Walking speeds in metres a second, for the sentence about the walk. */
  speed: { normal: number; slow: number };
  /** The time the counts are for, as the page writes it. */
  time: string;
  minutes: number;
  /** Metres covered in `minutes` at a normal and at a slow walk. */
  metres: { normal: number; slow: number };
  onStepFree(on: boolean): void;
  onFree(on: boolean): void;
  onBaby(on: boolean): void;
  onSlow(on: boolean): void;
}

export interface ActiveFiltersProps {
  stepFree: boolean;
  free: boolean;
  baby: boolean;
  slow: boolean;
  /** The slow walking speed in metres a second. */
  slowSpeed: number;
  onChange(): void;
}

export interface DroppedProps {
  dropped: Filter[];
}
