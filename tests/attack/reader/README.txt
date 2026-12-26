My own reader of the raw hours strings and a comparison with the engine. Written from the brief, before reading the engine's reader.

Run from the repository root:

  sh tests/attack/reader/fetch.sh /tmp/mtg-src                  fetch the eight sources again
  node tests/attack/reader/dump.ts 2026-12-23,2026-12-20,2026-12-25,2026-12-26,2026-12-31,2027-01-01 asis /tmp/theirs.json
  python3 tests/attack/reader/compare.py /tmp/theirs.json asis 2026-12-23,2026-12-20
  SRC=/tmp/mtg-src python3 tests/attack/reader/fullcmp.py       list against source, every row

compare.py prints, per city and date: the engine's holiday, mine, quarter hours the engine
calls open, quarter hours I call open, quarter hours the engine calls open and I do not,
and the reverse. It writes issues.json in the folder you run it from; the last number
printed is how many quarter hours the engine calls open and I do not.

My reader says "cannot read" for anything it is unsure of, so a difference is either a
mistake of the engine or a string my reader gives up on. The strings it gives up on are
listed by hand in OVERRIDES in myreader.py and VIENNA in mystate.py.

  python3 tests/attack/reader/london_venues.py /tmp/mtg-src/london.json /tmp/theirs.json   London open at 14:00 by what the source says
