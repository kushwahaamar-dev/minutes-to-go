#!/bin/sh
# Makes public/fonts/map.woff2 from Inter (SIL OFL 1.1): Latin and Latin Extended, weights 400 to 700, one optical size.
# usage: scripts/make-font.sh Inter.ttf
set -e
in="$1"
tmp="$(mktemp -d)"
python3 -I -m fontTools.varLib.instancer "$in" opsz=16 wght=400:700 -o "$tmp/inter.ttf" -q
python3 -I -m fontTools.subset "$tmp/inter.ttf" \
  --unicodes="U+0020-007E,U+00A0-024F,U+2010-2015,U+2018-201E,U+2022,U+2026,U+2032,U+2033,U+2190-2193" \
  --layout-features='kern,liga,locl' --flavor=woff2 --output-file="$(dirname "$0")/../public/fonts/map.woff2"
