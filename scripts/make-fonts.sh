#!/bin/sh
# Makes the two typefaces in public/fonts from the Latin files of @fontsource-variable/newsreader and
# @fontsource-variable/schibsted-grotesk (both SIL OFL 1.1): upright, the weights the page uses, one optical size,
# the letters of English, French, German and Spanish and the signs the page uses.
# usage: scripts/make-fonts.sh newsreader-latin-standard-normal.woff2 schibsted-grotesk-latin-wght-normal.woff2
# needs python3 with fonttools and brotli
set -e
out="$(cd "$(dirname "$0")/../public/fonts" && pwd)"
tmp="$(mktemp -d)"
letters="U+0020-007E,U+00A0-00FF,U+0152-0153,U+2009,U+202F,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2032-2033,U+2190-2193,U+2212"

make() {
  python3 -I -m fontTools.varLib.instancer "$1" $2 -o "$tmp/$3.ttf" -q
  python3 -I -m fontTools.subset "$tmp/$3.ttf" --unicodes="$letters" \
    --layout-features='kern,liga,locl,tnum,ccmp' --flavor=woff2 --output-file="$out/$3.woff2"
}

make "$1" "opsz=20 wght=400:650" newsreader
make "$2" "wght=400:700" schibsted
