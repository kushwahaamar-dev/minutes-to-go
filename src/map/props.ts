import type { Coarse } from "../city/index.ts";
import type { ListInfo, Need, Network, Path, Reach, Streets } from "../core/types.ts";
import type { CityMap, Insets, Tap } from "./index.ts";

export interface MapViewProps {
  /** The rough city, there before the whole city is. */
  coarse: Coarse | null;
  streets: Streets | null;
  network: Network | null;
  reach: Reach | null;
  /** What the map says over an empty view: nothing is listed as open at this hour. */
  nothing: string;
  need: Need;
  /** 0 in day, 1 in night. */
  dark: number;
  corner: { x: number; y: number } | null;
  /** The chosen toilet, an index into `network.toilets`. */
  toilet: number | null;
  path: Path | null;
  /** What covers the edges of the map: the sheet on a phone. */
  insets: Insets;
  /** Where the first view looks, and how many metres across it is. */
  centre: { lat: number; lon: number; metres: number };
  /** The list that lights the streets, for the credit. */
  credit: ListInfo | null;
  onTap(tap: Tap): void;
  onLocate(): void;
  /** Hands the map out so that the page can take a picture of it. */
  onMap(map: CityMap | null): void;
}
