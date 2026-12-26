const names: Record<string, string> = {
  newyork: "New York",
  paris: "Paris",
  berlin: "Berlin",
  munich: "München",
  vienna: "Wien",
  lyon: "Lyon",
  strasbourg: "Straßburg",
  cologne: "Köln",
  freiburg: "Freiburg",
  rostock: "Rostock",
  bologna: "Bologna",
  sanfrancisco: "San Francisco",
  brisbane: "Brisbane",
  wellington: "Wellington",
  hongkong: "Hongkong",
};

const name = (id: string) => names[id] ?? id;

/** German keeps its "in" in the sentence, so the city stands as it is. */
export const cities = { name, in: name };
