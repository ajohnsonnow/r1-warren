#!/usr/bin/env python3
"""
monitor.py — live view of a generate.py run.

Fully decoupled from the generator: it only reads progress.json, so start/stop
it whenever. Terminal table by default; --web serves a self-refreshing dashboard
with a thumbnail strip (stdlib only, no deps).

    python monitor.py                 # watch tools/icon-gen/progress.json
    python monitor.py --pilot         # watch pilot/progress.json
    python monitor.py --web           # dashboard on http://127.0.0.1:8200
    python monitor.py --once          # print one snapshot and exit
"""

import argparse
import json
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
STATUSES = ("done", "generating", "pending", "failed")

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def load(path: Path) -> dict:
    try:
        return json.loads(path.read_text("utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def counts(data: dict) -> dict:
    c = {s: 0 for s in STATUSES}
    for v in data.values():
        c[v.get("status", "pending")] = c.get(v.get("status", "pending"), 0) + 1
    return c


def recent(data: dict, n=8) -> list:
    items = [v for v in data.values() if v.get("status") in ("done", "failed")]
    return items[-n:]


def snapshot(path: Path, prev: tuple) -> tuple:
    data = load(path)
    c = counts(data)
    total = sum(c.values())
    now = time.time()
    prev_done, prev_t = prev
    rate = (c["done"] - prev_done) / (now - prev_t) if prev_t and now > prev_t else 0.0
    remaining = total - c["done"] - c["failed"]
    eta = remaining / rate if rate > 0 else None

    bar_done = c["done"]
    pct = (100 * c["done"] // total) if total else 0
    line = (f"done {c['done']:>4} | gen {c['generating']:>2} | pend {c['pending']:>4} | "
            f"fail {c['failed']:>3} | {pct:>3}% of {total}")
    print("\x1b[2J\x1b[H", end="")            # clear + home
    print(f"=== icon-gen monitor === {path.relative_to(REPO)}\n")
    print(line)
    print(f"throughput {rate*60:.1f} img/min" + (f" | ETA {fmt_eta(eta)}" if eta else " | ETA --"))
    print("\nrecent:")
    for v in recent(data):
        flag = "OK " if v["status"] == "done" else "ERR"
        extra = f"{v.get('bytes',0)//1024}KB {v.get('gpu','')}" if v["status"] == "done" else v.get("error", "")[:60]
        print(f"  {flag} {v['app']:<20} {v['asset']:<5} {extra}")
    return (bar_done, now)


def fmt_eta(secs: float) -> str:
    secs = int(secs)
    return f"{secs//3600}h{(secs%3600)//60:02d}m" if secs >= 3600 else f"{secs//60}m{secs%60:02d}s"


def run_web(path: Path, port: int):
    from http.server import HTTPServer, SimpleHTTPRequestHandler

    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=str(REPO), **k)

        def do_GET(self):           # noqa: N802
            if self.path in ("/", "/index.html"):
                return self._dashboard()
            return super().do_GET()

        def _dashboard(self):
            data = load(path)
            c = counts(data)
            total = sum(c.values()) or 1
            cells = []
            for v in recent(data, 24):
                out = v.get("out")
                rel = Path(out).relative_to(REPO).as_posix() if out and Path(out).exists() else None
                img = f'<img src="/{rel}" width="64" height="64" style="image-rendering:pixelated">' if rel else "·"
                cells.append(f'<div style="text-align:center;font:10px monospace;color:#aaa">{img}<br>{v["app"]}</div>')
            html = f"""<!doctype html><meta http-equiv=refresh content=3>
<body style="background:#111;color:#ddd;font-family:monospace;padding:20px">
<h2>icon-gen — {path.name}</h2>
<p>done {c['done']} · generating {c['generating']} · pending {c['pending']} · failed {c['failed']}
 · <b>{100*c['done']//total}%</b> of {total}</p>
<div style="height:18px;background:#222;border-radius:4px;overflow:hidden">
 <div style="height:100%;width:{100*c['done']//total}%;background:#639922"></div></div>
<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">{''.join(cells)}</div>
</body>"""
            body = html.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):  # quiet
            pass

    print(f"dashboard: http://127.0.0.1:{port}  (Ctrl-C to stop)")
    HTTPServer(("127.0.0.1", port), Handler).serve_forever()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pilot", action="store_true")
    ap.add_argument("--file", help="explicit progress.json path")
    ap.add_argument("--web", action="store_true")
    ap.add_argument("--port", type=int, default=8200)
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--interval", type=float, default=2.0)
    args = ap.parse_args()

    path = Path(args.file) if args.file else (HERE / "pilot" / "progress.json" if args.pilot else HERE / "progress.json")

    if args.web:
        run_web(path, args.port)
        return 0
    prev = (0, 0.0)
    if args.once:
        snapshot(path, prev)
        return 0
    try:
        while True:
            prev = snapshot(path, prev)
            time.sleep(args.interval)
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
