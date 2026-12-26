"""Moves the verdicts in lists/checked from the researchers' ids to the ids in lists/<city>.json.

    python3 -I data/night/rekey.py <folder with the researchers' cleaned lists>

An entry is matched by position (within 30 m) and, among several, by the likeness of its name.
Prints every entry it could not match one to one.
"""

import difflib
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = {"newyork": "newyork", "london": "gb-london"}
MAX_METRES = 30


def metres(a, b):
    dy = (a["lat"] - b["lat"]) * 111_000
    dx = (a["lon"] - b["lon"]) * 111_000 * math.cos(math.radians(a["lat"]))
    return math.hypot(dx, dy)


def likeness(a, b):
    return difflib.SequenceMatcher(None, a.lower(), b.lower()).ratio()


def rekey(city, folder):
    old = {e["id"]: e for e in json.loads((folder / f"{SOURCE.get(city, city)}.json").read_text())["official"]}
    toilets = json.loads((ROOT / "lists" / f"{city}.json").read_text())["toilets"]
    path = ROOT / "lists" / "checked" / f"{city}.json"
    checks = json.loads(path.read_text())
    out, seen = [], {}
    for c in checks:
        e = old[c["id"]]
        near = sorted(
            (t for t in toilets if metres(e, t) <= MAX_METRES),
            key=lambda t: (-likeness(e["name"], t["name"]), metres(e, t)),
        )
        if not near:
            print(f"{city}: {c['id']} {e['name']!r} has no entry within {MAX_METRES} m")
            continue
        if len(near) > 1:
            print(f"{city}: {c['id']} {e['name']!r} took {near[0]['name']!r} of {len(near)} near")
        new = near[0]["id"]
        if new in seen:
            print(f"{city}: {c['id']} and {seen[new]} both became {new}")
            continue
        seen[new] = c["id"]
        out.append({**c, "id": new})
    path.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n")
    print(f"{city}: {len(out)} of {len(checks)} kept")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    for city in ("newyork", "london", "paris", "berlin", "vienna", "munich", "lyon"):
        rekey(city, folder)
