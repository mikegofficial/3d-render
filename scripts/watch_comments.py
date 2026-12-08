#!/usr/bin/env python3
"""
Zero-token background poller for Kelsey's 2D render comments.

Polls the House Plan & Render Comments Apps Script endpoint every 10 minutes
during active hours (8:00 AM - 9:00 PM America/Los_Angeles). When one or more
new, un-replied 3d-render comments appear and remain quiet for at least
10 minutes (debounce so multi-pin review sessions batch together), prints a
grouped JSON payload to stdout and exits 0 to wake up the agent.
"""

import argparse
import datetime as dt
import json
import sys
import time
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

ENDPOINT = "https://script.google.com/macros/s/AKfycbw33y_FXS9ozloUiLsMm1GQ1QAVpxZd9r9wLsszVfM-iWWipwiTx1VLp92euTC6udNT/exec"
PASSCODE = "jellybones"
SITE = "3d-render"
TZ = ZoneInfo("America/Los_Angeles")


def fetch_comments():
    qs = urllib.parse.urlencode({"site": SITE, "pass": PASSCODE})
    url = f"{ENDPOINT}?{qs}"
    req = urllib.request.Request(url, headers={"User-Agent": "house-render-watcher/1.0"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    if not data.get("ok"):
        raise RuntimeError(f"Apps Script error: {data.get('error')}")
    return data.get("comments", [])


def parse_iso(ts):
    if not ts:
        return None
    s = str(ts).strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    try:
        d = dt.datetime.fromisoformat(s)
        if d.tzinfo is None:
            d = d.replace(tzinfo=dt.timezone.utc)
        return d.astimezone(dt.timezone.utc)
    except Exception:
        return None


def find_pending(comments, include_replied=False):
    replied_ids = {str(c.get("parent_id", "")) for c in comments if c.get("parent_id")}
    pending = []
    for c in comments:
        if c.get("parent_id"):
            continue
        if c.get("resolved"):
            continue
        author = str(c.get("author", "")).strip().lower()
        if author == "mike" and not include_replied:
            continue
        if not include_replied and str(c.get("id", "")) in replied_ids:
            continue
        pending.append(c)
    return pending


def group_by_target(pending):
    grouped = {}
    for c in pending:
        tgt = str(c.get("target") or "unknown")
        grouped.setdefault(tgt, []).append({
            "id": c.get("id"),
            "created_at": c.get("created_at"),
            "author": c.get("author"),
            "x": c.get("x"),
            "y": c.get("y"),
            "body": c.get("body"),
        })
    return grouped


def seconds_until_active_window(now_local, start_hour, end_hour):
    if start_hour <= now_local.hour < end_hour:
        return 0
    target_date = now_local.date()
    if now_local.hour >= end_hour:
        target_date = target_date + dt.timedelta(days=1)
    next_start = dt.datetime(target_date.year, target_date.month, target_date.day, start_hour, 0, 0, tzinfo=TZ)
    return max(60, int((next_start - now_local).total_seconds()))


def main():
    ap = argparse.ArgumentParser(description="Watch for un-replied 2D render comments.")
    ap.add_argument("--interval", type=int, default=600, help="Poll interval in seconds (default: 600)")
    ap.add_argument("--debounce", type=int, default=600, help="Quiet window in seconds after latest comment (default: 600)")
    ap.add_argument("--start-hour", type=int, default=8, help="Active window start hour PT (default: 8)")
    ap.add_argument("--end-hour", type=int, default=21, help="Active window end hour PT (default: 21)")
    ap.add_argument("--once", action="store_true", help="Check once and exit immediately")
    ap.add_argument("--include-replied", action="store_true", help="Include already-replied open comments (for testing)")
    args = ap.parse_args()

    while True:
        now_local = dt.datetime.now(TZ)
        if not args.once:
            sleep_for = seconds_until_active_window(now_local, args.start_hour, args.end_hour)
            if sleep_for > 0:
                time.sleep(min(sleep_for, 1800))
                continue

        try:
            comments = fetch_comments()
            pending = find_pending(comments, include_replied=args.include_replied)
        except Exception as exc:
            if args.once:
                print(json.dumps({"ok": False, "error": str(exc)}))
                return 1
            time.sleep(args.interval)
            continue

        if pending:
            now_utc = dt.datetime.now(dt.timezone.utc)
            parsed_times = [parse_iso(c.get("created_at")) for c in pending]
            valid_times = [t for t in parsed_times if t is not None]
            newest = max(valid_times) if valid_times else None
            age_sec = int((now_utc - newest).total_seconds()) if newest else args.debounce

            if args.once or age_sec >= args.debounce:
                out = {
                    "ok": True,
                    "pending_count": len(pending),
                    "newest_age_seconds": age_sec,
                    "checked_at_pt": now_local.isoformat(timespec="seconds"),
                    "by_render": group_by_target(pending),
                }
                print(json.dumps(out, indent=2))
                return 0
            # Quiet window not met yet: check again in 2 minutes so multi-pin sessions batch cleanly
            wait_sec = max(30, min(120, args.debounce - age_sec + 5))
            time.sleep(wait_sec)
            continue

        if args.once:
            print(json.dumps({
                "ok": True,
                "pending_count": 0,
                "checked_at_pt": now_local.isoformat(timespec="seconds"),
                "by_render": {},
            }, indent=2))
            return 0

        time.sleep(args.interval)


if __name__ == "__main__":
    sys.exit(main())
