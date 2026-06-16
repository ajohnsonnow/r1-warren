#!/usr/bin/env python3
"""Merge _subjects/batch_*.json (name -> icon_subject) into apps.json as app['icon_subject'].
Reports coverage + any key mismatches. Atomic write, preserves order."""
import json, os, glob
from pathlib import Path

HERE = Path(__file__).resolve().parent          # tools/icon-gen/_subjects
ICON = HERE.parent                               # tools/icon-gen
apps_path = ICON / "apps.json"

apps = json.loads(apps_path.read_text("utf-8"))
names = {a["name"] for a in apps}

subjects = {}
dupes = []
for f in sorted(glob.glob(str(HERE / "batch_*.json"))):
    d = json.loads(Path(f).read_text("utf-8"))
    for k, v in d.items():
        if k in subjects:
            dupes.append(k)
        subjects[k] = (v or "").strip()

matched = [a for a in apps if a["name"] in subjects and subjects[a["name"]]]
missing = [a["name"] for a in apps if a["name"] not in subjects or not subjects.get(a["name"])]
unknown = [k for k in subjects if k not in names]

for a in apps:
    s = subjects.get(a["name"])
    if s:
        a["icon_subject"] = s

tmp = apps_path.with_suffix(".json.tmp")
tmp.write_text(json.dumps(apps, indent=2, ensure_ascii=False), "utf-8")
os.replace(tmp, apps_path)

print(f"apps={len(apps)} subjects={len(subjects)} matched={len(matched)} "
      f"missing={len(missing)} unknown_keys={len(unknown)} dupes={len(set(dupes))}")
if missing:
    print("MISSING (no subject):", ", ".join(missing[:40]))
if unknown:
    print("UNKNOWN KEYS (not an app name):", ", ".join(unknown[:40]))
if dupes:
    print("DUPLICATE KEYS across batches:", ", ".join(sorted(set(dupes))[:40]))
