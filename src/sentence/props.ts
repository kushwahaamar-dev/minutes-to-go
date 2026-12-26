export interface SentenceProps {
  /** Cities in the order of the menu, named in the page's language. */
  cities: { id: string; name: string }[];
  city: string;
  minutes: number;
  minuteChoices: readonly number[];
  /** Metres walked in one minute. */
  metresPerMinute: number;
  onCity(id: string): void;
  onMinutes(minutes: number): void;
  onFind(): void;
  onMenu(): void;
}
