# R1 Emulator

Run and test any Creation in a desktop browser before touching the device.

```bash
node tools/r1-emulator/server.mjs        # default port 8787
# then open http://localhost:8787
```

Pick an app from the dropdown. The device frame on the left is the real 240×282 screen
(2× scaled). The panel on the right is the **console & event log** — this is where you see
why an app "doesn't start": uncaught errors, missing scripts, and every bridge call show up.

## What it does

- **Serves the repo at the web root** so each app's `../../shared/...` paths resolve exactly
  as they do when hosted at a domain root — the same condition the device needs.
- **Injects a mock R1 bridge** (`bridge.js`) as the first `<head>` script of every app, so
  Creations run unmodified. The bridge mirrors the decompiled-APK contract in
  `docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md`.

## Controls

| Control | Fires |
|---|---|
| ▲ / ▼ scroll, or mouse-wheel over the device | `scrollUp` / `scrollDown` |
| PTT rail (left edge) or buttons | tap → `sideClick`, hold → `longPressStart`/`End` |
| shake | accelerometer spike (`creationSensors` + `devicemotion`) |
| rotate / backHome | `rotate` / `backHome` events |
| arrow keys / H / B | sent to the focused app (click the screen first) |
| clear storage | wipes just this app's `creationStorage` namespace |

## LLM / voice / camera (Wizard-of-Oz)

The cloud LLM, STT, and camera can't run locally, so you stand in for them:

- **LLM mode `auto`** — `creation.sendMessage` resolves with a canned echo after ~350 ms
  (apps don't hang). Type a fixed reply + **send reply** to override the echo.
- **LLM mode `manual`** — each `sendMessage` pauses; type the reply and **send reply** to
  resolve that exact call. Use this to test prompt/response wiring precisely.
- **STT** — type the "transcript", then **fire sttEnded** (or the app's own voice-stop will
  return it). Delivered via `window.onPluginMessage` `{data:{type:'sttEnded',transcript}}`.
- **camera** — **set camera img** picks a file that `creation.captureImage()` returns.

The border **LED** dot reflects the app's `html`/`body` border color in real time.

## What it can and can't verify

- ✅ Boot/load failures, JS errors, screen layout, scroll/PTT/shake input, storage
  persistence, screen flow, LED, canvas games, the *shape* of LLM/STT/camera wiring.
- ⚠️ Not a substitute for a device smoke-test of the real cloud LLM/VLM quality, real STT
  accuracy, real camera capture, fetch behind the device's network rules, or QR
  scannability. Those still need a physical R1.
