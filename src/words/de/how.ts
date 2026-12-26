import type { CityFacts } from "../../know/facts.ts";
import type { Format } from "../format.ts";
import type { Rules } from "../en/how.ts";

const rule = (r: Rules, f: Format) =>
  `Eine Stadt wird nur aufgenommen, wenn bei mindestens ${f.number(Math.round(r.minReadable * 100))} Prozent der Toiletten ihrer Liste, die jeder benutzen darf, die in Betrieb sind und die mehr als ein Urinal sind, die Öffnungszeiten lesbar sind.`;

/** Sentences we added to some credit lines. What the licence asks for stays as it was written. */
const ADDED: Record<string, string> = {
  "The licence asks for no credit.": "Die Lizenz verlangt keine Namensnennung.",
  "Hours and places are shown as the list gives them.":
    "Zeiten und Orte sind so wiedergegeben, wie die Liste sie nennt.",
  "Filtered to the Brisbane City Council area; hours are shown as the list gives them.":
    "Auf das Gebiet des Brisbane City Council beschränkt; die Zeiten sind so wiedergegeben, wie die Liste sie nennt.",
};

export const how = {
  title: "Woher wir das wissen",
  loading: "Die Listen werden geladen.",
  intro: (date: string) =>
    `Diese Seite erklärt, wie die Karte entscheidet, was sie hervorhebt, wie ein Fußweg gemessen wird, woher die Liste jeder Stadt stammt und was daran bekanntermaßen nicht stimmt. Jede Zahl auf dieser Seite wird beim Bau der Seite aus den Listen gezählt, oder im Browser, sobald die Listen geladen sind. Die Listen wurden am ${date} abgerufen.`,
  contents: "Auf dieser Seite",
  sections: {
    rules: "Was „laut\u00a0Liste geöffnet“ heißt",
    walk: "Wie der Fußweg gemessen wird",
    lists: "Die Listen, eine nach der anderen",
    night: "Die Nacht, nachgeprüft",
    privacy: "Was die Seite mit dem Standort macht",
    wrong: "Einer Stadt einen falschen Eintrag melden",
    numbers: "Die Zahlen als Datei",
    credits: "Quellen und Lizenzen",
    missing: "Fehlt eine Stadt?",
  },
  rules: {
    lead: "Die Karte gibt wieder, was eine Liste sagt, und nicht mehr. Eine Toilette ist zu einer bestimmten Minute laut\u00a0Liste geöffnet, wenn alles Folgende zutrifft:",
    all: [
      "Sie steht in der eigenen Liste der Stadt, nicht nur bei OpenStreetMap.",
      "Die Liste nennt sie weder geschlossen noch außer Betrieb.",
      "Jeder darf sie benutzen. Sie ist nicht nur für Kundschaft da, und man muss auch nicht erst nachfragen.",
      "Sie ist nicht nur ein Urinal.",
      "Die Öffnungszeiten in der Liste schließen dieses Datum und diese Minute ein.",
      "Keine zweite Quelle, die wir geprüft haben, sagt etwas anderes.",
    ],
    shutTitle: "Laut\u00a0Liste geschlossen und laut\u00a0Liste außer Betrieb",
    shut: "Laut\u00a0Liste geschlossen ist eine Toilette, wenn ihre Öffnungszeiten lesbar sind und diese Minute nicht einschließen. Laut\u00a0Liste außer Betrieb ist sie, wenn die Liste sie geschlossen oder außer Betrieb nennt. Keins von beiden hebt eine Straße hervor.",
    unknownTitle: "Öffnungszeiten unbekannt",
    unknownLead:
      "Eine Toilette gilt als „Öffnungszeiten unbekannt“, wenn die Liste die Frage nicht klärt. Das ist der Fall, wenn:",
    unknown: (r: Rules) => [
      "die Liste keine Öffnungszeiten für sie nennt.",
      "die Liste Zeiten in Worten nennt, die wir nicht lesen können. Diese zählen wir in der Tabelle unten.",
      "es ein Café, ein Empfang oder ein anderer Ort ist, an dem man nachfragen muss, oder eine Toilette für Kundschaft.",
      "sie bei OpenStreetMap steht und nicht in der Liste der Stadt.",
      "das Datum in dieser Stadt ein Feiertag ist. Toiletten, die laut\u00a0Liste rund um die Uhr geöffnet sind, bleiben laut\u00a0Liste geöffnet, ebenso die, bei denen die Liste sagt, was an Feiertagen gilt. Alle anderen gelten als „Öffnungszeiten unbekannt“.",
      `die Liste an diesem Datum älter als ${r.staleDays} Tage ist. Nach ${r.deadDays} Tagen wird nichts mehr hervorgehoben, und jede Toilette gilt als „Öffnungszeiten unbekannt“.`,
      "ein Filter eingeschaltet ist (stufenloser Zugang, kostenlos oder Wickeltisch) und die Liste dazu nichts sagt. Eine Toilette, bei der die Liste sagt, dass sie das nicht hat, fällt aus der Zählung.",
    ],
    newYork:
      "Eine Regel für New York braucht einen eigenen Absatz. Die Liste der Parkverwaltung nennt die meisten Toiletten mit „8am-4pm, Open later seasonally“. Vom 1. April bis 31. Oktober behandeln wir die Zeit außerhalb von 8 bis 16 Uhr als „Öffnungszeiten unbekannt“. Vom 1. November bis 31. März behandeln wir sie als laut\u00a0Liste geschlossen. Die Trennung folgt der eigenen Definition der Parkverwaltung für ihre Toiletten, die in der Saison betrieben werden.",
    dark: "Der blasse Teil der Karte bedeutet, dass innerhalb der gewählten Minuten laut\u00a0Liste nichts geöffnet ist. Er bedeutet nicht, dass dort keine Toilette steht. Auch Urinale stehen in den Listen, sie werden nie mitgezählt.",
    tableTitle: "Was jede Liste enthält",
    columns: [
      "Stadt",
      "Einträge",
      "Außer Betrieb",
      "Könnten eine Straße hervorheben",
      "Lesbare Öffnungszeiten",
    ],
    rule,
    caption: (r: Rules, f: Format) =>
      `Einträge, die nur ein Urinal sind, fehlen in jeder Spalte. „Außer Betrieb“ zählt Einträge, die die Liste geschlossen oder außer Betrieb nennt. „Könnten eine Straße hervorheben“ zählt die Einträge in Betrieb, die jeder benutzen darf: Partner-Cafés und Toiletten nur für Kundschaft gehören nicht dazu. „Lesbare Öffnungszeiten“ ist der Anteil dieser Einträge, deren Zeiten wir lesen können. ${rule(r, f)}`,
    share: (n: number, of: number, f: Format) => f.percent(of > 0 ? n / of : 0),
  },
  walk: {
    pace: (r: Rules, f: Format, minutes: number) =>
      `Ein Fußweg wird entlang der Straßen und Wege von OpenStreetMap gemessen, mit ${f.number(r.pace)} Metern pro Sekunde, bei langsamem Gehen mit ${f.number(r.slowPace)}. ${f.number(minutes)} Minuten zu Fuß sind ${f.number(Math.round(minutes * 60 * r.pace))} Meter, langsam ${f.number(Math.round(minutes * 60 * r.slowPace))} Meter. Für alle gilt dasselbe Tempo.`,
    join: (r: Rules) =>
      `Eine Toilette wird an die nächste Straße im Umkreis von ${r.snapMetres} Metern angeschlossen, nie über Wasser hinweg und nie über eine Straße, auf der niemand zu Fuß gehen darf, etwa eine Autobahn. Der Weg von der Tür bis zu dieser Straße zählt mit. Eine Toilette aus OpenStreetMap, die höchstens ${r.sameMetres} Meter von einer aufgeführten entfernt liegt, gilt als dieselbe Toilette.`,
    inTime:
      "Die Uhr läuft, während man geht. Eine Straße wird nur hervorgehoben, wenn die Toilette laut\u00a0Liste noch geöffnet ist, bis man dort ankommt. In den letzten Minuten vor Schließung ziehen sich die hervorgehobenen Straßen zur Tür hin zusammen.",
    leftOutTitle: "Was der Fußweg nicht berücksichtigt",
    leftOut: [
      "Ampeln und das Warten an Kreuzungen.",
      "Schlangen vor der Tür.",
      "Treppen und Steigungen. Treppen, die in OpenStreetMap eingetragen sind, werden benutzt, ohne dass Zeit dafür aufgeschlagen wird.",
      "Ob der Weg selbst stufenlos ist. Der Filter „Stufenloser Zugang“ betrifft die Toilette, so wie die Liste sie beschreibt. Der Weg meidet dann Stufen, die OpenStreetMap kennt. Bordsteine, steile Rampen und einen ausgefallenen Aufzug kennt OpenStreetMap nicht, deshalb kann auch zu einer Toilette ohne Stufe ein Weg mit Hindernissen führen.",
      "Wetter, die Tageszeit auf der Straße und ob sich eine Straße sicher anfühlt.",
    ],
    unjoined:
      "Manche aufgeführten Toiletten ließen sich mit keiner begehbaren Straße verbinden. Sie stehen in den Listen und in den Zahlen, heben aber nie eine Straße hervor.",
    figure: {
      label: "Eine Ecke, eine Toilette und eine Straße, die dazwischen endet",
      corner: "Die Ecke",
      toilet: "Laut\u00a0Liste geöffnet",
      end: "Die Straße endet",
      block: "Gebäude",
      minutes: (n: number, f: Format) =>
        n === 1 ? "1 Minute" : `${f.number(n)} Minuten`,
      line: "Luftlinie",
      route: "Der Fußweg",
      caption: (straight: string, walk: string, straightMin: string, walkMin: string) =>
        `In der Luftlinie liegt die Toilette ${straight} von der Ecke entfernt, das sind etwa ${straightMin}. Die Straße, an der die Ecke liegt, endet davor, deshalb führt der Fußweg zurück zur letzten Querstraße, hinüber und wieder entlang: ${walk}, etwa ${walkMin}. Die Karte rechnet mit dem Fußweg. Deshalb kann eine Toilette, die nah aussieht, die Straße unmarkiert lassen.`,
    },
    distanceTable: {
      columns: [
        "Stadt",
        "OpenStreetMap-Auszug vom",
        "Straßenlänge",
        "Aufgeführte Toiletten ohne Straßenanschluss",
      ],
      km: (km: number, f: Format) => `${f.number(km)} km`,
    },
  },
  lists: {
    intro:
      "Jede Liste wird von der Stadt geführt oder von denen, die ihre Toiletten betreiben. Wir bringen jede Liste in ein einheitliches Format: Wir lesen ihre Öffnungszeiten, fassen Einträge zusammen, die am selben Ort liegen, und markieren einen Eintrag als geschlossen, wenn die Liste das in ihrer eigenen Anmerkung sagt. Wir fügen keine Toilette hinzu und ändern keine Öffnungszeit. Die Listen werden jede Nacht neu abgerufen, und eine Datei wird nur dann neu geschrieben, wenn sich darin etwas geändert hat. Jede Stadt ist eine Zeile. Aufgeklappt zeigt sie die Quelle, die Lizenz, die Quellenangabe und was bekanntermaßen nicht stimmt.",
    row: {
      entries: (f: Format, n: number) =>
        `${f.number(n)} ${f.plural(n, { one: "Eintrag", other: "Einträge" })}`,
      late: (f: Format, n: number, time: string) =>
        `${f.number(n)} laut\u00a0Liste um ${time}\u00a0Uhr geöffnet`,
      taken: (date: string) => `Abgerufen am ${date}`,
    },
    short: (f: Format, n: number, atNight: number, time: string) =>
      `Diese Liste enthält ${f.number(n)} ${f.plural(n, { one: "Toilette, die eine Straße hervorheben kann", other: "Toiletten, die eine Straße hervorheben können" })}${
        atNight === 0
          ? `, und keine davon ist laut\u00a0Liste um ${time}\u00a0Uhr geöffnet`
          : `, und ${f.number(atNight)} davon ${atNight === 1 ? "ist" : "sind"} laut\u00a0Liste um ${time}\u00a0Uhr geöffnet`
      }. Die Karte zeigt hier diese Toiletten und die Straßen um sie herum. Sie ist keine Karte der Stadt.`,
    kept: (owner: string) => `, geführt von ${owner}. Lizenz: `,
    creditText: (text: string) =>
      Object.entries(ADDED).reduce(
        (t, [english, german]) => t.replace(english, german),
        text,
      ),
    credit: (text: string) => `Quellenangabe: ${text}`,
    taken: (fetched: string, changed: string | null) =>
      changed
        ? `Wir haben sie am ${fetched} abgerufen. Der Herausgeber hat sie zuletzt am ${changed} geändert.`
        : `Wir haben sie am ${fetched} abgerufen. Die Liste trägt kein Änderungsdatum, deshalb können wir nicht belegen, dass der Herausgeber sie im letzten Jahr geändert hat.`,
    old: (days: number) => `Diese Liste war beim Abruf ${days} Tage alt.`,
    counts: (f: Format, c: CityFacts, day: string, late: string, early: string) =>
      `${f.number(c.listed)} Einträge. Für ${day} sind darin ${f.number(c.openAt23)} um ${late}\u00a0Uhr und ${f.number(c.openAt4)} um ${early}\u00a0Uhr als geöffnet eingetragen.`,
    wrongTitle: "Bekannte Fehler und Lücken",
    report: "Dem Herausgeber einen falschen Eintrag melden:",
    noReport: "Die Liste nennt keine Adresse für Meldungen. Ihre Seite:",
    known: {
      newyork: (c: CityFacts, f: Format) => [
        `${f.number(c.contradictedLibraries)} Zweigstellen der öffentlichen Bibliotheken schreiben ihre Zeiten für Dienstag und Donnerstag als „10:00 pm - 7:00 pm“, gemeint war 10:00 am. Wir haben jede dieser Seiten geöffnet: Sie schließen an einem Mittwoch zwischen 18 und 20 Uhr. Unser Leseprogramm weist eine solche Spanne ab, und jeder dieser Einträge gilt als widerlegt.`,
        "Der Hudson River Park nennt für Pier 45 und die Toiletten am Chelsea Waterside auf seiner eigenen Seite kürzere Zeiten als die Liste der Stadt.",
        "Bei den meisten Toiletten der Parkverwaltung steht „8am-4pm, Open later seasonally“. Keine Seite außer der der Stadt selbst sagt, dass sie im Winter nach vier Uhr geschlossen sind. Die eigene Seite des Bryant Park nennt spätere Zeiten, die Liste irrt dort also.",
        "Grand Central Terminal und Moynihan Train Hall haben öffentliche Toiletten, die diese Liste nicht mit Zeiten führt.",
        "Tennis- und Golfanlagen sind Kundenbetriebe. Fremde können zur Kasse gebeten oder abgewiesen werden.",
      ],
      paris: () => [
        "In einer Stichprobe von Einträgen tragen 2 eine Platzhalter-Spanne: „00h00 - 01h00“ und „06h00 - 06h02“.",
        "Keine Sanisette ließ sich einzeln prüfen, weil niemand sonst über einzelne schreibt.",
      ],
      berlin: () => [
        "In der Datei der Stadt steht, dass einige 24-Stunden-Toiletten bei strengem Frost schließen. Die Liste hat dafür kein Feld, deshalb bleiben sie laut\u00a0Liste geöffnet.",
      ],
      vienna: () => [
        "Eine Toilette auf der Donauinsel ist rund um die Uhr eingetragen, und im eigenen Datensatz der Stadt steht „Wintersperre“ in einer Spalte, die wir nicht lesen.",
        "Die Toilette mit Personal am Stephansplatz ist rund um die Uhr eingetragen. Die Wiener Linien sagen, die Zeiten mit Personal enden früher, und nachts bleibe nur eine barrierefreie Kabine mit Eurokey in Betrieb.",
      ],
      munich: () => [
        "Der Betreiber hat es abgelehnt, die Toiletten in den zentralen U-Bahnhöfen rund um die Uhr zu öffnen. Ein Bericht des Stadtrats nennt als Zeiten 6 Uhr bis Mitternacht, ohne die von uns geprüften beim Namen zu nennen.",
      ],
      lyon: () => [
        "Die Place Guichard ist von 6 Uhr bis 2 Uhr eingetragen. Das Tourismusbüro nennt 6 bis 22 Uhr.",
      ],
      hongkong: () => [
        "Jeder Eintrag mit Zeiten sagt „24 hours“. Das Amt hat dem Legislativrat im Dezember 2023 mitgeteilt, seine öffentlichen Toiletten seien rund um die Uhr in Betrieb und kostenlos. Die Liste enthält keinen Preis, deshalb beruht „kostenlos“ auf diesem Dokument.",
        "Viele Einträge wurden zuletzt vor Jahren bearbeitet. Das Amt betreibt die Toiletten und veröffentlicht das Register selbst, deshalb zählt ein unveränderter Eintrag weiter, und das Datum steht bei der Toilette.",
        "Für Hongkong sind keine Feiertage eingestellt, weil jeder Eintrag mit Zeiten „24 hours“ sagt.",
      ],
    } as Record<string, (c: CityFacts, f: Format) => string[]>,
  },
  night: {
    lead: "Eine Straße, die um 23:00 Uhr hervorgehoben ist, beruht auf einer einzigen Zeile einer Liste. Am 26. Dezember 2026 haben wir für die Toiletten, die laut den Listen spät noch geöffnet sind, eine zweite Quelle gesucht.",
    method: [
      "In New York haben wir jeden Eintrag geprüft, der an einem Mittwoch im Dezember um 23:00 oder um 4:00 Uhr als geöffnet eingetragen ist, dazu eine Stichprobe von Toiletten der Parkverwaltung mit 8 bis 16 Uhr. In den anderen Städten haben wir 25 Einträge zufällig aus den aktiven gezogen, mit festem Startwert, damit sich die Ziehung wiederholen lässt.",
      "Für jeden Eintrag haben wir nach einer Seite gesucht, die nicht vom Herausgeber der Liste stammt: vom Betreiber, vom Park oder vom Bahnhof, eine Seite der Stadt, ein Zeitungsbericht oder ein Ortsverzeichnis mit Öffnungszeiten. Wir haben Adresse, Datum und ein paar Worte notiert.",
      "Als bestätigt gilt ein Eintrag, wenn eine zweite Quelle Zeiten nennt, die den Zeitpunkt einschließen. Als widerlegt gilt er, wenn eine zweite Quelle sagt, dass dann geschlossen ist oder dass der Eintrag nicht das ist, was die Liste sagt. Als nichts gefunden gilt er, wenn es keine brauchbare Seite gibt oder die Seiten sich widersprechen.",
      "OpenStreetMap haben wir nicht als zweite Quelle benutzt. Toilettenkarten, die die offenen Daten der Stadt abschreiben, haben wir ebenfalls nicht gezählt.",
    ],
    tableTitle: "Was dabei herauskam",
    columns: ["Stadt", "Geprüfte Einträge", "Bestätigt", "Widerlegt", "Nichts gefunden"],
    nightTitle: "Laut\u00a0Liste spät geöffnet",
    nightColumns: ["Stadt", "Um 23:00 Uhr", "Um 4:00 Uhr"],
    nightCaption: (date: string) =>
      `Laut\u00a0Liste geöffnete Toiletten am Mittwoch, ${date}, ohne die widerlegten Einträge.`,
    limits: [
      "Niemand war an einer Tür. Ein Urteil sagt, was eine Seite am 26. Dezember sagte.",
      "Viele Betriebe haben zwischen dem 24. Dezember und dem 1. Januar besondere Zeiten. Eine Seite für diese Tage haben wir nur benutzt, wenn sie einen gewöhnlichen Mittwoch zeigte.",
      "Für die meisten Stichproben haben wir nichts gefunden. Ein Satz, dass eine Toilette in Paris, Berlin, Wien, München oder Lyon laut\u00a0Liste nachts geöffnet ist, beruht allein auf der Liste.",
    ],
  },
  privacy: {
    lead: "Diese Seite besteht aus statischen Dateien. Kein Server nimmt etwas entgegen. So geht die Seite damit um, wo man sich befindet:",
    items: [
      "Sie fragt den Browser nur nach dem Standort, wenn man die Schaltfläche dafür drückt, und der Browser fragt vorher nach.",
      "Sie macht aus dem Standort im Browser einen Ort auf der Karte. Liegt er außerhalb der Stadt, sagt sie das und tut sonst nichts.",
      "Sie sendet den Standort nirgendwohin. Nach dem Laden der Seite fragt sie nur beim Wechsel der Stadt nach deren Straßendatei und Liste, und auf dieser Seite und bei „Nach Einbruch der Dunkelheit“ nach den Listen und der Datei numbers.json. Alle bekommen dieselben Dateien. Die Content Security Policy der Seite erlaubt Verbindungen nur zu dieser Seite selbst.",
      "Sie setzt keine Cookies und speichert keine Einstellungen, keine Konten und keine Analysedaten. Der Browser speichert eine Kopie der eigenen Dateien der Seite und der Städte und Listen, die man angesehen hat, damit sich die Seite ohne Netz öffnen lässt. Nichts davon betrifft die Person.",
      "Der Ort, den man wählt, durch Antippen, Suchen oder Standort, steht in der Adresse hinter dem #, zusammen mit den Minuten, der Uhrzeit und den Filtern. Browser senden nicht, was hinter dem # steht. Ein kopierter Link trägt diesen Ort mit sich, deshalb den Link nur weitergeben, wenn der Ort mitgeschickt werden darf.",
      "Die Bilder, die man speichern kann, zeigen die Stadt, die Uhrzeit und die Zahl. Sie zeigen nie einen Standort.",
    ],
  },
  wrong: {
    text: "Jede Toilette auf der Karte hat einen Link zu der Seite, auf der ihr Herausgeber Meldungen entgegennimmt. Der Herausgeber jeder Liste steht oben, mit dieser Adresse, wo es sie gibt. Diese Seite nimmt keine Meldungen entgegen und speichert keine. Beim Schreiben bitte den Namen der Toilette, Tag und Uhrzeit und das Beobachtete angeben.",
  },
  numbers: {
    text: (monday: string, saturday: string, sunday: string) =>
      `Die Zahlen und Anteile auf dieser Seite stehen in einer Datei, für Mittwoch, ${monday}, Samstag, ${saturday} und Sonntag, ${sunday}, Stunde für Stunde, mit und ohne den Filter für stufenlosen Zugang. Sie wird aus denselben Dateien gemacht, die die Seite ausliefert.`,
    link: "numbers.json",
  },
  credits: {
    osm: "Straßen, Gewässer, Parks und Namen stammen von OpenStreetMap, © OpenStreetMap contributors, unter der Open Database Licence.",
    fonts:
      "Die Schriften sind Newsreader und Schibsted Grotesk, beide unter der SIL Open Font Licence.",
    code: "Der Code steht unter der MIT-Lizenz. Die Straßendateien stehen unter der Open Database Licence. Jede Liste behält die Lizenz ihres Herausgebers, die in ihrem Abschnitt oben genannt ist.",
    madeBy: "Gemacht von",
    author: "Amar Kushwaha",
    authorUrl: "https://amarkushwaha.com",
  },
  missing: {
    lead: "Eine Stadt wird aufgenommen, wenn alles Folgende zutrifft:",
    needs: (r: Rules, f: Format) => [
      "Ihre eigene Liste deckt die ganze Stadt ab.",
      rule(r, f),
      "Ihre Lizenz erlaubt die Weiterverwendung.",
      "Sie wurde im letzten Jahr geändert, oder es ist ein laufend geführtes Register.",
      "Sie wird von der Stadt geführt oder von denen, die die Toiletten betreiben, und nicht von Freiwilligen.",
    ],
    none: "Einen Modus für den Rest der Welt gibt es nicht. Ohne Liste keine Stadt.",
    leftTitle: "Städte, die wir angesehen und ausgelassen haben",
    leftDate: "Stand 26. Dezember 2026:",
    left: [
      "London: lesbare Öffnungszeiten für 638 von 1.919 Einträgen in Betrieb, 33 Prozent. Edinburgh und York stammten aus derselben Quelle, mit Zeiten für etwa ein Viertel.",
      "Amsterdam: Die Bedingungen der Stadt erlauben die Weiterverwendung, und das Register wird laufend geführt, aber nur bei 21 der 43 Einträge, die eine Straße hervorheben könnten, sind die Zeiten lesbar, 49 Prozent.",
      "Edmonton: Bei 79 von 135 Einträgen, die eine Straße hervorheben könnten, sind die Zeiten lesbar, 58,5 Prozent, weil ein Eintrag, zu dem die Liste „Hours may vary“ sagt, nicht gelesen wird. Die Kartenansicht der Stadt selbst sagt noch immer „Accurate as of March 22, 2018“.",
      "Ottawa: Bei 76 von 186 Einträgen, die eine Straße hervorheben könnten, sind die Zeiten lesbar, 40,9 Prozent. Die Gebäude in den Parks sind als saisonal gekennzeichnet, ohne Monat.",
      "Toronto: Die Liste nennt jeden Tag, welche Toiletten für die Saison geschlossen sind, aber nur 66 ihrer 221 Einträge in Betrieb, 29,9 Prozent, nennen Zeiten. Im Frühjahr könnte sie bestehen.",
      "Den Haag: Der Datensatz trägt keine Lizenz.",
      "Canberra: Die Lizenz ist nicht bestätigt, und 106 von 229 Einträgen sagen „during sport bookings/reserve hours“, damit bleiben etwa 54 Prozent lesbar.",
      "Melbourne, Helsinki, Adelaide, Barcelona und Taipeh: Die Listen haben keine Öffnungszeiten.",
      "Seoul: Der neueste Eintrag der nationalen Datei stammt von 2020, sie wird also nicht gepflegt.",
      "Sydney: Die einzige Kopie, die wir erreichen konnten, trägt keine Lizenz.",
      "Zürich und Hamburg: Die Server haben nicht geantwortet, die Listen wurden deshalb nicht gelesen.",
    ],
    letterTitle: "Ein Text für die Stadtverwaltung",
    letterNote: "Auf den Text klicken, um ihn ganz zu markieren.",
    letter: [
      "Betreff: Öffentliche Toiletten als offene Daten",
      "Sehr geehrte Damen und Herren,",
      "Minutes to go ist eine kostenlose Karte, die Stunde für Stunde zeigt, welche Straßen nur wenige Gehminuten von einer öffentlichen Toilette entfernt liegen. Sie kann nur Listen verwenden, die eine Stadt selbst veröffentlicht.",
      "Bitte veröffentlichen Sie die öffentlichen Toiletten der Stadt als offene Datei mit einer Zeile je Toilette: Name, Adresse und Position, ob sie in Betrieb ist, wer sie nutzen darf und ihre Öffnungszeiten für jeden Wochentag, einschließlich der Nächte und der Feiertage. Bitte versehen Sie die Datei mit einer Lizenz, die die Weiterverwendung erlaubt, und mit dem Datum der letzten Änderung, und halten Sie sie aktuell.",
      "Vielen Dank.",
    ],
  },
};
