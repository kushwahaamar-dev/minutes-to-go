import type { Problem } from "./fetch.ts";

export type LoadProps =
  | {
      status: "loading";
      /** The city being loaded, named in the page's language. */
      city: string;
    }
  | {
      status: "failed";
      city: string;
      problem: Problem;
      onRetry(): void;
    };

export interface OfflineProps {
  /** The day the list on screen was taken, "YYYY-MM-DD". */
  date: string;
  /** Days between that day and today. */
  days: number;
}
