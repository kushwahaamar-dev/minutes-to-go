import type { Format } from "../format.ts";

export const dark = {
  title: "Nach Einbruch der Dunkelheit",
  intro: (cities: string) =>
    `${cities} Städte zur selben Ortszeit auf einer Uhr. Vorn steht die Stadt, in der sich zwischen 14:00 und 23:00 Uhr die meisten Fenster ändern.`,
  when: (day: string) => `${day}.`,
  key: {
    lead: "Ein Fenster für jede Toilette der Liste.",
    open: "laut\u00a0Liste geöffnet",
    unsure: "Zeiten unbekannt",
    shut: "laut\u00a0Liste geschlossen",
  },
  play: "Ab 14:00 Uhr abspielen",
  stop: "Stopp",
  clock: "Uhrzeit, in allen Städten gleich",
  of: (f: Format, open: number, listed: number) =>
    `${f.count(open)} von ${f.number(listed)}`,
  ofListed: (listed: string) => `von ${listed} laut\u00a0Liste geöffnet`,
  streets: (percent: string, time: string) =>
    `Um ${time}\u00a0Uhr sind es von ${percent} der Straßen aus höchstens 10 Minuten zu Fuß bis zu einer dieser Toiletten.`,
  loading: "Die Listen werden geladen.",
  failed: "Die Listen konnten nicht geladen werden.",
  table: {
    title: "Dieselben Zahlen als Tabelle",
    caption: (day: string, time: string) =>
      `${day}, ${time}\u00a0Uhr. Die Straßen sind zur vollen Stunde gezählt.`,
    city: "Stadt",
    listed: "In der Liste",
    known: "Lesbare Öffnungszeiten",
    open: "Laut\u00a0Liste geöffnet",
    streets: "Straßen im Umkreis von 10 Minuten",
    change: "Fenster, die sich ändern, 14:00 bis 23:00 Uhr",
    changed: (changed: string, readable: string, percent: string) =>
      `${changed} von ${readable}, ${percent}`,
  },
  files: {
    title: "Die Zahlen als Dateien",
    text: "Jede Stadt, jede Stunde des Tages, so gezählt wie für diese Seite.",
    csv: "CSV",
    json: "JSON",
    full: "Die vollständige Zahlendatei",
  },
  how: {
    title: "So wurde gezählt",
    counted: (day: string) =>
      `Wir zählen eine Toilette, wenn sie laut der Liste der Stadt in Betrieb ist, jeder sie benutzen darf, sie nicht nur ein Urinal ist und ihre Öffnungszeiten für ${day} die Minute einschließen. Einträge ohne Zeiten, Einträge mit Zeiten, die wir nicht lesen können, und Toiletten nur für Kundschaft zählen nicht mit. Der Anteil der Straßen bezieht sich auf die begehbare Straßenlänge aus OpenStreetMap: Es zählen die Straßen, von denen aus eine so gezählte Toilette bei 1,2 Metern pro Sekunde in höchstens 10 Minuten zu erreichen ist. Für Ampeln, Treppen und Warteschlangen wird nichts aufgeschlagen.`,
    sentences:
      "Der Satz unter einer Stadt sagt nur, was wir mit einer zweiten Quelle geprüft haben. Wo wir nicht geprüft haben, steht kein Satz.",
  },
  ranking: {
    title: "Wie die Städte geordnet sind",
    text: "Ein Fenster ändert sich, wenn laut\u00a0Liste eine Toilette zu einer der beiden Stunden geöffnet ist und zur anderen nicht. Gezählt werden nur Einträge mit lesbaren Öffnungszeiten, und die Stadt mit den meisten veränderten Fenstern steht vorn. Eine lange Liste ändert mehr Fenster als eine kurze, deshalb nennt die Tabelle auch den Anteil. Die Listen sind nicht vergleichbar: Manche führen nur Toiletten, die die Stadt selbst betreibt, andere nehmen Bahnhöfe, Parks und Bibliotheken dazu. Eine kurze Liste kann eine Stadt dunkel wirken lassen, und eine Liste, die für alles 24 Stunden angibt, kann sie hell wirken lassen.",
  },
  pictureRule: (shown: string, all: string) =>
    `Das Bild zeigt ${shown} der ${all} Städte, und zwar die, die einander am wenigsten ähneln. Es beginnt mit der Stadt, in der sich die meisten Fenster ändern. Als Nächstes kommt jeweils die Stadt, deren Anteile an Fenstern, die laut\u00a0Liste um 14:00 und um 23:00 Uhr geöffnet sind, von allen schon gewählten am weitesten entfernt liegen.`,
  nights: {
    newyork:
      "Die Liste besteht zum größten Teil aus Toiletten der Parkverwaltung, eingetragen von 8 bis 16 Uhr. Von den 26 Einträgen, deren Zeiten an einem Mittwoch im Dezember 23 Uhr einschließen, hat eine zweite Quelle 12 bestätigt und 8 widerlegt.",
    paris:
      "Die Liste führt 156 Sanisettes, die laut\u00a0Liste rund um die Uhr geöffnet sind. Das Tourismusbüro nennt etwa 150 von rund 400 als rund um die Uhr geöffnet. Keine einzige davon konnten wir prüfen.",
    berlin:
      "Außer der Stadt selbst nennt keine Seite Öffnungszeiten für eine einzelne Toilette. In der Datei der Stadt steht, dass einige 24-Stunden-Toiletten bei strengem Frost schließen.",
    vienna:
      "Von 25 geprüften Einträgen wurden 2 widerlegt. Die Toilette auf der Donauinsel ist im Datensatz der Stadt selbst als im Winter gesperrt vermerkt, und am Stephansplatz ist nur bis 23:00 Uhr Personal vor Ort.",
    munich:
      "Ein Bericht des Stadtrats vom Oktober 2025 nennt für die Toiletten in den zentralen U-Bahnhöfen Öffnungszeiten von 6:00 bis 24:00 Uhr und hält fest, der Betreiber habe einen 24-Stunden-Betrieb abgelehnt. Von 25 geprüften Einträgen hatten 2 eine zweite Quelle.",
    lyon: "Von 25 geprüften Einträgen hatte 1 eine zweite Quelle und 1 wurde widerlegt: Das Tourismusbüro nennt für die Place Guichard 6:00 bis 22:00 Uhr, die Liste dagegen 6:00 bis 2:00 Uhr.",
  } as Record<string, string>,
  off: "Hongkong ist hier nicht gezeichnet, weil die Nutzungsbedingungen seiner offenen Daten das nicht zulassen. Das Hygieneamt hat dem Legislativrat im Dezember 2023 mitgeteilt, alle öffentlichen Toiletten der Stadt seien rund um die Uhr geöffnet (Dokument CB(2)1125/2023(03)).",
  picture: "Ein Bild dieser Stunde",
};
