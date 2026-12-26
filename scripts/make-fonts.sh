#!/bin/sh
# Makes the variable masters in data/fonts from the Latin files of @fontsource-variable/newsreader and
# @fontsource-variable/schibsted-grotesk (both SIL OFL 1.1): upright, the weights the page uses, one optical size.
# Each comes in two files by letters: the plain one holds what every page of English needs, "-more" the accented
# letters of French, German and Spanish. scripts/make-fonts.py then cuts the files the site serves from these.
# usage: scripts/make-fonts.sh newsreader-latin-standard-normal.woff2 schibsted-grotesk-latin-wght-normal.woff2
# needs python3 with fonttools and brotli
set -e
out="$(cd "$(dirname "$0")/../data/fonts" && pwd)"
tmp="$(mktemp -d)"
plain="U+0020-007E,U+00A0,U+2009,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2190-2193,U+2212"
more="U+00A1-00FF,U+0152-0153,U+202F,U+201A,U+201E,U+2032-2033"

subset() {
  python3 -I -m fontTools.subset "$tmp/$1.ttf" --unicodes="$2" \
    --layout-features='kern,liga,locl,tnum,ccmp' --flavor=woff2 --output-file="$out/$3.woff2"
}

make() {
  python3 -I -m fontTools.varLib.instancer "$1" $2 -o "$tmp/$3.ttf" -q
  subset "$3" "$plain" "$3"
  subset "$3" "$more" "$3-more"
}

make "$1" "opsz=20 wght=400:650" newsreader
make "$2" "wght=400:700" schibsted
