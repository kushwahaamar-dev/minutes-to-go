"""Makes the typefaces the site serves, in public/fonts, from the variable ones in data/fonts.

    python3 -I scripts/make-fonts.py

Each family is served as plain letters and as accents, each in two weights, each its own file, so a
page loads only what its text uses: Newsreader at 420 and 620, Schibsted Grotesk at 450 and 700.
The first weight is in the first load; the second is added once the first city is on screen
(src/load/idle.ts). Newsreader keeps its kerning, which shows at large sizes; Schibsted loses it,
which at the sizes it is set in (11 to 16 px) changes no line of text by more than a pixel.
Needs fonttools and brotli. The variable files in data/fonts are the Latin letters of
@fontsource-variable/newsreader and @fontsource-variable/schibsted-grotesk (both SIL OFL 1.1),
cut with scripts/make-fonts.sh.
"""
import os
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SOURCE = os.path.join(ROOT, "data/fonts")
OUT = os.path.join(ROOT, "public/fonts")

PLAIN = [*range(0x20, 0x7F), 0xA0, 0x2009, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212]
# French, German and Spanish letters and marks, and the quotation marks they use
ACCENTS = [*(c for c in range(0xC0, 0x100) if c not in (0xD7, 0xF7)), 0x152, 0x153, 0x178, 0xA1, 0xBF, 0xAA, 0xBA, 0xAB, 0xBB, 0x201A, 0x201E, 0x202F]

# family: (file in data/fonts, weights, whether kerning is kept)
FAMILIES = {
    "newsreader": ("newsreader", {"": 420, "-strong": 620}, True),
    "schibsted": ("schibsted", {"": 450, "-strong": 700}, False),
}


def cut(family, weight, unicodes, kern, source_suffix, name):
    font = TTFont(os.path.join(SOURCE, f"{family}{source_suffix}.woff2"))
    font = instancer.instantiateVariableFont(font, {"wght": weight})
    options = subset.Options()
    options.layout_features = ["ccmp", "locl", "liga", "tnum", *(["kern"] if kern else [])]
    options.name_IDs = [1, 2]
    options.notdef_outline = False
    options.flavor = "woff2"
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=unicodes)
    cutter.subset(font)
    font.flavor = "woff2"
    path = os.path.join(OUT, f"{name}.woff2")
    font.save(path)
    print(f"{name}.woff2 {os.path.getsize(path)}")


os.makedirs(OUT, exist_ok=True)
for family, (_, weights, kern) in FAMILIES.items():
    for suffix, weight in weights.items():
        cut(family, weight, PLAIN, kern, "", f"{family}{suffix}")
        cut(family, weight, ACCENTS, kern, "-more", f"{family}{suffix}-more")
