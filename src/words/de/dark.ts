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
  still:
    "Dieses Gerät wünscht keine Bewegung, deshalb bewegt sich nichts von selbst, und die Uhr steht auf 23:00 Uhr. Die Schaltfläche zum Abspielen lässt sie ab 14:00 Uhr laufen. Die Uhr lässt sich auch von Hand verschieben.",
  stop: "Stopp",
  clock: "Uhrzeit, in allen Städten gleich",
  of: (f: Format, open: number, listed: number) =>
    `${f.count(open)} von ${f.number(listed)}`,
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
      `Wir zählen eine Toilette, wenn sie laut der Liste der Stadt in Betrieb ist, die Liste nicht sagt, sie sei nur für Kundschaft da, sie nicht nur ein Urinal ist und ihre Öffnungszeiten für ${day} die Minute einschließen. Einträge ohne Zeiten, Einträge mit Zeiten, die wir nicht lesen können, und Toiletten nur für Kundschaft zählen nicht mit. Der Anteil der Straßen bezieht sich auf die begehbare Straßenlänge aus OpenStreetMap: Es zählen die Straßen, von denen aus eine so gezählte Toilette bei 1,2 Metern pro Sekunde in höchstens 10 Minuten zu erreichen ist. Für Ampeln, Treppen und Warteschlangen wird nichts aufgeschlagen.`,
    sentences:
      "Der Satz unter einer Stadt sagt nur, was wir mit einer zweiten Quelle geprüft haben. Wo wir nicht geprüft haben, steht kein Satz.",
  },
  ranking: {
    title: "Wie die Städte geordnet sind",
    text: "Ein Fenster ändert sich, wenn laut\u00a0Liste eine Toilette zu einer der beiden Stunden geöffnet ist und zur anderen nicht. Gezählt werden nur Einträge mit lesbaren Öffnungszeiten, und die Stadt mit den meisten veränderten Fenstern steht vorn. Eine lange Liste ändert mehr Fenster als eine kurze, deshalb nennt die Tabelle auch den Anteil. Die Listen sind nicht vergleichbar: Manche führen nur Toiletten, die die Stadt selbst betreibt, andere nehmen Bahnhöfe, Parks und Bibliotheken dazu. Eine kurze Liste kann eine Stadt dunkel wirken lassen, und eine Liste, die für alles 24 Stunden angibt, kann sie hell wirken lassen.",
  },
  pictureRule: (shown: string, all: string) =>
    `Das Bild zeigt ${shown} der ${all} Städte, und zwar die, die einander am wenigsten ähneln. Es beginnt mit der Stadt, in der sich die meisten Fenster ändern. Als Nächstes kommt jeweils die Stadt, deren Anteile an Fenstern, die laut\u00a0Liste um 14:00 und um 23:00 Uhr geöffnet sind, von allen schon gewählten am weitesten entfernt liegen.`,
  lists:
    "Diese Seite vergleicht Listen, nicht Städte. Die Liste von New York führt Toiletten in Parks, in Bibliotheken und an Tankstellen. Die von Paris führt die Straßentoiletten. Jede Stadt ist nach dem gezeichnet, was ihre eigene Liste führt.",
  listsShort:
    "Jede Stadt ist aus ihrer eigenen Liste gezeichnet, und die Listen unterscheiden sich.",
  nights: {
    newyork:
      "Die Liste besteht zum größten Teil aus Toiletten der Parkverwaltung, eingetragen von 8 bis 16 Uhr.",
    paris:
      "Das Tourismusbüro nennt etwa 150 von rund 400 Sanisettes als rund um die Uhr geöffnet. Keine einzige davon konnten wir prüfen.",
    berlin:
      "Außer der Stadt selbst nennt keine Seite Öffnungszeiten für eine einzelne Toilette. In der Datei der Stadt steht, dass einige 24-Stunden-Toiletten bei strengem Frost schließen.",
    vienna:
      "Die Toilette auf der Donauinsel ist im Datensatz der Stadt selbst als im Winter gesperrt vermerkt, und am Stephansplatz ist nur bis 23:00 Uhr Personal vor Ort.",
    munich:
      "Ein Bericht des Stadtrats vom Oktober 2025 nennt für die Toiletten in den zentralen U-Bahnhöfen Öffnungszeiten von 6:00 bis 24:00 Uhr und hält fest, der Betreiber habe einen 24-Stunden-Betrieb abgelehnt.",
    lyon: "Ein Verzeichnis des Tourismusbüros nennt für die Place Guichard 6:00 bis 22:00 Uhr, die Liste dagegen 6:00 bis 2:00 Uhr.",
  } as Record<string, string>,
  around: (f: Format, n: number) =>
    `Die Liste führt ${f.number(n)} ${n === 1 ? "Eintrag" : "Einträge"} als rund um die Uhr geöffnet.`,
  checked: (
    f: Format,
    c: { checked: number; confirmed: number; contradicted: number; nothing: number },
  ) =>
    `Für ${f.number(c.checked)} ihrer Einträge haben wir nach einer zweiten Quelle gesucht: ${f.number(c.confirmed)} bestätigt, ${f.number(c.contradicted)} widerlegt, bei ${f.number(c.nothing)} nichts gefunden.`,
  off: "Hongkong ist hier nicht gezeichnet, wegen der Nutzungsbedingungen seiner offenen Daten. In einem Papier vom 18. Dezember 2023 (CB(2)1125/2023(03)) hat das Amt für Lebensmittel- und Umwelthygiene (Food and Environmental Hygiene Department) dem Legislativrat mitgeteilt, alle öffentlichen Toiletten, die es verwaltet, seien täglich 24 Stunden kostenlos für die Öffentlichkeit geöffnet.",
  picture: "Ein Bild dieser Stunde",
};
