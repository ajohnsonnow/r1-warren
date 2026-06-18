# Local Model Repository — `rabbit-r1-skillz`

Organized catalog of the local LLM/model stack used by the **backend gateway** and the **offline app-forge**.
Last updated: 2026-06-16.

> **Canonical Ollama store:** `E:\ollama-models` (≈300 GB). Every Ollama server — desktop, gateway, forge —
> must point `OLLAMA_MODELS` here. Models are addressed by `name:tag`; Ollama keeps one content-addressed
> store, so "organization" is this catalog, not folders.

---

## Picks per use case

| Use case | Model | Pull tag | VRAM (Q4) | Fits 1×16 GB | Status |
|---|---|---|---|---|---|
| **General chat / gateway LLM** | **qwen3:14b** | `qwen3:14b` | ~11 GB | ✅ roomy | **WIRED** (gateway default) |
| Reasoning (deep, multi-step) | gpt-oss:20b | `gpt-oss:20b` | ~14 GB | ✅ | pulled |
| Fast/cheap chat | qwen3:8b | `qwen3:8b` | ~6 GB | ✅ | on disk |
| Vision / VLM (camera→LLM) | qwen3-vl:8b | `qwen3-vl:8b` | ~8 GB | ✅ | ✅ tested (→"red") |
| OCR (high-throughput) | deepseek-ocr:3b | `deepseek-ocr:3b` | ~6 GB | ✅ | on disk |
| OCR (reasoning/layout) | qwen3-vl:8b | `qwen3-vl:8b` | ~8 GB | ✅ | ✅ tested |
| Coding (best) | qwen3-coder:30b | `qwen3-coder:30b` | ~20 GB | ❌ needs ~2 cards | ✅ tested (`s[::-1]`) |
| Coding (single-card) | devstral:24b | `devstral:24b` | ~15 GB | ⚠️ tight | on disk |
| Embeddings / RAG | qwen3-embedding:0.6b | `qwen3-embedding:0.6b` | <1 GB | ✅ | ✅ tested (1024-dim) |
| Music generation | MusicGen-medium | `E:\models\musicgen-medium` (HF) | — | n/a | on disk |

**Demoted to fallback:** `phi4:14b` (fences JSON), `qwen2.5-coder:32b` & `codellama:34b` (superseded by qwen3-coder),
`nomic-embed-text` (superseded by qwen3-embedding), `qwen2.5vl:7b` (prev-gen VLM), `mistral:7b` / `llama3.2:3b`
(weak strict-JSON), `gemma3:27b` (good but ~10 tok/s on one card).

---

## Why qwen3:14b for the gateway (bench-driven)

Decisive 4-way bench on the **5060 Ti** (warm tok/s; prompts: 2-sentence GK, strict JSON, witty 1-liner, a
reasoning trap "bat & ball = $0.05"):

| Model | tok/s | JSON | Reasoning trap | Note |
|---|---|---|---|---|
| **qwen3:14b** | ~45 | ✅ clean | ✅ `0.05` | direct answers, huge KV headroom — **picked** |
| gpt-oss:20b | ~85 raw | ✅* | ✅* | *spends token budget on a hidden `reasoning` channel → visible answer truncates (`finish_reason: length`). Best as the **reasoning** role, not a short-answer gateway. |
| phi4:14b | ~44 | ⚠️ ```fences``` | ✅ `0.05` | good, but fences its JSON |
| qwen3:8b | ~70 | ✅ clean | ❌ `0.10` (wrong) | fast but flunked the reasoning trap |

Takeaway: for a latency-sensitive gateway returning **short** answers with simple content extraction, a clean
non-reasoning model (qwen3:14b) beats the higher-benchmark reasoning model (gpt-oss). qwen3 also has a hybrid
**thinking mode** (`think:true`) you can switch on per-request when you actually want deep reasoning.

---

## Store layout (E:\) — current sprawl + consolidation plan

| Path | Size | Contents | Action |
|---|---|---|---|
| `E:\ollama-models` | ~214 GB | **canonical** Ollama store (24 models, incl. imported `qwen3-dense:32b`) | KEEP — every server points here |
| `E:\OllamaModels` | 8.4 GB | stray store (`qwen2.5-coder:14b`), now orphaned | ⚠️ harness-guard-protected — remove manually in Explorer |
| `E:\models` | 4.8 GB | `musicgen-medium` (HF transformers) | KEEP — music role (not Ollama) |
| `E:\LMStudio_Models` | empty | cleared (was 122 GB of dupes) | standardized on Ollama ✅ |
| `C:\Users\antho\.ollama\models` | empty | default store | ignore |

**Env-var fix (done):** the `OLLAMA_MODELS` user env var now = `E:\ollama-models` (was wrongly `E:\OllamaModels`),
so every new shell/server agrees.

---

## How to run the servers (point everything at the canonical store)

**Desktop Ollama** (`:11434`, multi-GPU, Vulkan) — already running, `OLLAMA_MODELS=E:\ollama-models`.

**Pinned single-GPU server** (gateway backend / forge) — CUDA-only so the GPU pin actually holds:
```
CUDA_DEVICE_ORDER=PCI_BUS_ID CUDA_VISIBLE_DEVICES=<idx> OLLAMA_VULKAN=0 \
OLLAMA_MODELS=E:\ollama-models OLLAMA_HOST=127.0.0.1:<port> ollama serve
```
GPU index map: `0`=4080S, `1`=4070Ti S, `2`=5060Ti, `3`=4060Ti. (Vulkan ignores `CUDA_VISIBLE_DEVICES`, hence `OLLAMA_VULKAN=0`.)

**Backend gateway** (`backend/`) — `.env`:
```
VLLM_PROGRAMMER_URL=http://localhost:11500/v1   # pinned server, OpenAI-compatible
DEFAULT_LLM_MODEL=qwen3:14b                      # used when a client omits the model
```
The gateway resolves `model:"default"`/omitted → `DEFAULT_LLM_MODEL` ([backend/routes/llm.py](backend/routes/llm.py)).

**Offline app-forge** (`tools/local-builder/build-app.mjs`) — now defaults to **`qwen3-coder:30b`** on the forge
server (`:11501`, pinned to GPU 0+1 = 4080S + 4070Ti S). Launch with the pinned-server command above using
`CUDA_VISIBLE_DEVICES=0,1` and `OLLAMA_HOST=127.0.0.1:11501`.

---

## Consolidation status (2026-06-16) — DONE
- ✅ Fixed user env `OLLAMA_MODELS` → `E:\ollama-models`.
- ✅ Standardized on Ollama: imported the unique dense `Qwen3-32B` as `qwen3-dense:32b`, then cleared `E:\LMStudio_Models` (~122 GB).
- ✅ Removed loose dead-weight 70B GGUFs from the store root (~86 GB).
- ✅ Forge → `qwen3-coder:30b` on GPU 0+1.
- ⚠️ Stray `E:\OllamaModels` (8.4 GB, orphaned) is harness-guard-protected; remove manually in Explorer if desired.

**Total disk reclaimed: ~208 GB.**

---

## Pending consolidation actions (need a go-ahead before deleting)
1. Fix user env `OLLAMA_MODELS` → `E:\ollama-models`.
2. Re-pull `qwen2.5-coder:14b` into canonical, then delete the stray `E:\OllamaModels`.
3. Decide LM Studio: standardize on Ollama (reclaim ~100 GB of duplicate GGUFs) or keep both runtimes.
4. Optionally upgrade the forge to `qwen3-coder:30b`.
