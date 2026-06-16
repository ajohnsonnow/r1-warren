# icon-gen — dual-GPU batch art for R1 apps

Generates cohesive, screen-correct **app icons** (128×128 PNG) and **card art**
(240×282 JPEG) for every app from its description, driving the two external
USB4 GPUs (RTX 5060 Ti + RTX 4060 Ti) as independent ComfyUI workers.

Talks **directly** to two ComfyUI instances — it deliberately bypasses the
`gateway` runtime path (auth / rate-limit / queue), reusing only the
pure workflow + poll logic from `backend/routes/image.py`.

All assets are forced under the R1 hard limits: **≤50KB**, high-contrast, bold,
dark background, on the R1 LED palette, no baked-in text.

## Files

| File | Role |
|---|---|
| `build_manifest.py` | scan apps + parse `docs/NEW-APP-IDEAS.md` → `apps.json` |
| `apps.json` | the manifest (hand-editable — fix categories/descriptions here) |
| `style-presets.json` | the look: house style, per-category accents, model + asset params |
| `generate.py` | the dual-GPU batch generator |
| `postprocess.py` | Pillow resize / contrast / quantize → ≤50KB (importable + standalone) |
| `monitor.py` | live progress (terminal table or `--web` dashboard) |
| `contact_sheet.py` | pilot bake-off montage (the human go/no-go artifact) |
| `inject_icons.py` | swap each app's emoji home-icon for its generated icon |
| `selftest.py` | verify the Pillow half offline, no GPU |
| `progress.json` / `pilot/progress.json` | resumable run state (auto-written) |

## Phase 0 — prerequisites (verify before spending GPU time)

1. **Deps** (reuse the gateway venv): `pip install -r requirements.txt`
2. **Launch two ComfyUI instances on the IDLE EXTERNAL cards.** On this host the
   nvidia-smi indices are: `0` = 4080 SUPER (internal, busy), `1` = 4070 Ti SUPER
   (internal, busy), `2` = RTX 5060 Ti, `3` = RTX 4060 Ti. Ports **8188/8189 are
   already taken by the busy internal cards — do not use them.** Pin the external
   cards by PCI-bus index and serve on fresh ports (PowerShell):
   ```powershell
   $env:CUDA_DEVICE_ORDER="PCI_BUS_ID"; $env:CUDA_VISIBLE_DEVICES="2"; python main.py --port 8190   # 5060 Ti
   $env:CUDA_DEVICE_ORDER="PCI_BUS_ID"; $env:CUDA_VISIBLE_DEVICES="3"; python main.py --port 8191   # 4060 Ti
   ```
   Confirm each bound to the right card: `curl http://127.0.0.1:8190/system_stats`
   (the `devices[0].name` must read 5060 Ti / 4060 Ti). `generate.py` defaults to
   8190/8191 and runs a **free-VRAM preflight** that aborts on a busy/unreachable
   GPU — override targets with `--endpoints "url1,url2"` or `COMFY_ENDPOINTS`.
   When the internal cards later free up you can spread to all four by adding
   `...,http://127.0.0.1:8188,http://127.0.0.1:8189` (the preflight gates any still busy).
3. **Checkpoints** present in ComfyUI's `models/checkpoints` (+ `models/loras`):
   - `flux1-dev.safetensors` (already used by the gateway)
   - `flux1-schnell.safetensors` (fast iteration / plumbing)
   - `sd_xl_base_1.0.safetensors` + a flat-icon LoRA → set its filename in
     `style-presets.json` (`models.sdxl-icon.lora`, default `flat-icon-xl.safetensors`)
4. **Offline check** (no GPU): `python selftest.py` → must print all-OK and write
   demo sheets, proving Pillow + presets are sane.

## Workflow (waves)

```bash
# 0. Manifest — then eyeball apps.json and fix any mis-categorized apps
python build_manifest.py --print

# 1. Plumbing — confirms both endpoints + dual-GPU dispatch + post-process (seconds)
python generate.py --pilot --model flux-schnell --dry-run     # plan only, 0 compute
python generate.py --pilot --model flux-schnell               # real, writes to pilot/

# 2. Bake-off — same 10 apps through each candidate model, then review
python generate.py --pilot --model flux-dev
python generate.py --pilot --model sdxl-icon
python contact_sheet.py                                       # -> pilot/contact-sheet-*.png
#    GATE 1: open the sheets. Judge at 48/64px + on the mock R1 screen.
#    Iterate by editing style-presets.json and re-running the pilot.

# 3-4. Full run for built apps (chosen model), icons then cards
python generate.py --model flux-dev --asset-type icon --built-only
python generate.py --model flux-dev --asset-type card --built-only

# 5. Integrate (GATE 2) — dry-run diff first, then apply
python inject_icons.py                 # diff only, writes nothing
python inject_icons.py --apply         # edits index.html (.bak per file)
#    --with-card also sets card.jpg as the home-screen background

# 6. Backlog — the ~215 idea apps (assets land in assets/, injected when built)
python generate.py --model flux-dev               # everything not yet done
```

Monitor any run from another terminal:
```bash
python monitor.py            # live table + ETA   (use --pilot for the pilot file)
python monitor.py --web      # dashboard with thumbnails on http://127.0.0.1:8200
```

## Notes

- **Resumable / idempotent.** Default skips jobs already `done`; `--force`
  regenerates. Seeds are deterministic per app+asset, so a regen reproduces the
  same image unless its prompt/preset changed. Kill any run and re-launch — it
  picks up the `pending`/`failed` work. Atomic writes survive Ctrl-C.
- **Pilot is isolated.** `--pilot` writes only to `pilot/` and never touches app
  directories, so review costs nothing in the repo.
- **Tuning the look** is all in `style-presets.json` — house/card style, the 7
  per-category accents (R1 LED palette), negatives, model steps/cfg, and asset
  sizes/ceilings. Re-run the pilot (schnell = seconds) after each tweak.
- **Filters:** `--apps a,b,c`, `--category "Health & Wellness"`, `--limit N`,
  `--asset-type icon|card|both`.
