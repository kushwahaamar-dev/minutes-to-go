const LIBRARY = (hours: string) =>
  `Die Seite der Bibliothek nennt für Mittwoch ${hours}. In der Liste der Stadt steht für Dienstag oder Mittwoch ein Beginn um „10:00 pm“ oder „10:30 pm“, ein Tippfehler für am, der als Öffnung über die ganze Nacht gelesen wird.`;

const TERMINAL = (building: string) =>
  `Das Terminal gibt an, seine öffentlichen Bereiche seien täglich von Sonnenaufgang bis Sonnenuntergang geöffnet. Die Liste sagt, ${building} rund um die Uhr geöffnet.`;

/**
 * Die Vermerke der zweiten Prüfung stehen in den Prüfdateien auf Englisch. Hier stehen sie auf
 * Deutsch, unter ihrem englischen Wortlaut. Ein Vermerk, der hier fehlt, wird nicht gezeigt:
 * lieber keiner als einer in einer anderen Sprache.
 */
export const NOTES: Record<string, string> = {
  "No page about this toilet found that does not repeat the city list.":
    "Wir haben keine Seite zu dieser Toilette gefunden, die nicht die Liste der Stadt wiederholt.",
  "The Parks page repeats the same 8 am to 4 pm line the list is built from. No park page, news report or review about this restroom in winter found.":
    "Die Seite der Parkverwaltung wiederholt dieselbe Zeile „8 am bis 4 pm“, auf der die Liste beruht. Weder eine Seite des Parks noch ein Pressebericht noch eine Bewertung zu dieser Toilette im Winter war zu finden.",
  "The same council report says the city toilets in the main U-Bahn stations are open 6 am to midnight, and that the operator refused 24-hour opening. It names other stations, not this one.":
    "Derselbe Bericht des Stadtrats nennt für die Toiletten der Stadt in den großen U-Bahnhöfen Öffnungszeiten von 6 bis 24 Uhr und hält fest, der Betreiber habe einen 24-Stunden-Betrieb abgelehnt. Er nennt andere Bahnhöfe, nicht diesen.",
  'The library page shows Wednesday 10 am to 7 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    LIBRARY("10 bis 19 Uhr"),
  'The library page shows Wednesday 10 am to 6 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    LIBRARY("10 bis 18 Uhr"),
  'The library page shows Wednesday 11 am to 7 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    LIBRARY("11 bis 19 Uhr"),
  'The library page shows Wednesday 10 am to 8 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    LIBRARY("10 bis 20 Uhr"),
  'The library page shows Wednesday 10:30 am to 6 pm. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    LIBRARY("10:30 bis 18 Uhr"),
  'The library page shows Wednesday closed for renovation until 4 January. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night.':
    "Die Seite der Bibliothek nennt sie wegen Renovierung bis zum 4. Januar als geschlossen. In der Liste der Stadt steht für Dienstag oder Mittwoch ein Beginn um „10:00 pm“ oder „10:30 pm“, ein Tippfehler für am, der als Öffnung über die ganze Nacht gelesen wird.",
  "No page about this unit. The tourist office says about 150 of the 400 sanisettes are open around the clock, which fits the count in the list, but it does not name this one.":
    "Keine Seite zu dieser Anlage. Das Tourismusbüro nennt etwa 150 der 400 Sanisettes als rund um die Uhr geöffnet, was zur Zahl in der Liste passt, aber diese nennt es nicht.",
  "The listed hours are a two-hour or two-minute placeholder. No page found.":
    "Die eingetragenen Zeiten sind ein Platzhalter von zwei Stunden oder zwei Minuten. Keine Seite gefunden.",
  "Parks lists the concession but gives no hours. No station page found.":
    "Die Parkverwaltung führt die Konzession, nennt aber keine Öffnungszeiten. Keine Seite der Tankstelle gefunden.",
  "The city's own data marks this one Seasonal (open only part of the year). That is the same city data, so it is not counted. No independent page found.":
    "Die Daten der Stadt selbst vermerken diese Toilette als „Seasonal“ (nur einen Teil des Jahres geöffnet). Das sind dieselben Daten der Stadt, deshalb zählt es nicht. Keine unabhängige Seite gefunden.",
  "Parks says its beaches are open from Memorial Day weekend. Nothing found that says whether this boardwalk comfort station is open in December.":
    "Die Parkverwaltung gibt an, ihre Strände seien ab dem Wochenende des Memorial Day geöffnet. Wir haben nichts gefunden, was sagt, ob dieses Toilettenhaus an der Strandpromenade im Dezember geöffnet ist.",
  "A council report of October 2025 gives Marienplatz Prunkhof as staffed Monday to Friday 8 am to 9 pm, Saturday 9 am to 8 pm. That agrees with the list. Council report, not the open-data file.":
    "Ein Bericht des Stadtrats vom Oktober 2025 nennt den Prunkhof am Marienplatz als besetzt von Montag bis Freitag 8 bis 21 Uhr und am Samstag 9 bis 20 Uhr. Das stimmt mit der Liste überein. Ein Bericht des Stadtrats, nicht die Datei der offenen Daten.",
  'The city\'s own record (M45_FWC02) has "Wintersperre" in its restrictions column, which the list reader dropped. The MA 45 Danube Island map also marks some toilets closed in winter. Same city data, a column the list ignored.':
    "Der Datensatz der Stadt selbst (M45_FWC02) hat in seiner Spalte für Einschränkungen „Wintersperre“, die unser Leseprogramm nicht übernommen hat. Auch die Karte der MA 45 zur Donauinsel vermerkt einige Toiletten als im Winter geschlossen. Dieselben Daten der Stadt, eine Spalte, die die Liste übergangen hat.",
  "Wiener Linien says the attended toilet is open 6 am to 11 pm. After that only the accessible cabin is open as a night toilet, with a Euro key. The city data gives attended hours of 8 am to 8 pm. 2019 release.":
    "Die Wiener Linien geben die Toilette mit Personal als von 6 bis 23 Uhr geöffnet an. Danach ist nur die barrierefreie Kabine als Nachttoilette offen, mit Eurokey. Die Daten der Stadt nennen für die Zeit mit Personal 8 bis 20 Uhr. Stand 2019.",
  "The city's district page confirms an attended toilet at Irisgasse but gives no hours.":
    "Die Seite des Bezirks bestätigt eine Toilette mit Personal in der Irisgasse, nennt aber keine Zeiten.",
  "The Lyon tourist office lists Place Guichard 6 am to 10 pm. The list says 6 am to 2 am.":
    "Das Tourismusbüro von Lyon nennt die Place Guichard von 6 bis 22 Uhr. Die Liste sagt 6 bis 2 Uhr.",
  "The tourist office lists Place Carnot 6 am to 2 am. A tourist office does not run the toilet, so its page is a directory and is not counted as a second source.":
    "Das Tourismusbüro nennt die Place Carnot von 6 bis 2 Uhr. Ein Tourismusbüro betreibt die Toilette nicht, seine Seite ist ein Verzeichnis und zählt nicht als zweite Quelle.",
  "The 2nd arrondissement page says 6 am to 2 am, but it is the city's own page and is not counted.":
    "Die Seite des 2. Arrondissements nennt 6 bis 2 Uhr, aber es ist eine Seite der Stadt selbst und zählt nicht.",
  "Hudson River Park Trust lists Chelsea Waterside Wednesday 8 am to 10 pm. The city list says 10 am to midnight.":
    "Der Hudson River Park Trust nennt Chelsea Waterside am Mittwoch von 8 bis 22 Uhr. Die Liste der Stadt sagt 10 Uhr bis Mitternacht.",
  "Hudson River Park Trust lists Pier 45 restrooms 9 am to 8 pm. The city list says until midnight.":
    "Der Hudson River Park Trust nennt die Toiletten am Pier 45 von 9 bis 20 Uhr. Die Liste der Stadt sagt bis Mitternacht.",
  "Hudson River Park Trust lists Gansevoort Peninsula Monday to Wednesday 10 am to 12 am.":
    "Der Hudson River Park Trust nennt die Gansevoort Peninsula von Montag bis Mittwoch von 10 Uhr bis Mitternacht.",
  "Hudson River Park Trust lists the Pier 40 courtyard tunnel restroom 6 am to 12 am. The second floor closes at 10 pm.":
    "Der Hudson River Park Trust nennt die Toilette im Tunnel des Innenhofs am Pier 40 von 6 Uhr bis Mitternacht. Das zweite Geschoss schließt um 22 Uhr.",
  "Hudson River Park Trust lists Pier 57 ground floor 6 am to 1 am. The rooftop closes at 10 pm.":
    "Der Hudson River Park Trust nennt das Erdgeschoss am Pier 57 von 6 bis 1 Uhr. Das Dach schließt um 22 Uhr.",
  "The terminal says its public spaces are open sunrise to sunset every day. The list says Building A is open 24/7.":
    TERMINAL("Gebäude A sei"),
  "The terminal says its public spaces are open sunrise to sunset every day. The list says the Annex is open 24/7.":
    TERMINAL("der Anbau sei"),
  "The terminal says its public spaces are open sunrise to sunset every day. The list says Building B is open 24/7.":
    TERMINAL("Gebäude B sei"),
  "MADE says its public spaces are open sunrise to sunset. The city list says Building A is open 24/7.":
    "MADE gibt an, seine öffentlichen Bereiche seien von Sonnenaufgang bis Sonnenuntergang geöffnet. Die Liste der Stadt sagt, Gebäude A sei rund um die Uhr geöffnet.",
  "Mobil's own station page gives the station's hours, open 24 hours. It says nothing about a restroom, so it is not counted as a second source. A review says the restrooms are often out of order or limited to customers.":
    "Die Seite der Mobil-Tankstelle selbst nennt die Zeiten der Tankstelle, 24 Stunden. Zu einer Toilette sagt sie nichts, deshalb zählt sie nicht als zweite Quelle. Eine Bewertung sagt, die Toiletten seien oft außer Betrieb oder nur für Kundschaft.",
  "Mobil's own station page gives the station's hours, open 24 hours. It says nothing about a restroom, so it is not counted as a second source. The station is about 100 m from the listed point.":
    "Die Seite der Mobil-Tankstelle selbst nennt die Zeiten der Tankstelle, 24 Stunden. Zu einer Toilette sagt sie nichts, deshalb zählt sie nicht als zweite Quelle. Die Tankstelle liegt etwa 100 m vom eingetragenen Punkt entfernt.",
  "Only a place directory gives hours for the Gulf station nearby, and it says nothing about a restroom. A directory is not counted as a second source.":
    "Zeiten für die Gulf-Tankstelle in der Nähe nennt nur ein Ortsverzeichnis, und es sagt nichts über eine Toilette. Ein Verzeichnis zählt nicht als zweite Quelle.",
  "The Dunkin at the Citgo on the northbound Hutchinson River Parkway, at the listed point, is open 4:30 am to 11 pm on weekdays. At 11 pm it is shut. The list says 24 hours.":
    "Das Dunkin an der Citgo-Tankstelle am Hutchinson River Parkway in Richtung Norden, am eingetragenen Punkt, ist werktags von 4:30 bis 23 Uhr geöffnet. Um 23 Uhr ist es geschlossen. Die Liste sagt 24 Stunden.",
  "Same Citgo station as the Dunkin. The station itself has no page with hours.":
    "Dieselbe Citgo-Tankstelle wie beim Dunkin. Die Tankstelle selbst hat keine Seite mit Zeiten.",
  "Parks lists the Shore Parkway concession but gives no hours. No station page found.":
    "Die Parkverwaltung führt die Konzession am Shore Parkway, nennt aber keine Öffnungszeiten. Keine Seite der Tankstelle gefunden.",
  "Parks lists a Wendy's as the concession in Keltch Park. No page with its hours or restroom access.":
    "Die Parkverwaltung führt ein Wendy's als Konzession im Keltch Park. Keine Seite mit dessen Zeiten oder dem Zugang zur Toilette.",
  'The City Planning record says only "restricted hours" for 575 Fifth Avenue. No building page found.':
    "Der Eintrag der Stadtplanung sagt für die 575 Fifth Avenue nur „restricted hours“. Keine Seite des Gebäudes gefunden.",
  "The golf center's own page gives its hours, 6 am to 12 am every day, and says nothing about a restroom. It is a customer venue, so this is not counted as a second source.":
    "Die Seite des Golfzentrums selbst nennt seine Zeiten, täglich 6 Uhr bis Mitternacht, und sagt nichts über eine Toilette. Es ist ein Ort für Kundschaft, deshalb zählt das nicht als zweite Quelle.",
  "The tennis center's own page gives its hours, 6 am to 12 am, and says nothing about a restroom. It is a paid club, so this is not counted as a second source.":
    "Die Seite des Tenniszentrums selbst nennt seine Zeiten, 6 Uhr bis Mitternacht, und sagt nichts über eine Toilette. Es ist ein kostenpflichtiger Club, deshalb zählt das nicht als zweite Quelle.",
  "The club's own page gives its hours, Monday to Friday 7 am to 12 am, and says nothing about a restroom. It is a paid club, so this is not counted as a second source.":
    "Die Seite des Clubs selbst nennt seine Zeiten, Montag bis Freitag 7 Uhr bis Mitternacht, und sagt nichts über eine Toilette. Es ist ein kostenpflichtiger Club, deshalb zählt das nicht als zweite Quelle.",
  "A 2021 Port Authority document says the terminal operates 24 hours and the South Wing closes from 1:00 to 5:30 am. It says nothing about restrooms, and the Port Authority's current page for the terminal gives no hours, so it is not counted as a second source.":
    "Ein Dokument der Port Authority von 2021 sagt, das Terminal sei rund um die Uhr in Betrieb und der Südflügel schließe von 1:00 bis 5:30 Uhr. Über Toiletten sagt es nichts, und die heutige Seite der Port Authority zum Terminal nennt keine Zeiten, deshalb zählt es nicht als zweite Quelle.",
  "A 2021 Port Authority document says the terminal operates 24 hours and the South Wing closes from 1:00 to 5:30 am. It says nothing about restrooms and does not name this level, so it is not counted as a second source.":
    "Ein Dokument der Port Authority von 2021 sagt, das Terminal sei rund um die Uhr in Betrieb und der Südflügel schließe von 1:00 bis 5:30 Uhr. Über Toiletten sagt es nichts und dieses Geschoss nennt es nicht, deshalb zählt es nicht als zweite Quelle.",
  "The Port Authority's page for the station says the Bus Pavilion has public restrooms but gives no hours. The hours 5 am to 1 am come only from a second-hand page, which is not counted.":
    "Die Seite der Port Authority zum Busbahnhof sagt, der Bus Pavilion habe öffentliche Toiletten, nennt aber keine Zeiten. Die Zeiten 5 bis 1 Uhr stammen nur von einer Seite aus zweiter Hand, die nicht zählt.",
  "Bryant Park Corporation lists the 40th Street restroom November to December Monday to Wednesday 7 am to 10 pm and Thursday to Sunday 7 am to midnight. The city list says 8 am to 4 pm.":
    "Die Bryant Park Corporation nennt die Toilette an der 40th Street von November bis Dezember von Montag bis Mittwoch 7 bis 22 Uhr und von Donnerstag bis Sonntag 7 Uhr bis Mitternacht. Die Liste der Stadt sagt 8 bis 16 Uhr.",
  "The city list itself says 24 hours but closed in frost below about minus 4 to 5 degrees. No independent page found.":
    "Die Liste der Stadt selbst sagt 24 Stunden, aber bei Frost unter etwa minus 4 bis 5 Grad geschlossen. Keine unabhängige Seite gefunden.",
};
