import type { Day, Reach } from "../core/types.ts";
import type { Sun } from "../light/index.ts";

export interface CountProps {
  reach: Reach | null;
  /** Toilets on the city's own list that count. */
  listed: number;
  date: string;
  minute: number;
  minutes: number;
  /** Set when the list is older than 45 days. */
  age: { days: number; dead: boolean } | null;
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
  sun: Sun;
  /** The chosen corner's own day, per quarter hour: 2 solid, 1 broken, 0 nothing. */
  cornerDay: Uint8Array | null;
  onMinute(minute: number): void;
  onDate(date: string): void;
  onNow(): void;
  onFilters(): void;
}
