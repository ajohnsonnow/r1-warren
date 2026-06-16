#!/usr/bin/env python3
"""
inject_icons.py — swap each built app's emoji home-icon for its generated icon.

Replaces  <div id="home-icon">EMOJI</div>
with      <div id="home-icon"><img src="icon.png" ... onerror=...EMOJI></div>
keeping the original emoji as a graceful fallback if the PNG is missing.

Safe by default: prints a diff and writes NOTHING unless --apply is given.
Idempotent (skips already-injected files) and writes a .bak on apply.

    python inject_icons.py                 # dry-run diff for all built apps with an icon
    python inject_icons.py --apps a,b,c    # limit to specific apps
    python inject_icons.py --with-card     # also set card.jpg as the home background
    python inject_icons.py --apply         # actually edit (creates .bak)
"""

import argparse
import difflib
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
APPS = json.loads((HERE / "apps.json").read_text("utf-8"))

HOME_ICON = re.compile(r'(<div id=["\']home-icon["\'][^>]*>)(.*?)(</div>)', re.I | re.S)
CSS_MARK = "#home-icon img"

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def build_img_tag(emoji: str) -> str:
    safe = emoji.replace("\\", "").replace("'", "")
    fallback = f"this.parentElement.textContent='{safe}'" if safe else "this.remove()"
    return (f'<img src="icon.png" alt="" width="50" height="50" '
            f'onerror="{fallback}">')


def inject_css(html: str, with_card: bool) -> str:
    if CSS_MARK in html:
        return html
    rules = "#home-icon img { width: 50px; height: 50px; object-fit: contain; }"
    if with_card:
        rules += ("\n#screen-home { background-image: url('card.jpg'); "
                  "background-size: cover; background-position: center; }")
    idx = html.lower().rfind("</style>")
    if idx == -1:
        return html
    return html[:idx] + rules + "\n" + html[idx:]


def transform(html: str, with_card: bool) -> tuple[str, str]:
    m = HOME_ICON.search(html)
    if not m:
        return html, "no #home-icon element"
    inner = m.group(2).strip()
    if "<img" in inner.lower():
        return html, "already injected"
    new_div = m.group(1) + build_img_tag(inner) + m.group(3)
    out = html[:m.start()] + new_div + html[m.end():]
    out = inject_css(out, with_card)
    return out, "ok"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apps", help="comma-separated app names (default: all built apps with an icon)")
    ap.add_argument("--with-card", action="store_true", help="also set card.jpg as #screen-home background")
    ap.add_argument("--apply", action="store_true", help="write changes (.bak created); else dry-run diff")
    args = ap.parse_args()

    wanted = {s.strip() for s in args.apps.split(",")} if args.apps else None
    changed = skipped = missing = 0

    for app in APPS:
        if not app["built"] or not app["dir"]:
            continue
        if wanted and app["name"] not in wanted:
            continue
        app_dir = REPO / app["dir"]
        index = app_dir / "index.html"
        if not (app_dir / "icon.png").exists():
            missing += 1
            continue
        html = index.read_text("utf-8", errors="replace")
        out, status = transform(html, args.with_card)
        if status != "ok" or out == html:
            skipped += 1
            if status not in ("already injected",):
                print(f"  skip {app['name']}: {status}")
            continue
        changed += 1
        if args.apply:
            index.with_suffix(".html.bak").write_text(html, "utf-8")
            index.write_text(out, "utf-8")
            print(f"  edited {app['name']}")
        else:
            diff = difflib.unified_diff(
                html.splitlines(), out.splitlines(),
                fromfile=f"{app['name']}/index.html", tofile=f"{app['name']}/index.html (new)",
                lineterm="", n=1)
            print("\n".join(list(diff)[:12]))

    mode = "APPLIED" if args.apply else "DRY-RUN (no files written)"
    print(f"\n{mode}: {changed} to change, {skipped} skipped, {missing} without icon.png")
    if not args.apply and changed:
        print("Re-run with --apply to write (creates .bak per file).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
