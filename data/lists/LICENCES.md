# Licences of the lists

One entry per list. "Read" is the day the licence text or terms page was opened. A list is used only where the text gives clear permission to reuse; the quote is the sentence that does.

Every `lists/<city>.json` carries the licence, the link and the credit in its `list` block, so the app can show them from the data.

## The 60 percent rule

A list is taken only when at least 60 percent of the entries that could light a street have hours the reader can read. Those entries are the working ones that are open to anyone and are not a urinal only: partner cafés, customers-only toilets and urinals are left out of both numbers. `tests/lists/cities.test.ts` counts it for every city and prints the figure in the test name. A list that says its own hours "may vary", "may change" or are "subject to" something we cannot see is not read, in every city. Where a list gives hours for some months and says nothing about the rest of the year, the rest is hours not known, never shut.

## New York

- List: Public Restrooms, NYC Parks, https://data.cityofnewyork.us/resource/i7jb-7jku
- Licence: NYC Administrative Code section 23-502(d), the Open Data Law. The portal terms page (https://data.cityofnewyork.us/stories/s/Terms-of-Use/k9k7-3cje/) now points at the NYC.gov Terms of Use and no longer quotes the permission sentence. The dataset page says the licence is unspecified.
- Permission: "Such public data sets shall be made available without any restrictions on their use provided that the department may require a third party providing to the public any public data set, or application utilizing such data set, to explicitly identify the source and version of the public data set, and a description of any modifications made to such public data set." Read on 28 December 2026 at https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-204577. The older wording that also named a registration requirement and a licence requirement is no longer the current text.
- Credit: "Public Restrooms, NYC Open Data, City of New York." We also say the data set version (rows updated date) and that hours were reduced to our format.
- Read: 2026-12-28
- Decision: taken. The permission is clear in the statute. The portal page change is recorded; it does not take the statute's permission away.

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
- Read: 2026-12-28. The licence text at govdata.de still carries the permission sentence. The city's dataset page and its CKAN API answered 503 on this reading, so the record itself was not reopened.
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

## Cologne

- List: Öffentliche Toiletten Köln, AWB Abfallwirtschaftsbetriebe Köln, XML at https://www.awbkoeln.de/geodaten/toiletten/ , described on https://offenedaten-koeln.de/dataset/oeffentliche-toiletten-koeln
- Licence: Datenlizenz Deutschland Zero 2.0, named on the distribution record. https://www.govdata.de/dl-de/zero-2-0
- Permission: the licence text says "Jede Nutzung ist ohne Einschränkungen oder Bedingungen zulässig." The distribution record gives the licence as "Datenlizenz Deutschland – Zero – Version 2.0" and the rights as https://www.govdata.de/dl-de/zero-2-0. (The first sentence is the one quoted in the Berlin section; the Cologne record itself carries only the licence name and link.)
- Credit: none required. We give "Öffentliche Toiletten Köln, AWB Köln (Datenlizenz Deutschland Zero 2.0)."
- Changed: the record says "Aktualisierung: 27.11.2025" and an update interval of "kontinuierlich". The XML itself carries no date. That date is 13 months old, so by dates alone the list would fail the year rule. It is taken as a live register, which the rule allows, because the operator serves the file live (cache-control no-store) and calls the update interval continuous.
- Read: 2026-12-26
- Decision: taken as a live register. The owner's newest change is 27 November 2025. The list is served live, so we read that as nothing having changed since, and the age rule counts from the day we took it (see /how). If the lead reads the 13-month-old date as the last change, Cologne goes out.

## Strasbourg

- List: Lieux - Toilettes publiques, https://data.strasbourg.eu/explore/dataset/lieux_toilettes_publiques/ (the city's place records of its public toilets, republished every day; publisher "Ville et eurométropole de Strasbourg")
- Licence: Licence Ouverte (Etalab), version 1.0, as the dataset record says. https://www.etalab.gouv.fr/wp-content/uploads/2014/05/Licence_Ouverte.pdf
- Permission: "Vous êtes libre de réutiliser « l'Information »", which the licence spells out as: "Adapter, modifier, extraire et transformer à partir de « l'Information »" and "Exploiter « l'Information » à titre commercial". Condition: "Mentionner la paternité de « l'Information » : sa source (a minima le nom du « Producteur ») et la date de sa dernière mise à jour."
- Credit: "Source : Ville et Eurométropole de Strasbourg, Lieux - Toilettes publiques, Licence Ouverte (Etalab)." The date of the last update is in the file as `changed`.
- Read: 2026-12-26
- Decision: taken. The permission is clear. The licence says the credit must not suggest the city endorses the reuse.

## Bologna

- List: Bagni pubblici, Comune di Bologna, https://opendata.comune.bologna.it/explore/dataset/bagni-pubblici/ (Opendatasoft, dataset id `bagni-pubblici`, 34 records)
- Licence: Creative Commons Attribution 4.0 (CC BY 4.0), shown in the dataset's metadata (`license`: "CC BY 4.0", `publisher`: "Comune di Bologna"). https://creativecommons.org/licenses/by/4.0/
- Permission: "Share — copy and redistribute the material in any medium or format for any purpose, even commercially." (deed, read at creativecommons.org)
- Credit: "Fonte: Comune di Bologna, Bagni pubblici (opendata.comune.bologna.it), CC BY 4.0." The licence also asks for a link to the licence and a note that we changed the data (hours reduced to our format).
- Changed: the dataset's `modified` date (2026-12-09 on 2026-12-26). Entries carry no date of their own, so `touched` is null.
- Read: 2026-12-26
- Decision: taken. Kept by the city itself. Caveat: 13 of the 34 entries are urinals (never counted), and 9 of the 21 other entries have hours the reader cannot take apart, so 12 of 21 real toilets are readable (57 percent). The list passes the 60 percent rule only when the urinals are counted as working entries with readable hours (25 of 34, 74 percent). Whoever owns the product decides whether that counts.

## San Francisco

- List: San Francisco Public Bathrooms and Water Fountains, DataSF, https://data.sf.gov/d/wfq4-upmv (Socrata resource `wfq4-upmv`)
- Licence: Open Data Commons Public Domain Dedication and License (PDDL) 1.0, as set in the dataset record (`license.name`, `termsLink` http://opendatacommons.org/licenses/pddl/1.0/). https://opendatacommons.org/licenses/pddl/1.0/
- Permission: "The Open Data Commons - Public Domain Dedication and Licence is a document intended to allow you to freely share, modify, and use this work for any purpose and without any restrictions." (preamble of the licence text.)
- Credit: none required. We give "San Francisco Public Bathrooms and Water Fountains, City and County of San Francisco (DataSF), PDDL 1.0."
- Conditions that bind us: none. The record says only that the list "will be updated as needed".
- Changed: the record's rowsUpdatedAt, 2026-12-01 on 2026-12-26. The owner's publishing frequency is "Monthly" (custom field). Individual rows carry `data_as_of`, used as `touched`.
- Read: 2026-12-26
- Decision: taken. Kept by the city (Recreation and Parks, Public Works, Port, Public Utilities Commission feed one list); no volunteers.

## Wellington

- List: WCC Public Toilets, Wellington City Council, layer https://gis.wcc.govt.nz/arcgis/rest/services/Parks/Parks/MapServer/5 (open data portal item 5a9b41c54c914441af9b8c428b157e62, https://data-wcc.opendata.arcgis.com/).
- Licence: Creative Commons Attribution 4.0 International, set by the council on the item. https://creativecommons.org/licenses/by/4.0/
- Permission: the item's licence text says "This copyright work is licensed under the Creative Commons Attribution 4.0 International (CC BY 4.0) License. In essence, you are free to copy, distribute and adapt the work, as long as you attribute the source of the data to Wellington City Council." The deed adds "for any purpose, even commercially".
- Credit: "Source: Wellington City Council, WCC Public Toilets (CC BY 4.0)."
- Changed: the item's last-modified date (2026-09-25). The item says the data is "Updated Weekly" and "compiled and maintained from Council asset records, GIS datasets, field verification, and information supplied by operational teams", so it is a live register and the item date only says when the saved layer was last edited.
- Read: 2026-12-26. The council's own public toilets page (wellington.govt.nz) answered 403 to automated requests and was not read.
- Decision: taken.

## Brisbane

- List: Public Toilets in Brisbane, Brisbane City Council open data portal, dataset `public-toilets-in-brisbane`, https://data.brisbane.qld.gov.au/explore/dataset/public-toilets-in-brisbane/. The council republishes the Australian Government's National Public Toilet Map for its own council area ("filtered to State = QLD and geographically to only include toilets in the Brisbane City Council Local Government Area").
- Licence: the council marks its copy Creative Commons Attribution 4.0 (`license` "CC BY 4.0", `license_url` https://creativecommons.org/licenses/by/4.0/) and says the source is under "a Creative Commons Attribution 3.0 Australia Licence". The national record on data.gov.au carries the same CC BY 3.0 AU tag next to a longer set of terms (permitted purpose: "use, adapt, reproduce, publish and communicate to the public the Database in any format"; no sublicensing; "most of the data ... is provided by organisations and other entities on a voluntary and ad hoc basis"). data.gov.au has been closed to automated requests since before this work ("The Data.gov.au website is unavailable as part of precautionary measures", HTTP 503), so those terms were read on the researchdata.edu.au copy of the record only, on 2026-12-26.
- Permission: the CC BY 4.0 deed says "Share: copy and redistribute the material in any medium or format for any purpose, even commercially. Adapt: remix, transform, and build upon the material for any purpose, even commercially." (read 2026-12-26).
- Credit: the portal's attribution line: "Data source: Department of Health and Aged Care, Australia, National Public Toilet Map, ... under a Creative Commons Attribution 3.0 Australia Licence, https://data.gov.au/data/dataset/national-public-toilet-map. © Brisbane City Council 2026 (The sourced data has been filtered to State = "QLD" and geographically to only include toilets in the Brisbane City Council Local Government Area)". We give that, and say hours were read into our format.
- Conditions that bind us: attribute. The national terms ask that a derivative product tells users the Commonwealth "do not guarantee ... the accuracy, currency or completeness" (clause 7.1): the page says that in plain words already.
- Read: 2026-12-26.
- Decision: taken. Weak points: the council's CC BY 4.0 sits on top of a national record whose longer terms we could not read at data.gov.au. The Brisbane list is the council's file, filtered by the council, refreshed daily on its portal ("modified" 2026-12-25), the national map's own release being monthly (November 2026 CSV).

## Rostock

- List: Toiletten (Standorte der Toiletten in der Hanse- und Universitätsstadt Rostock), OpenData.HRO, https://www.opendata-hro.de/dataset/aca0b5e5-d897-4ce3-8117-059cbd73d7e0 ; file https://geo.sv.rostock.de/download/opendata/toiletten/toiletten.json
- Licence: Creative Commons Zero 1.0 (CC0 1.0), named in the dataset record (`license_id: cc-zero`) and in the WFS capabilities. https://creativecommons.org/publicdomain/zero/1.0/deed.de
- Permission: the WFS capabilities (geo.sv.rostock.de/geodienste/toiletten/wfs, AccessConstraints) say "Das von der Hanse- und Universitätsstadt Rostock hier angebotene Werk unterliegt der gemeinfreien Lizenz Creative Commons 1.0 Universell Public Domain Dedication (CC0 1.0 ...). Damit ist alles gestattet, ohne um weitere Erlaubnis bitten zu müssen."
- Credit: none required. We give "Hanse- und Universitätsstadt Rostock, Toiletten, OpenData.HRO (CC0 1.0)."
- Changed: the record gives `date_updated` 2026-07-21 (first published 2013-02-15). No date per entry.
- Read: 2026-12-26
- Decision: taken. Kept by the city, clear licence, hours on 77 percent of entries. The list is 158 days old at the time of reading, so the page shows its age warning, which starts after 45 days.

## Freiburg

- List: Öffentliche Toiletten in Freiburg i. Br., Stadt Freiburg, Immobilienmanagement (IMF), via Open Data Baden-Württemberg / GovData. https://www.govdata.de/web/guest/suchen/-/details/offentliche-toiletten-in-freiburg-i-bra2f69 ; WFS https://geoportal.freiburg.de/wfs/gmf_toiletten/gmf_toiletten
- Licence: Datenlizenz Deutschland Namensnennung 2.0 (dl-de/by-2-0), on the record and every resource. https://www.govdata.de/dl-de/by-2-0
- Permission: the WFS capabilities (Fees) say "Dieser Datensatz/Dienst kann gemäß der 'Datenlizenz Deutschland - Namensnennung - Version 2.0' (https://www.govdata.de/dl-de/by-2-0) genutzt werden. 'Datengrundlage: Stadt Freiburg, www.freiburg.de'". The licence text says "Jede Nutzung ist unter den Bedingungen dieser „Datenlizenz Deutschland – Namensnennung – Version 2.0" zulässig." It asks for the provider's name, the licence name or "dl-de/by-2-0" with a link to the text, a link to the data set, and a note where data was changed.
- Credit: "Datengrundlage: Stadt Freiburg, www.freiburg.de (Datenlizenz Deutschland – Namensnennung – Version 2.0, dl-de/by-2-0). Daten geändert: Öffnungszeiten in ein anderes Format übertragen."
- Changed: the record gives `modified` 2026-07-02 (frequency "irregular"). No date per entry.
- Read: 2026-12-26
- Decision: taken, with a size warning. The list is the city's own and every entry has readable hours, but it has 15 entries (the city's page says 16 public toilets). The "Nette Toilette" partners are a separate layer (`Nette Toilette` in the same WFS) and are not on this list.

## OpenStreetMap

- Data: the street file of every city (`public/streets/<city>.<hash>.bin`) is made from OpenStreetMap: streets, water, parks, names, and the toilets that are only there.
- Licence: Open Database License (ODbL) 1.0. https://www.openstreetmap.org/copyright
- Credit: "© OpenStreetMap contributors", linked to https://www.openstreetmap.org/copyright. The page has to show it; the lists' own credits do not cover it.
- Share-alike: the street files are an adapted database and have to stay available under the ODbL.
- Decision: taken. The map's credit line and /how show the credit.

## Looked at and left out

These did not pass the brief's rule. Cities whose servers did not answer are marked "not checked".

- The Hague: the record (modified 2026-11-23) carries no licence. No clear permission, no city.
- Canberra: licence not confirmed, and 106 of 229 entries say "during sport bookings/reserve hours", which leaves about 54% readable.
- Melbourne, Helsinki, Adelaide, Barcelona: no opening hours in the list.
- London from the Great British map: it was taken first and removed on 2026-12-26. Of 1,919 working entries 638 (33.2%) have readable hours, which is under the 60% the brief asks for, and it is the same reason Edinburgh and York were left out. The list is CC BY 4.0 and would be fine otherwise: https://www.toiletmap.org.uk/dataset.
- Edinburgh and York from the Great British map: hours for about a quarter of entries.
- Zurich: the record on data.stadt-zuerich.ch answers (CC0, changed 2026-12-22), but www.stadt-zuerich.ch and www.ogd.stadt-zuerich.ch, where the files are, did not answer within 40 seconds on any try on 2026-12-26. Not downloaded, so not taken. Not tried again.
- Amsterdam: city terms that allow reuse and a live register, but only 21 of the 43 entries that could light a street have readable hours (49 percent). The other 67 of 110 entries are urinals only. The remaining 22 have hours that depend on weather, a paddling pool or a park's own hours. Taken first, then removed under the rule.
- Edmonton: removed for two reasons. 20 of the 99 entries read as hours say "Hours may vary" (or "may vary on holidays"), and an entry whose list says its hours may vary is not read; that leaves 79 of 135 entries that could light a street (58.5 percent, and 56.4 percent of all 140 working entries). And the city's own map view still says "Accurate as of March 22, 2018", so nothing shows the hours are kept up.
- Toronto, Park Washroom Facilities (Open Government Licence Toronto, refreshed daily, 356 entries, looked at 2026-12-26): its Status field is live (217 open, 4 under repair, 135 closed, 121 of them "Closed for the Season"), which handles the winter closing. But the hours are the problem: 173 entries say "9 a.m. to 10 p.m." and 113 of those are closed today, about 158 only say "View centre hours", "View outdoor rink hours" or similar, and 15 say "None". Of the 221 working entries only 66 (29.9 percent) have hours, so it fails the rule in winter. Worth a second look in May, when the closed-for-the-season entries open again.
- Ottawa, Public Washrooms (maps.ottawa.ca, layer PublicWashrooms/0, looked at 2026-12-26): left out because it fails the 60 percent rule, not because of the licence. 1,502 rows for city buildings, 186 flagged "Available Public Toilet" = yes, so 186 could light a street (no working or urinal field exists). Read as the list says it, 76 of 186 (40.9 percent) have usable hours: 67 with plain weekday hours and 9 seasonal with named months. The rest, 110, fall into three groups. 63 are marked "Open Seasonally" with no start or end month (62 of them park buildings with 05:00 to 23:00 and no season, which would put them open in December on no evidence), 20 have "xxxx" or nothing in the hours fields, and 27 have free-text special hours ("Closed early June to early September", "open when booked only", "hrs vary", "Times may vary") that change the weekly hours in ways the reader does not know. Even if every one of those 27 were read, the share is 103 of 186 (55.4 percent). Dates: 121 of the 186 rows carry a modified date, 31 from 2014, 85 from 2015, 5 from 2016 and 1 from 2026-10-08 (the newest); 64 have none. So it also barely meets the "changed in the last year" test, on one row. A second look is worth it only if the city fills in the season months for the park buildings.
  - Licence, in these terms and no stronger: the city's own record (ArcGIS item 5c08be0012c3421a95be136ddfe87664, owner open.ouvert@ottawa.ca, licenseInfo) names "Open Data Licence Version 2.0" and links to ottawa.ca, which refuses automated requests, so nobody here has read the city's page itself. What was read: the OpenStreetMap Foundation's Licensing Working Group compared it with the Open Government Licence Canada 2.0 on 2 March 2017 and found it to be a localised version: "The changes relative to the OGL Canada due to localisation are the licensor (the City of Ottawa) and reference to the definition of 'personal information'" (https://lists.openstreetmap.org/pipermail/talk-ca/2017-March/007727.html, also https://wiki.openstreetmap.org/wiki/Ottawa/Import/Plan, section Licence). The parent text, read 2026-12-26 at https://open.canada.ca/en/open-government-licence-canada, says: "The Information Provider grants you a worldwide, royalty-free, perpetual, non-exclusive licence to use the Information, including for commercial purposes" and lists as permitted: "Copy, modify, publish, translate, adapt, distribute or otherwise use the Information in any medium, mode or format for any lawful purpose." Credit line if it is ever taken: "Contains information licensed under the Open Government Licence – City of Ottawa." plus the name of the list and the link to the record.
  - Not done because the list is out: the check of 15 entries against a second source, the street file, holidays and a test set.
  - Open question: a person should open the city's licence page once in a browser, before any future use.
- Hamburg, Öffentliche Toiletten: transparenz.hamburg.de, suche.transparenz.hamburg.de and api.hamburg.de did not answer within 25 seconds, so I could not open the record and cannot say whether it has a field for hours, how many are filled or when it last changed. A web search found only hamburg.de's own app of public toilets, which shows hours per toilet but is not a data record. Not taken.
- Vancouver: the list has hours for 13 of 162 entries (8%). No "dawn to dusk" wording appears in it.
- Seoul and Busan: the national standard file can be had without an account, and about 80 to 88% of the entries have readable hours, but the newest row in the whole country is dated 2020-06-04. Not a live register.
- Sydney and the National Public Toilet Map: data.gov.au answered 503 and its catalogue 403, and the only reachable copy (NSW Spatial Services) says "Licence Not Specified". Brisbane Council's republication of the same list, under CC BY 4.0, is taken instead.
- Taipei, Singapore, Tokyo wards, Yokohama, Osaka: lists without opening hours, or hours columns that are empty.
- Copenhagen (hours are only "Døgnåbent" and "Natlukket"), Stockholm, Oslo, Malmö, Aarhus, Rotterdam (no hours), Antwerp (51% readable, terms page blocks automated requests), Dublin (list dates from 2021), Cardiff (most entries are partner cafés).
- Seattle (no licence stated, hours "7AM - 7/9PM"), Boston (no licence found), Atlanta, Denver (no hours column), Los Angeles, Philadelphia, Portland, Honolulu, Washington, Chicago and others: no list with hours, or none kept up.
- Nantes (55% readable, attributes not maintained since September 2025), Nice (no reuse licence), Rennes (2023), Toulouse, Marseille, Grenoble, Madrid, Milan, Turin, Prague (no hours column), Warsaw (newest entry April 2025, licence not readable).
- Montpellier: the list is ODbL with 68% readable hours, but the portal's own dates are 2018 and no entry carries a date, so nothing shows it is kept up. Not taken.
- Münster: 6 of its 28 entries can light a street (22 are partner toilets) and the list has no entry at night worth drawing. Written and tested, then set aside: the files are in the scratch folder.
- Lisbon (CC0, no hours column), Zagreb (no hours), Tel Aviv (hours present but the list is dated April 2025, "all rights reserved", and times are written in both directions), Luzern (2022).
- Basel, Geneva (hours only as "Annuelle"), Hamburg, Frankfurt, Stuttgart, Düsseldorf, Leipzig (21 entries), Linz (2023), Dresden, Dortmund, Essen, Bonn: no usable list with hours, or not kept up.
- Dozens of other cities in Latin America, Africa, the Gulf and South-East Asia: nothing found on the cities' own portals in a bounded search. A negative here means not found, not that it does not exist.
