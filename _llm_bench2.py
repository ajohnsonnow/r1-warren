"""Decisive chat bake-off: 4 finalists, same prompts, pinned GPU 2."""
import json, urllib.request, time

BASE = "http://localhost:11500/api/chat"
MODELS = ["gpt-oss:20b", "qwen3:14b", "phi4:14b", "qwen3:8b"]
PROMPTS = [
    ("GK",     "In exactly two sentences, what causes the aurora borealis?"),
    ("JSON",   "Return ONLY minified JSON, no prose, no code fences: {\"landmark\":\"Eiffel Tower\",\"city\":?,\"country\":?,\"height_m\":?}"),
    ("COPY",   "Write one witty single-line excuse for being late to work. No preamble."),
    ("REASON", "A bat and ball cost $1.10 total. The bat costs $1.00 more than the ball. How much is the ball, in dollars? Reply with ONLY the number."),
]

def call(model, prompt):
    body = json.dumps({
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "stream": False, "think": False,
        "options": {"num_predict": 160, "temperature": 0.3},
    }).encode()
    req = urllib.request.Request(BASE, data=body, headers={"Content-Type": "application/json"})
    t0 = time.time()
    with urllib.request.urlopen(req, timeout=300) as r:
        d = json.loads(r.read())
    wall = time.time() - t0
    txt = d.get("message", {}).get("content", "").strip()
    ev = d.get("eval_count", 0); evd = d.get("eval_duration", 1) or 1
    load = d.get("load_duration", 0) / 1e9
    return wall, load, ev / (evd / 1e9), txt

for m in MODELS:
    print(f"\n{'='*70}\n### {m}")
    try:
        for label, p in PROMPTS:
            wall, load, tps, txt = call(m, p)
            txt1 = txt.replace("\n", " ")
            if len(txt1) > 200: txt1 = txt1[:197] + "..."
            print(f"  [{label:6}] {wall:5.1f}s wall | load {load:4.1f}s | {tps:5.1f} tok/s")
            print(f"        {txt1}")
    except Exception as e:
        print("  ERROR:", e)
print("\nDONE")
