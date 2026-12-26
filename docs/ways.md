# Every way in, and what was there on return

One line for each way. "Return" means leaving and coming back the same way: reload, the link again, the back button. All of it is run by `tests/browser/walk.py` (Chromium, 390x844, fixed day 30 December) unless another test is named. Offline, a second visit and a new version of the app are in `tests/browser/ways.py` and `tests/browser/update.py`, in three browsers.

## In

| Way in                                                        | What happens                                                                                           | On return                                                                                                                                                     |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Front page, New York or Chicago                               | Opens New York, the clock at the present minute there                                                  | Same city, the clock at the present minute again                                                                                                              |
| Front page, Paris                                             | Opens Paris                                                                                            | Same                                                                                                                                                          |
| Front page, Los Angeles                                       | Opens San Francisco, the nearest city by clock; the clock follows San Francisco                        | Same                                                                                                                                                          |
| `/paris`                                                      | Paris, the figures for now                                                                             | Same                                                                                                                                                          |
| Full link `/new-york#m=5&d=...&t=21:30&stepfree=1`            | 5 minutes, 9:30 pm, step-free on                                                                       | The address rewrites itself in the same form; a reload gives the same picture                                                                                 |
| Link with junk (`/atlantis#m=99&d=1999-01-01&t=99:99&at=x,y`) | Falls back to the nearest city and the default minutes; no error, junk never shown                     | The address is the clean one                                                                                                                                  |
| Link to a corner (`...&at=x,y`)                               | The corner's sheet opens with the way drawn                                                            | Opening the link again gives the same corner                                                                                                                  |
| Position, allowed, inside the city                            | A corner from the position, its sheet and the way to the nearest toilet                                | The position is never written to the address, so a reload has no corner. This is the choice that keeps a shared link from carrying where someone stood        |
| Position, allowed, outside the city                           | One sentence in the search sheet: your position is outside the city. Nothing else happens              | Nothing was kept                                                                                                                                              |
| Position, refused                                             | One sentence: the browser did not give us your position, and what to do                                | Pressing the button again asks again                                                                                                                          |
| Position, slow                                                | "Looking for your position." until the browser's own time-out, then one sentence that it took too long | Pressing the button asks again                                                                                                                                |
| Link to a toilet (`...&toilet=<id>`)                          | Its card opens when the city has loaded; with `at=` as well, the corner is there under it              | Opening the link again, a reload and a second tab give the same card; an id the city does not have is dropped without a word and the address is the clean one |
| Search ("grand central")                                      | The corner at the station, in the address as `at=`                                                     | A reload opens the same corner                                                                                                                                |

## In the middle of a corner

| Change             | What happens                                                                                                                                   | On return                                                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Minutes (sentence) | The corner stays, its sentence is worked out again for the new minutes                                                                         | The address has the new minutes and the corner                                                                                         |
| Hour, on a phone   | The sheet covers the clock. The Clock button lowers the sheet to its bar; the clock can be moved and the corner stays. Details raises it again | The address has the new hour and the corner                                                                                            |
| Day, filters       | The sheet covers their buttons even when lowered. Closing the sheet is the way to them, and closing forgets the corner                         | The change is in the address and survives a reload; the corner does not. A laptop has them next to the sheet, so nothing is lost there |
| City               | The new city opens without the corner (a corner belongs to one city)                                                                           | Back opens the old city with its corner                                                                                                |
| Language           | Not offered: only English words exist, so the menu shows no language control                                                                   | Nothing to return to                                                                                                                   |

## The back button

| Step                         | Back gives                                                                                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Corner, then a toilet        | The corner, then the map. The third back leaves the page                                                                                        |
| Corner, then minutes changed | The corner is undone and the new minutes stay                                                                                                   |
| Forward after that           | Nothing: a sheet that was closed stays closed. Tapping the map chooses the corner again                                                         |
| City changed                 | The old city, with the corner it had                                                                                                            |
| Forward after that           | The new city. A sheet that an address opened (a link, back, forward, a reload) adds no entry of its own, so the entries ahead are never cut off |
| Toilet card, then Back       | The corner or the map under it, and the toilet is out of the address                                                                            |
| Sheet (search, menu, city)   | Closes it and nothing else                                                                                                                      |

## Two tabs

Each tab keeps its own state in its own address. Changing the minutes and the corner in one tab does not reach the other; nothing is stored on the device for the visitor, so a third tab opened from either address shows what that address says.

## Offline, and a new version while the page is open

See the last part of this file, filled in from the runs of `ways.py` and `update.py`.

## Offline, a second visit, a new version while the page is open

Run by `tests/browser/ways.py` and `tests/browser/update.py` in Chromium, WebKit and Firefox with the browser's own cache switched off, so that what comes back comes from the service worker.

| Way                                  | What happens                                                                                                           | On return                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Second visit to a city               | The street file comes from the saved copy; only the list is asked for again                                            | Same picture, no street file requested                                             |
| Offline, a city opened before        | Opens from the saved files; the page says how old its list is ("You are offline. The list on this device is from ...") | Online again, the next load takes the fresh list                                   |
| Offline, a city never opened         | One sentence: not saved on this device, and Try again                                                                  | Try again works once the network is back                                           |
| A new version while the page is open | The open page keeps working, including a part of the app it had not fetched yet                                        | A reload gives the new version; once every page is closed the old cache is deleted |

## Known gaps

- On a phone the day and filter buttons sit under the corner's sheet even when it is lowered; closing the sheet forgets the corner.
- No language control: only English words exist.
