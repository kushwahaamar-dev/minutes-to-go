#!/bin/sh
# Fetches the eight sources again into $1 (default ./src), one request at a time per host.
# Vienna's server answers 500 now and then: run it again after a minute.
OUT=${1:-src}; UA="minutes-to-go/0.1"; mkdir -p "$OUT"; cd "$OUT" || exit 1
get() { curl -sS -L -A "$UA" --max-time 120 -o "$1.tmp" -w "$1 %{http_code} %{size_download}\n" "$2" && mv "$1.tmp" "$1"; }
(get ny.json 'https://data.cityofnewyork.us/resource/i7jb-7jku.json?$limit=5000') &
(get paris.json.gz 'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/sanisettesparis/exports/json' && gunzip -c paris.json.gz > paris.json) &
(get berlin.json 'https://gdi.berlin.de/services/wfs/toiletten?service=WFS&version=2.0.0&request=GetFeature&typeNames=toiletten:toiletten&outputFormat=application/json&srsName=EPSG:4326') &
(get vienna.json 'https://data.wien.gv.at/daten/geo?outputFormat=json&request=GetFeature&service=WFS&srsName=EPSG%3A4326&typeName=ogdwien%3AWCANLAGE2OGD&version=1.1.0') &
(get munich.json 'https://geoportal.muenchen.de/geoserver/gsm_wfs/ows?service=WFS&version=1.1.0&request=GetFeature&typeName=gsm_wfs:wc_finder_opendata&outputFormat=application/json&srsName=EPSG:4326') &
(get lyon.json 'https://data.grandlyon.com/geoserver/ville-de-lyon/ows?SERVICE=WFS&VERSION=2.0.0&request=GetFeature&typename=ville-de-lyon:lyon.toilettepublique_latest&outputFormat=application/json&SRSNAME=EPSG:4326') &
(get hk.xml 'https://www.fehd.gov.hk/english/map/fehd_map_e.xml') &
(get tm_page.html 'https://www.toiletmap.org.uk/dataset') &
wait
# London: the export link is on the dataset page.
LINK=$(grep -o 'href="https://[^"]*json?download=1"' tm_page.html | head -1 | sed 's/href="//;s/"$//')
get london.json "$LINK"
