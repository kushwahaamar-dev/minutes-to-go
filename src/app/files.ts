import type { CityList } from "../core/types.ts";
import { readStreets } from "../city/index.ts";
import type { CityInfo } from "./state.ts";

const base = import.meta.env.BASE_URL;

async function get(path: string): Promise<Response> {
  const response = await fetch(base + path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
}

/** A city's street file and its list. The only requests the map page makes. */
export async function loadCity(city: CityInfo) {
  const [bytes, list] = await Promise.all([
    get(city.streets).then(async (r) => new Uint8Array(await r.arrayBuffer())),
    get(city.list).then((r) => r.json() as Promise<CityList>),
  ]);
  return { streets: await readStreets(bytes), list };
}

const lists = new Map<string, Promise<CityList>>();

/** Just the list, for the pages that compare cities. Kept once loaded. */
export function loadList(city: CityInfo): Promise<CityList> {
  let list = lists.get(city.id);
  if (!list) {
    list = get(city.list).then((r) => r.json() as Promise<CityList>);
    lists.set(city.id, list);
  }
  return list;
}

export interface Numbers {
  /** The three days the figures are for: wednesday, saturday, sunday. */
  days: Record<string, string>;
  cities: Record<
    string,
    {
      listed: number;
      /** Listed toilets that no street within reach joins. */
      unjoined: number;
      streetKm: number;
      /** The date of the OpenStreetMap extract. */
      streetsMade: string;
      days: Record<
        string,
        {
          hour: number;
          all: { open: number; within: Record<string, { open: number }> };
        }[]
      >;
    }
  >;
}

export const loadNumbers = (): Promise<Numbers> =>
  get("numbers.json").then((r) => r.json() as Promise<Numbers>);
