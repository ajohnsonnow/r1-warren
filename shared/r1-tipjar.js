/**
 * r1-tipjar.js — drop-in "buy me a coffee" tip jar for R1 Creations.
 *
 * Tier 0 (no backend, works for every R1 owner). The R1 can't process a payment,
 * so it shows a QR code; the supporter scans it with their phone camera, which
 * opens PayPal / Venmo / Cash App to pay. The handle is also shown as text so a
 * tip is still possible if the QR can't render (offline).
 *
 * Usage — overlay from any app (e.g. a menu "☕ Tip" item):
 *   <script src="../../shared/r1-tipjar.js"></script>
 *   R1TipJar.open({ paypal: 'yourslug', venmo: 'yourhandle', cashapp: 'yourcashtag' });
 *   // scroll wheel switches method · PTT closes
 *
 * Usage — full-screen standalone:  R1TipJar.open(cfg, { fullscreen: true });
 *
 * Config (omit any method you don't use):
 *   paypal  → paypal.me slug   → https://paypal.me/<slug>
 *   venmo   → username (no @)   → https://venmo.com/u/<handle>
 *   cashapp → cashtag  (no $)   → https://cash.app/$<cashtag>
 *   note    → optional thank-you line shown at the top
 *
 * QR images come from api.qrserver.com (HTTPS). Payment URLs are public, so this
 * leaks nothing sensitive; swap qrSrc() for a bundled encoder later if you want
 * zero external calls.
 */
"use strict";
(function () {
  const TEAL = "#1D9E75";

  // Default tip handles — shared across all apps.
  // Apps can override by passing config to R1TipJar.open({ paypal: 'other', ... }).
  const SITE_DEFAULTS = {
    paypal:  "r1warren",
    venmo:   "ajnow",
    cashapp: "ajnow",
    note:    "If these apps help you, buy me a coffee ☕",
  };

  // Each method: how to build the pay URL and the human-readable handle.
  const METHODS = [
    { key: "paypal",  label: "PayPal",   emoji: "🅿️", url: h => `https://paypal.me/${h}`,  show: h => `paypal.me/${h}` },
    { key: "venmo",   label: "Venmo",    emoji: "🔵", url: h => `https://venmo.com/u/${h}`, show: h => `@${h}` },
    { key: "cashapp", label: "Cash App", emoji: "🟢", url: h => `https://cash.app/$${h}`,   show: h => `$${h}` },
  ];

  let styleInjected = false;
  let root = null, methods = [], idx = 0, fullscreenMode = false;
  let hScrollUp = null, hScrollDown = null, hSide = null;

  function injectStyle() {
    if (styleInjected) return;
    styleInjected = true;
    const css = `
      .r1tj-overlay{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;
        align-items:center;justify-content:flex-start;background:#0a0a0f;color:#e8e8f0;padding:8px 6px;
        font-family:system-ui,-apple-system,sans-serif;user-select:none;overflow:hidden;}
      .r1tj-note{font-size:12px;color:#cfcfe0;text-align:center;margin:2px 0 6px;line-height:1.2;}
      .r1tj-card{display:flex;flex-direction:column;align-items:center;gap:6px;}
      .r1tj-method{font-size:15px;font-weight:600;display:flex;align-items:center;gap:6px;}
      .r1tj-qrwrap{width:160px;height:160px;background:#fff;border-radius:8px;display:flex;
        align-items:center;justify-content:center;overflow:hidden;}
      .r1tj-qr{width:160px;height:160px;display:block;}
      .r1tj-handle{font-size:14px;font-weight:700;color:${TEAL};word-break:break-all;text-align:center;}
      .r1tj-hint{font-size:10px;color:#8a8a9a;text-align:center;margin-top:3px;line-height:1.3;}
      .r1tj-dots{display:flex;gap:6px;margin-top:8px;}
      .r1tj-dot{width:7px;height:7px;border-radius:50%;background:#3a3a4a;}
      .r1tj-dot.on{background:${TEAL};}
      .r1tj-foot{position:absolute;bottom:4px;left:0;width:100%;font-size:8px;color:#8484a0;text-align:center;}
    `;
    const s = document.createElement("style");
    s.textContent = css;
    document.head.appendChild(s);
  }

  function qrSrc(data) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&data=${encodeURIComponent(data)}`;
  }

  function render() {
    if (!root) return;
    const m = methods[idx];
    const payUrl = m.def.url(m.handle);
    root.querySelector(".r1tj-card").innerHTML =
      `<div class="r1tj-method">${m.def.emoji} ${m.def.label}</div>
       <div class="r1tj-qrwrap">
         <img class="r1tj-qr" alt="${m.def.label} QR code" src="${qrSrc(payUrl)}"
              onerror="this.style.display='none'">
       </div>
       <div class="r1tj-handle">${m.def.show(m.handle)}</div>
       <div class="r1tj-hint">Scan with your phone to tip</div>`;
    root.querySelector(".r1tj-dots").innerHTML =
      methods.map((_, i) => `<span class="r1tj-dot ${i === idx ? "on" : ""}"></span>`).join("");
  }

  function move(delta) {
    if (methods.length < 2) return;
    idx = (idx + delta + methods.length) % methods.length;
    render();
  }

  function open(config = {}, opts = {}) {
    injectStyle();
    const cfg = { ...SITE_DEFAULTS, ...config };
    methods = METHODS
      .filter(def => cfg[def.key])
      .map(def => ({ def, handle: String(cfg[def.key]).replace(/^[@$]/, "") }));
    if (methods.length === 0) { console.warn("R1TipJar: no payment handles configured"); return; }

    close();                       // enforce single instance
    idx = 0;
    fullscreenMode = !!opts.fullscreen;

    root = document.createElement("div");
    root.className = "r1tj-overlay";
    const note = cfg.note || "Thanks for the support 💛";
    const footHint = fullscreenMode ? "" : " · scroll: switch · PTT: close";
    root.innerHTML =
      `<div class="r1tj-note">${note}</div>
       <div class="r1tj-card"></div>
       <div class="r1tj-dots"></div>
       <div class="r1tj-foot">structuredforgrowth.com · Built by Anth${footHint}</div>`;
    document.body.appendChild(root);
    render();

    hScrollUp = () => move(-1);
    hScrollDown = () => move(1);
    window.addEventListener("scrollUp", hScrollUp);
    window.addEventListener("scrollDown", hScrollDown);
    if (!fullscreenMode) {
      hSide = () => close();
      window.addEventListener("sideClick", hSide);
    }
    try {
      document.documentElement.style.borderColor = TEAL;
      document.body.style.borderColor = TEAL;
    } catch (_) {}
  }

  function close() {
    if (hScrollUp)   window.removeEventListener("scrollUp", hScrollUp);
    if (hScrollDown) window.removeEventListener("scrollDown", hScrollDown);
    if (hSide)       window.removeEventListener("sideClick", hSide);
    hScrollUp = hScrollDown = hSide = null;
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { open, close, METHODS };
  } else {
    window.R1TipJar = { open, close };
  }
})();
