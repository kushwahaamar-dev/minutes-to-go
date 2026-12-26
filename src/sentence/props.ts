export interface SentenceProps {
  city: string;
  /** The city's name, in the page's language. */
  cityName: string;
  minutes: number;
  minuteChoices: readonly number[];
  /** Metres walked in one minute. */
  metresPerMinute: number;
  onCity(): void;
  onMinutes(minutes: number): void;
  onFind(): void;
  onMenu(): void;
}
