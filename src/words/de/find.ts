export const find = {
  title: "Ort suchen",
  label: "Bahnhof, Platz, Park oder Straße",
  locate: "Meinen Standort verwenden",
  stays:
    "Der Standort wird nur abgefragt, wenn diese Schaltfläche gedrückt wird. Er bleibt auf dieser Seite und wird nirgendwohin gesendet.",
  looking: "Der Standort wird gesucht.",
  loading: "Die Stadt wird noch geladen.",
  youAreIn: (city: string) => `Der Standort liegt in ${city}.`,
  openCity: (city: string) => `${city} öffnen`,
  outsideAll: (city: string, distance: string) =>
    `Der Standort liegt in keiner der Städte dieser Karte. Am nächsten ist ${city}, ${distance} entfernt.`,
  none: (city: string) => `Kein Ort mit diesem Namen in ${city}.`,
  found: (n: number) => `${n} ${n === 1 ? "Ort" : "Orte"} gefunden.`,
  refused: {
    outside: (city: string) =>
      `Der Standort liegt außerhalb von ${city}, deshalb lässt sich hier nichts anzeigen. Stattdessen einen Ort suchen.`,
    denied:
      "Der Browser hat den Standort nicht herausgegeben. Stattdessen einen Ort suchen, oder den Standort für diese Seite erlauben und die Schaltfläche noch einmal drücken.",
    unavailable:
      "Der Standort ließ sich gerade nicht bestimmen. Stattdessen einen Ort suchen.",
    slow: "Die Standortbestimmung hat zu lange gedauert. Die Schaltfläche noch einmal drücken oder einen Ort suchen.",
    rough:
      "Der Standort ist nur auf einen Kilometer oder mehr genau bekannt, das ist zu grob für einen Ort auf der Karte. Stattdessen einen Ort suchen.",
    wrong:
      "Der Standort, den das Gerät gemeldet hat, ergibt keinen Sinn. Stattdessen einen Ort suchen.",
  },
  kinds: {
    station: "Bahnhof",
    square: "Platz",
    park: "Park",
    sight: "Sehenswürdigkeit",
    street: "Straße",
    quarter: "Viertel",
  },
};
