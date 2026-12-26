# The night, checked

This page says what was checked about the toilets listed as open late, how, and what came out. All checks were made on 26 December 2026. The verdicts are in `lists/checked/<city>.json`, one record per entry: `id`, `verdict`, `source`, `date`, `words`. The ids are the ones in the researchers' cleaned lists. The engine treats a `contradicted` entry as unsure and the card shows the `words`.

London was taken out of the site after this check, because only a third of its entries have readable hours (see `data/lists/LICENCES.md`). Its figures and paragraphs below are kept as the record of what was checked; its verdict file is no longer in `lists/checked`.

## What was checked

| Group                                                              | Entries                                   | How they were chosen                                                               |
| ------------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| New York, listed open at 23:00 or 04:00 on a Wednesday in December | 51 (26 at 23:00, 38 at 04:00, 13 in both) | all of them                                                                        |
| London, listed open at 23:00                                       | 91                                        | all of them                                                                        |
| Paris, Berlin, Vienna, Munich, Lyon                                | 25 each                                   | random draw, seed 20261226, from active entries; `data/night/sample.py` repeats it |
| New York, listed "8am-4pm, open later seasonally"                  | 25 of 613                                 | same seed                                                                          |

## How

For each entry I looked for a page written by someone other than the list's owner: the operator's own page, the park's or station's page, a council page, a news report, a place directory with hours. I wrote down the address, the date and a few words. Then one of three verdicts:

- confirmed: a second source gives hours that include the moment, or the same hours.
- contradicted: a second source says it is shut at that moment, or the entry is not what the list says it is.
- nothing found: no usable page, or the pages disagree.

OpenStreetMap was not used as a second source for any city. Toilet-map sites that copy the city's open data (publicrestroomslist.com, publicspaces.fyi, toiletnearme.co.uk) were not counted either. Place directories that carry Google's hours were counted for pubs and shops and are named as such in `source`. A first-hand check, such as standing at the door, was not done.

## What came out

| Group                 | Confirmed | Contradicted | Nothing found |
| --------------------- | --------- | ------------ | ------------- |
| New York, 23:00 (26)  | 12        | 8            | 6             |
| New York, 04:00 (38)  | 3         | 31           | 4             |
| London, 23:00 (91)    | 44        | 10           | 37            |
| Paris (25)            | 0         | 0            | 25            |
| Berlin (25)           | 0         | 0            | 25            |
| Vienna (25)           | 0         | 2            | 23            |
| Munich (25)           | 2         | 0            | 23            |
| Lyon (25)             | 1         | 1            | 23            |
| New York 8am-4pm (25) | 0         | 1            | 24            |

### New York

- The 38 at 04:00 are mostly an error in the city's file. 26 are New York Public Library branches whose Tuesday and Thursday hours are printed "10:00 pm - 7:00 pm", where "10:00 am" was meant. A reader that accepts an end earlier than the start as an overnight range turns each into a branch open from 10 pm to 7 pm the next day. I opened the page of all 26 on nypl.org: every one closes between 6 and 8 pm on a Wednesday, and Wakefield is shut for renovation until 4 January. The same typo puts the Library for the Performing Arts in the 23:00 count. The list reader should not accept such a range, and until then these entries are contradicted.
- Without the libraries, 12 toilets are listed open at 04:00. Three are confirmed (two Mobil stations on the Major Deegan, one Gulf on the Grand Central Parkway, all open 24 hours; a review of the Major Deegan one says the restroom is often out of order or limited to customers). Five are contradicted: the three Brooklyn Army Terminal buildings and MADE Building A say "sunrise to sunset" on their own sites, and the Dunkin at the Hutchinson River Parkway stop shuts at 11 pm. Four have nothing.
- At 23:00 the city's list has 26. 12 are confirmed: Hudson River Park's Gansevoort, Pier 40 and Pier 57, McCarren and Bensonhurst tennis centres, Alley Pond golf, Port Authority Bus Terminal (two entries), the George Washington Bridge bus station and the three gas stations above. Two Hudson River Park toilets are listed to midnight but the park's own page gives 8 pm (Pier 45) and 10 pm on Wednesday (Chelsea Waterside).
- The tennis and golf venues are customer venues, so a stranger may be asked to pay or turned away.
- Of 25 toilets listed 8 am to 4 pm, none could be confirmed. No page that is not the city's own says they are open in winter and shut after four. The Parks page repeats the line the list is built from. The one exception is Bryant Park, which the park's own page says is open to 10 pm or midnight, so the 4 pm closing is wrong there. Two entries are marked "Seasonal" in the city's own data, which is the same source and is not counted. The 2019 Comptroller report says 11 percent of Parks restrooms are not open all year.

### London

- 44 of the 91 are confirmed, 10 contradicted, 37 without a second source.
- 34 of the 91 are pubs, restaurants, shops and a cinema. Their toilets are for customers. The brief says such entries must be unsure, and the list does not mark them. 22 of the 34 have hours confirmed by the venue or a place directory, and 4 do not (Tesco Hackney shuts at 11 pm, the Half Moon, Star of the East and Aladin close before or at 11 pm in the December timetable).
- At least 8 of the 91 are urinal only (by name: Urinal, Urilift, Pop Up Urilift, Lupus Street, Soho Square, Adelaide Street). The brief says these are never counted.
- A temporary toilet in Broadwick Street is listed daily to midnight. Westminster says it stands from Thursday evening to Sunday morning. Leicester Square is listed to midnight but Westminster gives 8 am to 10 pm and says it is closed for works. The Charing Cross library and The London Centre have hours the same kind of typo gives them; the library closes at 7 pm.
- Two Canary Wharf mall toilets are listed 24 hours by a toilet map. The shopping centre gives 9 am to 8 pm.
- Council and station pages confirm the 24-hour automatic toilets in Islington (7), Westminster (Broadwick Street, Balderton Street and the urinals), Kensington and Chelsea (Courtfield Road, RADAR key) and Greenwich (Cutty Sark Gardens). Network Rail confirms Euston, Waterloo main concourse, Clapham Junction and St Pancras. Several station toilets are open only with a RADAR key or by asking staff.
- Network Rail says the Waterloo station closes overnight, so the list's 01:05 for the main concourse matches its 2022 guide but the current page shows a ticket office to 23:15 and nothing about toilets.

### Paris, Berlin, Vienna, Munich, Lyon

Nearly nothing could be checked per toilet, because these cities publish one file and nobody else writes about a single sanisette. What the pages do say:

- Paris: the tourist office says about 150 of the roughly 400 sanisettes are open around the clock. The list has 156 of 582 active entries at 24/24. This fits, but no entry was checked alone. Two sampled entries have a placeholder range ("00h00 - 01h00", "06h00 - 06h02").
- Berlin: no independent page found. The city's own file says that some 24-hour toilets close in frost below about minus 4 to 5 degrees.
- Vienna: the Donauinsel toilet listed 24 hours is marked "Wintersperre" in the city's own record, in a column the list reader dropped. The Stephansplatz toilet is listed 24 hours with an attendant; Wiener Linien says the attended hours end at 23:00 (or 20:00 in the data), and only an accessible cabin with a Euro key is open at night.
- Munich: a council report of October 2025 confirms the staffed Marienplatz Prunkhof hours, and says city toilets in the central U-Bahn stations are open 6 to 24 hours daily. The operator refused 24-hour opening. The 11 sampled U-Bahn toilets are not named in it.
- Lyon: the tourist office gives Place Guichard 6 am to 10 pm where the list says 6 am to 2 am. It confirms Place Carnot, 6 am to 2 am.

## Left out of the list

Reported only, not added.

- New York: Moynihan Train Hall is open 5 am to 1 am with public restrooms on two floors (its own FAQ). The list has a "Moynihan Connector" with no hours. Grand Central Terminal is open 5:15 am to 2 am with public restrooms on the lower level (MTA, terminal site); the list has only a Metro-North entry at 7 am to 7 pm. The Staten Island Ferry runs all night (its FAQ); neither terminal has restroom hours I could find, and neither is on the list as a toilet.
- London: King's Cross, Liverpool Street, London Bridge, Victoria Coach Station, Blackfriars, Cannon Street, Fenchurch Street and Stratford are on the list with no hours, so they are unsure, not left out. Network Rail says King's Cross toilets are open during station hours, to 01:40 on weekdays. A 2023 TfL file gives Liverpool Street 24 hours. Victoria Coach Station is open to 23:30.

## What could not be checked

- Nobody went to a door. A verdict says what a page says on 26 December.
- 24 December to 1 January have special hours at many venues. Pages shown for the Christmas week were used only when they showed an ordinary Wednesday.
- Mostly nothing found for the sampled entries in five cities: 119 of 125.
- The customer-only status of most London entries is judged from the venue type; the list has no field for it.
- The Port Authority and George Washington Bridge hours come from a 2021 Port Authority document and a second-hand page.
- The Westminster toilet lists were taken from the council page of 18 November 2026.

## Sentences that are safe to print

- New York: "On a December Wednesday, New York's own list has 26 public toilets with hours that include 11 pm." True as a count of the list. After checking, the safe form is "18 are listed as open at 11 pm and not contradicted by anything we found, and 12 of those have a second source." Do not print the 04:00 figure of 38. Print 7 at most, and say that three have a second source.
- New York: "Most Parks restrooms are listed 8 am to 4 pm" is the city's line. "They are shut after four in winter" is not safe.
- London: do not print 91. The 91 includes about 34 customer venues and at least 8 urinals. The safe sentence names the council and station toilets: "Islington lists seven automatic toilets open 24 hours."
- Paris: "The list has 156 sanisettes open around the clock", with the date. Not "are open".
- Berlin, Vienna, Munich, Lyon: only "the city's list says". Any sentence that a toilet is open at night in these cities rests on the list alone.
- Never write "is open" for any entry. Write "is listed as open".
