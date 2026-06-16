# R1 VISION / CAMERA / LLM / FETCH — Build Best Practices

This is the **training addendum** for building Rabbit R1 Creations that use the camera, the
on-device LLM/VLM, voice STT, or HTTPS network — the "difficult" class. It is layered ON TOP of
the standard `R1-BUILD-BEST-PRACTICES.md` (all the JS-correctness rules still apply). Everything
here is verified against working apps in this repo — copy these patterns exactly.

The proven reference app for this class is **`label-lens/index.html`** (camera → LLM → JSON →
display, with the 5 shared scripts + `R1StatsConfig`, ClawHound PASS). Read it before building.

---

## What changes vs the offline class

The offline rules said "NO network, NO fetch, NO camera." For THIS class those are **allowed**,
because the device supports them (APK-verified):

- ✅ Camera → LLM/VLM via the SDK wrapper.
- ✅ On-device LLM (text) via the SDK wrapper.
- ✅ Voice STT via `CreationVoiceHandler`.
- ✅ `fetch()` to **HTTPS** endpoints only (named domains; never http://, never localhost, never a bare IP, never a non-standard port — those trip the security scanner).
- ❌ Still NO WebSocket. Still NO `r1-backend-client.js`. Still NO `localStorage`.

Everything else from the offline rules is unchanged: output ONE complete HTML document; include the
**5 shared scripts verbatim** in order; set `window.R1StatsConfig = { appName, appIcon }` right after
`"use strict";`; dark theme; fits 240×282; PTT + scroll wheel.

---

## Verified bridge patterns — copy exactly

### 1. Camera → LLM (the core collector pattern)
The SDK wrapper `window.creation` is provided by `r1-sdk-helpers.js` (already loaded). `captureImage()`
returns a Blob; convert to a data URL and pass it WITH the `data:` prefix intact.

```javascript
async function captureAndAnalyze() {
  showScreen('capture');
  led('blue');
  try {
    const imgBlob = await window.creation.captureImage();
    const reader = new FileReader();
    reader.onload = async function (e) {
      const dataUrl = e.target.result;            // keep the full "data:image/jpeg;base64,..." string
      try {
        const prompt = `Identify this item. Respond ONLY with JSON:
{ "name": "...", "description": "...", "condition": "...", "est_value": "...", "tags": ["...","..."] }`;
        const response = await window.creation.sendMessage({ type: 'llm', image: dataUrl, prompt });
        const text = response?.text || response || '';
        const item = parseLLMJson(text);          // see helper below
        // ...save item to the catalog, show result...
      } catch (llmErr) { showError('Could not identify. Try again.'); }
    };
    reader.readAsDataURL(imgBlob);
  } catch (camErr) { showError('Camera unavailable.'); }
}
```

### 2. Parse JSON from an LLM reply (models wrap JSON in ``` fences)
```javascript
function parseLLMJson(raw) {
  const cleaned = String(raw).trim()
    .replace(/^```json\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned);
}
```

### 3. Text-only LLM (no image)
```javascript
const response = await window.creation.sendMessage({ message: promptText, wantsR1Response: false });
const text = response?.content ?? response?.text ?? String(response ?? '');
// wantsR1Response:true makes the R1 SPEAK the reply; false = silent text only.
```

### 4. Voice STT (when you need spoken input, e.g. a search query or a note)
The transcript arrives asynchronously on the GLOBAL `window.onPluginMessage` handler — NOT
`addEventListener`. Discriminate by `data.type`.
```javascript
function startVoice() { try { CreationVoiceHandler.postMessage('start'); } catch (_) {} led('blue'); }
function stopVoice()  { try { CreationVoiceHandler.postMessage('stop');  } catch (_) {} }

window.onPluginMessage = function (data) {
  if (!data) return;
  if (data.type === 'sttEnded' && data.transcript) {
    const heard = data.transcript.trim();
    // ...use `heard` as the query / note text...
  }
};
```

### 5. HTTPS fetch (only for apps that look up a known public API)
```javascript
try {
  const res = await fetch(`https://openlibrary.org/isbn/${isbn}.json`);
  if (res.ok) { const data = await res.json(); /* ...use data... */ }
} catch (e) { /* offline-safe fallback */ }
```
Use HTTPS named domains only (e.g. `openlibrary.org`, `api.discogs.com`, `api.upcitemdb.com`).
Always wrap in try/catch with a graceful fallback — the device may be offline.

### 6. Persist a catalog (same storage rule as every app)
Use the R1 storage API, never `localStorage`. Store the whole catalog as one JSON value.
```javascript
async function loadCatalog() {
  const raw = await R1.storageGet('catalog');
  return raw ? JSON.parse(raw) : [];
}
async function saveCatalog(items) {
  await R1.storageSet('catalog', JSON.stringify(items));
}
```

---

## Gotchas that silently break these apps

- The LLM response handler is `window.onPluginMessage = fn` — assigning a new one **replaces** the old. If an app uses both STT and a plugin LLM response, route both inside the SAME handler via `data.type`.
- Do **not** strip the `data:image/...;base64,` prefix off the camera data URL — the bridge expects the whole string.
- `data.type === 'sttEnded'` carries `data.transcript`; an LLM text reply comes back as the resolved value of `sendMessage(...)` (use `response.text`/`response.content`), not via a message event.
- Never call `e.preventDefault()` in a touch handler — it crashes the WebView a few seconds later. Use `pointerdown`/`pointerup`.
- Always handle the failure path (camera denied, LLM empty, fetch offline) with a visible message — these calls fail more often than local logic.

---

## The collector app shape (apps 334–351, 362–367)

Most of these are the SAME app with a themed prompt + fields:
1. **Home** — title, big "📷 Scan" action on PTT, a "Browse (N)" entry, running value tally.
2. **Capture** — `captureAndAnalyze()`; show a spinner while the LLM works.
3. **Result** — render the parsed JSON fields; PTT saves to catalog, scroll discards.
4. **Browse** — scroll through saved items (newest first); PTT on an item = detail/edit/delete.
All items live in one `R1.storageSet` JSON array. Speak the identified item name on a successful scan.

## Final self-check before you finish
- Starts `<!DOCTYPE html>`, ends `</html>`, single document, no markdown fences.
- Exactly 5 `../../shared/` script tags, in order; `window.R1StatsConfig` set; no `localStorage`; no backend client.
- Camera/LLM/fetch each wrapped in try/catch with a user-visible fallback.
- `node verify-app.mjs <slug>` prints `<slug>: CLEAN`.
