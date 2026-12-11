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
import re
import sys
import time
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

ENDPOINT = "https://script.google.com/macros/s/AKfycbw33y_FXS9ozloUiLsMm1GQ1QAVpxZd9r9wLsszVfM-iWWipwiTx1VLp92euTC6udNT/exec"
PASSCODE = "jellybones"
SITE = "3d-render"
TZ = ZoneInfo("America/Los_Angeles")
_META_RE = re.compile(r"^\[v(\d+)(?:\s*[·•|-]\s*([^\]]+))?\]\s*", re.IGNORECASE)
_INTENT_ONLY_RE = re.compile(r"^\[(Layout|Finish|Keep Look)\]\s*", re.IGNORECASE)


def parse_comment_meta(body):
    text = str(body or "").strip()
    m = _META_RE.match(text)
    if m:
        return {
            "viewing_version": int(m.group(1)),
            "intent_tag": m.group(2).strip() if m.group(2) else None,
            "clean_body": text[m.end():].strip(),
        }
    m2 = _INTENT_ONLY_RE.match(text)
    if m2:
        return {
            "viewing_version": None,
            "intent_tag": m2.group(1).strip(),
            "clean_body": text[m2.end():].strip(),
        }
    return {"viewing_version": None, "intent_tag": None, "clean_body": text}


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


def is_bot_message(c):
    """Return True for automated Antigravity replies (including legacy Batch 0/1 IDs)."""
    author = str(c.get("author", "")).strip().lower()
    cid = str(c.get("id", "")).strip()
    if author in {"antigravity", "bot", "assistant"}:
        return True
    if cid.endswith("_auto") or cid.endswith("_ag") or cid == "r_1796688733000_v2liv":
        return True
    return False


def _sort_key(c):
    parsed = parse_iso(c.get("created_at"))
    return (parsed or dt.datetime.min.replace(tzinfo=dt.timezone.utc), str(c.get("id", "")))


def _msg_summary(c):
    meta = parse_comment_meta(c.get("body"))
    return {
        "id": c.get("id"),
        "created_at": c.get("created_at"),
        "author": c.get("author"),
        "body": c.get("body"),
        "viewing_version": meta["viewing_version"],
        "intent_tag": meta["intent_tag"],
    }


def find_pending(comments, include_replied=False):
    """Return open threads whose latest message(s) are from a human (Kelsey or Mike)."""
    roots = {}
    replies_by_root = {}
    for c in comments:
        pid = str(c.get("parent_id") or "").strip()
        if pid:
            replies_by_root.setdefault(pid, []).append(c)
        else:
            cid = str(c.get("id") or "").strip()
            if cid:
                roots[cid] = c

    pending = []
    for root_id, root in roots.items():
        if root.get("resolved"):
            continue
        replies = sorted(replies_by_root.get(root_id, []), key=_sort_key)
        thread = [root] + replies

        last_bot_idx = -1
        for idx, msg in enumerate(thread):
            if is_bot_message(msg):
                last_bot_idx = idx

        new_messages = [m for m in thread[last_bot_idx + 1:] if not is_bot_message(m)]
        if not new_messages and not include_replied:
            continue

        latest_msg = new_messages[-1] if new_messages else thread[-1]
        latest_meta = parse_comment_meta(latest_msg.get("body"))
        root_meta = parse_comment_meta(root.get("body"))
        kind = "follow_up_reply" if last_bot_idx >= 0 else "new_comment"
        pending.append({
            "id": root_id,
            "root_id": root_id,
            "target": str(root.get("target") or "unknown"),
            "kind": kind,
            "created_at": root.get("created_at"),
            "latest_created_at": latest_msg.get("created_at"),
            "latest_id": latest_msg.get("id"),
            "author": latest_msg.get("author"),
            "x": root.get("x"),
            "y": root.get("y"),
            "viewing_version": latest_meta["viewing_version"] or root_meta["viewing_version"],
            "intent_tag": latest_meta["intent_tag"] or root_meta["intent_tag"],
            "body": "\n".join(str(m.get("body") or "").strip() for m in (new_messages or [root])),
            "new_messages": [_msg_summary(m) for m in new_messages],
            "thread_history": [_msg_summary(m) for m in thread],
        })

    pending.sort(key=lambda item: parse_iso(item.get("latest_created_at")) or dt.datetime.min.replace(tzinfo=dt.timezone.utc))
    return pending


def group_by_target(pending):
    grouped = {}
    for item in pending:
        tgt = item["target"]
        grouped.setdefault(tgt, []).append({
            "id": item["root_id"],
            "root_id": item["root_id"],
            "kind": item["kind"],
            "created_at": item["created_at"],
            "latest_created_at": item["latest_created_at"],
            "latest_id": item["latest_id"],
            "author": item["author"],
            "x": item["x"],
            "y": item["y"],
            "viewing_version": item["viewing_version"],
            "intent_tag": item["intent_tag"],
            "body": item["body"],
            "new_messages": item["new_messages"],
            "thread_history": item["thread_history"],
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
    ap = argparse.ArgumentParser(description="Watch for un-replied 2D render comments and follow-up replies.")
    ap.add_argument("--interval", type=int, default=600, help="Poll interval in seconds (default: 600)")
    ap.add_argument("--debounce", type=int, default=600, help="Quiet window in seconds after latest comment/reply (default: 600)")
    ap.add_argument("--start-hour", type=int, default=8, help="Active window start hour PT (default: 8)")
    ap.add_argument("--end-hour", type=int, default=21, help="Active window end hour PT (default: 21)")
    ap.add_argument("--once", action="store_true", help="Check once and exit immediately")
    ap.add_argument("--include-replied", action="store_true", help="Include already-replied open threads (for testing)")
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
            parsed_times = [parse_iso(item.get("latest_created_at")) for item in pending]
            valid_times = [t for t in parsed_times if t is not None]
            newest = max(valid_times) if valid_times else None
            age_sec = int((now_utc - newest).total_seconds()) if newest else args.debounce

            if args.once or age_sec >= args.debounce:
                follow_up_count = sum(1 for p in pending if p["kind"] == "follow_up_reply")
                out = {
                    "ok": True,
                    "pending_count": len(pending),
                    "new_comment_count": len(pending) - follow_up_count,
                    "follow_up_reply_count": follow_up_count,
                    "newest_age_seconds": age_sec,
                    "checked_at_pt": now_local.isoformat(timespec="seconds"),
                    "by_render": group_by_target(pending),
                }
                print(json.dumps(out, indent=2))
                return 0
            # Quiet window not met yet: check again in 2 minutes so multi-pin/reply sessions batch cleanly
            wait_sec = max(30, min(120, args.debounce - age_sec + 5))
            time.sleep(wait_sec)
            continue

        if args.once:
            print(json.dumps({
                "ok": True,
                "pending_count": 0,
                "new_comment_count": 0,
                "follow_up_reply_count": 0,
                "checked_at_pt": now_local.isoformat(timespec="seconds"),
                "by_render": {},
            }, indent=2))
            return 0

        time.sleep(args.interval)


if __name__ == "__main__":
    sys.exit(main())
