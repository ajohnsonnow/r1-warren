#!/usr/bin/env python3
"""Merge icon_subject from a pre-rebuild backup into a freshly-rebuilt apps.json (by name).
Run AFTER build_manifest.py, with the backup made BEFORE it."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
apps_path = HERE / "apps.json"
backup = HERE / "apps.json.preicon-backup"

new = json.loads(apps_path.read_text("utf-8"))
old = json.loads(backup.read_text("utf-8"))
subs = {a["name"]: a["icon_subject"] for a in old if a.get("icon_subject")}

merged = 0
for a in new:
    s = subs.get(a["name"])
    if s:
        a["icon_subject"] = s
        merged += 1
apps_path.write_text(json.dumps(new, indent=2, ensure_ascii=False), "utf-8")

built = [a for a in new if a["built"]]
need_sub = [a["name"] for a in built if not a.get("icon_subject")]
need_icon = [a["name"] for a in built if not (HERE / "assets" / "icons" / f"{a['name']}.png").exists()]
need_card = [a["name"] for a in built if not (HERE / "assets" / "cards" / f"{a['name']}.jpg").exists()]
print(f"total={len(new)}  built={len(built)}  ideas={len(new)-len(built)}")
print(f"icon_subjects merged={merged}  built_need_subject={len(need_sub)}")
print(f"built_need_icon={len(need_icon)}  built_need_card={len(need_card)}")
