#!/usr/bin/env python3
"""
build_manifest.py — scan built apps + parse NEW-APP-IDEAS.md -> apps.json

Read-only against the repo. Produces a hand-editable manifest the batch
generator consumes. Run once, then eyeball apps.json and fix any
mis-categorized apps before the full run.

Usage:
    python build_manifest.py                 # write apps.json
    python build_manifest.py --print         # also dump a summary table
"""

import argparse
import html
import json
import re
import sys
from pathlib import Path

# Windows consoles default to cp1252; app text + summary glyphs are UTF-8.
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent                       # tools/icon-gen -> repo root
IDEAS = REPO / "docs" / "NEW-APP-IDEAS.md"
PRESETS = HERE / "style-presets.json"
OUT = HERE / "apps.json"

# Directories that contain an index.html but are NOT creation apps.
SKIP_DIRS = {
    ".claude", ".vscode", "docs", "shared", "backend", "app-template",
    "tools", "clawhound", "null", "PowerShell 7.6.2", "tip-jar", "gallery-index",
    "clawhound-trophy-room",
}

APP_LINE = re.compile(r"^\s*\d+\.\s+\*\*([a-z0-9][a-z0-9\-]*)\*\*\s*[—–-]\s*(.+)$")
H3 = re.compile(r"^###\s+(.+?)\s*$")
TITLE = re.compile(r"<title>(.*?)</title>", re.I | re.S)
HOME_ICON = re.compile(r'id=["\']home-icon["\'][^>]*>(.*?)</div>', re.I | re.S)
HOME_TITLE = re.compile(r'id=["\']home-title["\'][^>]*>(.*?)</div>', re.I | re.S)
HOME_SUB = re.compile(r'id=["\']home-subtitle["\'][^>]*>(.*?)</div>', re.I | re.S)
# Fallback: any element whose id/class mentions subtitle/tagline/subhead.
SUB_ANY = re.compile(
    r'(?:id|class)=["\'][^"\']*(?:subtitle|tagline|subhead)[^"\']*["\'][^>]*>(.*?)</',
    re.I | re.S,
)
TAG = re.compile(r"<[^>]+>")


def load_presets() -> dict:
    return json.loads(PRESETS.read_text(encoding="utf-8"))


def resolve_style_key(raw_category: str, text: str, presets: dict) -> str:
    """Map a raw category (+ fallback app text) to one of the 7 style keys."""
    cmap = presets.get("category_map", {})
    # exact / substring match against category_map keys
    for key, style in cmap.items():
        if key.startswith("_"):
            continue
        if key.lower() in (raw_category or "").lower():
            return style
    # keyword rules against category, then app text
    rules = presets.get("keyword_rules", {}).get("rules", [])
    for haystack in (raw_category or "", text or ""):
        for pattern, style in rules:
            if re.search(pattern, haystack, re.I):
                return style
    return "Utility"


def clean_text(raw: str) -> str:
    raw = raw.replace("<br>", " ").replace("<br/>", " ").replace("<br />", " ")
    return html.unescape(TAG.sub("", raw)).strip()


def parse_ideas(presets: dict) -> dict:
    """Return {slug: {description, category, style_key}} from the ideas doc."""
    out = {}
    if not IDEAS.exists():
        print(f"WARN: {IDEAS} not found — built apps only.", file=sys.stderr)
        return out
    category = ""
    for line in IDEAS.read_text(encoding="utf-8").splitlines():
        h = H3.match(line)
        if h:
            # strip parentheticals like "(ComfyUI / FLUX)" and "Self-Hosted" prefix
            cat = re.sub(r"\([^)]*\)", "", h.group(1)).strip()
            cat = re.sub(r"^(Self-Hosted|n8n)[-\s]*", "", cat, flags=re.I).strip()
            category = cat
            continue
        m = APP_LINE.match(line)
        if m:
            slug = m.group(1).strip()
            desc = m.group(2).split("|")[0].strip().rstrip(".")
            out[slug] = {
                "description": desc,
                "category": category,
                "style_key": resolve_style_key(category, f"{slug} {desc}", presets),
            }
    return out


def parse_built_app(d: Path) -> dict:
    html_text = (d / "index.html").read_text(encoding="utf-8", errors="replace")
    title = clean_text(TITLE.search(html_text).group(1)) if TITLE.search(html_text) else d.name
    ht = HOME_TITLE.search(html_text)
    if ht:
        title = clean_text(ht.group(1)) or title
    sub = HOME_SUB.search(html_text)
    subtitle = clean_text(sub.group(1)) if sub else ""
    if len(subtitle) < 4:  # try any subtitle/tagline-class element
        for m in SUB_ANY.finditer(html_text):
            cand = clean_text(m.group(1))
            if len(cand) >= 4:
                subtitle = cand
                break
    ic = HOME_ICON.search(html_text)
    emoji = ""
    if ic:
        inner = ic.group(1).strip()
        # keep only a plain emoji; skip an already-injected <img> wrapper
        if inner and "<" not in inner:
            emoji = inner
    return {"title": title, "subtitle": subtitle, "current_emoji": emoji}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--print", action="store_true", dest="show")
    args = ap.parse_args()

    presets = load_presets()
    ideas = parse_ideas(presets)

    built_dirs = sorted(
        d for d in REPO.iterdir()
        if d.is_dir() and d.name not in SKIP_DIRS and (d / "index.html").exists()
    )

    apps = []
    seen = set()

    for d in built_dirs:
        slug = d.name
        seen.add(slug)
        info = parse_built_app(d)
        idea = ideas.get(slug)
        humanized = slug.replace("-", " ")
        description = (idea or {}).get("description") or info["subtitle"] or humanized
        category = (idea or {}).get("category") or ""
        style_key = (idea or {}).get("style_key") or resolve_style_key(
            category, f"{slug} {info['title']} {info['subtitle']}", presets
        )
        apps.append({
            "name": slug,
            "dir": slug,
            "built": True,
            "title": info["title"],
            "category": category or "Utility",
            "style_key": style_key,
            "description": description,
            "current_emoji": info["current_emoji"],
            "asset_status": {"icon": "pending", "card": "pending"},
        })

    for slug, idea in sorted(ideas.items()):
        if slug in seen:
            continue
        apps.append({
            "name": slug,
            "dir": None,
            "built": False,
            "title": slug.replace("-", " ").title(),
            "category": idea["category"] or "Utility",
            "style_key": idea["style_key"],
            "description": idea["description"],
            "current_emoji": "",
            "asset_status": {"icon": "pending", "card": "pending"},
        })

    OUT.write_text(json.dumps(apps, indent=2, ensure_ascii=False), encoding="utf-8")

    built = sum(1 for a in apps if a["built"])
    print(f"Wrote {OUT.relative_to(REPO)}: {len(apps)} apps ({built} built, {len(apps)-built} ideas)")

    by_style = {}
    for a in apps:
        by_style[a["style_key"]] = by_style.get(a["style_key"], 0) + 1
    print("By style key:")
    for k, v in sorted(by_style.items(), key=lambda x: -x[1]):
        print(f"  {v:>4}  {k}")

    if args.show:
        print("\nSample (first 15):")
        for a in apps[:15]:
            tag = "x" if a["built"] else " "
            print(f"  [{tag}] {a['name']:<20} {a['style_key']:<22} {a['description'][:50]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
