#!/bin/sh
# Makes public/fonts/recursive.woff2 from Recursive (SIL OFL 1.1), the "standard" Latin file of @fontsource-variable/recursive:
# upright, weights 450 to 750, the letters of English, French, German and Spanish, and the signs the page uses.
# usage: scripts/make-text-font.sh recursive-latin-standard-normal.woff2
set -e
in="$1"
tmp="$(mktemp -d)"
python3 -I -m fontTools.varLib.instancer "$in" slnt=0 wght=450:750 -o "$tmp/r.ttf" -q
python3 -I -m fontTools.subset "$tmp/r.ttf" \
  --unicodes="U+0020-007E,U+00A0-00FF,U+0152-0153,U+2009,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2032-2033,U+2190-2193,U+2212,U+00D7" \
  --layout-features='kern,liga,locl,tnum,ccmp' --flavor=woff2 --output-file="$(dirname "$0")/../public/fonts/recursive.woff2"
