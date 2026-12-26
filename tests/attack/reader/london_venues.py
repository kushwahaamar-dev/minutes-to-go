"""London entries the engine calls open on Wednesday 2026-12-23 at 14:00, split by what the
source says about them. Needs the London export from fetch.sh and the file dump.ts wrote.
  python3 tests/attack/reader/london_venues.py /tmp/mtg-src/london.json /tmp/theirs.json"""
import json, os, re, sys

lists = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "lists")
src = {r["id"]: r for r in json.load(open(sys.argv[1]))}
rows = json.load(open(sys.argv[2]))["london"]["2026-12-23"]["rows"]
london = json.load(open(os.path.join(lists, "london.json")))["toilets"]
shops = re.compile(
    r"caf[eé]|coffee|\bpub\b|\barms\b|\binn\b|restaurant|grill|mcdonald|macdonald|burger|starbucks|costa|nero|pret\b|lidl|tesco|"
    r"sainsbury|asda|aldi|waitrose|m&s|marks (and|&) spenc|dunelm|\bbp\b|hotel|department store|john lewis|cinema|\bshop\b|store\b",
    re.I,
)
open14 = [(t, src[t["id"][3:]]) for i, t in enumerate(london) if rows[i][56] == "o"]
print("open at 14:00:", len(open14))
print("named like a shop, pub, cafe or restaurant:", sum(1 for t, s in open14 if shops.search(t["name"] or "")))
print("radar key only in the source:", sum(1 for t, s in open14 if s["radar"] is True))
print("a note says customers, a Community Toilet venue, a code or out of use:",
      [t["id"][:11] for t, s in open14 if re.search(r"customer toilets|community toilet|code is|out of order|no longer accessible", (t["name"] or "") + " " + (s["notes"] or ""), re.I)])
