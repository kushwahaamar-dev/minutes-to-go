/** The language the names of streets and toilets are in, for each city: what a screen reader pronounces them in. */
const TONGUE: Record<string, string> = {
  berlin: "de",
  bologna: "it",
  brisbane: "en-AU",
  cologne: "de",
  freiburg: "de",
  hongkong: "zh-HK",
  lyon: "fr",
  munich: "de",
  newyork: "en-US",
  paris: "fr",
  rostock: "de",
  sanfrancisco: "en-US",
  strasbourg: "fr",
  vienna: "de-AT",
  wellington: "en-NZ",
};

export const tongueOf = (city: string): string | undefined => TONGUE[city];
