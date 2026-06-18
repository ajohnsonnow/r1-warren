"""Throwaway bake-off: same prompts, same GPU (pinned :11500), measure speed + capture quality."""
import json, urllib.request, time

BASE = "http://localhost:11500/api/chat"
MODELS = ["phi4:14b", "qwen3:8b", "gemma3:27b", "devstral:24b", "mistral:7b", "llama3.2:3b"]
PROMPTS = [
    ("GK",   "In exactly two sentences, what causes the aurora borealis?"),
    ("JSON", "Return ONLY minified JSON, no prose: {\"landmark\":\"Eiffel Tower\",\"city\":?,\"country\":?,\"height_m\":?}"),
    ("COPY", "Write one witty single-line excuse for being late to work. No preamble."),
]

def call(model, prompt):
    body = json.dumps({
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "stream": False,
        "think": False,
        "options": {"num_predict": 120, "temperature": 0.4},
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
            if len(txt1) > 180: txt1 = txt1[:177] + "..."
            print(f"  [{label}] {wall:5.1f}s wall | load {load:4.1f}s | {tps:5.1f} tok/s")
            print(f"        {txt1}")
    except Exception as e:
        print("  ERROR:", e)
print("\nDONE")
