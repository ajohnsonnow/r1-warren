/**
 * r1-tipjar-integration.js — Universal tip jar menu integration for R1 apps.
 *
 * Drop-in module that adds "☕ Tip" to any R1 app. Requires r1-tipjar.js to be loaded first.
 *
 * Usage in any app:
 *   <script src="../../shared/r1-tipjar.js"></script>
 *   <script src="../../shared/r1-tipjar-integration.js"></script>
 *   // Automatically wires PTT long-hold to open tip jar menu
 *   // Or call manually: TipJarIntegration.open()
 *
 * The tip jar overlay is top-level and closes on any interaction (scroll, PTT, side-click).
 * Your app continues normally underneath.
 */
"use strict";
(function () {
  // Default author handles (struct.io/rabbit-r1-skillz)
  const DEFAULT_HANDLES = {
    paypal: 'r1warren',
    venmo: 'ajnow',
    cashapp: 'ajnow',
    note: '☕ Support this creation'
  };

  let pttPressTime = 0;
  const LONG_PRESS_MS = 800; // 800ms = "hold"

  function onPTTDown() {
    pttPressTime = Date.now();
  }

  function onPTTUp() {
    if (!pttPressTime) return;
    const duration = Date.now() - pttPressTime;
    pttPressTime = 0;

    // Long-hold = open tip jar
    if (duration >= LONG_PRESS_MS && typeof R1TipJar !== 'undefined') {
      R1TipJar.open(DEFAULT_HANDLES);
    }
  }

  function init() {
    // Hook into R1 PTT events if available
    // Most R1 apps use sideClick (tap) and sideHold (hold)
    try {
      window.addEventListener('sideDown', onPTTDown);
      window.addEventListener('sideUp', onPTTUp);
    } catch (_) {}

    // Also expose manual trigger
    if (!window.TipJarIntegration) {
      window.TipJarIntegration = {
        open: () => {
          if (typeof R1TipJar !== 'undefined') {
            R1TipJar.open(DEFAULT_HANDLES);
          }
        },
        close: () => {
          if (typeof R1TipJar !== 'undefined' && R1TipJar.close) {
            R1TipJar.close();
          }
        }
      };
    }
  }

  // Auto-init when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
