# R1 Emulator — Quick Reference

## Quick start

```powershell
.\tools\start-emulator.ps1
```

Checks Ollama, starts it if needed, checks the model, starts the Node server, opens the browser.

---

## start-emulator.ps1 parameters

| Parameter | Default | Description |
|---|---|---|
| `-Port` | `8787` | Port for the emulator web server |
| `-OllamaHost` | `127.0.0.1:11500` | Ollama address (`host:port`) |
| `-OllamaModels` | `E:\ollama-models` | Ollama model store directory |
| `-GpuIndex` | `2` | CUDA device index passed to `CUDA_VISIBLE_DEVICES` |
| `-Model` | `qwen3:14b` | Model name for text LLM completions |
| `-NoBrowser` | *(flag)* | Skip opening the browser |

Examples:

```powershell
# Use a different GPU or model
.\tools\start-emulator.ps1 -GpuIndex 0 -Model llama3.2:latest

# Just start services, don't open browser
.\tools\start-emulator.ps1 -NoBrowser
```

---

## server.mjs environment variables

These can be set before running `node tools/r1-emulator/server.mjs` directly (the launcher sets them automatically).

| Variable | Default | Description |
|---|---|---|
| `EMULATOR_LLM_URL` | `http://localhost:11500/v1` | OpenAI-compatible base URL for completions |
| `EMULATOR_LLM_MODEL` | `qwen3:14b` | Model for text requests |
| `EMULATOR_VISION_MODEL` | *(same as above)* | Model for image+text requests (needs a multimodal model) |
| `PORT` | `8787` | Emulator server port |

---

## Live LLM mode

1. Launch with `start-emulator.ps1` (Ollama must be running)
2. Load any app in the emulator
3. Set **Mode → 🟢 live LLM** in the right panel
4. Hit **Ping** to confirm the endpoint responds
5. Interact — `window.creation.sendMessage` calls route to real AI instead of the echo stub

The bridge POSTs to `/__r1emu/llm` (same-origin, no auth). The server proxies to Ollama.  
Vision apps (camera → LLM) work if `EMULATOR_VISION_MODEL` points to a multimodal model.

---

## Manual launch (no script)

```powershell
# Terminal 1 — Ollama on GPU 2
$env:CUDA_VISIBLE_DEVICES='2'; $env:OLLAMA_VULKAN='0'
$env:OLLAMA_MODELS='E:\ollama-models'; $env:OLLAMA_HOST='127.0.0.1:11500'
ollama serve

# Terminal 2 — emulator server
$env:EMULATOR_LLM_URL='http://127.0.0.1:11500/v1'
node tools/r1-emulator/server.mjs
```

Then open `http://localhost:8787`.

---

## LLM endpoint

`POST /__r1emu/llm`

```json
{ "prompt": "...", "system": "optional", "image": "data:image/jpeg;base64,...", "max_tokens": 500 }
```

Returns `{ "result": "..." }` or `{ "error": "..." }`.
