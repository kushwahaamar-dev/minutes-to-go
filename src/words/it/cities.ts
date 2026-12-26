const names: Record<string, string> = {
  newyork: "New York",
  paris: "Parigi",
  berlin: "Berlino",
  munich: "Monaco di Baviera",
  vienna: "Vienna",
  lyon: "Lione",
  strasbourg: "Strasburgo",
  cologne: "Colonia",
  freiburg: "Friburgo in Brisgovia",
  rostock: "Rostock",
  bologna: "Bologna",
  sanfrancisco: "San Francisco",
  brisbane: "Brisbane",
  wellington: "Wellington",
  hongkong: "Hong Kong",
};

const name = (id: string) => names[id] ?? id;

export const cities = {
  name,
  in: (id: string) => `a ${name(id)}`,
};
