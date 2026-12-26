import type { CityList } from "../core/types.ts";
import type { Numbers } from "../app/files.ts";
import type { FrontToilet } from "../front/index.ts";

export interface DarkCity {
  id: string;
  name: string;
  lat: number;
  lon: number;
  list: CityList;
}

export interface DarkProps {
  /** Every city with its list, or null while the lists load. */
  cities: DarkCity[] | null;
  numbers: Numbers | null;
  /** The address of this page, for the link that is copied. */
  link: string;
  /** Tells the page how dark the paper is at the hour shown, so that the page around it follows. */
  onDark(dark: number): void;
  /** Where a tap on a window goes: the city's page at that hour, with the toilet in view. */
  addressOf(city: string, toilet: FrontToilet, minute: number): string;
}
