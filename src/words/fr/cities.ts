const names: Record<string, string> = {
  newyork: "New York",
  paris: "Paris",
  berlin: "Berlin",
  munich: "Munich",
  vienna: "Vienne",
  lyon: "Lyon",
  strasbourg: "Strasbourg",
  cologne: "Cologne",
  freiburg: "Fribourg-en-Brisgau",
  rostock: "Rostock",
  bologna: "Bologne",
  sanfrancisco: "San Francisco",
  brisbane: "Brisbane",
  wellington: "Wellington",
  hongkong: "Hong Kong",
};

/** "à" for all of them today. A city whose name takes "au" or "en" is written out here, as "au Havre" would be. */
const inside: Record<string, string> = {};

const name = (id: string) => names[id] ?? id;

export const cities = {
  name,
  in: (id: string) => inside[id] ?? `à ${name(id)}`,
};
