"""Draws the entries checked in docs/night.md from the researchers' cleaned lists.

    python3 -I data/night/sample.py <folder with newyork.json, gb-london.json, paris.json ...>

Prints one JSON object: city -> list of ids. The seed is fixed so the draw can be repeated.
"""

import json
import random
import sys
from pathlib import Path

SEED = 20261226
WEDNESDAY = 2


def december_season(hours):
    seasons = hours["seasons"]
    for s in seasons:
        m = s["months"]
        if m and (m[0] <= 12 <= m[1] if m[0] <= m[1] else 12 >= m[0] or 12 <= m[1]):
            return s
    return next((s for s in seasons if not s["months"]), None)


def open_at(hours, minute):
    """True if a December Wednesday is listed open at this minute. None if the hours are not read."""
    if hours["status"] not in ("ok", "partial"):
        return None
    season = december_season(hours)
    if season is None:
        return None
    today = any(a <= minute < b for a, b in season["week"][WEDNESDAY])
    from_tuesday = any(b > 1440 and minute + 1440 < b for a, b in season["week"][WEDNESDAY - 1])
    return today or from_tuesday


def active(folder, name):
    entries = json.loads((folder / f"{name}.json").read_text())["official"]
    return [e for e in entries if e["status"] == "active"]


def main(folder):
    out = {}
    out["newyork"] = [e["id"] for e in active(folder, "newyork") if any(open_at(e["hours"], m) for m in (23 * 60, 4 * 60))]
    out["london"] = [e["id"] for e in active(folder, "gb-london") if open_at(e["hours"], 23 * 60)]
    for city in ("paris", "berlin", "vienna", "munich", "lyon"):
        out[city] = [e["id"] for e in random.Random(SEED).sample(active(folder, city), 25)]
    eight_to_four = [e for e in active(folder, "newyork") if "8am-4pm" in (e["hours"]["raw"] or "").replace(" ", "").lower()]
    out["newyork-8-4"] = [e["id"] for e in random.Random(SEED).sample(eight_to_four, 25)]
    print(json.dumps(out))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
