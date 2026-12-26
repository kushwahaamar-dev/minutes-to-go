import type { ListInfo, Toilet } from "../../src/core/types.ts";

/** The text of what a city's list is made of, by a short name. This is what tests record. */
export type Raw = Record<string, string>;

export interface Adapter {
  city: string;
  /** west, south, east, north: the whole city fits inside and nothing far away does. */
  box: [number, number, number, number];
  info: Omit<ListInfo, "fetched" | "changed">;
  /**
   * Set when the list cannot be fetched by a script (a form, a login, a file somebody sends). Says how it is
   * refreshed instead. The nightly job leaves such a list alone and names it in its report.
   */
  byHand?: string;
  fetch(get: (url: string) => Promise<string>): Promise<Raw>;
  /** `changed` is the day the owner says the list last changed. */
  parse(raw: Raw): { toilets: Toilet[]; changed: string | null };
}
