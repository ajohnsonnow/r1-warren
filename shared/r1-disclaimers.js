/**
 * r1-disclaimers.js — shared disclaimer banners for R1 Creations
 * Inject by calling R1Disclaimer.inject(type) after DOMContentLoaded.
 */
(function () {
  "use strict";

  const MESSAGES = {
    health: "For informational/educational purposes only. Not medical advice. Not intended to diagnose, treat, cure, or prevent any condition. Consult a qualified healthcare professional.",
    crisis: "If you are in crisis, call or text 988 (US). Outside the US: contact your local emergency number or findahelpline.com. This app does not replace professional mental health care.",
    finance: "For informational/educational purposes only. Not financial, investment, or tax advice. Consult a licensed professional. Projections use assumptions that may not reflect actual returns.",
    alcohol: "Drink responsibly. Do not drink and drive. This app is intended for adults of legal drinking age in your jurisdiction.",
    "dual-use": "Authorized use only. Only use this tool on networks or systems you own or have explicit written permission to test. Unauthorized use may violate the CFAA and equivalent laws.",
    allergy: "AI-generated content — verify all allergy information with a qualified healthcare professional before relying on it. This is not a substitute for a medical alert bracelet or professional medical advice.",
    "ai-content": "AI-generated content — images and outputs are created by AI models and may not reflect reality.",
  };

  const STYLE = `
    position:fixed;bottom:0;left:0;right:0;
    background:rgba(20,14,8,0.95);
    border-top:1px solid #3a2010;
    font-size:11px;color:#a09080;
    padding:3px 8px 4px;
    line-height:1.4;text-align:center;
    z-index:9999;pointer-events:none;
  `;

  const R1Disclaimer = {
    inject(type) {
      const msg = MESSAGES[type];
      if (!msg) return;
      const el = document.createElement("div");
      el.id = "r1-disclaimer-banner";
      el.setAttribute("style", STYLE);
      el.setAttribute("role", "alert");
      el.setAttribute("aria-live", "polite");
      el.textContent = msg;
      if (document.body) {
        document.body.appendChild(el);
      } else {
        document.addEventListener("DOMContentLoaded", () => document.body.appendChild(el));
      }
    },
  };

  globalThis.R1Disclaimer = R1Disclaimer;
})();
