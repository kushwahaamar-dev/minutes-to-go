const names: Record<string, string> = {
  newyork: "Nueva York",
  paris: "París",
  berlin: "Berlín",
  munich: "Múnich",
  vienna: "Viena",
  lyon: "Lyon",
  strasbourg: "Estrasburgo",
  cologne: "Colonia",
  freiburg: "Friburgo",
  rostock: "Rostock",
  bologna: "Bolonia",
  sanfrancisco: "San Francisco",
  brisbane: "Brisbane",
  wellington: "Wellington",
  hongkong: "Hong Kong",
};

const name = (id: string) => names[id] ?? id;

/** Spanish puts "en" in front of every city here. */
export const cities = { name, in: (id: string) => `en ${name(id)}` };
