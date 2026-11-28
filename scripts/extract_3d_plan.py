#!/usr/bin/env python3
"""
Compile 100% exact CAD floorplan geometry (walls with boolean window/door cutouts,
slabs, stairwell cutout, all 33 doors, all 45 windows/skylight, all 26 rooms/closets,
and CAD-calibrated 3D furniture/fixtures) + aligned CAD blueprint slab textures
into plan-3d-data.js and assets/plan-{first,second}.png.

Coordinate Mapping (18.0 Master SVG units = 1'-0", orientation-preserving right-handed 3D):
  wx =  (y_svg - 720.0) / 18.0   (+X = East Pool Courtyard, -X = West Driveway)
  wz = -(x_svg - 1350.0) / 18.0  (-Z = North Street Front,  +Z = South Rear ADU)
  wy =  Elevation above 1st Fl   (0.0 = 1st Fl, -1.5 = ADU, +11.69 = 2nd Fl)
"""
import json
import math
import re
import subprocess
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path
from PIL import Image, ImageDraw
from shapely import affinity, snap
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


def svg_box_to_3d(sx1, sy1, sx2, sy2):
    """
    Convert an axis-aligned Master SVG rectangle (sx1..sx2, sy1..sy2) into
    exact 3D center (wx, wz) and 3D extents (sizeX along wx, sizeZ along wz) —
    mathematically eliminating any X/Z axis swap!
    """
    x_a, z_a = svg_to_3d(sx1, sy1)
    x_b, z_b = svg_to_3d(sx2, sy2)
    return {
        "cx": round((x_a + x_b) * 0.5, 3),
        "cz": round((z_a + z_b) * 0.5, 3),
        "wX": round(abs(x_b - x_a), 3),
        "dZ": round(abs(z_b - z_a), 3),
        "sx1": sx1, "sy1": sy1, "sx2": sx2, "sy2": sy2,
    }


def flat_slot_polygon(x1, y1, x2, y2, half_perp):
    """Exact rectangular punch across a wall opening with flat square jamb ends."""
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    if L < 1e-4:
        return Point(x1, y1).buffer(half_perp)
    nx, ny = -dy / L * half_perp, dx / L * half_perp
    return Polygon([
        (x1 + nx, y1 + ny),
        (x2 + nx, y2 + ny),
        (x2 - nx, y2 - ny),
        (x1 - nx, y1 - ny),
    ])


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


def extract_wall_polygons(svg_path, tx=0.0, ty=0.0, extra_boxes=None, subtract_polys=None):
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
    wall_polys = list(fw_polys) + (extra_boxes or [])
    for p in raw_polys:
        if p.area < 8.0:
            continue
        if p.buffer(-22.0).is_empty and (p.area / p.length) < 8.2:
            wall_polys.append(p)

    clean_union = unary_union(wall_polys).buffer(0.08).buffer(-0.08)
    if subtract_polys:
        cut_union = unary_union(subtract_polys)
        clean_union = clean_union.difference(cut_union).buffer(0.02).buffer(-0.02)

    final_polys = list(clean_union.geoms) if hasattr(clean_union, "geoms") else [clean_union]
    return [p.simplify(0.20, preserve_topology=True) for p in final_polys if p.area >= 6.0]


def poly_to_3d_dict(poly):
    ext = [list(svg_to_3d(x, y)) for x, y in list(poly.exterior.coords)[:-1]]
    holes = [
        [list(svg_to_3d(x, y)) for x, y in list(ring.coords)[:-1]]
        for ring in poly.interiors
        if Polygon(ring).area >= 6.0
    ]
    return {"outer": ext, "holes": holes}


def raw_doors_master_svg():
    return [
        # === FIRST FLOOR DOORS & ARCHWAYS (A2.0 & A2.3) ===
        {"mark": "100", "floor": "first", "x1": 2253.0, "y1": 686.8, "x2": 2253.0, "y2": 773.8, "thick": 0.50,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.95, "style": "entry_100", "swing": -1,
         "label": "Front Entry Door w/ 2' Sidelite & Transom", "size": "3'-0\" × 8'-0\" (+2' Lites)"},
        {"mark": "101", "floor": "first", "x1": 1981.6, "y1": 649.0, "x2": 2035.6, "y2": 649.0, "thick": 2.75,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.95, "style": "arched_swing", "swing": -1,
         "cutBox": (1981.4, 622.0, 2035.8, 673.5),
         "label": "Arched Walnut Study Door (33\" Deep Archway)", "size": "3'-0\" × 8'-0\" ARCH"},
        {"mark": "102", "floor": "first", "x1": 1971.4, "y1": 441.4, "x2": 1971.4, "y2": 486.4, "thick": 0.42,
         "wFt": 2.5, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.3, "style": "pocket", "swing": 1,
         "label": "Study-to-Bath 1 Pocket Door", "size": "2'-6\" × 8'-0\" POCKET"},
        {"mark": "103", "floor": "first", "x1": 1903.1, "y1": 432.5, "x2": 1957.1, "y2": 432.5, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.3, "style": "double", "swing": 1,
         "label": "Bath 1 Hallway Double Closet Door", "size": "3'-0\" × 8'-0\" DBL"},
        {"mark": "104", "floor": "first", "x1": 1995.4, "y1": 979.9, "x2": 2049.4, "y2": 979.9, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.95, "style": "pocket", "swing": -1,
         "label": "Pool / Powder Bath Pocket Door w/ Transom", "size": "3'-0\" × 8'-0\" POCKET"},
        {"mark": "105", "floor": "first", "x1": 1966.2, "y1": 987.0, "x2": 1966.2, "y2": 1032.0, "thick": 0.95,
         "wFt": 2.5, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.95, "style": "ext_swing", "swing": -1,
         "label": "Exterior Pool Bath Door w/ Transom", "size": "2'-6\" × 8'-0\" + TR"},
        {"mark": "107", "floor": "first", "x1": 2046.4, "y1": 917.6, "x2": 2082.4, "y2": 917.6, "thick": 0.54,
         "wFt": 2.0, "hFt": 6.67, "transomFt": 6.67, "ceilFt": 10.95, "style": "swing", "swing": 1,
         "label": "Under-Stair Storage Closet Door", "size": "2'-0\" × 6'-8\" ANGLED"},
        {"mark": "108", "floor": "first", "x1": 1676.7, "y1": 917.7, "x2": 1892.7, "y2": 917.7, "thick": 0.55,
         "wFt": 12.0, "hFt": 10.0, "transomFt": 10.0, "ceilFt": 10.95, "style": "arched_triple", "swing": 1,
         "label": "12'×10' Arched Courtyard Glass Doors", "size": "12'-0\" × 10'-0\""},
        {"mark": "109", "floor": "first", "x1": 1381.5, "y1": 834.0, "x2": 1381.5, "y2": 888.0, "thick": 0.58,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.95, "style": "ext_swing", "swing": -1,
         "label": "Dining-to-Screened-Patio Full-Lite Door", "size": "3'-0\" × 8'-0\" + TR"},
        {"mark": "110", "floor": "first", "x1": 1381.9, "y1": 579.8, "x2": 1381.9, "y2": 636.8, "thick": 0.54,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.95, "style": "double", "swing": -1,
         "label": "Kitchen-to-Mud-Room Double Door w/ Transom", "size": "3'-0\" × 8'-0\" DBL"},
        {"mark": "110S", "floor": "first", "x1": 1305.8, "y1": 918.5, "x2": 1359.8, "y2": 918.5, "thick": 0.42,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 9.8, "style": "screen", "swing": 1,
         "label": "Screened Patio Courtyard Screen Door", "size": "3'-0\" × 8'-0\" SCREEN"},
        {"mark": "111", "floor": "first", "x1": 1326.1, "y1": 529.5, "x2": 1374.1, "y2": 529.5, "thick": 0.58,
         "wFt": 2.5, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.95, "style": "ext_swing", "swing": -1,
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
        {"mark": "ARCH", "floor": "first", "x1": 1981.6, "y1": 886.0, "x2": 2035.6, "y2": 886.0, "thick": 4.25,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 8.0, "ceilFt": 10.95, "style": "open_arch", "swing": 0,
         "cutBox": (1981.4, 849.0, 2035.8, 924.5),
         "label": "East Deep Fluted-Walnut Archway (51\" Deep)", "size": "3'-0\" × 8'-0\" ARCH"},

        # === DETACHED ADU DOORS (A2.0 & A2.3, FFE = -1.5 ft) ===
        {"mark": "300", "floor": "adu", "x1": 430.7, "y1": 923.5, "x2": 484.7, "y2": 923.5, "thick": 0.58,
         "wFt": 3.0, "hFt": 8.0, "transomFt": 10.0, "ceilFt": 10.3, "style": "ext_swing", "swing": -1,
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
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "swing", "swing": 1,
         "label": "Game Room / Stair Hall Door w/ Transom", "size": "2'-8\" × 6'-8\" + TR"},
        {"mark": "201", "floor": "second", "x1": 1890.4, "y1": 647.3, "x2": 1890.4, "y2": 692.3, "thick": 0.42,
         "wFt": 2.5, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "swing", "swing": 1,
         "label": "Game Room Bath (Bath 2) Door w/ Transom", "size": "2'-6\" × 6'-8\" + TR"},
        {"mark": "202", "floor": "second", "x1": 1890.4, "y1": 558.3, "x2": 1890.4, "y2": 612.3, "thick": 0.42,
         "wFt": 3.0, "hFt": 6.67, "transomFt": 6.67, "ceilFt": 9.25, "style": "double", "swing": 1,
         "label": "Bath 2 Closet Double Door", "size": "3'-0\" × 6'-8\" DBL"},
        {"mark": "203", "floor": "second", "x1": 1748.5, "y1": 849.0, "x2": 1802.5, "y2": 849.0, "thick": 0.42,
         "wFt": 3.0, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "swing", "swing": -1,
         "label": "2nd-Floor Laundry Room Door w/ Transom", "size": "3'-0\" × 6'-8\" + TR"},
        {"mark": "204", "floor": "second", "x1": 1620.5, "y1": 849.0, "x2": 1668.5, "y2": 849.0, "thick": 0.42,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "pocket", "swing": -1,
         "label": "Primary Bath (Bath 3) Pocket Door w/ Transom", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "205", "floor": "second", "x1": 1685.7, "y1": 605.5, "x2": 1685.7, "y2": 653.5, "thick": 0.54,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "swing", "swing": 1,
         "label": "Primary Bath Private WC Door w/ Transom", "size": "2'-8\" × 6'-8\" + TR"},
        {"mark": "206", "floor": "second", "x1": 1494.5, "y1": 600.3, "x2": 1494.5, "y2": 648.3, "thick": 0.54,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "pocket", "swing": -1,
         "label": "Primary Bath-to-Primary-Closet Pocket Door", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "207", "floor": "second", "x1": 1430.4, "y1": 664.2, "x2": 1478.4, "y2": 664.2, "thick": 0.42,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 6.67, "ceilFt": 9.25, "style": "pocket", "swing": -1,
         "label": "Primary Closet North Pocket Door", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "208", "floor": "second", "x1": 1170.9, "y1": 664.2, "x2": 1218.9, "y2": 664.2, "thick": 0.42,
         "wFt": 2.67, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "pocket", "swing": -1,
         "label": "Primary Closet South Pocket Door w/ Transom", "size": "2'-8\" × 6'-8\" POCKET"},
        {"mark": "209", "floor": "second", "x1": 1494.5, "y1": 855.5, "x2": 1494.5, "y2": 909.5, "thick": 0.54,
         "wFt": 3.0, "hFt": 6.67, "transomFt": 8.17, "ceilFt": 9.25, "style": "swing", "swing": -1,
         "label": "Primary Bedroom Entry Door w/ Transom", "size": "3'-0\" × 6'-8\" + TR"},
    ]


def build_doors_3d(raw_doors):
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
    raw_openings = data["openings"]
    for op in raw_openings:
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
    return out, raw_openings


def build_cad_calibrated_fixtures():
    """
    100% CAD-calibrated 3D furniture, cabinetry, islands, appliances, plumbing fixtures,
    and closet shelving — every single bounding box (sx1, sy1, sx2, sy2) measured directly
    off the calibrated Master SVG coordinate grids of A2.0 and A2.1!
    """
    raw = [
        # =====================================================================
        # SECOND FLOOR (A2.1 — FFE = +11.69 ft)
        # =====================================================================
        # Primary Closet (Doors 206, 207, 208 + Window O at 7' sill)
        {"floor": "second", "kind": "shelf_rod",  "mat": "closetShelf",   "sx1": 1160, "sy1": 535, "sx2": 1488, "sy2": 556, "y0": 0.0,  "h": 6.5},
        {"floor": "second", "kind": "dresser",    "mat": "closetShelf",   "sx1": 1230, "sy1": 640, "sx2": 1412, "sy2": 660, "y0": 0.0,  "h": 3.0},

        # Primary Bedroom (King Bed, Nightstands, East Media Console)
        {"floor": "second", "kind": "bed",        "mat": "upholsteryCream","sx1": 1255, "sy1": 668, "sx2": 1385, "sy2": 785, "y0": 0.0, "h": 1.85},
        {"floor": "second", "kind": "headboard",  "mat": "darkWalnut",    "sx1": 1253, "sy1": 668, "sx2": 1387, "sy2": 676, "y0": 0.0,  "h": 3.6},
        {"floor": "second", "kind": "nightstand", "mat": "darkWalnut",    "sx1": 1220, "sy1": 668, "sx2": 1250, "sy2": 696, "y0": 0.0,  "h": 1.9},
        {"floor": "second", "kind": "nightstand", "mat": "darkWalnut",    "sx1": 1390, "sy1": 668, "sx2": 1420, "sy2": 696, "y0": 0.0,  "h": 1.9},
        {"floor": "second", "kind": "credenza",   "mat": "darkWalnut",    "sx1": 1275, "sy1": 885, "sx2": 1370, "sy2": 911, "y0": 0.0,  "h": 2.2},

        # Primary Bath / Bath 3 (72" Clawfoot Tub, Double Vanity + Makeup Return, Double Shower Bench)
        {"floor": "second", "kind": "tub",        "mat": "infinitiBlack", "sx1": 1626, "sy1": 668, "sx2": 1676, "sy2": 774, "y0": 0.0,  "h": 2.15},
        {"floor": "second", "kind": "vanity_top", "mat": "warmWalnut",    "sx1": 1500, "sy1": 652, "sx2": 1533, "sy2": 844, "y0": 0.4,  "h": 2.45},
        {"floor": "second", "kind": "vanity_top", "mat": "warmWalnut",    "sx1": 1533, "sy1": 810, "sx2": 1598, "sy2": 844, "y0": 0.4,  "h": 2.15},
        {"floor": "second", "kind": "bench",      "mat": "porcelain",     "sx1": 1525, "sy1": 536, "sx2": 1655, "sy2": 558, "y0": 0.0,  "h": 1.55},
        {"floor": "second", "kind": "glass",      "mat": "glassClear",    "sx1": 1520, "sy1": 589, "sx2": 1660, "sy2": 593, "y0": 0.0,  "h": 8.0},

        # Primary WC (Door 205)
        {"floor": "second", "kind": "toilet",     "mat": "porcelain",     "sx1": 1702, "sy1": 537, "sx2": 1726, "sy2": 575, "y0": 0.0,  "h": 1.55},

        # 2nd-Floor Laundry Room (Door 203 — WASH, DRY, Folding Top, Upper Cabs, UC Hamper, W.H.)
        {"floor": "second", "kind": "washer",     "mat": "applianceWhite","sx1": 1786, "sy1": 709, "sx2": 1833, "sy2": 754, "y0": 0.0,  "h": 2.95, "front": "+X"},
        {"floor": "second", "kind": "dryer",      "mat": "applianceWhite","sx1": 1836, "sy1": 709, "sx2": 1884, "sy2": 754, "y0": 0.0,  "h": 2.95, "front": "+X"},
        {"floor": "second", "kind": "counter",    "mat": "avocatus",      "sx1": 1749, "sy1": 708, "sx2": 1885, "sy2": 755, "y0": 2.96, "h": 0.14},
        {"floor": "second", "kind": "upper_cab",  "mat": "closetShelf",   "sx1": 1749, "sy1": 708, "sx2": 1885, "sy2": 730, "y0": 5.6,  "h": 2.4},
        {"floor": "second", "kind": "vanity_top", "mat": "closetShelf",   "sx1": 1692, "sy1": 744, "sx2": 1728, "sy2": 844, "y0": 0.0,  "h": 2.95},
        {"floor": "second", "kind": "wh_tank",    "mat": "applianceWhite","sx1": 1868, "sy1": 808, "sx2": 1885, "sy2": 842, "y0": 0.0,  "h": 5.2},

        # Bath 2 (Door 201) & Bath 2 Closet (Door 202)
        {"floor": "second", "kind": "glass",      "mat": "glassBlock",    "sx1": 1752, "sy1": 587, "sx2": 1842, "sy2": 592, "y0": 0.0,  "h": 8.0},
        {"floor": "second", "kind": "toilet",     "mat": "porcelain",     "sx1": 1756, "sy1": 606, "sx2": 1796, "sy2": 632, "y0": 0.0,  "h": 1.55},
        {"floor": "second", "kind": "vanity_top", "mat": "darkWalnut",    "sx1": 1752, "sy1": 648, "sx2": 1785, "sy2": 698, "y0": 0.35, "h": 2.45},
        {"floor": "second", "kind": "shelf_rod",  "mat": "closetShelf",   "sx1": 1846, "sy1": 536, "sx2": 1886, "sy2": 558, "y0": 0.0,  "h": 6.2},

        # Game Room (L-Sectional Sofa + Dual-Monitor Workstation Desk + 2 Chairs)
        {"floor": "second", "kind": "sofa",       "mat": "darkWalnut",    "sx1": 1982, "sy1": 656, "sx2": 2168, "sy2": 708, "y0": 0.0,  "h": 1.55},
        {"floor": "second", "kind": "sofa",       "mat": "darkWalnut",    "sx1": 2104, "sy1": 595, "sx2": 2168, "sy2": 656, "y0": 0.0,  "h": 1.55},
        {"floor": "second", "kind": "sofa_back",  "mat": "darkWalnut",    "sx1": 1982, "sy1": 696, "sx2": 2168, "sy2": 708, "y0": 1.55, "h": 1.05},
        {"floor": "second", "kind": "desk",       "mat": "infinitiBlack", "sx1": 1974, "sy1": 805, "sx2": 2188, "sy2": 844, "y0": 2.35, "h": 0.18},
        {"floor": "second", "kind": "chair",      "mat": "fascia",        "sx1": 2014, "sy1": 782, "sx2": 2044, "sy2": 804, "y0": 0.0,  "h": 2.6},
        {"floor": "second", "kind": "chair",      "mat": "fascia",        "sx1": 2118, "sy1": 782, "sx2": 2148, "sy2": 804, "y0": 0.0,  "h": 2.6},

        # =====================================================================
        # FIRST FLOOR (A2.0 — FFE = 0.0 ft)
        # =====================================================================
        # Kitchen Center Waterfall Island (DW + Sink + Rounded Bar Overhang — EXACT CAD ALIGNMENT!)
        {"floor": "first",  "kind": "island_base","mat": "bnbBlack",      "sx1": 1496, "sy1": 650, "sx2": 1546, "sy2": 792, "y0": 0.0,  "h": 2.92},
        {"floor": "first",  "kind": "island_top", "mat": "avocatus",      "sx1": 1495, "sy1": 649, "sx2": 1572, "sy2": 826, "y0": 2.92, "h": 0.18, "roundEast": True},
        {"floor": "first",  "kind": "sink",       "mat": "infinitiBlack", "sx1": 1502, "sy1": 698, "sx2": 1528, "sy2": 744, "y0": 3.05, "h": 0.08},

        # Kitchen South Cooktop Run (sx=1387..1424, sy=650..816 — clears Patio Door 109!)
        {"floor": "first",  "kind": "vanity_top", "mat": "darkWalnut",    "sx1": 1387, "sy1": 650, "sx2": 1424, "sy2": 816, "y0": 0.0,  "h": 3.0},

        # Kitchen West Perimeter Run (Counter + Tall 36" Ref & Oven/Micro + Beverage Bar)
        {"floor": "first",  "kind": "vanity_top", "mat": "darkWalnut",    "sx1": 1387, "sy1": 535, "sx2": 1441, "sy2": 572, "y0": 0.0,  "h": 3.0},
        {"floor": "first",  "kind": "tall_cab",   "mat": "darkWalnut",    "sx1": 1441, "sy1": 535, "sx2": 1540, "sy2": 578, "y0": 0.0,  "h": 7.8},
        {"floor": "first",  "kind": "vanity_top", "mat": "darkWalnut",    "sx1": 1540, "sy1": 535, "sx2": 1642, "sy2": 572, "y0": 0.0,  "h": 3.0},

        # Mud Room Built-Ins (West Coats/Brooms/Dog Kennel + East Counter & 30" Ref — clears Doors 110, 111, 112!)
        {"floor": "first",  "kind": "tall_cab",   "mat": "closetShelf",   "sx1": 1161, "sy1": 535, "sx2": 1268, "sy2": 573, "y0": 0.0,  "h": 7.6},
        {"floor": "first",  "kind": "vanity_top", "mat": "warmWalnut",    "sx1": 1268, "sy1": 535, "sx2": 1316, "sy2": 573, "y0": 0.0,  "h": 3.0},
        {"floor": "first",  "kind": "vanity_top", "mat": "closetShelf",   "sx1": 1161, "sy1": 644, "sx2": 1326, "sy2": 681, "y0": 0.0,  "h": 3.0},
        {"floor": "first",  "kind": "tall_cab",   "mat": "applianceWhite","sx1": 1328, "sy1": 638, "sx2": 1375, "sy2": 681, "y0": 0.0,  "h": 6.2},

        # Screened Patio Furniture
        {"floor": "first",  "kind": "sofa",       "mat": "upholsteryCream","sx1": 1214, "sy1": 696, "sx2": 1321, "sy2": 736, "y0": 0.0, "h": 1.6},
        {"floor": "first",  "kind": "sofa",       "mat": "upholsteryCream","sx1": 1330, "sy1": 742, "sx2": 1370, "sy2": 820, "y0": 0.0, "h": 1.6},
        {"floor": "first",  "kind": "credenza",   "mat": "infinitiBlack", "sx1": 1161, "sy1": 746, "sx2": 1179, "sy2": 852, "y0": 0.0,  "h": 2.8},

        # Curved Dining Bay Oval Table (exact CAD ellipse rotated -38°)
        {"floor": "first",  "kind": "oval_table", "mat": "darkWalnut",    "sx1": 1428, "sy1": 942, "sx2": 1536, "sy2": 1036,"y0": 0.0,  "h": 2.5, "rotDeg": -38},

        # Living Room (North Sofa + End Table, East Sofa, Coffee Table, Angled Lounge Chair, West Fireplace Built-In)
        {"floor": "first",  "kind": "sofa",       "mat": "upholsteryCream","sx1": 1854, "sy1": 632, "sx2": 1916, "sy2": 776, "y0": 0.0, "h": 1.55},
        {"floor": "first",  "kind": "sofa_back",  "mat": "upholsteryCream","sx1": 1902, "sy1": 632, "sx2": 1916, "sy2": 776, "y0": 1.55,"h": 1.05},
        {"floor": "first",  "kind": "nightstand", "mat": "warmWalnut",    "sx1": 1854, "sy1": 780, "sx2": 1898, "sy2": 822, "y0": 0.0,  "h": 1.75},
        {"floor": "first",  "kind": "sofa",       "mat": "upholsteryCream","sx1": 1712, "sy1": 772, "sx2": 1848, "sy2": 830, "y0": 0.0, "h": 1.55},
        {"floor": "first",  "kind": "sofa_back",  "mat": "upholsteryCream","sx1": 1712, "sy1": 816, "sx2": 1848, "sy2": 830, "y0": 1.55,"h": 1.05},
        {"floor": "first",  "kind": "coffee_tbl", "mat": "warmWalnut",    "sx1": 1746, "sy1": 674, "sx2": 1824, "sy2": 738, "y0": 0.0,  "h": 1.35},
        {"floor": "first",  "kind": "rot_chair",  "mat": "warmWalnut",    "sx1": 1664, "sy1": 604, "sx2": 1710, "sy2": 650, "y0": 0.0,  "h": 2.2, "rotDeg": 45},
        {"floor": "first",  "kind": "credenza",   "mat": "wallArch",      "sx1": 1738, "sy1": 535, "sx2": 1868, "sy2": 552, "y0": 0.0,  "h": 2.4},

        # Bath 1 & Hall Closet 103
        {"floor": "first",  "kind": "glass",      "mat": "glassClear",    "sx1": 1867, "sy1": 436, "sx2": 1871, "sy2": 524, "y0": 0.0,  "h": 8.0},
        {"floor": "first",  "kind": "toilet",     "mat": "infinitiBlack", "sx1": 1882, "sy1": 486, "sx2": 1908, "sy2": 524, "y0": 0.0,  "h": 1.55},
        {"floor": "first",  "kind": "vanity_top", "mat": "warmWalnut",    "sx1": 1922, "sy1": 488, "sx2": 1966, "sy2": 524, "y0": 0.35, "h": 2.45},
        {"floor": "first",  "kind": "shelf_rod",  "mat": "closetShelf",   "sx1": 1903, "sy1": 384, "sx2": 1957, "sy2": 406, "y0": 0.0,  "h": 6.2},

        # Study / Office (West Sofa + End Tables, East Corner Desk + Chair)
        {"floor": "first",  "kind": "sofa",       "mat": "garmentMuted",  "sx1": 2008, "sy1": 388, "sx2": 2120, "sy2": 442, "y0": 0.0,  "h": 1.55},
        {"floor": "first",  "kind": "sofa_back",  "mat": "garmentMuted",  "sx1": 2008, "sy1": 388, "sx2": 2120, "sy2": 401, "y0": 1.55, "h": 1.0},
        {"floor": "first",  "kind": "nightstand", "mat": "darkWalnut",    "sx1": 1978, "sy1": 388, "sx2": 2004, "sy2": 418, "y0": 0.0,  "h": 1.8},
        {"floor": "first",  "kind": "nightstand", "mat": "darkWalnut",    "sx1": 2124, "sy1": 388, "sx2": 2152, "sy2": 418, "y0": 0.0,  "h": 1.8},
        {"floor": "first",  "kind": "desk",       "mat": "infinitiBlack", "sx1": 2044, "sy1": 574, "sx2": 2195, "sy2": 622, "y0": 2.35, "h": 0.18},
        {"floor": "first",  "kind": "desk",       "mat": "infinitiBlack", "sx1": 2152, "sy1": 528, "sx2": 2195, "sy2": 574, "y0": 2.35, "h": 0.18},
        {"floor": "first",  "kind": "chair",      "mat": "warmWalnut",    "sx1": 2076, "sy1": 546, "sx2": 2106, "sy2": 572, "y0": 0.0,  "h": 2.6},

        # Front Entry (Full-Height West Cabinets + Stair Bench/Shoe Storage)
        {"floor": "first",  "kind": "tall_cab",   "mat": "darkWalnut",    "sx1": 2042, "sy1": 628, "sx2": 2190, "sy2": 668, "y0": 0.0,  "h": 8.8},
        {"floor": "first",  "kind": "bench",      "mat": "darkWalnut",    "sx1": 2050, "sy1": 820, "sx2": 2182, "sy2": 848, "y0": 0.0,  "h": 1.65},

        # Reading Nook & Pool / Powder Bath
        {"floor": "first",  "kind": "bench",      "mat": "warmWalnut",    "sx1": 2106, "sy1": 1038,"sx2": 2236, "sy2": 1063,"y0": 1.35, "h": 0.25},
        {"floor": "first",  "kind": "bench",      "mat": "warmWalnut",    "sx1": 2224, "sy1": 925, "sx2": 2246, "sy2": 1038,"y0": 1.35, "h": 0.25},
        {"floor": "first",  "kind": "rot_chair",  "mat": "warmWalnut",    "sx1": 2120, "sy1": 982, "sx2": 2164, "sy2": 1026,"y0": 0.0,  "h": 2.3, "rotDeg": 45},
        {"floor": "first",  "kind": "vanity_top", "mat": "infinitiBlack", "sx1": 1990, "sy1": 1036,"sx2": 2036, "sy2": 1062,"y0": 0.4,  "h": 2.4},
        {"floor": "first",  "kind": "toilet",     "mat": "infinitiBlack", "sx1": 2056, "sy1": 994, "sx2": 2096, "sy2": 1018,"y0": 0.0,  "h": 1.55},

        # =====================================================================
        # DETACHED REAR ADU (A2.0 — FFE = -1.5 ft)
        # =====================================================================
        {"floor": "adu",    "kind": "bed",        "mat": "upholsteryCream","sx1": 262,  "sy1": 436, "sx2": 382,  "sy2": 522, "y0": 0.0, "h": 1.8},
        {"floor": "adu",    "kind": "nightstand", "mat": "darkWalnut",    "sx1": 338,  "sy1": 392, "sx2": 366,  "sy2": 428, "y0": 0.0,  "h": 1.8},
        {"floor": "adu",    "kind": "shelf_rod",  "mat": "closetShelf",   "sx1": 240,  "sy1": 592, "sx2": 322,  "sy2": 620, "y0": 0.0,  "h": 6.2},
        {"floor": "adu",    "kind": "washer",     "mat": "applianceWhite","sx1": 185,  "sy1": 592, "sx2": 231,  "sy2": 635, "y0": 0.0,  "h": 2.95, "front": "+X"},
        {"floor": "adu",    "kind": "vanity_top", "mat": "closetShelf",   "sx1": 240,  "sy1": 630, "sx2": 386,  "sy2": 652, "y0": 0.0,  "h": 2.95},
        {"floor": "adu",    "kind": "sofa",       "mat": "upholsteryCream","sx1": 242,  "sy1": 768, "sx2": 378,  "sy2": 826, "y0": 0.0, "h": 1.55},
        {"floor": "adu",    "kind": "oval_table", "mat": "warmWalnut",    "sx1": 298,  "sy1": 696, "sx2": 352,  "sy2": 750, "y0": 0.0,  "h": 2.45, "rotDeg": 0},
        {"floor": "adu",    "kind": "tall_cab",   "mat": "applianceWhite","sx1": 454,  "sy1": 626, "sx2": 492,  "sy2": 672, "y0": 0.0,  "h": 6.0},
        {"floor": "adu",    "kind": "vanity_top", "mat": "closetShelf",   "sx1": 456,  "sy1": 674, "sx2": 494,  "sy2": 848, "y0": 0.0,  "h": 2.95},
        {"floor": "adu",    "kind": "toilet",     "mat": "porcelain",     "sx1": 446,  "sy1": 456, "sx2": 488,  "sy2": 482, "y0": 0.0,  "h": 1.55},
        {"floor": "adu",    "kind": "vanity_top", "mat": "warmWalnut",    "sx1": 462,  "sy1": 502, "sx2": 493,  "sy2": 548, "y0": 0.35, "h": 2.45},
        {"floor": "adu",    "kind": "shelf_rod",  "mat": "closetShelf",   "sx1": 470,  "sy1": 556, "sx2": 494,  "sy2": 618, "y0": 0.0,  "h": 6.2},
    ]

    out = []
    for item in raw:
        b = svg_box_to_3d(item["sx1"], item["sy1"], item["sx2"], item["sy2"])
        out.append({
            "floor": item["floor"],
            "kind": item["kind"],
            "mat": item["mat"],
            "cx": b["cx"],
            "cz": b["cz"],
            "wX": b["wX"],
            "dZ": b["dZ"],
            "y0": item["y0"],
            "h": item["h"],
            "rotDeg": item.get("rotDeg", 0),
            "front": item.get("front", ""),
            "roundEast": bool(item.get("roundEast", False)),
            "svgBox": [item["sx1"], item["sy1"], item["sx2"], item["sy2"]],
        })
    return out


def build_rooms_directory():
    raw_rooms = [
        # === SECOND FLOOR (A2.1 — y = +11.69 ft) ===
        {"id": "laundry",       "floor": "second", "name": "Laundry Room",      "sub": "WASH · DRY · Hamper · W.H. · D203", "sx": 1762, "sy": 834, "lookSx": 1815, "lookSy": 730, "ceil": "9'-0\""},
        {"id": "primary-clst",  "floor": "second", "name": "Primary Closet",    "sub": "9'×2' Win O · Pocket D206/207/208",  "sx": 1205, "sy": 602, "lookSx": 1480, "lookSy": 565, "ceil": "9'-0\"", "lookPitch": 5.65},
        {"id": "primary-bdrm",  "floor": "second", "name": "Primary Bedroom",   "sub": "Vaulted · Win M,M,N · D207/208/209", "sx": 1445, "sy": 835, "lookSx": 1240, "lookSy": 780, "ceil": "Vaulted"},
        {"id": "bath-3",        "floor": "second", "name": "Primary Bath (3)",  "sub": "Tub · Dbl Shower · Win P · Sky T",   "sx": 1575, "sy": 745, "lookSx": 1615, "lookSy": 620, "ceil": "9'-0\""},
        {"id": "bath-3-wc",     "floor": "second", "name": "Primary WC",        "sub": "Win Q · Shelving · Door 205",        "sx": 1716, "sy": 635, "lookSx": 1716, "lookSy": 545, "ceil": "9'-0\""},
        {"id": "bath-2",        "floor": "second", "name": "Bath 2 (Game)",     "sub": "Win R · Shower · D201 & Clst D202",  "sx": 1835, "sy": 665, "lookSx": 1785, "lookSy": 560, "ceil": "9'-0\""},
        {"id": "bath-2-clst",   "floor": "second", "name": "Bath 2 Closet",     "sub": "Double Door 202",                    "sx": 1868, "sy": 585, "lookSx": 1868, "lookSy": 540, "ceil": "9'-0\"", "isCloset": True},
        {"id": "game-room",     "floor": "second", "name": "Game Room",         "sub": "9' Flat · Win I×4, J, K, S · D200",  "sx": 1960, "sy": 755, "lookSx": 2150, "lookSy": 670, "ceil": "9'-0\""},
        {"id": "hallway-2",     "floor": "second", "name": "2nd Fl Hallway",    "sub": "Win K, L · D200/203/204/209",        "sx": 1715, "sy": 883, "lookSx": 1880, "lookSy": 895, "ceil": "9'-5\""},

        # === FIRST FLOOR (A2.0 — y = 0.0 ft) ===
        {"id": "entry",         "floor": "first",  "name": "Front Entry & Stair","sub": "Door 100 · Curved Stair UP · D107", "sx": 2145, "sy": 735, "lookSx": 1990, "lookSy": 780, "ceil": "10'-0\""},
        {"id": "stair-clst",    "floor": "first",  "name": "Under-Stair Clst",  "sub": "Angled Door 107",                    "sx": 2064, "sy": 945, "lookSx": 2064, "lookSy": 890, "ceil": "Sloped", "isCloset": True},
        {"id": "reading-nook",  "floor": "first",  "name": "Reading Nook",      "sub": "Glass Blocks V×2 · Linear FP",       "sx": 2095, "sy": 955, "lookSx": 2235, "lookSy": 975, "ceil": "10'-0\""},
        {"id": "powder",        "floor": "first",  "name": "Pool / Powder Bath","sub": "Pocket D104 · Pool D105 · Win V",    "sx": 2025, "sy": 1010,"lookSx": 1980, "lookSy": 1030,"ceil": "10'-0\""},
        {"id": "office",        "floor": "first",  "name": "Study / Office",    "sub": "Arched D101 · Pocket D102 · Win A,G","sx": 2015, "sy": 525, "lookSx": 2120, "lookSy": 455, "ceil": "9'-0\""},
        {"id": "bath-1",        "floor": "first",  "name": "Office Bath (1)",   "sub": "Win F · Walk-In Shower · Clst D103", "sx": 1930, "sy": 465, "lookSx": 1835, "lookSy": 480, "ceil": "9'-0\""},
        {"id": "bath-1-clst",   "floor": "first",  "name": "Hall Closet 103",   "sub": "Double Door 103",                    "sx": 1930, "sy": 415, "lookSx": 1930, "lookSy": 390, "ceil": "9'-0\"", "isCloset": True},
        {"id": "living",        "floor": "first",  "name": "Living Room",       "sub": "12'×10' Pool Doors 108 · Win E",     "sx": 1790, "sy": 640, "lookSx": 1785, "lookSy": 920, "ceil": "10'-0\""},
        {"id": "kitchen",       "floor": "first",  "name": "Kitchen",           "sub": "11'-4\" Island · DW · Ref · Oven",   "sx": 1462, "sy": 618, "lookSx": 1535, "lookSy": 760, "ceil": "10'-0\""},
        {"id": "dining",        "floor": "first",  "name": "Dining Bay",        "sub": "Curved Win D×4 · Win C · Door 109",  "sx": 1565, "sy": 895, "lookSx": 1455, "lookSy": 1015,"ceil": "10'-0\""},
        {"id": "mud-room",      "floor": "first",  "name": "Mud Room & Kennels","sub": "D110/111/112 · Win U · Dog Kennel",  "sx": 1345, "sy": 605, "lookSx": 1205, "lookSy": 595, "ceil": "10'-0\""},
        {"id": "screened-patio","floor": "first",  "name": "Screened Patio",    "sub": "D109 · Screen D110 · Electric FP",   "sx": 1270, "sy": 845, "lookSx": 1265, "lookSy": 735, "ceil": "10'-0\""},
        {"id": "garage",        "floor": "first",  "name": "2-Car Garage",      "sub": "16' Door 113 · D112 · Carport D114", "sx": 950,  "sy": 725, "lookSx": 950,  "lookSy": 910, "ceil": "9'-0\""},

        # === DETACHED ADU (A2.0 — y = -1.5 ft) ===
        {"id": "adu-living",    "floor": "adu",    "name": "ADU Living & Kit.", "sub": "D300/301 · Win V×2 · W/D Clst D302", "sx": 415,  "sy": 855, "lookSx": 295,  "lookSy": 735, "ceil": "10'-0\""},
        {"id": "adu-wd",        "floor": "adu",    "name": "ADU W/D Laundry",   "sub": "2-in-1 W/D · Door 302",              "sx": 208,  "sy": 680, "lookSx": 208,  "lookSy": 615, "ceil": "10'-0\"", "isCloset": True},
        {"id": "adu-bdrm",      "floor": "adu",    "name": "ADU Bedroom",       "sub": "D303 · Closet D304 · Win B×2, G×2",  "sx": 355,  "sy": 565, "lookSx": 265,  "lookSy": 455, "ceil": "10'-0\""},
        {"id": "adu-bath",      "floor": "adu",    "name": "ADU Bath & Linen",  "sub": "D306 · Linen D305 · Clerestory H",   "sx": 425,  "sy": 525, "lookSx": 445,  "lookSy": 415, "ceil": "10'-0\""},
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
    pts_f1 = [
        (736.0, 525.0),
        (1804.6, 525.0),
        (1804.6, 425.3),
        (1892.0, 425.3),
        (1892.0, 376.2),
        (2165.3, 376.2),
        (2165.3, 520.0),
    ]
    for k in range(7):
        a = math.radians(-90 + k * 15)
        pts_f1.append((2165.3 + 36.0 * math.cos(a), 563.9 + 36.0 * math.sin(a)))
    pts_f1.extend([
        (2201.3, 668.0),
        (2258.0, 668.0),
        (2258.0, 1020.0),
    ])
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
    for k in range(1, 13):
        a = math.radians(90.0 + k * (90.0 / 12.0))
        pts_f1.append((1504.6 + 127.6 * math.cos(a), 948.4 + 127.6 * math.sin(a)))
    pts_f1.extend([
        (1377.0, 923.0),
        (736.0, 923.0),
    ])
    poly_f1 = Polygon(pts_f1).buffer(0)

    pts_adu = [
        (171.2, 372.3),
        (500.0, 372.3),
        (500.0, 926.0),
        (425.0, 926.0),
        (425.0, 964.0),
        (232.0, 964.0),
    ]
    for k in range(1, 9):
        a = math.radians(90.0 + k * (90.0 / 8.0))
        pts_adu.append((232.0 + 61.0 * math.cos(a), 903.0 + 61.0 * math.sin(a)))
    poly_adu = Polygon(pts_adu).buffer(0)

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

    stair_hole = sbox(1956.8, 852.7, 2190.8, 912.3)
    poly_f2 = Polygon(pts_f2).buffer(0).difference(stair_hole)

    return {
        "firstMain": poly_to_3d_dict(poly_f1),
        "adu": poly_to_3d_dict(poly_adu),
        "second": poly_to_3d_dict(poly_f2),
        "diningArc": {
            "cx": svg_to_3d(1504.6, 948.4)[0],
            "cz": svg_to_3d(1504.6, 948.4)[1],
            "rFt": round(125.5 / SCALE, 3),
        },
        "stairwell": {
            "xMin": svg_to_3d(1956.8, 852.7)[0],
            "xMax": svg_to_3d(1956.8, 912.3)[0],
            "zNorth": svg_to_3d(2190.8, 852.7)[1],
            "zSouth": svg_to_3d(1956.8, 852.7)[1],
            "landingZNorth": svg_to_3d(2248.0, 852.7)[1],
        },
    }


def render_slab_blueprint_png(svg_path, out_png, vx, vy, vw, vh, px_w, px_h):
    txt = Path(svg_path).read_text()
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
    im = Image.open(out_png).convert("RGB")
    im.save(out_png, optimize=True)
    return {"vx": vx, "vy": vy, "vw": vw, "vh": vh, "pxW": px_w, "pxH": px_h}


def render_furniture_audit_png(base_png, uv_cfg, fixtures, floor_keys, out_path):
    """Draw semi-transparent green/blue rectangles directly over the CAD PNG to visually verify 100% alignment."""
    im = Image.open(base_png).convert("RGBA")
    overlay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(overlay)
    sx_px = uv_cfg["pxW"] / uv_cfg["vw"]
    sy_px = uv_cfg["pxH"] / uv_cfg["vh"]
    for fx in fixtures:
        if fx["floor"] not in floor_keys:
            continue
        x1, y1, x2, y2 = fx["svgBox"]
        px1 = (x1 - uv_cfg["vx"]) * sx_px
        py1 = (y1 - uv_cfg["vy"]) * sy_px
        px2 = (x2 - uv_cfg["vx"]) * sx_px
        py2 = (y2 - uv_cfg["vy"]) * sy_px
        dr.rectangle([px1, py1, px2, py2], fill=(16, 185, 129, 95), outline=(6, 95, 70, 230), width=2)
    Image.alpha_composite(im, overlay).convert("RGB").save(out_path)


def main():
    repo_dir = Path("/home/antigravity/mikegofficial/3d-render")
    assets_dir = repo_dir / "assets"
    assets_dir.mkdir(exist_ok=True)

    f1_svg = "/tmp/latest_fp_layers/first.svg"
    f2_svg = "/tmp/latest_fp_layers/second.svg"
    win_js = "/home/antigravity/mikegofficial/house-floorplan/layers/windows-data.js"

    raw_doors = raw_doors_master_svg()
    doors = build_doors_3d(raw_doors)
    windows, raw_openings = build_windows_3d(win_js)

    # Build exact boolean subtraction punches in Master SVG space so EVERY window & door is 100% clear!
    cuts_f1, cuts_f2 = [], []
    for op in raw_openings:
        if op.get("isSkylight"):
            continue
        slot = flat_slot_polygon(op["x1"], op["y1"], op["x2"], op["y2"], half_perp=15.0)
        if op["floor"] == "second":
            cuts_f2.append(slot)
        else:
            cuts_f1.append(slot)

    for d in raw_doors:
        if "cutBox" in d:
            cb = d["cutBox"]
            slot = sbox(cb[0], cb[1], cb[2], cb[3])
        else:
            slot = flat_slot_polygon(d["x1"], d["y1"], d["x2"], d["y2"], half_perp=14.5)
        if d["floor"] == "second":
            cuts_f2.append(slot)
        else:
            cuts_f1.append(slot)

    # Also ensure Entry-to-Living twin arched openings & Bath 1 vestibule opening are 100% clear
    cuts_f1.append(sbox(1964.0, 682.0, 1978.5, 756.0))
    cuts_f1.append(sbox(1964.0, 766.0, 1978.5, 840.0))
    cuts_f1.append(sbox(1902.0, 523.0, 1965.0, 536.5))

    # Add Bath 1 West shower wall (drawn in 0.48 in Revit A2.0) before subtracting Window F!
    extra_f1 = [sbox(1804.6, 425.3, 1892.5, 435.8)]

    f1_polys = extract_wall_polygons(f1_svg, 0.0, 0.0, extra_boxes=extra_f1, subtract_polys=cuts_f1)
    f2_polys = extract_wall_polygons(f2_svg, -16.44, -98.58, extra_boxes=[], subtract_polys=cuts_f2)

    adu_walls, main1_walls = [], []
    for p in f1_polys:
        if p.centroid.x < 600.0:
            adu_walls.append(poly_to_3d_dict(p))
        else:
            main1_walls.append(poly_to_3d_dict(p))
    main2_walls = [poly_to_3d_dict(p) for p in f2_polys]

    # Verify ZERO blocked windows or doors!
    def check_overlaps():
        u_map = {
            "first": [Polygon(p["outer"], p["holes"]) for p in main1_walls],
            "adu":   [Polygon(p["outer"], p["holes"]) for p in adu_walls],
            "second":[Polygon(p["outer"], p["holes"]) for p in main2_walls],
        }
        blocked_w, blocked_d = 0, 0
        for w in windows:
            if w.get("isSkylight"):
                continue
            seg = flat_slot_polygon(w["x1"], w["z1"], w["x2"], w["z2"], 0.25)
            ov = sum(seg.intersection(wp).area for wp in u_map[w["floor"]]) / seg.area
            if ov > 0.05:
                print("  WARNING window overlap:", w["id"], round(ov * 100, 1))
                blocked_w += 1
        for d in doors:
            seg = flat_slot_polygon(d["x1"], d["z1"], d["x2"], d["z2"], 0.20)
            ov = sum(seg.intersection(wp).area for wp in u_map[d["floor"]]) / seg.area
            if ov > 0.05:
                print("  WARNING door overlap:", d["mark"], round(ov * 100, 1))
                blocked_d += 1
        print(f"  Overlap audit: blocked_windows={blocked_w}, blocked_doors={blocked_d}")

    check_overlaps()

    slabs = build_exact_slabs()
    fixtures = build_cad_calibrated_fixtures()
    rooms = build_rooms_directory()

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

    render_furniture_audit_png(assets_dir / "plan-first.png", uv_first, fixtures, ("first", "adu"), "/tmp/audit_furniture_first.png")
    render_furniture_audit_png(assets_dir / "plan-second.png", uv_second, fixtures, ("second",), "/tmp/audit_furniture_second.png")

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
        "fixtures": fixtures,
        "rooms": rooms,
    }

    out_js = repo_dir / "plan-3d-data.js"
    with open(out_js, "w") as f:
        f.write("window.PLAN_3D_DATA = ")
        json.dump(bundle, f, separators=(",", ":"))
        f.write(";\n")

    print(f"Wrote {out_js} ({out_js.stat().st_size / 1024:.1f} KB) | fixtures={len(fixtures)}")


if __name__ == "__main__":
    main()
