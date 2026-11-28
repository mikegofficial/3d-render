#!/usr/bin/env python3
"""
Compile 100% exact CAD floorplan geometry (walls, slabs, stairwell cutout, all 31 doors,
all 45 windows/skylight, and all 25 rooms/closets) + aligned CAD blueprint slab textures
into plan-3d-data.js and assets/plan-{first,second}.png.

Coordinate Mapping (18.0 Master SVG units = 1'-0", orientation-preserving right-handed 3D):
  wx =  (y_svg - 720.0) / 18.0   (+X = East Pool Courtyard, -X = West Driveway)
  wz = -(x_svg - 1350.0) / 18.0  (-Z = North Street Front,  +Z = South Rear ADU)
  wy =  Elevation above 1st Fl   (0.0 = 1st Fl, -1.5 = ADU, +11.69 = 2nd Fl)
"""
import json
import math
import os
import re
import subprocess
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path
from PIL import Image, ImageDraw
from shapely import snap
from shapely.geometry import LineString, Point, Polygon, box as sbox
from shapely.ops import polygonize, unary_union

TOKEN_RE = re.compile(r"[A-Za-z]|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?")

X_ORIGIN = 1350.0
Y_ORIGIN = 720.0
SCALE = 18.0


def svg_to_3d(x_svg, y_svg):
    wx = (y_svg - Y_ORIGIN) / SCALE
    wz = -(x_svg - X_ORIGIN) / SCALE
    return round(wx, 3), round(wz, 3)


def parse_svg_strokes(svg_path, tx=0.0, ty=0.0):
    tree = ET.parse(svg_path)
    ns = "{http://www.w3.org/2000/svg}"
    layer_g = tree.getroot().find(ns + "g")
    by_sw, f_walls = {}, []
    for el in layer_g.iter(ns + "path"):
        cls = el.attrib.get("class", "")
        sw = el.attrib.get("stroke-width", "")
        d = el.attrib.get("d", "")
        if not d:
            continue
        tokens = TOKEN_RE.findall(d)
        idx, n, cmd, cur, subpaths, start_pt = 0, len(tokens), None, [], [], None
        while idx < n:
            tok = tokens[idx]
            if tok.isalpha():
                cmd = tok
                idx += 1
                if cmd in ("Z", "z"):
                    if cur and start_pt and cur[-1] != start_pt:
                        cur.append(start_pt)
                    if len(cur) >= 2:
                        subpaths.append(cur)
                    cur = []
                continue
            if cmd == "M":
                if len(cur) >= 2:
                    subpaths.append(cur)
                x, y = float(tokens[idx]) + tx, float(tokens[idx + 1]) + ty
                cur = [(x, y)]
                start_pt = (x, y)
                idx += 2
                cmd = "L"
            elif cmd == "L":
                x, y = float(tokens[idx]) + tx, float(tokens[idx + 1]) + ty
                cur.append((x, y))
                idx += 2
            elif cmd == "C":
                x0, y0 = cur[-1]
                x1, y1 = float(tokens[idx]) + tx, float(tokens[idx + 1]) + ty
                x2, y2 = float(tokens[idx + 2]) + tx, float(tokens[idx + 3]) + ty
                x3, y3 = float(tokens[idx + 4]) + tx, float(tokens[idx + 5]) + ty
                for s in range(1, 9):
                    t = s / 8.0
                    mt = 1.0 - t
                    cur.append((
                        mt**3 * x0 + 3 * mt**2 * t * x1 + 3 * mt * t**2 * x2 + t**3 * x3,
                        mt**3 * y0 + 3 * mt**2 * t * y1 + 3 * mt * t**2 * y2 + t**3 * y3,
                    ))
                idx += 6
            else:
                idx += 1
        if len(cur) >= 2:
            subpaths.append(cur)
        if "f-wall" in cls:
            for sp in subpaths:
                if len(sp) >= 3:
                    f_walls.append(sp)
        if sw:
            by_sw.setdefault(sw, []).extend(subpaths)
    return by_sw, f_walls


def extract_wall_polygons(svg_path, tx=0.0, ty=0.0):
    by_sw, fw = parse_svg_strokes(svg_path, tx, ty)
    base_lines = [
        LineString(sp)
        for sp in by_sw.get("0.78", [])
        if len(sp) >= 2 and LineString(sp).length > 0.2
    ]
    fw_polys = []
    for sp in fw:
        p = Polygon(sp)
        if not p.is_valid:
            p = p.buffer(0)
        # Include solid poché piers/archways (> 5 SVG units thick), skip 0.7-unit drywall ribbons
        if p.area >= 40.0 and not p.buffer(-2.5).is_empty:
            fw_polys.append(p)
            base_lines.append(p.exterior)

    merged = unary_union(base_lines)
    merged = snap(merged, merged, 0.35)
    merged = unary_union(merged)

    endpoint_dirs = defaultdict(list)
    endpoint_pos = {}
    geoms = list(merged.geoms) if hasattr(merged, "geoms") else [merged]
    for g in geoms:
        coords = list(g.coords)
        if len(coords) < 2:
            continue
        k0 = (round(coords[0][0] * 2) / 2, round(coords[0][1] * 2) / 2)
        dx0, dy0 = coords[1][0] - coords[0][0], coords[1][1] - coords[0][1]
        L0 = math.hypot(dx0, dy0)
        if L0 > 1e-4:
            endpoint_dirs[k0].append((dx0 / L0, dy0 / L0))
            endpoint_pos[k0] = coords[0]
        k1 = (round(coords[-1][0] * 2) / 2, round(coords[-1][1] * 2) / 2)
        dx1, dy1 = coords[-2][0] - coords[-1][0], coords[-2][1] - coords[-1][1]
        L1 = math.hypot(dx1, dy1)
        if L1 > 1e-4:
            endpoint_dirs[k1].append((dx1 / L1, dy1 / L1))
            endpoint_pos[k1] = coords[-1]

    dangling = [
        (endpoint_pos[k], endpoint_dirs[k][0])
        for k, dirs in endpoint_dirs.items()
        if len(dirs) == 1
    ]

    bridges = []
    used = set()
    # Pass 1: Perpendicular jamb caps between opposite faces of the same wall (2.5..18.5 SVG units)
    pairs = []
    for i in range(len(dangling)):
        p1, t1 = dangling[i]
        for j in range(i + 1, len(dangling)):
            p2, t2 = dangling[j]
            bx, by = p2[0] - p1[0], p2[1] - p1[1]
            d = math.hypot(bx, by)
            if 2.5 <= d <= 18.5:
                ux, uy = bx / d, by / d
                same_dir = t1[0] * t2[0] + t1[1] * t2[1]
                perp1 = abs(ux * t1[0] + uy * t1[1])
                perp2 = abs(ux * t2[0] + uy * t2[1])
                if same_dir > 0.65 and perp1 < 0.35 and perp2 < 0.35:
                    pairs.append((d, i, j, LineString([p1, p2])))
    pairs.sort(key=lambda x: x[0])
    for _, i, j, seg in pairs:
        if i not in used and j not in used:
            used.add(i)
            used.add(j)
            bridges.append(seg)

    # Pass 2: Collinear pocket-door slot stubs & tiny trim notches (1.5..10.5 SVG units — well below 36-unit min door!)
    for i in range(len(dangling)):
        if i in used:
            continue
        p1, t1 = dangling[i]
        for j in range(i + 1, len(dangling)):
            if j in used:
                continue
            p2, t2 = dangling[j]
            bx, by = p2[0] - p1[0], p2[1] - p1[1]
            d = math.hypot(bx, by)
            if 1.5 <= d <= 10.5:
                ux, uy = bx / d, by / d
                if abs(ux * t1[0] + uy * t1[1]) > 0.88 and abs(ux * t2[0] + uy * t2[1]) > 0.88:
                    used.add(i)
                    used.add(j)
                    bridges.append(LineString([p1, p2]))
                    break

    # Pass 3: Short perpendicular T-junction caps to an adjacent wall face (2.5..12.0 SVG units)
    for i, (p1, t1) in enumerate(dangling):
        if i in used:
            continue
        for sign in (-1.0, 1.0):
            nx, ny = -t1[1] * sign, t1[0] * sign
            ray = LineString([p1, (p1[0] + nx * 12.5, p1[1] + ny * 12.5)])
            inter = ray.intersection(merged)
            pts = (
                [inter]
                if inter.geom_type == "Point"
                else ([g for g in inter.geoms if g.geom_type == "Point"] if hasattr(inter, "geoms") else [])
            )
            best = None
            for hp in pts:
                hd = Point(p1).distance(hp)
                if 2.5 <= hd <= 12.0 and (best is None or hd < best[0]):
                    best = (hd, hp)
            if best:
                bridges.append(LineString([p1, (best[1].x, best[1].y)]))
                used.add(i)
                break

    merged2 = unary_union([merged] + bridges)
    merged2 = snap(merged2, merged2, 0.35)
    merged2 = unary_union(merged2)

    raw_polys = list(polygonize(merged2))
    wall_polys = list(fw_polys)
    for p in raw_polys:
        if p.area < 8.0:
            continue
        # Thin wall or curved thick corner pier (area/perimeter < 8.2 AND half-thickness < 22.0 SVG units)
        if p.buffer(-22.0).is_empty and (p.area / p.length) < 8.2:
            wall_polys.append(p)

    clean_union = unary_union(wall_polys).buffer(0.08).buffer(-0.08)
    final_polys = list(clean_union.geoms) if hasattr(clean_union, "geoms") else [clean_union]
    return [p.simplify(0.22, preserve_topology=True) for p in final_polys if p.area >= 8.0]


def poly_to_3d_dict(poly):
    ext = [list(svg_to_3d(x, y)) for x, y in list(poly.exterior.coords)[:-1]]
    holes = [
        [list(svg_to_3d(x, y)) for x, y in list(ring.coords)[:-1]]
        for ring in poly.interiors
        if Polygon(ring).area >= 6.0
    ]
    return {"outer": ext, "holes": holes}


def build_doors_3d():
    """
    All 25 interior / garage / screen doors & open interior archways in Master SVG coordinates
    (Note: the 7 exterior glazed doors 100, 105, 108, 109, 111, 300, 301 are ALSO in windows-data
    with full glazing & transoms, and included in our unified door list for D### badges & leaves!).
    """
    raw_doors = [
        # === FIRST FLOOR DOORS (A2.0 & A2.3) ===
        {"mark": "100", "floor": "first", "x1": 2253.0, "y1": 719.8, "x2": 2253.0, "y2": 773.8, "thick": 0.45,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.5, "style": "ext_swing", "swing": -1,
         "label": "Front Entry Door w/ Sidelite & Transom", "size": "3'-0\" × 8'-0\" (+2' Lites)"},
        {"mark": "101", "floor": "first", "x1": 1981.6, "y1": 627.1, "x2": 2035.6, "y2": 627.1, "thick": 2.75,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.0, "style": "arched_swing", "swing": -1,
         "label": "Arched Walnut Study Door (Deep Archway)", "size": "3'-0\" × 8'-0\" ARCH"},
        {"mark": "102", "floor": "first", "x1": 1971.4, "y1": 441.4, "x2": 1971.4, "y2": 486.4, "thick": 0.42,
         "wFt": 2.5, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.0, "style": "pocket", "swing": 1,
         "label": "Study-to-Bath 1 Pocket Door", "size": "2'-6\" × 8'-0\" POCKET"},
        {"mark": "103", "floor": "first", "x1": 1903.1, "y1": 432.5, "x2": 1957.1, "y2": 432.5, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.0, "style": "double", "swing": 1,
         "label": "Bath 1 Hallway Double Closet Door", "size": "3'-0\" × 8'-0\" DBL"},
        {"mark": "104", "floor": "first", "x1": 1995.4, "y1": 979.9, "x2": 2049.4, "y2": 979.9, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.0, "style": "pocket", "swing": -1,
         "label": "Pool / Powder Bath Pocket Door w/ Transom", "size": "3'-0\" × 8'-0\" POCKET"},
        {"mark": "105", "floor": "first", "x1": 1966.2, "y1": 987.0, "x2": 1966.2, "y2": 1032.0, "thick": 0.95,
         "wFt": 2.5, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.5, "style": "ext_swing", "swing": -1,
         "label": "Exterior Pool Bath Door w/ Transom", "size": "2'-6\" × 8'-0\" + TR"},
        {"mark": "107", "floor": "first", "x1": 2046.4, "y1": 917.6, "x2": 2082.4, "y2": 917.6, "thick": 0.54,
         "wFt": 2.0, "hFt": 6.67, "transomFt": 6.67, "ceilFt": 10.0, "style": "swing", "swing": 1,
         "label": "Under-Stair Storage Closet Door", "size": "2'-0\" × 6'-8\" ANGLED"},
        {"mark": "108", "floor": "first", "x1": 1676.7, "y1": 917.7, "x2": 1892.7, "y2": 917.7, "thick": 0.55,
         "wFt": 12.0, "hFt": 10.0, "transomFt": 10.0, "ceilFt": 11.2, "style": "arched_triple", "swing": 1,
         "label": "12'×10' Arched Courtyard Doors", "size": "12'-0\" × 10'-0\""},
        {"mark": "109", "floor": "first", "x1": 1381.5, "y1": 834.0, "x2": 1381.5, "y2": 888.0, "thick": 0.58,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.2, "style": "ext_swing", "swing": -1,
         "label": "Dining-to-Screened-Patio Full-Lite Door", "size": "3'-0\" × 8'-0\" + TR"},
        {"mark": "110", "floor": "first", "x1": 1381.9, "y1": 579.8, "x2": 1381.9, "y2": 636.8, "thick": 0.54,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.0, "style": "double", "swing": -1,
         "label": "Kitchen-to-Mud-Room Double Door w/ Transom", "size": "3'-0\" × 8'-0\" DBL"},
        {"mark": "110S", "floor": "first", "x1": 1305.8, "y1": 918.5, "x2": 1359.8, "y2": 918.5, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.8, "style": "screen", "swing": 1,
         "label": "Screened Patio Courtyard Screen Door", "size": "3'-0\" × 8'-0\" SCREEN"},
        {"mark": "111", "floor": "first", "x1": 1326.1, "y1": 529.5, "x2": 1374.1, "y2": 529.5, "thick": 0.58,
         "wFt": 2.5, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.2, "style": "ext_swing", "swing": -1,
         "label": "Mud Room West Exterior Door w/ Transom", "size": "2'-6\" × 8'-0\" + TR"},
        {"mark": "112", "floor": "first", "x1": 1154.7, "y1": 581.3, "x2": 1154.7, "y2": 635.3, "thick": 0.54,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.8, "style": "swing", "swing": -1,
         "label": "Mud-Room-to-Garage Door", "size": "3'-0\" × 8'-0\""},
        {"mark": "113", "floor": "first", "x1": 802.6, "y1": 918.0, "x2": 1093.6, "y2": 918.0, "thick": 0.58,
         "wFt": 16.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.8, "style": "garage", "swing": 1,
         "label": "16'×8' Overhead Garage Door", "size": "16'-0\" × 8'-0\""},
        {"mark": "114", "floor": "first", "x1": 741.1, "y1": 620.8, "x2": 741.1, "y2": 674.8, "thick": 0.58,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.8, "style": "swing", "swing": -1,
         "label": "Garage-to-Carport Door", "size": "3'-0\" × 8'-0\""},

        # Open Foyer East Deep Archway (4'-3" deep archway into Reading Nook / Pool Bath)
        {"mark": "ARCH", "floor": "first", "x1": 1981.6, "y1": 912.8, "x2": 2035.6, "y2": 912.8, "thick": 4.25,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.0, "style": "open_arch", "swing": 0,
         "label": "East Deep Fluted-Walnut Archway (51\" Deep)", "size": "3'-0\" × 8'-0\" ARCH"},

        # === DETACHED ADU DOORS (A2.0 & A2.3, FFE = -1.5 ft) ===
        {"mark": "300", "floor": "adu", "x1": 430.7, "y1": 923.5, "x2": 484.7, "y2": 923.5, "thick": 0.58,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.5, "style": "ext_swing", "swing": -1,
         "label": "ADU Entry Door w/ 2' Transom", "size": "3'-0\" × 8'-0\" + TR"},
        {"mark": "301", "floor": "adu", "x1": 176.4, "y1": 673.8, "x2": 176.4, "y2": 829.8, "thick": 0.58,
         "wFt": 8.75, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.2, "style": "ext_sidelites", "swing": 1,
         "label": "ADU Patio Door w/ 6' Sidelites & Transom", "size": "2'-9\" × 8'-0\" (+6' Lites)"},
        {"mark": "302", "floor": "adu", "x1": 184.5, "y1": 653.9, "x2": 232.5, "y2": 653.9, "thick": 0.42,
         "wFt": 2.67, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.0, "style": "swing", "swing": -1,
         "label": "ADU 2-in-1 Washer/Dryer Closet Door", "size": "2'-8\" × 8'-0\""},
        {"mark": "303", "floor": "adu", "x1": 392.0, "y1": 563.5, "x2": 392.0, "y2": 617.5, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.0, "style": "swing", "swing": -1,
         "label": "ADU Bedroom Door", "size": "3'-0\" × 8'-0\""},
        {"mark": "304", "floor": "adu", "x1": 255.5, "y1": 585.6, "x2": 309.5, "y2": 585.6, "thick": 0.54,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.0, "style": "double", "swing": 1,
         "label": "ADU Bedroom Closet Double Door", "size": "3'-0\" × 8'-0\" DBL"},
        {"mark": "305", "floor": "adu", "x1": 464.8, "y1": 560.5, "x2": 464.8, "y2": 614.5, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.0, "style": "double", "swing": -1,
         "label": "ADU Hall Linen Closet Double Door", "size": "3'-0\" × 8'-0\" DBL"},
        {"mark": "306", "floor": "adu", "x1": 401.0, "y1": 548.1, "x2": 455.0, "y2": 548.1, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.0, "style": "swing", "swing": 1,
         "label": "ADU Accessible Bathroom Door", "size": "3'-0\" × 8'-0\""},

        # === SECOND FLOOR DOORS (A2.1 & A2.3, FFE = +11.69 ft) ===
        {"mark": "200", "floor": "second", "x1": 1900.2, "y1": 849.0, "x2": 1948.2, "y2": 849.0, "thick": 0.42,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.5, "style": "swing", "swing": 1,
         "label": "Game Room / Stair Hall Door w/ Transom", "size": "2'-8\" × 6'-8\" + TR"},
        {"mark": "201", "floor": "second", "x1": 1890.4, "y1": 647.3, "x2": 1890.4, "y2": 692.3, "thick": 0.42,
         "wFt": 2.5, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.0, "style": "swing", "swing": 1,
         "label": "Game Room Bath (Bath 2) Door w/ Transom", "size": "2'-6\" × 6'-8\" + TR"},
        {"mark": "202", "floor": "second", "x1": 1890.4, "y1": 558.3, "x2": 1890.4, "y2": 612.3, "thick": 0.42,
         "wFt": 3.0, "hFt": 6.67, "transomFt": 6.67, "ceilFt": 9.0, "style": "double", "swing": 1,
         "label": "Bath 2 Closet Double Door", "size": "3'-0\" × 6'-8\" DBL"},
        {"mark": "203", "floor": "second", "x1": 1748.5, "y1": 849.0, "x2": 1802.5, "y2": 849.0, "thick": 0.42,
         "wFt": 3.0, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.0, "style": "swing", "swing": -1,
         "label": "2nd-Floor Laundry Room Door w/ Transom", "size": "3'-0\" × 6'-8\" + TR"},
        {"mark": "204", "floor": "second", "x1": 1620.5, "y1": 849.0, "x2": 1668.5, "y2": 849.0, "thick": 0.42,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.0, "style": "pocket", "swing": -1,
         "label": "Primary Bath (Bath 3) Pocket Door w/ Transom", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "205", "floor": "second", "x1": 1685.7, "y1": 605.5, "x2": 1685.7, "y2": 653.5, "thick": 0.54,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.0, "style": "swing", "swing": 1,
         "label": "Primary Bath Private WC Door w/ Transom", "size": "2'-8\" × 6'-8\" + TR"},
        {"mark": "206", "floor": "second", "x1": 1494.5, "y1": 600.3, "x2": 1494.5, "y2": 648.3, "thick": 0.54,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.0, "style": "pocket", "swing": -1,
         "label": "Primary Bath-to-Primary-Closet Pocket Door", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "207", "floor": "second", "x1": 1430.4, "y1": 664.2, "x2": 1478.4, "y2": 664.2, "thick": 0.42,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 6.67, "ceilFt": 9.0, "style": "pocket", "swing": -1,
         "label": "Primary Closet North Pocket Door", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "208", "floor": "second", "x1": 1170.9, "y1": 664.2, "x2": 1218.9, "y2": 664.2, "thick": 0.42,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.0, "style": "pocket", "swing": -1,
         "label": "Primary Closet South Pocket Door w/ Transom", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "209", "floor": "second", "x1": 1494.5, "y1": 855.5, "x2": 1494.5, "y2": 909.5, "thick": 0.54,
         "wFt": 3.0, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.5, "style": "swing", "swing": -1,
         "label": "Primary Bedroom Entry Door w/ Transom", "size": "3'-0\" × 6'-8\" + TR"},
    ]

    out = []
    for d in raw_doors:
        x1, z1 = svg_to_3d(d["x1"], d["y1"])
        x2, z2 = svg_to_3d(d["x2"], d["y2"])
        cx, cz = round((x1 + x2) * 0.5, 3), round((z1 + z2) * 0.5, 3)
        out.append({
            "mark": d["mark"],
            "floor": d["floor"],
            "x1": x1, "z1": z1,
            "x2": x2, "z2": z2,
            "cx": cx, "cz": cz,
            "thickFt": d["thick"],
            "wFt": d["wFt"],
            "hFt": d["hFt"],
            "transomFt": d["transomFt"],
            "ceilFt": d["ceilFt"],
            "style": d["style"],
            "swing": d["swing"],
            "label": d["label"],
            "size": d["size"],
        })
    return out


def build_windows_3d(windows_js_path):
    txt = Path(windows_js_path).read_text()
    json_str = txt.split("=", 1)[1].strip().rstrip(";")
    data = json.loads(json_str)
    out = []
    for op in data["openings"]:
        if op.get("isSkylight"):
            r = op["rect"]
            x1, z1 = svg_to_3d(r["x"], r["y"])
            x2, z2 = svg_to_3d(r["x"] + r["w"], r["y"] + r["h"])
            out.append({
                "id": op["id"],
                "mark": op["mark"],
                "floor": op["floor"],
                "room": op["room"],
                "isSkylight": True,
                "isDoor": False,
                "x1": min(x1, x2), "z1": min(z1, z2),
                "x2": max(x1, x2), "z2": max(z1, z2),
                "cx": round((x1 + x2) * 0.5, 3),
                "cz": round((z1 + z2) * 0.5, 3),
                "wFt": op["wFt"],
                "hFt": op["hFt"],
                "sillFt": op["sillFt"],
                "headFt": op["headFt"],
                "family": op["family"],
                "size": op["size"],
                "label": op["label"],
                "facingLabel": op["facingLabel"],
            })
            continue

        x1, z1 = svg_to_3d(op["x1"], op["y1"])
        x2, z2 = svg_to_3d(op["x2"], op["y2"])
        # Convert normal (nx_svg, ny_svg) -> (nx_3d = ny_svg, nz_3d = -nx_svg)
        nx3 = round(op["ny"], 4)
        nz3 = round(-op["nx"], 4)
        floor_tag = "adu" if op["room"].startswith("adu") else op["floor"]
        out.append({
            "id": op["id"],
            "mark": op["mark"],
            "floor": floor_tag,
            "room": op["room"],
            "isSkylight": False,
            "isDoor": bool(op["isDoor"]),
            "x1": x1, "z1": z1,
            "x2": x2, "z2": z2,
            "cx": round((x1 + x2) * 0.5, 3),
            "cz": round((z1 + z2) * 0.5, 3),
            "nx": nx3, "nz": nz3,
            "wFt": op["wFt"],
            "hFt": op["hFt"],
            "sillFt": op["sillFt"],
            "headFt": op["headFt"],
            "family": op["family"],
            "size": op["size"],
            "label": op["label"],
            "facingLabel": op["facingLabel"],
        })
    return out


def build_rooms_directory():
    """
    Complete 25-room & closet directory across First Floor, Second Floor, and ADU
    with exact Master SVG centroids -> 3D coordinates!
    """
    raw_rooms = [
        # === SECOND FLOOR (A2.1 — y = +11.69 ft) ===
        {"id": "laundry",       "floor": "second", "name": "Laundry Room",      "sub": "WASH · DRY · Hamper · W.H. · D203", "sx": 1762, "sy": 834, "lookSx": 1808, "lookSy": 728, "ceil": "9'-0\""},
        {"id": "primary-clst",  "floor": "second", "name": "Primary Closet",    "sub": "9'×2' Win O · Pocket D206/207/208",  "sx": 1205, "sy": 602, "lookSx": 1480, "lookSy": 578, "ceil": "9'-0\"", "lookPitch": 5.55},
        {"id": "primary-bdrm",  "floor": "second", "name": "Primary Bedroom",   "sub": "Vaulted · Win M,M,N · D207/208/209", "sx": 1320, "sy": 790, "lookSx": 1220, "lookSy": 840, "ceil": "Vaulted"},
        {"id": "bath-3",        "floor": "second", "name": "Primary Bath (3)",  "sub": "Tub · Dbl Shower · Win P · Sky T",   "sx": 1590, "sy": 720, "lookSx": 1590, "lookSy": 580, "ceil": "9'-0\""},
        {"id": "bath-3-wc",     "floor": "second", "name": "Primary WC",        "sub": "Win Q · Shelving · Door 205",        "sx": 1716, "sy": 625, "lookSx": 1716, "lookSy": 545, "ceil": "9'-0\""},
        {"id": "bath-2",        "floor": "second", "name": "Bath 2 (Game)",     "sub": "Win R · Shower · D201 & Clst D202",  "sx": 1825, "sy": 635, "lookSx": 1800, "lookSy": 545, "ceil": "9'-0\""},
        {"id": "bath-2-clst",   "floor": "second", "name": "Bath 2 Closet",     "sub": "Double Door 202",                    "sx": 1865, "sy": 585, "lookSx": 1890, "lookSy": 585, "ceil": "9'-0\"", "isCloset": True},
        {"id": "game-room",     "floor": "second", "name": "Game Room",         "sub": "9' Flat · Win I×4, J, K, S · D200",  "sx": 2045, "sy": 705, "lookSx": 2160, "lookSy": 705, "ceil": "9'-0\""},
        {"id": "hallway-2",     "floor": "second", "name": "2nd Fl Hallway",    "sub": "Win K, L · D200/203/204/209",        "sx": 1715, "sy": 883, "lookSx": 1880, "lookSy": 883, "ceil": "9'-5\""},

        # === FIRST FLOOR (A2.0 — y = 0.0 ft) ===
        {"id": "entry",         "floor": "first",  "name": "Front Entry & Stair","sub": "Door 100 · Curved Stair UP · D107", "sx": 2110, "sy": 745, "lookSx": 2030, "lookSy": 830, "ceil": "10'-0\""},
        {"id": "stair-clst",    "floor": "first",  "name": "Under-Stair Clst",  "sub": "Angled Door 107",                    "sx": 2064, "sy": 885, "lookSx": 2064, "lookSy": 918, "ceil": "Sloped", "isCloset": True},
        {"id": "reading-nook",  "floor": "first",  "name": "Reading Nook",      "sub": "Glass Blocks V×2 · Linear FP",       "sx": 2165, "sy": 995, "lookSx": 2245, "lookSy": 960, "ceil": "10'-0\""},
        {"id": "powder",        "floor": "first",  "name": "Pool / Powder Bath","sub": "Pocket D104 · Pool D105 · Win V",    "sx": 2020, "sy": 1022,"lookSx": 1975, "lookSy": 1015,"ceil": "10'-0\""},
        {"id": "office",        "floor": "first",  "name": "Study / Office",    "sub": "Arched D101 · Pocket D102 · Win A,G","sx": 2075, "sy": 500, "lookSx": 2005, "lookSy": 420, "ceil": "9'-0\""},
        {"id": "bath-1",        "floor": "first",  "name": "Office Bath (1)",   "sub": "Win F · Walk-In Shower · Clst D103", "sx": 1895, "sy": 480, "lookSx": 1825, "lookSy": 480, "ceil": "9'-0\""},
        {"id": "bath-1-clst",   "floor": "first",  "name": "Hall Closet 103",   "sub": "Double Door 103",                    "sx": 1930, "sy": 405, "lookSx": 1930, "lookSy": 435, "ceil": "9'-0\"", "isCloset": True},
        {"id": "living",        "floor": "first",  "name": "Living Room",       "sub": "12'×10' Pool Doors 108 · Win E",     "sx": 1785, "sy": 725, "lookSx": 1785, "lookSy": 910, "ceil": "10'-0\""},
        {"id": "kitchen",       "floor": "first",  "name": "Kitchen",           "sub": "10'-4\" Island · DW · Ref · Oven",   "sx": 1515, "sy": 690, "lookSx": 1465, "lookSy": 620, "ceil": "10'-0\""},
        {"id": "dining",        "floor": "first",  "name": "Dining Bay",        "sub": "Curved Win D×4 · Win C · Door 109",  "sx": 1485, "sy": 965, "lookSx": 1430, "lookSy": 1035,"ceil": "10'-0\""},
        {"id": "mud-room",      "floor": "first",  "name": "Mud Room & Kennels","sub": "D110/111/112 · Win U · Dog Kennel",  "sx": 1268, "sy": 615, "lookSx": 1268, "lookSy": 550, "ceil": "10'-0\""},
        {"id": "screened-patio","floor": "first",  "name": "Screened Patio",    "sub": "D109 · Screen D110 · Electric FP",   "sx": 1270, "sy": 805, "lookSx": 1320, "lookSy": 910, "ceil": "10'-0\""},
        {"id": "garage",        "floor": "first",  "name": "2-Car Garage",      "sub": "16' Door 113 · D112 · Carport D114", "sx": 950,  "sy": 725, "lookSx": 950,  "lookSy": 910, "ceil": "9'-0\""},

        # === DETACHED ADU (A2.0 — y = -1.5 ft) ===
        {"id": "adu-living",    "floor": "adu",    "name": "ADU Living & Kit.", "sub": "D300/301 · Win V×2 · W/D Clst D302", "sx": 310,  "sy": 800, "lookSx": 230,  "lookSy": 880, "ceil": "10'-0\""},
        {"id": "adu-wd",        "floor": "adu",    "name": "ADU W/D Laundry",   "sub": "2-in-1 W/D · Door 302",              "sx": 208,  "sy": 618, "lookSx": 208,  "lookSy": 654, "ceil": "10'-0\"", "isCloset": True},
        {"id": "adu-bdrm",      "floor": "adu",    "name": "ADU Bedroom",       "sub": "D303 · Closet D304 · Win B×2, G×2",  "sx": 285,  "sy": 485, "lookSx": 215,  "lookSy": 430, "ceil": "10'-0\""},
        {"id": "adu-bath",      "floor": "adu",    "name": "ADU Bath & Linen",  "sub": "D306 · Linen D305 · Clerestory H",   "sx": 445,  "sy": 470, "lookSx": 445,  "lookSy": 395, "ceil": "10'-0\""},
    ]

    out = []
    for r in raw_rooms:
        wx, wz = svg_to_3d(r["sx"], r["sy"])
        lx, lz = svg_to_3d(r["lookSx"], r["lookSy"])
        base_y = 11.69 if r["floor"] == "second" else (-1.5 if r["floor"] == "adu" else 0.0)
        out.append({
            "id": r["id"],
            "floor": r["floor"],
            "name": r["name"],
            "sub": r["sub"],
            "ceil": r["ceil"],
            "isCloset": bool(r.get("isCloset", False)),
            "wx": wx,
            "wy": base_y,
            "wz": wz,
            "eyePos": [wx, round(base_y + 5.25, 2), wz],
            "eyeLook": [lx, round(base_y + r.get("lookPitch", 4.85), 2), lz],
        })
    return out


def build_exact_slabs():
    """
    Build exact floor slab outer boundaries (matching curved walls!) + 2nd-floor stairwell hole.
    """
    # 1. Main 1st Floor + Screened Patio + Garage Slab (outer boundary in Master SVG coords)
    # Follows exact exterior perimeter including curved Dining bay, curved Reading Nook NE corner, and curved Office notch!
    pts_f1 = [
        (736.0, 525.0),
        (1804.6, 525.0),
        (1804.6, 425.3),
        (1892.0, 425.3),
        (1892.0, 376.2),
        (2165.3, 376.2),
        (2165.3, 520.0),
    ]
    # Curved NW Office-to-Entry corner around (2165.3, 529.5) -> (2201.3, 563.9)
    for k in range(7):
        a = math.radians(-90 + k * 15)
        pts_f1.append((2165.3 + 36.0 * math.cos(a), 563.9 + 36.0 * math.sin(a)))
    pts_f1.extend([
        (2201.3, 668.0),
        (2258.0, 668.0),
        (2258.0, 1020.0),
    ])
    # Curved NE Reading Nook corner: center=(2200.0, 1015.0), R=58 -> wraps cleanly from (2258, 1015) to (2200, 1073)
    for k in range(1, 8):
        a = math.radians(k * (90.0 / 7.0))
        pts_f1.append((2200.0 + 58.0 * math.cos(a), 1015.0 + 58.0 * math.sin(a)))
    pts_f1.extend([
        (1962.0, 1073.0),
        (1962.0, 923.0),
        (1614.0, 923.0),
        (1614.0, 1076.0),
        (1504.6, 1076.0),
    ])
    # Curved Dining Bay: center=(1504.6, 948.4), R=127.6, angle 90° -> 180°
    for k in range(1, 13):
        a = math.radians(90.0 + k * (90.0 / 12.0))
        pts_f1.append((1504.6 + 127.6 * math.cos(a), 948.4 + 127.6 * math.sin(a)))
    pts_f1.extend([
        (1377.0, 923.0),
        (736.0, 923.0),
    ])
    poly_f1 = Polygon(pts_f1).buffer(0)

    # 2. Detached ADU Slab (outer boundary including curved SE corner!)
    pts_adu = [
        (171.2, 372.3),
        (500.0, 372.3),
        (500.0, 926.0),
        (425.0, 926.0),
        (425.0, 964.0),
        (232.0, 964.0),
    ]
    # Curved SE corner of ADU: center=(232.0, 903.0), R=61.0, angle 90° -> 180°
    for k in range(1, 9):
        a = math.radians(90.0 + k * (90.0 / 8.0))
        pts_adu.append((232.0 + 61.0 * math.cos(a), 903.0 + 61.0 * math.sin(a)))
    poly_adu = Polygon(pts_adu).buffer(0)

    # 3. Second Floor Slab with EXACT STAIRWELL CUTOUT HOLE!
    # Outer: x = 1149.2..2201.3, y = 524.3..923.2 with curved SE corner (center=(1216.7, 855.7), R=67.5)
    pts_f2 = [
        (1149.2, 524.3),
        (2165.3, 524.3),
    ]
    for k in range(7):
        a = math.radians(-90 + k * 15)
        pts_f2.append((2165.3 + 36.0 * math.cos(a), 560.3 + 36.0 * math.sin(a)))
    pts_f2.extend([
        (2201.3, 923.2),
        (1216.7, 923.2),
    ])
    for k in range(1, 9):
        a = math.radians(90.0 + k * (90.0 / 8.0))
        pts_f2.append((1216.7 + 67.5 * math.cos(a), 855.7 + 67.5 * math.sin(a)))

    # Stairwell cutout in 2nd-floor slab: x = 1956.8..2190.8, y = 852.7..912.3!
    stair_hole = sbox(1956.8, 852.7, 2190.8, 912.3)
    poly_f2 = Polygon(pts_f2).buffer(0).difference(stair_hole)

    return {
        "firstMain": poly_to_3d_dict(poly_f1),
        "adu": poly_to_3d_dict(poly_adu),
        "second": poly_to_3d_dict(poly_f2),
        "stairwell": {
            "xMin": svg_to_3d(1956.8, 852.7)[0],
            "xMax": svg_to_3d(1956.8, 912.3)[0],
            "zNorth": svg_to_3d(2190.8, 852.7)[1],
            "zSouth": svg_to_3d(1956.8, 852.7)[1],
            "landingZNorth": svg_to_3d(2248.0, 852.7)[1],
        },
    }


def render_slab_blueprint_png(svg_path, out_png, vx, vy, vw, vh, px_w, px_h):
    """
    Re-wrap the privacy-scrubbed floorplan SVG with exact viewBox=(vx, vy, vw, vh)
    and crisp warm-ivory blueprint styling, then rasterize via rsvg-convert!
    """
    txt = Path(svg_path).read_text()
    # Replace root viewBox and soften background / dim lines so it looks crisp & architectural on 3D floors
    txt = re.sub(r'viewBox="[^"]+"', f'viewBox="{vx} {vy} {vw} {vh}"', txt, count=1)
    txt = txt.replace("background:#faf8f4", "background:#f5f2eb")
    txt = txt.replace(".s-dim{stroke:#8b9096}", ".s-dim{stroke:#b8bcc2;stroke-opacity:0.55}")
    tmp_svg = f"/tmp/_slab_{Path(out_png).stem}.svg"
    Path(tmp_svg).write_text(txt)
    subprocess.check_call([
        "rsvg-convert",
        "-b", "#f5f2eb",
        "-w", str(px_w),
        "-h", str(px_h),
        tmp_svg,
        "-o", out_png,
    ])
    # Convert to optimized RGB PNG (or crisp high-contrast PNG) to keep size lean
    im = Image.open(out_png).convert("RGB")
    im.save(out_png, optimize=True)
    return {"vx": vx, "vy": vy, "vw": vw, "vh": vh, "pxW": px_w, "pxH": px_h}


def main():
    repo_dir = Path("/home/antigravity/mikegofficial/3d-render")
    assets_dir = repo_dir / "assets"
    assets_dir.mkdir(exist_ok=True)

    f1_svg = "/tmp/latest_fp_layers/first.svg"
    f2_svg = "/tmp/latest_fp_layers/second.svg"
    win_js = "/home/antigravity/mikegofficial/house-floorplan/layers/windows-data.js"

    # 1. Extract 100% exact CAD wall polygons
    f1_polys = extract_wall_polygons(f1_svg, 0.0, 0.0)
    f2_polys = extract_wall_polygons(f2_svg, -16.44, -98.58)

    # Split 1st floor walls into ADU (x_svg < 600) vs Main/Garage/Office/Dining
    adu_walls, main1_walls = [], []
    for p in f1_polys:
        if p.centroid.x < 600.0:
            adu_walls.append(poly_to_3d_dict(p))
        else:
            main1_walls.append(poly_to_3d_dict(p))
    main2_walls = [poly_to_3d_dict(p) for p in f2_polys]

    # 2. Extract Slabs, Doors, Windows, Rooms
    slabs = build_exact_slabs()
    doors = build_doors_3d()
    windows = build_windows_3d(win_js)
    rooms = build_rooms_directory()

    # 3. Render Aligned CAD Blueprint Floor Textures
    uv_first = render_slab_blueprint_png(
        f1_svg, str(assets_dir / "plan-first.png"),
        vx=150.0, vy=360.0, vw=2130.0, vh=730.0,
        px_w=3408, px_h=1168,
    )
    uv_second = render_slab_blueprint_png(
        f2_svg, str(assets_dir / "plan-second.png"),
        vx=1130.0, vy=505.0, vw=1095.0, vh=435.0,
        px_w=2409, px_h=957,
    )

    # 4. Render visual verification sheet (/tmp/verify_full_3d_extract.png)
    W, H = 2200, 1520
    im = Image.new("RGB", (W, H), (248, 246, 242))
    dr = ImageDraw.Draw(im)

    def draw_floor_panel(y_off, wall_list, floor_keys, title):
        def to_px(wx, wz):
            sx = X_ORIGIN - wz * SCALE
            sy = Y_ORIGIN + wx * SCALE
            return (sx - 140.0, sy - 340.0 + y_off)

        for w in wall_list:
            dr.polygon([to_px(p[0], p[1]) for p in w["outer"]], fill=(34, 62, 52), outline=(15, 30, 24))
            for h in w["holes"]:
                dr.polygon([to_px(p[0], p[1]) for p in h], fill=(248, 246, 242), outline=(15, 30, 24))
        for op in windows:
            if op["floor"] in floor_keys and not op["isDoor"] and not op["isSkylight"]:
                dr.line([to_px(op["x1"], op["z1"]), to_px(op["x2"], op["z2"])], fill=(14, 150, 235), width=5)
        for d in doors:
            if d["floor"] in floor_keys:
                dr.line([to_px(d["x1"], d["z1"]), to_px(d["x2"], d["z2"])], fill=(235, 125, 20), width=5)
        for rm in rooms:
            if rm["floor"] in floor_keys:
                px, py = to_px(rm["wx"], rm["wz"])
                dr.ellipse([px - 5, py - 5, px + 5, py + 5], fill=(210, 35, 65))
                dr.text((px + 7, py - 6), rm["name"], fill=(20, 22, 26))

    draw_floor_panel(0, main1_walls + adu_walls, ("first", "adu"), "FIRST FLOOR + ADU")
    draw_floor_panel(760, main2_walls, ("second",), "SECOND FLOOR")
    im.save("/tmp/verify_full_3d_extract.png")

    bundle = {
        "transform": {"xOrigin": X_ORIGIN, "yOrigin": Y_ORIGIN, "scale": SCALE},
        "blueprintUV": {"first": uv_first, "second": uv_second},
        "slabs": slabs,
        "walls": {
            "firstMain": main1_walls,
            "adu": adu_walls,
            "second": main2_walls,
        },
        "doors": doors,
        "windows": windows,
        "rooms": rooms,
    }

    out_js = repo_dir / "plan-3d-data.js"
    with open(out_js, "w") as f:
        f.write("window.PLAN_3D_DATA = ")
        json.dump(bundle, f, separators=(",", ":"))
        f.write(";\n")

    print(f"Wrote {out_js} ({out_js.stat().st_size / 1024:.1f} KB)")
    print(f"  main1_walls={len(main1_walls)}, adu_walls={len(adu_walls)}, main2_walls={len(main2_walls)}")
    print(f"  doors={len(doors)}, windows={len(windows)}, rooms={len(rooms)}")
    print(f"  plan-first.png={(assets_dir/'plan-first.png').stat().st_size/1024:.1f} KB")
    print(f"  plan-second.png={(assets_dir/'plan-second.png').stat().st_size/1024:.1f} KB")


if __name__ == "__main__":
    main()
