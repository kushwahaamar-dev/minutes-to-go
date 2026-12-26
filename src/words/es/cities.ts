const names: Record<string, string> = {
  newyork: "Nueva York",
  paris: "París",
  berlin: "Berlín",
  munich: "Múnich",
  vienna: "Viena",
  lyon: "Lyon",
  strasbourg: "Estrasburgo",
  cologne: "Colonia",
  freiburg: "Friburgo de Brisgovia",
  rostock: "Rostock",
  bologna: "Bolonia",
  sanfrancisco: "San Francisco",
  brisbane: "Brisbane",
  wellington: "Wellington",
  hongkong: "Hong Kong",
};

const name = (id: string) => names[id] ?? id;

/** The sentence puts "En" in front of the city's control, so the control holds only the name. */
export const cities = { name, in: name };
