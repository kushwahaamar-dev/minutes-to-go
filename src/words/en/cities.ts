/** City names in English. The key is the city's id. */
export const cities: Record<string, string> = {
  newyork: "New York",
  paris: "Paris",
  berlin: "Berlin",
  munich: "Munich",
  vienna: "Vienna",
  lyon: "Lyon",
  strasbourg: "Strasbourg",
  cologne: "Cologne",
  freiburg: "Freiburg",
  rostock: "Rostock",
  bologna: "Bologna",
  sanfrancisco: "San Francisco",
  brisbane: "Brisbane",
  wellington: "Wellington",
  hongkong: "Hong Kong",
};

export const cityName = (id: string) => cities[id] ?? id;
