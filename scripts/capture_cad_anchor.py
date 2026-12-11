#!/usr/bin/env python3
"""
Capture a clean, true-scale 3D CAD camera-shot geometry anchor from the
local mikegofficial/3d-render Three.js WebGL walkthrough using Playwright.

Usage:
  python3 scripts/capture_cad_anchor.py --render int-mud --out /tmp/int-mud-cad.png
  python3 scripts/capture_cad_anchor.py --room reading-nook --fov 52 --out /tmp/reading-cad.png
"""

import argparse
import base64
import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
import time
import urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_DIR = Path(__file__).resolve().parent.parent
ROOM_SPECS_PATH = REPO_DIR / "room-specs.json"
TOUR_DATA_PATH = REPO_DIR / "tour-data.js"


def resolve_render_to_room(render_id):
    """Resolve a 2D render ID (e.g. int-mud) to its 3D CAD roomId and default FOV."""
    if ROOM_SPECS_PATH.exists():
        try:
            specs = json.loads(ROOM_SPECS_PATH.read_text(encoding="utf-8"))
            entry = specs.get("renders", {}).get(render_id)
            if entry and entry.get("roomId"):
                return entry["roomId"], entry.get("recommendedFov")
        except Exception:
            pass

    if TOUR_DATA_PATH.exists():
        text = TOUR_DATA_PATH.read_text(encoding="utf-8")
        pattern = re.compile(
            r'id:\s*"' + re.escape(render_id) + r'".*?roomId:\s*"([^"]+)"',
            re.DOTALL,
        )
        m = pattern.search(text)
        if m:
            return m.group(1), None
    return None, None


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_local_server(directory):
    handler = functools.partial(_QuietHandler, directory=str(directory))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def capture_anchor(room_id, out_path, fov=56, width=1376, height=768, furniture=True):
    httpd, port = start_local_server(REPO_DIR)
    try:
        params = {
            "room": room_id,
            "walk": "1",
            "clean": "1",
            "fov": str(fov),
        }
        if not furniture:
            params["furniture"] = "0"
        url = f"http://127.0.0.1:{port}/?{urllib.parse.urlencode(params)}"

        out_file = Path(out_path)
        out_file.parent.mkdir(parents=True, exist_ok=True)

        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            page = browser.new_page(viewport={"width": width, "height": height})
            # Block external font requests so offline/headless capture never stalls
            page.route("**://fonts.googleapis.com/**", lambda route: route.abort())
            page.route("**://fonts.gstatic.com/**", lambda route: route.abort())
            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_function("() => window.__SCENE_READY__ === true", timeout=25000)
            data_url = page.evaluate("() => window.__CAPTURE_PNG__()")
            b64 = data_url.split(",", 1)[1]
            out_file.write_bytes(base64.b64decode(b64))
            browser.close()
        return str(out_file)
    finally:
        httpd.shutdown()
        httpd.server_close()


def main():
    ap = argparse.ArgumentParser(description="Capture true-scale 3D CAD geometry anchor PNG for 2D render revisions.")
    ap.add_argument("--render", help="2D render ID (e.g. int-mud, int-reading, int-pool-bath)")
    ap.add_argument("--room", help="Direct 3D CAD roomId (e.g. mud-room, reading-nook, powder)")
    ap.add_argument("--fov", type=float, default=None, help="Camera vertical FOV in degrees (default: room-specs or 56)")
    ap.add_argument("--width", type=int, default=1376, help="Output image width in px (default: 1376)")
    ap.add_argument("--height", type=int, default=768, help="Output image height in px (default: 768)")
    ap.add_argument("--no-furniture", action="store_true", help="Hide 3D fixtures/furniture for pure wall shell")
    ap.add_argument("--out", required=True, help="Output PNG file path")
    args = ap.parse_args()

    room_id = args.room
    rec_fov = None
    if not room_id and args.render:
        room_id, rec_fov = resolve_render_to_room(args.render)
    if not room_id:
        print(json.dumps({"ok": False, "error": "Specify --room or a valid --render with a mapped 3D roomId"}))
        return 1

    fov = args.fov if args.fov is not None else (rec_fov or 56)
    saved = capture_anchor(
        room_id=room_id,
        out_path=args.out,
        fov=fov,
        width=args.width,
        height=args.height,
        furniture=not args.no_furniture,
    )
    print(json.dumps({"ok": True, "roomId": room_id, "fov": fov, "width": args.width, "height": args.height, "path": saved}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
