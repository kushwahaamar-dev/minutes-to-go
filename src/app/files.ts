import type { CityList } from "../core/types.ts";
import { coarseEnd, readCoarse, type Coarse } from "../city/index.ts";
import type { CityEngine, Network, Streets } from "../core/types.ts";
import { getBytes, LoadProblem, problemOf } from "../load/fetch.ts";
import type { CityInfo } from "./state.ts";

const base = import.meta.env.BASE_URL;

/** A moment on the way to the first picture, read by tests/browser/first.py. */
const mark = (name: string) => performance.mark(name);
const DAY_MS = 24 * 60 * 60 * 1000;

function readList(city: CityInfo, bytes: Uint8Array): CityList {
  const text = new TextDecoder().decode(bytes);
  if (/^\s*</.test(text))
    throw new LoadProblem("page", `${city.list} is a web page, not a list`);
  let list: CityList;
  try {
    list = JSON.parse(text) as CityList;
  } catch {
    throw new LoadProblem("cut", `${city.list} is not whole`);
  }
  if (list.city !== city.id || !Array.isArray(list.toilets))
    throw new LoadProblem("damaged", `${city.list} is not the list of ${city.id}`);
  return list;
}

interface Kept {
  at: number;
  list: CityList;
  savedOn: Date | null;
}
const kept = new Map<string, Kept>();

/**
 * A city's list. It is fetched fresh, and at most once a day in one visit: a city that is
 * opened again within the day uses the list already in hand.
 */
export async function loadList(city: CityInfo, signal = new AbortController().signal) {
  const have = kept.get(city.id);
  if (have && Date.now() - have.at < DAY_MS) return have;
  const { bytes, savedOn } = await getBytes(base + city.list, { signal });
  const next = { at: Date.now(), list: readList(city, bytes), savedOn };
  kept.set(city.id, next);
  return next;
}

export interface Loaded {
  streets: Streets;
  network: Network;
  list: CityList;
  /** When the list is a copy saved on this device because the network did not answer. */
  savedOn: Date | null;
}

/**
 * A city's street file and its list, the only requests the map page makes, and the city made of them
 * by the engine (which reads the file in its own thread). `onCoarse` gets the rough city as soon as
 * the first part of the file is in, long before the rest.
 */
export async function loadCity(
  city: CityInfo,
  signal: AbortSignal,
  onCoarse: (coarse: Coarse) => void,
  engine: Pick<CityEngine, "open">,
): Promise<Loaded> {
  let end = 0;
  let sent = false;
  const streets = getBytes(base + city.streets, {
    signal,
    onProgress(head) {
      if (sent) return;
      try {
        end ||= coarseEnd(head);
      } catch {
        return;
      }
      if (head.length < end) return;
      sent = true;
      readCoarse(head.subarray(0, end)).then(onCoarse, () => undefined);
    },
  });
  const [file, list] = await Promise.all([streets, loadList(city, signal)]).catch((e) => {
    throw problemOf(e) ?? e;
  });
  mark("city:bytes");
  try {
    const { streets, network } = await engine.open(file.bytes, list.list);
    mark("city:opened");
    return { streets, network, list: list.list, savedOn: list.savedOn };
  } catch (e) {
    throw problemOf(e) ?? e;
  }
}

export interface Numbers {
  /** The dates the figures are for, by the name of the day. */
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

export async function loadNumbers(): Promise<Numbers> {
  const { bytes } = await getBytes(`${base}numbers.json`, {
    signal: new AbortController().signal,
  });
  return JSON.parse(new TextDecoder().decode(bytes)) as Numbers;
}
