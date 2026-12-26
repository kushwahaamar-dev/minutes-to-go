import type { Day, Reach } from "../core/types.ts";
import type { Sun } from "../light/index.ts";

export interface CountProps {
  reach: Reach | null;
  /** The city's day: its figure for a quarter hour is shown while the engine works out the picture. */
  day: Day | null;
  /** Toilets on the city's own list that count. */
  listed: number;
  date: string;
  minute: number;
  minutes: number;
  /** Set when the list is older than 45 days. */
  age: { days: number; dead: boolean } | null;
  /** The large figure is a button: it shows every toilet listed as open on the map. */
  onShowOpen?(): void;
}

export interface ClockProps {
  /** The city's day in quarter hours. Null while it is being worked out. */
  day: Day | null;
  /** The date shown and the minute after midnight, in the city. */
  date: string;
  minute: number;
  /** True while the clock shows the present. */
  follow: boolean;
  /** The dates that can be chosen, today first. */
  dates: string[];
  /** 0 in day, 1 in night. */
  dark: number;
  /** The city's id and name, for its time zone, its holidays and "Now in New York it is 07:45". */
  city: string;
  cityName: string;
  /** Toilets on the city's own list that count. */
  listed: number;
  sun: Sun;
  /** The engine's answer for the moment, if there is one yet. */
  reach: Reach | null;
  /** The chosen corner's own day, per quarter hour: 2 solid, 1 broken, 0 nothing. */
  cornerDay: Uint8Array | null;
  onMinute(minute: number): void;
  onDate(date: string): void;
  onNow(): void;
  onFilters(): void;
}
