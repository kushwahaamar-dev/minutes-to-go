/** The notes of the second-source checks (lists/checked) are written in English. Each one the files hold today, in French; a new one shows as written. */
const NOTES: Record<string, string> = {
  "The city list itself says 24 hours but closed in frost below about minus 4 to 5 degrees. No independent page found.":
    "La liste de la ville dit elle-même 24 h sur 24, mais fermé en cas de gel au-dessous de moins 4 à 5 degrés environ. Aucune page indépendante trouvée.",
  "No page about this toilet found that does not repeat the city list.":
    "Aucune page sur ces toilettes qui ne reprenne pas la liste de la ville.",
  "The Lyon tourist office lists Place Guichard 6 am to 10 pm. The list says 6 am to 2 am.":
    "L’office de tourisme de Lyon donne la place Guichard de 6 h à 22 h. La liste dit de 6 h à 2 h.",
  "The tourist office lists Place Carnot 6 am to 2 am. A tourist office does not run the toilet, so its page is a directory and is not counted as a second source.":
    "L’office de tourisme donne la place Carnot de 6 h à 2 h. Il ne gère pas ces toilettes : sa page est un annuaire, qui ne compte pas comme seconde source.",
  "The 2nd arrondissement page says 6 am to 2 am, but it is the city's own page and is not counted.":
    "La page du 2e arrondissement dit de 6 h à 2 h, mais c’est une page de la ville elle-même : elle ne compte pas.",
  "The same council report says the city toilets in the main U-Bahn stations are open 6 am to midnight, and that the operator refused 24-hour opening. It names other stations, not this one.":
    "Le même rapport du conseil municipal dit que les toilettes de la ville dans les principales stations de U-Bahn sont ouvertes de 6 h à minuit, et que l’exploitant a refusé une ouverture 24 h sur 24. Il nomme d’autres stations, pas celle-ci.",
  "A council report of October 2025 gives Marienplatz Prunkhof as staffed Monday to Friday 8 am to 9 pm, Saturday 9 am to 8 pm. That agrees with the list. Council report, not the open-data file.":
    "Un rapport du conseil municipal d’octobre 2025 donne le Prunkhof de la Marienplatz avec personnel du lundi au vendredi de 8 h à 21 h, le samedi de 9 h à 20 h. Cela concorde avec la liste. Rapport du conseil, pas le fichier de données ouvertes.",
  "Hudson River Park Trust lists Chelsea Waterside Wednesday 8 am to 10 pm. The city list says 10 am to midnight.":
    "Le Hudson River Park Trust donne Chelsea Waterside le mercredi de 8 h à 22 h. La liste de la ville dit de 10 h à minuit.",
  "Hudson River Park Trust lists Pier 45 restrooms 9 am to 8 pm. The city list says until midnight.":
    "Le Hudson River Park Trust donne les toilettes du Pier 45 de 9 h à 20 h. La liste de la ville dit jusqu’à minuit.",
  "Hudson River Park Trust lists Gansevoort Peninsula Monday to Wednesday 10 am to 12 am.":
    "Le Hudson River Park Trust donne Gansevoort Peninsula du lundi au mercredi de 10 h à minuit.",
  "Hudson River Park Trust lists the Pier 40 courtyard tunnel restroom 6 am to 12 am. The second floor closes at 10 pm.":
    "Le Hudson River Park Trust donne les toilettes du tunnel de la cour du Pier 40 de 6 h à minuit. Le premier étage ferme à 22 h.",
  "Hudson River Park Trust lists Pier 57 ground floor 6 am to 1 am. The rooftop closes at 10 pm.":
    "Le Hudson River Park Trust donne le rez-de-chaussée du Pier 57 de 6 h à 1 h. Le toit-terrasse ferme à 22 h.",
  "The terminal says its public spaces are open sunrise to sunset every day. The list says Building A is open 24/7.":
    "Le terminal dit que ses espaces publics sont ouverts tous les jours du lever au coucher du soleil. La liste dit que le bâtiment A est ouvert 24 h sur 24.",
  "The terminal says its public spaces are open sunrise to sunset every day. The list says the Annex is open 24/7.":
    "Le terminal dit que ses espaces publics sont ouverts tous les jours du lever au coucher du soleil. La liste dit que l’annexe est ouverte 24 h sur 24.",
  "The terminal says its public spaces are open sunrise to sunset every day. The list says Building B is open 24/7.":
    "Le terminal dit que ses espaces publics sont ouverts tous les jours du lever au coucher du soleil. La liste dit que le bâtiment B est ouvert 24 h sur 24.",
  "MADE says its public spaces are open sunrise to sunset. The city list says Building A is open 24/7.":
    "MADE dit que ses espaces publics sont ouverts du lever au coucher du soleil. La liste de la ville dit que le bâtiment A est ouvert 24 h sur 24.",
  "Mobil's own station page gives the station's hours, open 24 hours. It says nothing about a restroom, so it is not counted as a second source. A review says the restrooms are often out of order or limited to customers.":
    "La page de la station Mobil donne les horaires de la station, ouverte 24 h sur 24. Elle ne dit rien des toilettes : elle ne compte donc pas comme seconde source. Un avis dit que les toilettes sont souvent hors service ou réservées aux clients.",
  "Mobil's own station page gives the station's hours, open 24 hours. It says nothing about a restroom, so it is not counted as a second source. The station is about 100 m from the listed point.":
    "La page de la station Mobil donne les horaires de la station, ouverte 24 h sur 24. Elle ne dit rien des toilettes : elle ne compte donc pas comme seconde source. La station est à environ 100 m du point de la liste.",
  "Only a place directory gives hours for the Gulf station nearby, and it says nothing about a restroom. A directory is not counted as a second source.":
    "Seul un annuaire de lieux donne les horaires de la station Gulf voisine, et il ne dit rien des toilettes. Un annuaire ne compte pas comme seconde source.",
  "The Dunkin at the Citgo on the northbound Hutchinson River Parkway, at the listed point, is open 4:30 am to 11 pm on weekdays. At 11 pm it is shut. The list says 24 hours.":
    "Le Dunkin de la station Citgo sur la Hutchinson River Parkway, direction nord, au point de la liste, est ouvert en semaine de 4 h 30 à 23 h. À 23 h, il est fermé. La liste dit 24 h sur 24.",
  "Same Citgo station as the Dunkin. The station itself has no page with hours.":
    "C’est la même station Citgo que le Dunkin. La station elle-même n’a pas de page avec des horaires.",
  "Parks lists the concession but gives no hours. No station page found.":
    "Les Parks indiquent la concession mais ne donnent pas d’horaires. Aucune page de la station trouvée.",
  "Parks lists the Shore Parkway concession but gives no hours. No station page found.":
    "Les Parks indiquent la concession de la Shore Parkway mais ne donnent pas d’horaires. Aucune page de la station trouvée.",
  "Parks lists a Wendy's as the concession in Keltch Park. No page with its hours or restroom access.":
    "Les Parks indiquent un Wendy’s comme concession dans Keltch Park. Aucune page avec ses horaires ni l’accès à ses toilettes.",
  'The City Planning record says only "restricted hours" for 575 Fifth Avenue. No building page found.':
    "Le registre du City Planning dit seulement « restricted hours » pour le 575 Fifth Avenue. Aucune page de l’immeuble trouvée.",
  "The golf center's own page gives its hours, 6 am to 12 am every day, and says nothing about a restroom. It is a customer venue, so this is not counted as a second source.":
    "La page du centre de golf donne ses horaires, de 6 h à minuit tous les jours, et ne dit rien des toilettes. C’est un lieu pour clients : elle ne compte donc pas comme seconde source.",
  "The tennis center's own page gives its hours, 6 am to 12 am, and says nothing about a restroom. It is a paid club, so this is not counted as a second source.":
    "La page du centre de tennis donne ses horaires, de 6 h à minuit, et ne dit rien des toilettes. C’est un club payant : elle ne compte donc pas comme seconde source.",
  "The club's own page gives its hours, Monday to Friday 7 am to 12 am, and says nothing about a restroom. It is a paid club, so this is not counted as a second source.":
    "La page du club donne ses horaires, du lundi au vendredi de 7 h à minuit, et ne dit rien des toilettes. C’est un club payant : elle ne compte donc pas comme seconde source.",
  "A 2021 Port Authority document says the terminal operates 24 hours and the South Wing closes from 1:00 to 5:30 am. It says nothing about restrooms, and the Port Authority's current page for the terminal gives no hours, so it is not counted as a second source.":
    "Un document de 2021 de la Port Authority dit que le terminal fonctionne 24 h sur 24 et que l’aile sud ferme de 1 h à 5 h 30. Il ne dit rien des toilettes, et la page actuelle de la Port Authority sur le terminal ne donne pas d’horaires : il ne compte donc pas comme seconde source.",
  "A 2021 Port Authority document says the terminal operates 24 hours and the South Wing closes from 1:00 to 5:30 am. It says nothing about restrooms and does not name this level, so it is not counted as a second source.":
    "Un document de 2021 de la Port Authority dit que le terminal fonctionne 24 h sur 24 et que l’aile sud ferme de 1 h à 5 h 30. Il ne dit rien des toilettes et ne nomme pas ce niveau : il ne compte donc pas comme seconde source.",
  "The Port Authority's page for the station says the Bus Pavilion has public restrooms but gives no hours. The hours 5 am to 1 am come only from a second-hand page, which is not counted.":
    "La page de la Port Authority sur la gare dit que le Bus Pavilion a des toilettes publiques mais ne donne pas d’horaires. Les horaires de 5 h à 1 h ne viennent que d’une page de seconde main, qui ne compte pas.",
  "The Parks page repeats the same 8 am to 4 pm line the list is built from. No park page, news report or review about this restroom in winter found.":
    "La page des Parks reprend la même ligne de 8 h à 16 h que celle dont la liste est faite. Aucune page du parc, article ou avis sur ces toilettes en hiver.",
  "Bryant Park Corporation lists the 40th Street restroom November to December Monday to Wednesday 7 am to 10 pm and Thursday to Sunday 7 am to midnight. The city list says 8 am to 4 pm.":
    "La Bryant Park Corporation donne les toilettes de la 40e Rue de novembre à décembre du lundi au mercredi de 7 h à 22 h et du jeudi au dimanche de 7 h à minuit. La liste de la ville dit de 8 h à 16 h.",
  "The city's own data marks this one Seasonal (open only part of the year). That is the same city data, so it is not counted. No independent page found.":
    "Les données de la ville marquent ces toilettes « Seasonal » (ouvertes une partie de l’année seulement). Ce sont les mêmes données de la ville : elles ne comptent pas. Aucune page indépendante trouvée.",
  "Parks says its beaches are open from Memorial Day weekend. Nothing found that says whether this boardwalk comfort station is open in December.":
    "Les Parks disent que leurs plages sont ouvertes à partir du week-end de Memorial Day. Rien ne dit si ces toilettes de la promenade sont ouvertes en décembre.",
  "The listed hours are a two-hour or two-minute placeholder. No page found.":
    "Les horaires de la liste sont une plage de remplissage de deux heures ou de deux minutes. Aucune page trouvée.",
  "No page about this unit. The tourist office says about 150 of the 400 sanisettes are open around the clock, which fits the count in the list, but it does not name this one.":
    "Aucune page sur cette sanisette. L’office de tourisme dit qu’environ 150 des 400 sanisettes sont ouvertes jour et nuit, ce qui correspond au nombre de la liste, mais il ne nomme pas celle-ci.",
  'The city\'s own record (M45_FWC02) has "Wintersperre" in its restrictions column, which the list reader dropped. The MA 45 Danube Island map also marks some toilets closed in winter. Same city data, a column the list ignored.':
    "Le registre de la ville (M45_FWC02) porte « Wintersperre » dans sa colonne des restrictions, que notre lecteur de la liste avait laissée de côté. La carte de la Donauinsel du MA 45 marque aussi certaines toilettes comme fermées en hiver. Mêmes données de la ville, dans une colonne que la liste ignorait.",
  "Wiener Linien says the attended toilet is open 6 am to 11 pm. After that only the accessible cabin is open as a night toilet, with a Euro key. The city data gives attended hours of 8 am to 8 pm. 2019 release.":
    "Wiener Linien dit que les toilettes avec personnel sont ouvertes de 6 h à 23 h. Ensuite, seule la cabine accessible reste ouverte comme toilettes de nuit, avec une clé Euro. Les données de la ville donnent des heures de présence de 8 h à 20 h. Version de 2019.",
  "The city's district page confirms an attended toilet at Irisgasse but gives no hours.":
    "La page du district de la ville confirme des toilettes avec personnel à l’Irisgasse mais ne donne pas d’horaires.",
};

const TYPO =
  "La liste de la ville imprime pour le mardi ou le mercredi un début à « 10:00 pm » ou « 10:30 pm », une faute pour am, qui se lit comme ouvert toute la nuit.";

/** The library notes differ only in the hours the library page gives. */
function library(words: string): string | undefined {
  const m =
    /^The library page shows Wednesday (?:(\d{1,2})(?::(\d\d))? (?:am|pm) to (\d{1,2}) pm|closed for renovation until 4 January)\. The city list prints a Tuesday or Wednesday start of "10:00 pm" or "10:30 pm", a typo for am, which reads as open through the night\.$/.exec(
      words,
    );
  if (!m) return undefined;
  if (m[1] === undefined)
    return `La page de la bibliothèque indique le mercredi fermé pour travaux jusqu’au 4 janvier. ${TYPO}`;
  const from = m[2] ? `${m[1]} h ${m[2]}` : `${m[1]} h`;
  return `La page de la bibliothèque indique le mercredi de ${from} à ${Number(m[3]) + 12} h. ${TYPO}`;
}

/** The note in French when this file has it, as written otherwise. */
export const note = (words: string): string => NOTES[words] ?? library(words) ?? words;
