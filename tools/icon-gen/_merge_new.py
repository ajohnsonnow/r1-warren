#!/usr/bin/env python3
"""Merge _subjects/newbatch_*.json (name -> icon_subject) into apps.json. Reports coverage."""
import json, glob
from pathlib import Path

HERE = Path(__file__).resolve().parent
apps_path = HERE / "apps.json"
apps = json.loads(apps_path.read_text("utf-8"))
names = {a["name"] for a in apps}

subs, dupes = {}, []
for f in sorted(glob.glob(str(HERE / "_subjects" / "newbatch_*.json"))):
    d = json.loads(Path(f).read_text("utf-8"))
    for k, v in d.items():
        if k in subs:
            dupes.append(k)
        subs[k] = (v or "").strip()

applied = 0
for a in apps:
    if not a.get("icon_subject") and subs.get(a["name"]):
        a["icon_subject"] = subs[a["name"]]
        applied += 1
apps_path.write_text(json.dumps(apps, indent=2, ensure_ascii=False), "utf-8")

built = [a for a in apps if a["built"]]
still = [a["name"] for a in built if not a.get("icon_subject")]
unknown = [k for k in subs if k not in names]
print(f"new_subjects={len(subs)} applied={applied} dupes={len(set(dupes))} unknown_keys={len(unknown)}")
print(f"built_total={len(built)}  built_with_subject={len([a for a in built if a.get('icon_subject')])}  built_still_missing={len(still)}")
if still:
    print("STILL MISSING:", ", ".join(still[:30]))
if unknown:
    print("UNKNOWN KEYS:", ", ".join(unknown[:20]))
