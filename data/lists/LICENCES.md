# Licences of the lists

One entry per list. "Read" is the day the licence text or terms page was opened. A list is used only where the text gives clear permission to reuse; the quote is the sentence that does.

Every `lists/<city>.json` carries the licence, the link and the credit in its `list` block, so the app can show them from the data.

## New York

- List: Public Restrooms, NYC Parks, https://data.cityofnewyork.us/resource/i7jb-7jku
- Licence: NYC Open Data Terms of Use, resting on Local Law 11 of 2012, section 23-502(d). https://data.cityofnewyork.us/stories/s/Terms-of-Use/k9k7-3cje/
- Permission: public data sets are available "without any registration requirement, license requirement or restrictions on their use". The city may ask a third party "to explicitly identify the source and version of the public data set, and a description of any modifications made". The Open Data FAQ adds "There are no restrictions on the use of Open Data."
- Credit: "Public Restrooms, NYC Open Data, City of New York." We also say the data set version (rows updated date) and that hours were reduced to our format.
- Read: 2026-12-26
- Decision: taken. The permission is clear.

## Paris

- List: Toilettes publiques (sanisettes), https://opendata.paris.fr/explore/dataset/sanisettesparis/
- Licence: Open Database License (ODbL) 1.0, shown in the dataset record. https://opendatacommons.org/licenses/odbl/1-0/
- Permission: "To share: To copy, distribute and use the database. To create: To produce works from the database. To adapt: To modify, transform and build upon the database." (ODC summary page.)
- Credit: "Source : Ville de Paris, Toilettes publiques (opendata.paris.fr), licence ODbL."
- Conditions that bind us: attribute any public use, and if an adapted version is used publicly, offer that adapted database under the ODbL. `lists/paris.json` is an adapted database, so it has to stay available under the ODbL.
- Read: 2026-12-26
- Decision: taken. The share-alike duty applies to the Paris file and not to the app's code.

## Berlin

- List: Öffentliche Toiletten, Geoportal Berlin, WFS `toiletten:toiletten`. https://gdi.berlin.de/geonetwork/srv/api/records/d2c21f9d-3bdf-44d5-bc6e-5edf4b305fbe
- Licence: Datenlizenz Deutschland Zero 2.0. https://www.govdata.de/dl-de/zero-2-0
- Permission: "Jede Nutzung ist ohne Einschränkungen oder Bedingungen zulässig." The WFS capabilities say "Für die Nutzung der Daten ist die Datenlizenz Deutschland - Zero - Version 2.0 anzuwenden."
- Credit: none required. We give "Öffentliche Toiletten, Land Berlin (Datenlizenz Deutschland Zero 2.0), gdi.berlin.de."
- Changed: the record's revision date, read from its XML (2026-11-23 on 2026-12-26). The record says the list is updated twice a year.
- Read: 2026-12-26
- Decision: taken.

## Vienna

- List: WC-Anlagen Wien, layer `ogdwien:WCANLAGE2OGD`, https://data.wien.gv.at
- Licence: Creative Commons Namensnennung 4.0 (CC BY 4.0), as set by the city's terms. https://data.wien.gv.at/nutzungsbedingungen
- Permission: licensees may "vervielfältigen, verbreiten, öffentlich zugänglich machen, kommerziell nutzen, sowie Abwandlungen und Bearbeitungen des Werkes" anfertigen.
- Credit: "Datenquelle: Stadt Wien – data.wien.gv.at"
- Read: 2026-12-26
- Decision: taken, with a gap. The list has no edit date, so `changed` is null, and the data portal's record is a script-rendered page we cannot read. We cannot show that it changed in the last year; whoever owns the product should confirm that with the city before launch.

## Munich

- List: WC-Finder, https://opendata.muenchen.de/dataset/wc_finder
- Licence: Datenlizenz Deutschland Namensnennung 2.0 (dl-by-de/2.0). https://www.govdata.de/dl-de/by-2-0
- Permission: "Die bereitgestellten Daten und Metadaten dürfen für die kommerzielle und nicht kommerzielle Nutzung insbesondere vervielfältigt, ausgedruckt, präsentiert, verändert, bearbeitet sowie an Dritte übermittelt werden". The licence asks for the provider's name, the words "Datenlizenz Deutschland – Namensnennung – Version 2.0" or "dl-de/by-2-0" with a link to the licence text, and a link to the data set.
- Credit: "Datenquelle: Landeshauptstadt München, WC-Standorte (Datenlizenz Deutschland Namensnennung 2.0)."
- Read: 2026-12-26
- Decision: taken.

## Lyon

- List: Toilettes publiques de la commune de Lyon, https://www.data.gouv.fr/datasets/toilettes-publiques-de-la-commune-de-lyon/
- Licence: Licence Ouverte / Open Licence 2.0. https://www.etalab.gouv.fr/licence-ouverte-open-licence/
- Permission: "Le « Concédant » concède au « Réutilisateur » un droit non exclusif et gratuit de libre « Réutilisation » de l'« Information » ... à des fins commerciales ou non, dans le monde entier et pour une durée illimitée". Condition: "mentionner la paternité de l'« Information » : sa source (au moins le nom du « Concédant ») et la date de dernière mise à jour".
- Credit: "Source : Ville de Lyon, Toilettes publiques de la commune de Lyon, Licence Ouverte 2.0." The date of last update is in the file as `changed`.
- Read: 2026-12-26
- Decision: taken.

## Hong Kong

- List: FEHD facility and service locations, entries of map type "toilet", https://data.gov.hk/en-data/dataset/hk-fehd-fehdlocatn-fehd-facility-and-service-locations
- Licence: DATA.GOV.HK Terms and Conditions of Use, version 1.2 (26 May 2025). https://data.gov.hk/en/terms-and-conditions
- Permission: "You are allowed to browse, download, distribute, reproduce, hyperlink to, and print the Data for both commercial and non-commercial purposes on a free-of-charge basis" on condition that you "identify clearly the source of the Data" and "give proper attribution to the Government, the Relevant Organisations and DATA.GOV.HK".
- Credit: "Source: Food and Environmental Hygiene Department, Hong Kong SAR Government, via DATA.GOV.HK."
- Catch: one condition says the user "shall indemnify the Government and the Relevant Organisations against any allegations or claims of infringement" arising from use of the data. That clause is not a bar to reuse, but someone who owns the product should read it before launch.
- Read: 2026-12-26
- Hours and price: every entry with hours says "24 hours". The department told the Legislative Council the same in December 2023: "All public toilets and aqua privies are open 24 hours daily for public use free of charge" (paper CB(2)1125/2023(03), https://www.legco.gov.hk/yr2023/english/panels/fseh/papers/fseh20231218cb2-1125-3-e.pdf). The list itself has no price, so "free" rests on that paper.
- Old entries: many were last edited years ago. The department runs these toilets and publishes the register itself, so an unchanged entry still counts. The date is shown with the toilet.
- Decision: taken, with the indemnity clause flagged.

## OpenStreetMap

- Data: the street file of every city (`public/streets/<city>.<hash>.bin`) is made from OpenStreetMap: streets, water, parks, names, and the toilets that are only there.
- Licence: Open Database License (ODbL) 1.0. https://www.openstreetmap.org/copyright
- Credit: "© OpenStreetMap contributors", linked to https://www.openstreetmap.org/copyright. The page has to show it; the lists' own credits do not cover it.
- Share-alike: the street files are an adapted database and have to stay available under the ODbL.
- Decision: taken. The page does not show the credit yet.

## Looked at and left out

These did not pass the brief's rule. Cities whose servers did not answer are marked "not checked".

- The Hague: the record (modified 2026-11-23) carries no licence. No clear permission, no city.
- Canberra: licence not confirmed, and 106 of 229 entries say "during sport bookings/reserve hours", which leaves about 54% readable.
- Melbourne, Helsinki, Adelaide, Barcelona: no opening hours in the list.
- London from the Great British map: it was taken first and removed on 2026-12-26. Of 1,919 working entries 638 (33.2%) have readable hours, which is under the 60% the brief asks for, and it is the same reason Edinburgh and York were left out. The list is CC BY 4.0 and would be fine otherwise: https://www.toiletmap.org.uk/dataset.
- Edinburgh and York from the Great British map: hours for about a quarter of entries.
- Zurich (CC0 in the record, changed 2026-12-22), Sydney and the Australian national map, Amsterdam, Seoul, Taipei: not checked, because the servers did not answer or no list was found; see the report.
