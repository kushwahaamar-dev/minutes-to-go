# Streets

Makes `streets/<city>.bin` from an OpenStreetMap extract. The file is written and read by `src/city`.

```
uv run --with osmium --with shapely --with numpy python -I data/streets/read.py CITY.json EXTRACT.pbf OUT.jsonl.gz
node data/streets/build.ts OUT.jsonl.gz CITY.bin [proof]
node data/streets/draw.ts CITY.bin CITY.png 2400
node data/streets/time.ts CITY.bin
python3 data/streets/bench.py CITY.bin
```

`CITY.json` is one entry of `cities.json` with an `id` added: the border relations that make the city and a box around it.

## What `read.py` does

It reads the border, cuts land, water and green to it and simplifies them (2 to 3 m), and writes every way a person might walk on, and every motorway, with its coordinates, plus the tagged points (toilets, places, stations, sights, gates). Land comes from the coastline where there is one. Water that cannot be seen from the street (a culvert, a canal under a boulevard: `tunnel`, `covered`, `location=underground` or a layer below 0) is left out, so it neither draws water under a street nor stands between a toilet and the street beside it.

## What `build.ts` does

1. `rules.ts` decides which ways are walkable. Private, indoor, cars-only and cycle-only ways are out. Steps, bridges and tunnels keep their own kind and level. A way whose only sign of being indoors is a `level` is left out, unless it meets the end of an underpass or a bridge: that is its ramp.
2. `prepare.ts` cuts ways at the border and at closed gates (what a gate says about people goes before its lock and its `access`) and puts a joint where ways meet or end. Ways that share a node meet there, whatever level they are drawn on, except where all of them go on through it and none is a crossing: a bridge tied to the street under it by mistake looks like that.
3. `squares.ts` crosses squares with straight lines between the places where ways enter, never through a hole.
4. `fold.ts` takes out pavements that run along a street and joins whatever met them to the street. Crossings and square lines go only when the rest of the network already gets from one end to the other within 30 % (crossings) or 15 % (squares) plus a few metres. A crossing that is the only link stays. So does a pavement, where the streets make the same walk more than 20 % and 40 m longer.
5. `finish.ts` removes parts under 1 km nobody can reach, merges chains of two-way joints that look alike, simplifies lines to 1 m and puts everything on an 8-unit grid (about 20 cm).
6. `barriers.ts` keeps the motorways and other roads cars only that run at ground level (not on a bridge or in a tunnel), simplified to 3 m, as lines in the file. The engine never joins a toilet to a street across one, nor to a street that ends on one.
7. `proof.ts` takes 1,000 random pairs up to 1.1 km apart and compares the walk with the unfolded network.

## The file

Header (magic `MTGC`, version, two parts with stored length, inflated length and CRC-32, header CRC-32), then two deflated parts. The first has a coarse ground, the bigger roads and the labels of rank 0 and 1, so a first picture can be drawn once `coarseEnd(head)` bytes have arrived. The second has everything. Joints are in Hilbert order, lines sorted by their joints, positions are steps from the one before, and a line's length is stored as the step from what its points add up to. The second part also holds the barriers as polylines, after the ground.
