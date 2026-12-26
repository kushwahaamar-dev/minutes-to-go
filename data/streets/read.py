"""Read one city out of a Geofabrik extract.

    uv run --with osmium --with shapely --with numpy python -I data/streets/read.py CITY.json PBF OUT.jsonl.gz

CITY.json says which boundary relations make the city and roughly where it is.
OUT is one JSON object per line: the border, the ground (land, water, green)
already cut to the border and simplified, every way a person might walk on
with its coordinates, and the tagged points the builder needs (toilets, places,
stations, sights, gates). The street rules live in the TypeScript builder.
"""

import gzip
import json
import math
import os
import sys

import osmium
import shapely
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import polygonize, unary_union
from shapely.prepared import prep

HIGHWAYS = {
    "footway", "path", "track", "bridleway", "cycleway", "pedestrian", "steps", "residential",
    "living_street", "service", "unclassified", "road", "tertiary", "tertiary_link", "secondary",
    "secondary_link", "primary", "primary_link", "trunk", "trunk_link", "corridor", "motorway",
    "motorway_link",
}
WAY_TAGS = {
    "highway", "name", "area", "access", "foot", "indoor", "level", "layer", "bridge", "tunnel",
    "covered", "conveying", "service", "sidewalk", "sidewalk:both", "sidewalk:left",
    "sidewalk:right", "footway", "crossing", "cycleway", "motorroad", "expressway", "place",
    "bicycle", "railway", "man_made", "surface", "tracktype", "indoor", "building",
}
POINT_TAGS = {
    "name", "amenity", "place", "railway", "station", "public_transport", "subway", "light_rail",
    "tourism", "historic", "leisure", "barrier", "access", "foot", "locked", "fee", "charge",
    "wheelchair", "changing_table", "opening_hours", "toilets:wheelchair", "toilets:position",
    "toilets:type", "male", "female", "unisex", "indoor", "level", "location", "building",
    "operator", "addr:street", "addr:housenumber", "man_made", "natural", "disused",
    "supervised", "check_date", "wikidata", "highway", "capacity", "layer",
}
# Tags that mean the thing is gone, whatever else is on it.
GONE = ("disused", "abandoned", "razed", "demolished", "removed", "was", "proposed")

KEYS = [
    "highway", "amenity", "place", "railway", "public_transport", "tourism", "historic", "leisure",
    "barrier", "natural", "landuse", "waterway", "boundary", "man_made",
]
PLACES = {"borough", "city_district", "suburb", "quarter", "neighbourhood", "square"}
SIGHTS = {"attraction", "museum", "gallery", "viewpoint", "zoo", "theme_park"}
SIGHT_HISTORIC = {"castle", "monument", "memorial", "palace", "fort", "city_gate", "ruins", "archaeological_site"}
GREEN_LEISURE = {"park", "garden", "nature_reserve", "common", "recreation_ground", "playground"}
GREEN_LANDUSE = {"forest", "cemetery", "village_green", "recreation_ground", "grass", "meadow"}
WATER_LANDUSE = {"reservoir", "basin"}


def gone(t):
    return any(k.split(":")[0] in GONE for k in t)


def covered(t):
    """Water you cannot see from the street: a culvert, a canal under a boulevard."""
    layer = t.get("layer", "0")
    return (
        t.get("tunnel", "no") != "no"
        or t.get("covered", "no") != "no"
        or t.get("location") in ("underground", "underwater")
        or layer.lstrip("-").isdigit() and int(layer) < 0
    )


class Frame:
    """Local metres around the middle of the city, to cut and simplify in."""

    def __init__(self, lon0, lat0):
        self.lon0, self.lat0 = lon0, lat0
        self.kx = 111320.0 * math.cos(math.radians(lat0))
        self.ky = 110574.0

    def to_m(self, lon, lat):
        return ((lon - self.lon0) * self.kx, (lat - self.lat0) * self.ky)

    def to_ll(self, x, y):
        return (x / self.kx + self.lon0, y / self.ky + self.lat0)


def ring_coords(ring):
    return [(n.lon, n.lat) for n in ring if n.location.valid()]


def area_geometry(a):
    polys = []
    for outer in a.outer_rings():
        shell = ring_coords(outer)
        if len(shell) < 4:
            continue
        holes = [c for c in (ring_coords(r) for r in a.inner_rings(outer)) if len(c) >= 4]
        p = Polygon(shell, holes)
        if not p.is_valid:
            p = p.buffer(0)
        polys.append(p)
    return unary_union(polys) if polys else None


def parts(geom):
    if geom is None or geom.is_empty:
        return []
    if isinstance(geom, Polygon):
        return [geom]
    if isinstance(geom, MultiPolygon):
        return list(geom.geoms)
    return [g for g in getattr(geom, "geoms", []) if isinstance(g, Polygon)]


def polys_out(frame, geom, tol, min_area):
    """Polygons in metres to rings of lon, lat: [[outer, hole...], ...]."""
    out = []
    for p in parts(geom):
        if p.area < min_area:
            continue
        p = p.simplify(tol, preserve_topology=True)
        rings = [list(p.exterior.coords)] + [list(r.coords) for r in p.interiors if Polygon(r).area >= min_area]
        out.append([[frame.to_ll(x, y) for x, y in r] for r in rings])
    return out


def centroid_ll(geom_ll):
    c = geom_ll.representative_point()
    return c.x, c.y


def main():
    spec = json.load(open(sys.argv[1]))
    pbf, out_path = sys.argv[2], sys.argv[3]
    west, south, east, north = spec["bbox"]
    bbox = box(west, south, east, north)
    wanted_boundary = set(spec["boundary"])
    header = osmium.io.Reader(pbf).header()
    made = (header.get("osmosis_replication_timestamp") or "")[:10]

    ways, points, areas, coast, squares = {}, [], [], [], []
    boundary_parts = []

    fp = (
        osmium.FileProcessor(pbf, osmium.osm.NODE | osmium.osm.WAY | osmium.osm.AREA)
        .with_locations()
        .with_areas()
        .with_filter(osmium.filter.KeyFilter(*KEYS))
    )
    for o in fp:
        t = {k.k: k.v for k in o.tags}
        if o.is_area():
            if not o.from_way() and o.orig_id() in wanted_boundary and t.get("boundary") == "administrative":
                g = area_geometry(o)
                if g is not None:
                    boundary_parts.append(g)
                continue
            keep = None
            if t.get("natural") == "water" or t.get("waterway") == "riverbank" or t.get("landuse") in WATER_LANDUSE:
                if covered(t):
                    continue
                keep = "water"
            elif (
                t.get("leisure") in GREEN_LEISURE
                or t.get("landuse") in GREEN_LANDUSE
                or t.get("natural") in ("wood", "scrub", "heath")
            ) and not gone(t):
                keep = "green"
            elif (t.get("highway") in ("pedestrian", "footway") and t.get("area") == "yes") or t.get("place") == "square":
                keep = "square"
            elif t.get("amenity") == "toilets":
                keep = "point"
            elif t.get("tourism") in SIGHTS or t.get("historic") in SIGHT_HISTORIC:
                keep = "point"
            elif t.get("railway") == "station" or t.get("public_transport") == "station":
                keep = "point"
            if keep is None:
                continue
            g = area_geometry(o)
            if g is None or g.is_empty or not g.intersects(bbox):
                continue
            if keep == "square":
                if t.get("highway") or t.get("place") == "square":
                    squares.append({"t": "square", "id": o.orig_id(), "tags": {k: v for k, v in t.items() if k in WAY_TAGS or k == "name"}, "polys": [[[[n.ref, n.lon, n.lat] for n in outer if n.location.valid()]] + [[[n.ref, n.lon, n.lat] for n in r if n.location.valid()] for r in o.inner_rings(outer)] for outer in o.outer_rings()]})
                continue
            areas.append((keep, t, g, o.from_way(), o.orig_id()))
            continue
        if o.is_node():
            if not o.location.valid() or not (west <= o.location.lon <= east and south <= o.location.lat <= north):
                continue
            if gone(t):
                continue
            if (
                t.get("amenity") == "toilets"
                or t.get("place") in PLACES
                or t.get("railway") in ("station", "halt", "tram_stop")
                or t.get("public_transport") == "station"
                or t.get("tourism") in SIGHTS
                or t.get("historic") in SIGHT_HISTORIC
                or (t.get("barrier") in ("gate", "lift_gate", "swing_gate", "kissing_gate", "turnstile", "toll_booth"))
                or (t.get("leisure") in ("park",) and t.get("name"))
            ):
                points.append({"t": "node", "id": o.id, "osm": "node/" + str(o.id), "lon": o.location.lon, "lat": o.location.lat, "tags": {k: v for k, v in t.items() if k in POINT_TAGS}, "ts": o.timestamp.strftime("%Y-%m-%d")})
            continue
        # a way
        if t.get("natural") == "coastline":
            xy = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
            if len(xy) >= 2:
                coast.append(xy)
            continue
        hw = t.get("highway")
        if t.get("area") == "yes" or t.get("place") == "square":
            continue
        if hw in HIGHWAYS:
            xy = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
            if len(xy) < 2:
                continue
            lons = [p[0] for p in xy]
            lats = [p[1] for p in xy]
            if max(lons) < west or min(lons) > east or max(lats) < south or min(lats) > north:
                continue
            ways[o.id] = {"t": "way", "id": o.id, "nodes": [n.ref for n in o.nodes], "xy": xy, "tags": {k: v for k, v in t.items() if k in WAY_TAGS}}

    # A state extract stops at the state line: the coast beyond it comes from the neighbour's extract.
    for other in spec.get("coast_from", []):
        path = os.path.join(os.path.dirname(pbf), other + ".osm.pbf")
        for o in osmium.FileProcessor(path, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.TagFilter(("natural", "coastline"))):
            if o.is_way():
                xy = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
                if len(xy) >= 2:
                    coast.append(xy)

    if not boundary_parts:
        sys.exit(f"no boundary relation found among {sorted(wanted_boundary)}")
    border = unary_union(boundary_parts)
    c = border.centroid
    frame = Frame(c.x, c.y)

    def to_metres(g):
        return shapely.transform(g, lambda a: __import__("numpy").column_stack(((a[:, 0] - frame.lon0) * frame.kx, (a[:, 1] - frame.lat0) * frame.ky)))

    border_m = to_metres(border).buffer(0)
    land_m = border_m
    if coast:
        land_m = border_m.intersection(coast_land(coast, bbox, frame, spec["sea"]))
    prepared = prep(border.buffer(0))

    water_m = unary_union([to_metres(g) for k, t, g, w, i in areas if k == "water"]).intersection(border_m)
    green_items = [(t, to_metres(g).buffer(0).intersection(border_m)) for k, t, g, w, i in areas if k == "green"]
    green_m = unary_union([g for t, g in green_items])
    # Parks and woods only count where the land is dry.
    green_m = green_m.difference(water_m)

    labels_from_areas = []
    for k, t, g, w, oid in areas:
        if k == "point":
            rp = g.representative_point()
            points.append({"t": "node", "id": oid, "osm": ("way/" if w else "relation/") + str(oid), "lon": rp.x, "lat": rp.y, "tags": {a: b for a, b in t.items() if a in POINT_TAGS}, "ts": "", "area": True})
            continue
        name = t.get("name")
        if not name:
            continue
        gm = to_metres(g).buffer(0).intersection(border_m)
        if gm.is_empty:
            continue
        rp = gm.representative_point()
        lon, lat = frame.to_ll(rp.x, rp.y)
        labels_from_areas.append({"t": "area", "kind": k, "name": name, "lon": lon, "lat": lat, "m2": gm.area, "tags": {a: b for a, b in t.items() if a in POINT_TAGS}, "from_way": w})

    tmp = out_path + ".part"
    with gzip.open(tmp, "wt", encoding="utf-8") as f:
        def put(o):
            f.write(json.dumps(o, separators=(",", ":")) + "\n")

        put({"t": "head", "city": spec["id"], "made": made, "lon0": frame.lon0, "lat0": frame.lat0})
        put({"t": "ground", "kind": "border", "polys": polys_out(frame, border_m, 1.0, 0)})
        put({"t": "ground", "kind": "land", "polys": polys_out(frame, land_m, 2.0, 2000)})
        put({"t": "ground", "kind": "water", "polys": polys_out(frame, water_m, 2.0, 400)})
        put({"t": "ground", "kind": "green", "polys": polys_out(frame, green_m, 3.0, 2500)})
        bb = border.bounds
        for w in ways.values():
            xs = [p[0] for p in w["xy"]]
            ys = [p[1] for p in w["xy"]]
            if max(xs) < bb[0] or min(xs) > bb[2] or max(ys) < bb[1] or min(ys) > bb[3]:
                continue
            put(w)
        for q in squares:
            put(q)
        for p in points:
            if prepared.contains(Point(p["lon"], p["lat"])):
                put(p)
        for a in labels_from_areas:
            if prepared.contains(Point(a["lon"], a["lat"])):
                put(a)
    os.replace(tmp, out_path)
    print(f"{spec['id']}: {len(ways)} ways, {len(points)} points, {len(areas)} areas, {len(coast)} coast ways -> {out_path}")


def _parts(g):
    return ([g] if not g.is_empty else []) if g.geom_type == "LineString" else [p for p in getattr(g, "geoms", []) if p.geom_type == "LineString"]


def coast_land(coast, bbox, frame, sea):
    """The dry part of the box. A face is land when a straight walk from it to a spot known to be sea crosses the coastline an odd number of times."""
    clipped = [p for c in coast for p in _parts(LineString(c).intersection(bbox))]
    tree = shapely.STRtree(clipped)
    faces = list(polygonize(unary_union([unary_union(clipped), bbox.boundary])))
    seed = Point(*sea)
    land = []
    for face in faces:
        p = face.representative_point()
        walk = LineString([(p.x, p.y), (seed.x, seed.y)])
        hits = 0
        for i in tree.query(walk):
            crossing = clipped[i].intersection(walk)
            hits += len(getattr(crossing, "geoms", [crossing])) if not crossing.is_empty else 0
        if hits % 2 == 1:
            land.append(face)
    g = unary_union(land) if land else bbox
    return shapely.transform(g, lambda a: __import__("numpy").column_stack(((a[:, 0] - frame.lon0) * frame.kx, (a[:, 1] - frame.lat0) * frame.ky)))


main()
