import type { CityList } from "../core/types.ts";
import type { Numbers } from "../app/files.ts";

export interface HowProps {
  /** Every city's list, or null while the lists load. */
  cities: { id: string; name: string; list: CityList }[] | null;
  numbers: Numbers | null;
  /** The date the page is read, for how old the lists are. */
  date: string;
}
