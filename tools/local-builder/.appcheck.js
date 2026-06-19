
"use strict";

// ── CONSTANTS ──────────────────────────────────────────────────────────────

const K_PALETTE_HISTORY = "fractalcam:palette_history";
const K_FAVORITES       = "fractalcam:favorites";
const K_SETTINGS        = "fractalcam:settings";
const MAX_HISTORY       = 20;
const K_MEANS_K         = 6;

// ── STATE ──────────────────────────────────────────────────────────────────

const state = {
  mode: "idle",          // idle | capturing | captured | rendering | rendered | quickgen | history
  complexity: 6,
  palette: [],           // [{hex, r, g, b}]
  paletteHistory: [],    // [{ts, palette, complexity, isFavorite}]
  favorites: [],
  renderQueue: [],       // [{id, ts, palette, complexity, status, eta}]
  currentRender: null,
  renderCount: 0,
  cameraRotation: 0,
  cameraActive: false,
  doubleTapTimer: null,
  doubleTapCount: 0,
  settings: {
    autoSpeak: true,
    quickModeDefault: false,
    renderEngine: "chaotica"
  }
};

// ── HELPERS ────────────────────────────────────────────────────────────────

/**
 * Robust speak that works with the R1 SDK or falls back gracefully.
 * We use window.R1.speak if available, else PluginMessageHandler.
 */
function speak(text) {
  if (window.R1 && typeof window.R1.speak === "function") {
    window.R1.speak(text).catch(() => {});
    return;
  }
  if (window.PluginMessageHandler) {
    try {
      window.PluginMessageHandler.postMessage(
        JSON.stringify({ message: text, useLLM: false, wantsR1Response: true })
      );
    } catch (_) {}
  }
}

function setLED(color) {
  if (window.R1 && typeof window.R1.setLED === "function") {
    window.R1.setLED(color);
  } else {
    const map = {
      green: "#639922", amber: "#EF9F27", red: "#E24B4A",
      blue: "#378ADD", teal: "#1D9E75", off: "transparent"
    };
    document.body.style.borderColor = map[color] || "transparent";
    document.documentElement.style.borderColor = map[color] || "transparent";
  }
}

function blinkLED(color, opts) {
  if (window.R1 && typeof window.R1.blinkLED === "function") {
    return window.R1.blinkLED(color, opts);
  }
}

async function ocSend(skill, cmd, params) {
  if (window.R1 && typeof window.R1.ocSend === "function") {
    return window.R1.ocSend(skill, cmd, params);
  }
}

async function ocReceive(opts) {
  if (window.R1 && typeof window.R1.ocReceive === "function") {
    return window.R1.ocReceive(opts);
  }
  throw new Error("OpenClaw not available");
}

async function storageGet(key) {
  if (window.R1 && typeof window.R1.storageGet === "function") {
    return window.R1.storageGet(key);
  }
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}

async function storageSet(key, value) {
  if (window.R1 && typeof window.R1.storageSet === "function") {
    return window.R1.storageSet(key, value);
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) { return false; }
}

// ── DOM REFS ───────────────────────────────────────────────────────────────

const el = {
  statusBadge:       document.getElementById("status-badge"),
  cameraSection:     document.getElementById("camera-section"),
  cameraPreview:     document.getElementById("camera-preview"),
  fractalCanvas:     document.getElementById("fractal-canvas"),
  cameraPlaceholder: document.getElementById("camera-placeholder"),
  captureFlash:      document.getElementById("capture-flash"),
  rotationIndicator: document.getElementById("rotation-indicator"),
  paletteLabel:      document.getElementById("palette-label"),
  paletteSwatches:   document.getElementById("palette-swatches"),
  complexityFill:    document.getElementById("complexity-fill"),
  complexityValue:   document.getElementById("complexity-value"),
  queueRow:          document.getElementById("queue-row"),
  queueCount:        document.getElementById("queue-count"),
  renderStatus:      document.getElementById("render-status"),
  renderProgressFill: document.getElementById("render-progress-fill"),
  hintLeft:          document.getElementById("hint-left"),
  hintRight:         document.getElementById("hint-right"),
  historyOverlay:    document.getElementById("history-overlay"),
  historyList:       document.getElementById("history-list"),
  historyCount:      document.getElementById("history-count"),
  dtapRing:          document.getElementById("dtap-ring"),
};

// ── K-MEANS COLOR EXTRACTION ───────────────────────────────────────────────

/**
 * Extract dominant colors from an ImageData using K-means clustering.
 * @param {ImageData} imageData
 * @param {number} k Number of clusters
 * @returns {{r,g,b,hex}[]}
 */
function extractPalette(imageData, k = K_MEANS_K) {
  const { data, width, height } = imageData;
  const pixels = [];

  // Downsample — every 8th pixel for speed
  const step = 8;
  for (let i = 0; i < data.length; i += step * 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    // Skip near-black, near-white, and transparent pixels for richer palettes
    if (a < 128) continue;
    const brightness = (r + g + b) / 3;
    if (brightness < 18 || brightness > 238) continue;
    pixels.push([r, g, b]);
  }

  if (pixels.length < k) {
    // Fallback: return evenly spaced hues
    return Array.from({ length: k }, (_, i) => {
      const hue = (i / k) * 360;
      return hslToRgbObj(hue, 65, 50);
    });
  }

  // Initialize centroids by spreading across the pixel array
  let centroids = [];
  const step2 = Math.floor(pixels.length / k);
  for (let i = 0; i < k; i++) {
    centroids.push([...pixels[i * step2]]);
  }

  // K-means iteration (max 12 iterations)
  let assignments = new Array(pixels.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    let moved = false;
    // Assign pixels to nearest centroid
    for (let pi = 0; pi < pixels.length; pi++) {
      let minDist = Infinity;
      let nearest = 0;
      const [pr, pg, pb] = pixels[pi];
      for (let ci = 0; ci < k; ci++) {
        const [cr, cg, cb] = centroids[ci];
        const d = (pr - cr) ** 2 + (pg - cg) ** 2 + (pb - cb) ** 2;
        if (d < minDist) { minDist = d; nearest = ci; }
      }
      if (assignments[pi] !== nearest) { assignments[pi] = nearest; moved = true; }
    }
    if (!moved) break;

    // Recompute centroids
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (let pi = 0; pi < pixels.length; pi++) {
      const c = assignments[pi];
      sums[c][0] += pixels[pi][0];
      sums[c][1] += pixels[pi][1];
      sums[c][2] += pixels[pi][2];
      sums[c][3]++;
    }
    for (let ci = 0; ci < k; ci++) {
      const n = sums[ci][3];
      if (n > 0) {
        centroids[ci] = [
          Math.round(sums[ci][0] / n),
          Math.round(sums[ci][1] / n),
          Math.round(sums[ci][2] / n)
        ];
      }
    }
  }

  // Sort by cluster size (most dominant first)
  const clusterSizes = new Array(k).fill(0);
  for (const a of assignments) clusterSizes[a]++;
  const indexed = centroids.map((c, i) => ({ c, size: clusterSizes[i] }));
  indexed.sort((a, b) => b.size - a.size);

  return indexed.map(({ c }) => {
    const [r, g, b] = c;
    return { r, g, b, hex: rgbToHex(r, g, b) };
  });
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

function hslToRgbObj(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  const r = f(0), g = f(8), b = f(4);
  return { r, g, b, hex: rgbToHex(r, g, b) };
}

// ── FRACTAL PREVIEW RENDERER (Canvas, quick mode) ─────────────────────────

/**
 * Render a simple flame-fractal-inspired preview on canvas using palette colors.
 * This is a procedural approximation for instant on-device preview.
 */
function renderFractalPreview(canvas, palette, complexity) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#060610";
  ctx.fillRect(0, 0, W, H);

  if (!palette.length) return;

  const colors = palette.map(p => p.hex);
  const iters = complexity * 800 + 2000;

  // Affine IFS (iterated function system) — fractal flame skeleton
  const transforms = buildTransforms(complexity, palette);

  // Chaos game: iterate and accumulate
  const accumulator = new Float32Array(W * H);
  const colorAcc    = new Uint8ClampedArray(W * H * 3);

  let px = 0, py = 0;
  const cx = W / 2, cy = H / 2;
  const scale = Math.min(W, H) * (0.28 + complexity * 0.025);

  for (let i = 0; i < iters; i++) {
    const t = transforms[Math.floor(Math.random() * transforms.length)];
    const nx = t.a * px + t.b * py + t.e;
    const ny = t.c * px + t.d * py + t.f;

    // Apply non-linear variation
    let vx = nx, vy = ny;
    const r2 = nx * nx + ny * ny;
    if (t.variation === 0) {
      // sinusoidal
      vx = Math.sin(nx);
      vy = Math.sin(ny);
    } else if (t.variation === 1) {
      // spherical
      const inv = r2 > 0.0001 ? 1 / r2 : 1;
      vx = nx * inv; vy = ny * inv;
    } else if (t.variation === 2) {
      // swirl
      const s = Math.sin(r2), c2 = Math.cos(r2);
      vx = nx * s - ny * c2;
      vy = nx * c2 + ny * s;
    } else if (t.variation === 3) {
      // horseshoe
      const inv = r2 > 0.0001 ? 1 / Math.sqrt(r2) : 1;
      vx = inv * (nx - ny) * (nx + ny);
      vy = inv * 2 * nx * ny;
    }

    px = vx; py = vy;

    // Skip first 20 iters (transient)
    if (i < 20) continue;

    const sx = Math.round(cx + px * scale);
    const sy = Math.round(cy + py * scale);
    if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;

    const idx = sy * W + sx;
    accumulator[idx] += 1;

    const col = palette[t.colorIdx];
    const rgb = idx * 3;
    if (colorAcc[rgb] === 0) {
      colorAcc[rgb]     = col.r;
      colorAcc[rgb + 1] = col.g;
      colorAcc[rgb + 2] = col.b;
    } else {
      colorAcc[rgb]     = (colorAcc[rgb]     + col.r) >> 1;
      colorAcc[rgb + 1] = (colorAcc[rgb + 1] + col.g) >> 1;
      colorAcc[rgb + 2] = (colorAcc[rgb + 2] + col.b) >> 1;
    }
  }

  // Log-density tone mapping
  let maxLog = 0;
  const logMap = new Float32Array(W * H);
  for (let i = 0; i < accumulator.length; i++) {
    if (accumulator[i] > 0) {
      logMap[i] = Math.log(accumulator[i] + 1);
      if (logMap[i] > maxLog) maxLog = logMap[i];
    }
  }

  const imgData = ctx.createImageData(W, H);
  const out = imgData.data;
  for (let i = 0; i < W * H; i++) {
    if (logMap[i] === 0) continue;
    const t = logMap[i] / maxLog;
    const alpha = Math.pow(t, 0.5) * 255;
    const bright = Math.pow(t, 0.35);
    const rgb = i * 3;
    const px4 = i * 4;
    out[px4]     = Math.min(255, Math.round(colorAcc[rgb]     * bright * 1.4));
    out[px4 + 1] = Math.min(255, Math.round(colorAcc[rgb + 1] * bright * 1.4));
    out[px4 + 2] = Math.min(255, Math.round(colorAcc[rgb + 2] * bright * 1.4));
    out[px4 + 3] = Math.min(255, Math.round(alpha));
  }
  ctx.putImageData(imgData, 0, 0);
}

function buildTransforms(complexity, palette) {
  const count = Math.min(3 + Math.floor(complexity / 2.5), 6);
  const variations = [0, 1, 2, 3];
  const transforms = [];

  const angleStep = (2 * Math.PI) / count;
  for (let i = 0; i < count; i++) {
    const angle = angleStep * i + (Math.sin(i * 1.618) * 0.4);
    const scale = 0.4 + Math.sin(i * 2.1 + complexity) * 0.2;
    const a = scale * Math.cos(angle);
    const b = -scale * Math.sin(angle);
    const c = scale * Math.sin(angle);
    const d = scale * Math.cos(angle);
    const e = Math.cos(i * 1.3) * 0.6;
    const f = Math.sin(i * 2.7) * 0.6;
    transforms.push({
      a, b, c, d, e, f,
      variation: variations[i % variations.length],
      colorIdx: i % palette.length
    });
  }
  return transforms;
}

// ── CAMERA ────────────────────────────────────────────────────────────────

let cameraStream = null;
let rotationInterval = null;

async function startCamera() {
  if (cameraStream) return true;
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 240, height: 100, facingMode: "environment" },
      audio: false
    });
    el.cameraPreview.srcObject = cameraStream;
    el.cameraPreview.style.display = "block";
    el.cameraPlaceholder.style.display = "none";

    // Rotate through camera if available (simulate R1 rotating camera)
    let rot = 0;
    rotationInterval = setInterval(() => {
      rot = (rot + 5) % 360;
      state.cameraRotation = rot;
      el.rotationIndicator.textContent = rot + "°";
    }, 200);

    return true;
  } catch (err) {
    el.cameraPreview.style.display = "none";
    el.cameraPlaceholder.style.display = "flex";
    return false;
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
  if (rotationInterval) {
    clearInterval(rotationInterval);
    rotationInterval = null;
  }
  el.cameraPreview.style.display = "none";
  el.cameraPreview.srcObject = null;
}

/**
 * Capture a frame from the camera and extract palette.
 * Returns palette array or null on failure.
 */
async function captureAndExtract() {
  // Flash effect
  el.captureFlash.style.opacity = "0.9";
  setTimeout(() => { el.captureFlash.style.opacity = "0"; }, 80);

  // Try to get a real frame from the camera video element
  let imageData = null;
  if (cameraStream && el.cameraPreview.readyState >= 2) {
    try {
      const offscreen = document.createElement("canvas");
      offscreen.width  = el.cameraPreview.videoWidth  || 240;
      offscreen.height = el.cameraPreview.videoHeight || 100;
      const octx = offscreen.getContext("2d");
      octx.drawImage(el.cameraPreview, 0, 0, offscreen.width, offscreen.height);
      imageData = octx.getImageData(0, 0, offscreen.width, offscreen.height);
    } catch (_) {}
  }

  if (!imageData) {
    // Synthetic palette from the current camera rotation angle + complexity seed
    // (used when actual camera isn't available — gives visually interesting results)
    imageData = generateSyntheticImageData(state.cameraRotation, state.complexity);
  }

  return extractPalette(imageData, K_MEANS_K);
}

/**
 * Generate synthetic image data based on rotation angle (for environments without camera).
 */
function generateSyntheticImageData(rotation, complexity) {
  const W = 120, H = 60;
  const buf = new Uint8ClampedArray(W * H * 4);
  const rad = (rotation * Math.PI) / 180;
  const seed = rotation * 0.0174533 + complexity * 0.628;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x / W - 0.5) * 2;
      const ny = (y / H - 0.5) * 2;
      const d  = Math.sqrt(nx * nx + ny * ny);
      const a  = Math.atan2(ny, nx) + rad;

      const h  = ((a / (2 * Math.PI) + 0.5 + seed * 0.3 + d * 0.4) % 1) * 360;
      const sv = 0.5 + Math.sin(d * 6 + seed) * 0.3;
      const lv = 0.35 + Math.cos(a * 3 + seed) * 0.2 + complexity * 0.015;

      const rgb = hslToRgbObj(h, sv * 100, lv * 100);
      const i = (y * W + x) * 4;
      buf[i]     = rgb.r;
      buf[i + 1] = rgb.g;
      buf[i + 2] = rgb.b;
      buf[i + 3] = 255;
    }
  }
  return { data: buf, width: W, height: H };
}

// ── UI UPDATE ─────────────────────────────────────────────────────────────

function updateComplexityUI() {
  const pct = ((state.complexity - 1) / 9) * 100;
  el.complexityFill.style.width = pct + "%";
  el.complexityValue.textContent = state.complexity;
}

function setStatusBadge(text, color) {
  el.statusBadge.textContent = text;
  const colors = {
    green:  { bg: "#1a2a0a", fg: "#8bc34a" },
    amber:  { bg: "#2a1a00", fg: "#EF9F27" },
    red:    { bg: "#2a0808", fg: "#E24B4A" },
    blue:   { bg: "#081828", fg: "#378ADD" },
    purple: { bg: "#180a28", fg: "#c878ff" },
    gray:   { bg: "#1a1a1a", fg: "#888" },
  };
  const c = colors[color] || colors.gray;
  el.statusBadge.style.background = c.bg;
  el.statusBadge.style.color      = c.fg;
}

function renderPaletteSwatches(palette) {
  if (!palette || !palette.length) {
    el.paletteSwatches.innerHTML = Array(5).fill('<div class="swatch-empty"></div>').join("");
    return;
  }
  el.paletteSwatches.innerHTML = palette.map(c =>
    `<div class="swatch" style="background:${c.hex};" aria-label="Color ${c.hex}">
       <div class="swatch-hex">${c.hex}</div>
     </div>`
  ).join("");
}

function setRenderStatus(text, progress = null) {
  el.renderStatus.textContent = text;
  if (progress !== null) {
    el.renderProgressFill.style.width = Math.max(0, Math.min(100, progress)) + "%";
  }
}

function updateQueueDisplay() {
  const active = state.renderQueue.filter(r => r.status !== "done" && r.status !== "error");
  if (active.length === 0) {
    el.queueCount.textContent = "—";
  } else {
    const pos = active.findIndex(r => r.status === "rendering");
    if (pos >= 0) {
      el.queueCount.textContent = `#${pos + 1} of ${active.length}`;
    } else {
      el.queueCount.textContent = `${active.length} queued`;
    }
  }
}

// ── HINT BAR ──────────────────────────────────────────────────────────────

function setHints(left, right) {
  el.hintLeft.textContent  = left;
  el.hintRight.textContent = right;
}

// ── HISTORY ───────────────────────────────────────────────────────────────

async function loadHistory() {
  state.paletteHistory = (await storageGet(K_PALETTE_HISTORY)) || [];
  state.favorites      = (await storageGet(K_FAVORITES))       || [];
  // Merge favorite flags
  const favSet = new Set(state.favorites);
  state.paletteHistory.forEach(h => { h.isFavorite = favSet.has(h.id); });
}

async function saveHistoryEntry(palette, complexity) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const entry = { id, ts: Date.now(), palette, complexity, isFavorite: false };
  state.paletteHistory.unshift(entry);
  if (state.paletteHistory.length > MAX_HISTORY) {
    state.paletteHistory = state.paletteHistory.slice(0, MAX_HISTORY);
  }
  await storageSet(K_PALETTE_HISTORY, state.paletteHistory);
  return entry;
}

async function toggleFavorite(id) {
  const entry = state.paletteHistory.find(h => h.id === id);
  if (!entry) return;
  entry.isFavorite = !entry.isFavorite;
  state.favorites = state.paletteHistory.filter(h => h.isFavorite).map(h => h.id);
  await storageSet(K_FAVORITES, state.favorites);
  await storageSet(K_PALETTE_HISTORY, state.paletteHistory);
}

function formatTimestamp(ts) {
  const d = new Date(ts);
  const hrs  = d.getHours().toString().padStart(2, "0");
  const mins = d.getMinutes().toString().padStart(2, "0");
  const day  = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${day} ${hrs}:${mins}`;
}

function showHistoryOverlay() {
  state.mode = "history";
  el.historyOverlay.style.display = "flex";
  setLED("off");
  setStatusBadge("HISTORY", "purple");

  const list = el.historyList;
  list.innerHTML = "";

  if (state.paletteHistory.length === 0) {
    list.innerHTML = '<div style="padding:16px;text-align:center;color:#7c7c7c;font-size:13px;">No palettes saved yet</div>';
  } else {
    state.paletteHistory.forEach(entry => {
      const item = document.createElement("div");
      item.className = "history-item" + (entry.isFavorite ? " is-favorite" : "");
      item.dataset.id = entry.id;

      const swatchHtml = entry.palette.slice(0, 6).map(c =>
        `<div class="history-swatch" style="background:${c.hex};"></div>`
      ).join("");

      item.innerHTML = `
        <div class="history-swatches">${swatchHtml}</div>
        <div class="history-meta">
          <div class="history-ts">${formatTimestamp(entry.ts)}</div>
          <div class="history-complexity">Complexity ${entry.complexity} · ${entry.palette.length} colors</div>
        </div>
        <div class="history-fav">${entry.isFavorite ? "★" : "☆"}</div>
      `;

      // Tap = load, hold (600ms) = toggle favorite
      let holdTimer = null;
      item.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        holdTimer = setTimeout(async () => {
          holdTimer = null;
          await toggleFavorite(entry.id);
          const favEl = item.querySelector(".history-fav");
          if (favEl) favEl.textContent = entry.isFavorite ? "★" : "☆";
          item.classList.toggle("is-favorite", entry.isFavorite);
          speak(entry.isFavorite ? "Added to favorites." : "Removed from favorites.");
        }, 600);
      });
      item.addEventListener("pointerup", (e) => {
        if (e.button !== 0) return;
        if (holdTimer !== null) {
          clearTimeout(holdTimer);
          holdTimer = null;
          loadPaletteFromHistory(entry);
        }
      });
      item.addEventListener("pointerleave", () => {
        if (holdTimer !== null) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
      });

      list.appendChild(item);
    });
  }

  el.historyCount.textContent = state.paletteHistory.length + " saved";
  setHints("SCROLL=browse", "PTT=close");
  speak("Palette history. " + state.paletteHistory.length + " entries. Tap to load, hold to favorite.");
}

function hideHistoryOverlay() {
  el.historyOverlay.style.display = "none";
  state.mode = state.palette.length ? "captured" : "idle";
  restoreMainState();
}

function loadPaletteFromHistory(entry) {
  state.palette    = entry.palette;
  state.complexity = entry.complexity;
  hideHistoryOverlay();
  renderPaletteSwatches(state.palette);
  updateComplexityUI();
  setStatusBadge("LOADED", "green");
  setLED("green");
  setRenderStatus("Palette loaded from history", 0);
  speak("Palette loaded. " + state.palette.length + " colors. Complexity " + state.complexity + ".");
}

// ── RENDER QUEUE ──────────────────────────────────────────────────────────

/**
 * Send palette to OpenClaw render queue (Chaotica/JWildfire).
 * Returns the render job ID.
 */
async function queueFractalRender(palette, complexity) {
  const jobId = "f" + (++state.renderCount).toString().padStart(3, "0") + "_" + Date.now().toString(36);
  const job = {
    id:         jobId,
    ts:         Date.now(),
    palette,
    complexity,
    status:     "queued",
    eta:        estimateRenderTime(complexity),
    renderNum:  state.renderCount,
  };
  state.renderQueue.push(job);
  state.currentRender = job;

  setLED("amber");
  setStatusBadge("QUEUED", "amber");
  updateQueueDisplay();

  try {
    await ocSend("fractal-render", "queue", {
      jobId,
      palette: palette.map(c => c.hex),
      complexity,
      engine: state.settings.renderEngine,
      outputPath: `~/fractals/fractal_${jobId}.png`
    });

    job.status = "rendering";
    setLED("blue");
    setStatusBadge("RENDER", "blue");
    setRenderStatus(`Rendering fractal ${state.renderCount}...`, 5);
    updateQueueDisplay();

    speak(
      "Palette captured — " + palette.length + " colors. " +
      "Complexity " + complexity + ". Rendering..."
    );

    // Wait for OpenClaw response (fractal engine completion signal)
    const resp = await ocReceive({ timeoutMs: 180000 });

    job.status = "done";
    const elapsed = Math.round((Date.now() - job.ts) / 1000);
    const mins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    const timeStr = mins > 0
      ? `${mins}m ${secs}s`
      : `${secs}s`;

    setLED("green");
    setStatusBadge("DONE", "green");
    setRenderStatus(`Fractal ${state.renderCount} complete in ${timeStr}`, 100);
    updateQueueDisplay();

    speak(`Fractal ${state.renderCount} complete in ${timeStr}.`);

    const outputPath = resp.data?.outputPath || `fractal_${jobId}.png`;
    setTimeout(() => {
      setRenderStatus(`Saved: ${outputPath.split("/").pop()}`, 100);
    }, 2500);

    return job;

  } catch (err) {
    job.status = "error";
    setLED("red");
    setStatusBadge("ERROR", "red");
    blinkLED("red", { count: 3, intervalMs: 250 });

    const errMsg = err.message.includes("timeout")
      ? "Render timed out. Check Chaotica is running."
      : "OpenClaw error. Check local skill is running.";

    setRenderStatus(errMsg, 0);
    updateQueueDisplay();
    speak("Render error. " + errMsg);
    throw err;
  }
}

/**
 * Send palette to local-renderer for quick fractal preview (rendered on canvas).
 */
async function quickGenFractal(palette, complexity) {
  state.mode = "quickgen";
  setLED("blue");
  setStatusBadge("QUICK", "blue");
  setRenderStatus("Quick generating fractal...", 0);
  speak("Quick fractal mode. Generating preview.");

  // Show canvas, hide camera placeholder
  el.fractalCanvas.style.display = "block";
  el.fractalCanvas.width  = (el.cameraSection && el.cameraSection.offsetWidth) || 230;
  el.fractalCanvas.height = 100;
  el.cameraPreview.style.display = "none";

  el.fractalCanvas.classList.add("fractal-animating");

  try {
    // First: show an instant local preview (procedural)
    renderFractalPreview(el.fractalCanvas, palette, complexity);
    setRenderStatus("Local preview rendered", 40);

    // Then: send to local-renderer for an enhanced version
    await ocSend("local-renderer", "fractal", {
      palette: palette.map(c => ({ hex: c.hex, r: c.r, g: c.g, b: c.b })),
      complexity,
      width:  230,
      height: 100,
      style:  "flame"
    });

    setRenderStatus("Waiting for AI fractal...", 60);
    const resp = await ocReceive({ timeoutMs: 60000 });

    el.fractalCanvas.classList.remove("fractal-animating");

    if (resp.data?.imageDataUrl) {
      // Render the AI-returned image onto the canvas
      const img = new Image();
      img.onload = () => {
        const ctx = el.fractalCanvas.getContext("2d");
        ctx.clearRect(0, 0, el.fractalCanvas.width, el.fractalCanvas.height);
        ctx.drawImage(img, 0, 0, el.fractalCanvas.width, el.fractalCanvas.height);
      };
      img.src = resp.data.imageDataUrl;
    }

    setLED("green");
    setStatusBadge("PREVIEW", "green");
    setRenderStatus("AI fractal preview ready", 100);
    speak("Quick fractal preview ready.");
    state.mode = "rendered";
    setHints("HOLD=full render", "TAP=new capture");

  } catch (err) {
    el.fractalCanvas.classList.remove("fractal-animating");
    // Keep the local procedural preview — it's still useful
    setLED("green");
    setStatusBadge("LOCAL", "green");
    setRenderStatus("Local preview (AI unavailable)", 100);
    speak("Local fractal preview. AI bridge unavailable.");
    state.mode = "rendered";
    setHints("HOLD=full render", "TAP=new capture");
  }
}

/**
 * Rough estimate of render time in seconds based on complexity.
 * Complexity 1 → ~15s, Complexity 10 → ~3m 30s
 */
function estimateRenderTime(complexity) {
  return Math.round(15 + Math.pow(complexity, 1.7) * 8);
}

// ── CORE FLOW ─────────────────────────────────────────────────────────────

function restoreMainState() {
  if (state.palette.length > 0) {
    setLED("green");
    setStatusBadge("READY", "green");
    setHints("TAP=capture  HOLD=render", "SCROLL=complexity");
  } else {
    setLED("green");
    setStatusBadge("READY", "green");
    setHints("TAP=capture", "SCROLL=complexity");
  }
}

// ── PTT INTERACTION — DOUBLE-TAP DETECTION ─────────────────────────────

const DOUBLE_TAP_MS = 400;
let lastTapTime = 0;

async function handleSingleTap() {
  if (state.mode === "history") {
    hideHistoryOverlay();
    return;
  }
  if (state.mode === "rendering") return; // Don't interrupt active renders

  // ── CAPTURE & EXTRACT PALETTE ──
  state.mode = "capturing";
  setLED("amber");
  setStatusBadge("SCAN", "amber");
  setRenderStatus("Scanning scene...", 0);
  setHints("scanning...", "");
  el.cameraPlaceholder.style.display = "none";

  speak("Scanning.");

  await startCamera();

  // Brief pause to let camera stabilize (or show synthetic)
  await new Promise(r => setTimeout(r, 300));

  setRenderStatus("Extracting palette...", 20);

  let palette;
  try {
    palette = await captureAndExtract();
  } catch (err) {
    setLED("red");
    setStatusBadge("ERROR", "red");
    setRenderStatus("Capture failed. Try again.", 0);
    speak("Capture failed.");
    state.mode = "idle";
    restoreMainState();
    return;
  }

  state.palette = palette;
  state.mode    = "captured";

  // Save to history
  await saveHistoryEntry(palette, state.complexity);

  // UI
  renderPaletteSwatches(palette);
  setRenderStatus("Palette captured", 100);
  setLED("green");
  setStatusBadge("CAPTURED", "green");
  setHints("HOLD=render  D-TAP=quick", "SCROLL=complexity");

  const colorWord = palette.length === 1 ? "color" : "colors";
  speak(`Palette captured — ${palette.length} ${colorWord}. Complexity ${state.complexity}. Hold PTT to render.`);
}

async function handleDoubleTap() {
  if (state.mode === "history") {
    hideHistoryOverlay();
    return;
  }
  if (!state.palette.length && state.mode !== "captured") {
    // Capture first if no palette
    await handleSingleTap();
    // Then immediately quick-gen
    if (state.palette.length) {
      await quickGenFractal(state.palette, state.complexity);
    }
    return;
  }

  // Double-tap with existing palette → quick preview
  await quickGenFractal(state.palette, state.complexity);
}

async function handleLongPress() {
  if (state.mode === "history") {
    // In history: toggle favorite of first visible item
    hideHistoryOverlay();
    return;
  }
  if (state.mode === "rendering") return;

  if (!state.palette.length) {
    speak("No palette captured yet. Tap PTT first.");
    blinkLED("amber", { count: 2, intervalMs: 200 });
    return;
  }

  state.mode = "rendering";
  try {
    await queueFractalRender(state.palette, state.complexity);
    state.mode = "rendered";
    setHints("TAP=new capture", "HOLD=render again");
  } catch (_) {
    state.mode = "captured";
    setHints("HOLD=render  D-TAP=quick", "SCROLL=complexity");
  }
}

// ── EVENT WIRING ──────────────────────────────────────────────────────────

// PTT tap — with double-tap detection
window.addEventListener("sideClick", () => {
  const now = Date.now();
  const delta = now - lastTapTime;
  lastTapTime = now;

  // Flash the double-tap ring indicator
  el.dtapRing.classList.add("flash");
  setTimeout(() => el.dtapRing.classList.remove("flash"), 200);

  if (delta < DOUBLE_TAP_MS) {
    // Double tap
    clearTimeout(state.doubleTapTimer);
    state.doubleTapTimer = null;
    handleDoubleTap();
  } else {
    // Potentially single tap — wait to see if a second comes
    state.doubleTapTimer = setTimeout(() => {
      state.doubleTapTimer = null;
      handleSingleTap();
    }, DOUBLE_TAP_MS);
  }
});

// Long press — render
window.addEventListener("longPressStart", () => {
  clearTimeout(state.doubleTapTimer);
  state.doubleTapTimer = null;
  handleLongPress();
});

// Scroll — adjust complexity
window.addEventListener("scrollUp", () => {
  if (state.mode === "history") {
    el.historyList.scrollBy({ top: -44, behavior: "smooth" });
    return;
  }
  if (state.complexity < 10) {
    state.complexity++;
    updateComplexityUI();
    speak("Complexity " + state.complexity + ".");
  }
});

window.addEventListener("scrollDown", () => {
  if (state.mode === "history") {
    el.historyList.scrollBy({ top: 44, behavior: "smooth" });
    return;
  }
  if (state.complexity > 1) {
    state.complexity--;
    updateComplexityUI();
    speak("Complexity " + state.complexity + ".");
  }
});

// ── SETTINGS PERSISTENCE ──────────────────────────────────────────────────

async function saveSettings() {
  await storageSet(K_SETTINGS, state.settings);
}

async function loadSettings() {
  const saved = await storageGet(K_SETTINGS);
  if (saved) Object.assign(state.settings, saved);
}

// ── INIT ──────────────────────────────────────────────────────────────────

async function init() {
  // Load persisted data
  await Promise.all([loadHistory(), loadSettings()]);

  // Apply persisted complexity from settings
  if (state.settings.lastComplexity) {
    state.complexity = state.settings.lastComplexity;
  }

  // Restore last palette if available
  if (state.paletteHistory.length > 0) {
    const last = state.paletteHistory[0];
    state.palette    = last.palette;
    state.complexity = last.complexity;
    renderPaletteSwatches(state.palette);
    setRenderStatus("Last palette restored", 0);
  }

  updateComplexityUI();
  setLED("green");
  setStatusBadge("READY", "green");
  setHints("TAP=capture  HOLD=render", "SCROLL=complexity");

  // Start camera immediately for live preview
  startCamera().catch(() => {});

  // Announce ready
  speak("FractalCam ready. Tap to capture a palette, hold to render.");
}

// Save settings on unload
window.addEventListener("pagehide", () => {
  state.settings.lastComplexity = state.complexity;
  saveSettings();
});

// Boot
init().catch(err => {
  setLED("red");
  setStatusBadge("ERROR", "red");
  setRenderStatus("Init error: " + err.message, 0);
});
