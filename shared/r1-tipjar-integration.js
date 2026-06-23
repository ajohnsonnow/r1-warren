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
  // Default handles — override by calling R1TipJar.open({ paypal, venmo, cashapp, note }) directly
  const DEFAULT_HANDLES = {
    paypal: '',
    venmo: '',
    cashapp: '',
    note: '☕ Support this creation'
  };

  function init() {
    try {
      R1.onPTT({
        onLong: () => { if (typeof R1TipJar !== 'undefined') R1TipJar.open(DEFAULT_HANDLES); },
      });
    } catch (e) { console.warn("R1 TipJar: PTT not available", e); }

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
