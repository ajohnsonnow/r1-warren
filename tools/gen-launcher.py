"""Generate the R1 scan-to-install launcher: a QR per app + a searchable categorized page."""
import json, pathlib, html, qrcode

ROOT = pathlib.Path("e:/VS_Studio/rabbit-r1-skillz/r1-launcher")
BASE = "https://r1warren.dev"
apps = json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))
qrdir = ROOT / "qr"; qrdir.mkdir(exist_ok=True)

seen = set()
for cat, items in apps.items():
    for a in items:
        name = a["name"]
        if name in seen:
            continue
        seen.add(name)
        title = name.replace("-", " ").title()
        payload = json.dumps({
            "title": title,
            "url": f"{BASE}/{name}/?v=1",
            "description": (a.get("desc") or title)[:60],
            "iconUrl": "",
            "themeColor": "#FE5000",
        }, separators=(",", ":"))
        qrcode.make(payload).save(qrdir / f"{name}.png")
print(f"generated {len(seen)} QR codes")

sections = []
for cat, items in apps.items():
    cards = ""
    for a in items:
        name = a["name"]; icon = a.get("icon", "🔧"); desc = html.escape(a.get("desc", ""))
        n = html.escape(name)
        cards += (
            f'<div class="card" data-name="{n.lower()}">'
            f'<a class="qrwrap" href="{BASE}/{n}/" target="_blank" rel="noopener">'
            f'<img class="qr" loading="lazy" src="qr/{n}.png" alt="{n}"></a>'
            f'<div class="icon">{icon}</div>'
            f'<a class="name" href="{BASE}/{n}/" target="_blank" rel="noopener">{n}</a>'
            f'<div class="desc">{desc}</div></div>'
        )
    sections.append(
        f'<section data-cat="{html.escape(cat)}"><h2>{html.escape(cat)}'
        f'<span class="count">{len(items)}</span></h2><div class="grid">{cards}</div></section>'
    )

page = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>R1 App Launcher</title><style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:#0d0f12;color:#e6e6e6;font:15px/1.4 system-ui,Segoe UI,Roboto,sans-serif}
header{position:sticky;top:0;background:#12151aee;backdrop-filter:blur(8px);padding:14px 18px;border-bottom:1px solid #232a33;z-index:5}
h1{margin:0 0 4px;font-size:19px}
.sub{color:#8b96a5;font-size:13px}
.sub b{color:#d98b3a}
#q{margin-top:10px;width:100%;max-width:420px;padding:9px 12px;border-radius:9px;border:1px solid #2a323d;background:#0b0d10;color:#fff;font-size:15px}
main{padding:8px 18px 60px}
h2{font-size:15px;color:#c7d0db;margin:22px 0 10px;display:flex;align-items:center;gap:8px}
.count{font-size:11px;color:#7b8694;background:#1a1f27;border-radius:10px;padding:1px 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.card{background:#151a21;border:1px solid #222a34;border-radius:12px;padding:10px;text-align:center;transition:border-color .15s}
.card:hover{border-color:#d98b3a}
.qrwrap{display:block}
.qr{width:100%;max-width:128px;border-radius:8px;background:#fff;padding:5px}
.icon{font-size:20px;margin-top:6px}
.name{display:block;color:#fff;text-decoration:none;font-weight:600;font-size:13px;word-break:break-word;margin-top:2px}
.name:hover{color:#f0a85a}
.desc{color:#7e8896;font-size:11px;margin-top:3px;min-height:14px}
section.hide,.card.hide{display:none}
</style></head><body>
<header><h1>🐰 R1 App Launcher</h1>
<div class="sub"><b>__COUNT__ apps</b> · scan a QR with your R1 to install, or tap to open · served from <b>r1warren.dev</b></div>
<input id="q" placeholder="search apps…" autocomplete="off"></header>
<main>__SECTIONS__</main>
<script>
const q=document.getElementById('q');
q.addEventListener('input',()=>{const t=q.value.trim().toLowerCase();
 document.querySelectorAll('section').forEach(s=>{let any=false;
  s.querySelectorAll('.card').forEach(c=>{const m=!t||c.dataset.name.includes(t);c.classList.toggle('hide',!m);if(m)any=true;});
  s.classList.toggle('hide',!any);});});
</script></body></html>"""

page = page.replace("__COUNT__", str(len(seen))).replace("__SECTIONS__", "\n".join(sections))
(ROOT / "index.html").write_text(page, encoding="utf-8")
print(f"wrote launcher index.html ({len(page)//1024} KB)")
