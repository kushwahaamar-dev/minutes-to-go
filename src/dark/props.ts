import type { CityList } from "../core/types.ts";
import type { Numbers } from "../app/files.ts";

export interface DarkProps {
  /** Every city with its list, or null while the lists load. */
  cities: { id: string; name: string; list: CityList }[] | null;
  numbers: Numbers | null;
  /** The date all cities are shown on. */
  date: string;
  /** Tells the page when the clock passes into night, so that the page around it can follow. */
  onNight(night: boolean): void;
}
