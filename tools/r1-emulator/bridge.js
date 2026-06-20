/* R1 Emulator bridge — injected as the first <head> script of every app by server.mjs.
 * Supplies mock implementations of the R1 Creations native bridges so a Creation runs
 * unmodified in a desktop browser, PLUS a host/Playwright control surface (window.__r1emu)
 * and instrumentation (registered listeners, DOM snapshots, WCAG contrast audit) used by
 * the automated test framework. Bridge surface mirrors docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md. */
(function () {
  "use strict";
  if (window.__r1emu) return;

  var emu = {
    config: { llmMode: "auto", autoDelayMs: 350, liveEndpoint: "/__r1emu/llm" },
    responder: null,
    orientation: 0,            // 0,1,2,3 = 0/90/180/270 degrees
    _accel: new Set(),
    _pendingLLM: [],
    _sttTranscript: "",
    _cameraBlob: null,
    _listeners: {},            // event name -> subscriber count (instrumentation)
    _llmCount: 0,
    _react: 0,                 // count of app-initiated outputs (speak/llm/camera/voice) — liveness signal
    _fidelity: [],             // device-incompatible patterns detected at runtime
  };
  window.__r1emu = emu;

  function toHost(type, payload) {
    // Count only app-initiated OUTPUT (speak/llm/camera/voice/exit) as a "reaction" — this lets the
    // operability probe see controls whose only effect is audio or an LLM call, not a visible redraw.
    if (/^(tts|llm|plugin|stt|camera|exit)$/.test(type)) emu._react++;
    try { window.parent.postMessage({ __r1emu: true, type: type, payload: payload || {} }, "*"); } catch (_) {}
  }
  emu.toHost = toHost;
  function fidelityWarn(msg) { if (emu._fidelity.indexOf(msg) < 0) emu._fidelity.push(msg); toHost("fidelity", { warn: msg }); }

  // hardware profile the emulator models (sources: docs/KNOWLEDGEBASE/R1-HARDWARE.md)
  emu.hw = {
    soc: "MediaTek MT6765 (Helio P35), 8x Cortex-A53",
    ram: "4 GB LPDDR4", storage: "128 GB eMMC",
    screen: { viewport: [240, 282], native: [640, 480], panel: "2.88in IPS", portraitOnly: true },
    camera: "8MP 3264x2448, motorized 360deg (Rabbit Eye)", battery: "~1000 mAh",
    os: "Android 13 AOSP (RabbitOS)",
    sensors: ["accelerometer 3-axis 10-100Hz", "gyroscope", "magnetometer/compass", "GPS (not in SDK)"],
    inputs: ["analog scroll wheel", "PTT side button (mic-gated)", "touchscreen"],
  };
  // perf probe — counts main-thread long tasks (>50ms). Under the harness CPU throttle these reflect
  // the modest P35; a high count = the app will feel janky on-device.
  emu._perf = { longTasks: 0, maxTask: 0 };
  try {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (e) { emu._perf.longTasks++; if (e.duration > emu._perf.maxTask) emu._perf.maxTask = Math.round(e.duration); });
    }).observe({ entryTypes: ["longtask"] });
  } catch (_) {}

  /* ---- instrumentation: record which events the app subscribes to ---- */
  function patchAEL(target) {
    if (!target || target.__r1emuPatched) return;
    var orig = target.addEventListener;
    if (typeof orig !== "function") return;
    target.addEventListener = function (type, fn, opts) {
      emu._listeners[type] = (emu._listeners[type] || 0) + 1;
      return orig.call(this, type, fn, opts);
    };
    target.__r1emuPatched = true;
  }
  patchAEL(window);
  patchAEL(document);

  // Fidelity guard: the real R1 WebView CRASHES ~3s after preventDefault() on a touch/pointer event
  // (docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md, COMMUNITY-TIPS.md). A desktop browser does NOT — so an app
  // that does this passes here but dies on-device. Warn loudly the first time.
  var _pd = Event.prototype.preventDefault;
  Event.prototype.preventDefault = function () {
    if (/^(touch|pointer)/.test(this.type) && !emu._pdWarned) {
      emu._pdWarned = true;
      fidelityWarn("preventDefault() on a '" + this.type + "' event — this CRASHES the real R1 WebView ~3s later. Use pointerdown/up WITHOUT preventDefault.");
    }
    return _pd.apply(this, arguments);
  };

  // Fidelity: the R1 prohibits WebSocket and only allows HTTPS to named domains (no http/localhost/
  // bare-IP/odd-port). The desktop browser allows all of these — so warn to prevent false confidence.
  var _WS = window.WebSocket;
  if (_WS) {
    var WSShim = function (url, protocols) {
      fidelityWarn("new WebSocket(" + url + ") — WebSocket is PROHIBITED on the R1. Use fetch/XHR over HTTPS.");
      return protocols == null ? new _WS(url) : new _WS(url, protocols);
    };
    WSShim.CONNECTING = 0; WSShim.OPEN = 1; WSShim.CLOSING = 2; WSShim.CLOSED = 3;
    window.WebSocket = WSShim;
  }
  var _fetch = window.fetch;
  if (_fetch) {
    window.fetch = function (input) {
      var u = typeof input === "string" ? input : (input && input.url) || "";
      if (/^http:\/\//i.test(u) || /\/\/(localhost|127\.|0\.0\.0\.0|\d+\.\d+\.\d+\.\d+)/i.test(u)) {
        fidelityWarn("fetch(" + u.slice(0, 60) + ") — R1 allows only HTTPS named domains (no http/localhost/bare-IP/odd-port). Blocked on-device.");
      }
      return _fetch.apply(this, arguments);
    };
  }

  /* ---- error + console capture (this is what diagnoses "the app didn't start") ---- */
  window.addEventListener("error", function (e) {
    toHost("error", { message: e.message, source: e.filename, line: e.lineno, col: e.colno,
      stack: e.error && e.error.stack });
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e.reason;
    toHost("error", { message: "Unhandled rejection: " + (r && r.message ? r.message : String(r)),
      stack: r && r.stack });
  });
  ["log", "warn", "error", "info"].forEach(function (level) {
    var orig = console[level] ? console[level].bind(console) : function () {};
    console[level] = function () {
      try { toHost("console", { level: level, args: Array.prototype.map.call(arguments, function (a) {
        try { return typeof a === "string" ? a : JSON.stringify(a); } catch (_) { return String(a); } }) }); } catch (_) {}
      return orig.apply(null, arguments);
    };
  });

  /* ---- hardware event injection (host/Playwright calls these) ---- */
  emu.fire = function (name, detail) { window.dispatchEvent(new CustomEvent(name, { detail: detail })); };
  emu.doublePTT = function () { emu.fire("sideClick"); setTimeout(function () { emu.fire("sideClick"); }, 50); };

  /* ---- accelerometer / orientation ---- */
  function feedAccel(x, y, z) {
    emu._accel.forEach(function (cb) {
      try { cb({ rawX: x, rawY: y, rawZ: z, x: x, y: y, z: z, tiltX: x / 9.8, tiltY: y / 9.8, tiltZ: z / 9.8 }); } catch (_) {}
    });
    try {
      var ev = new Event("devicemotion");
      ev.accelerationIncludingGravity = { x: x, y: y, z: z };
      ev.acceleration = { x: x, y: y, z: z };
      window.dispatchEvent(ev);
    } catch (_) {}
  }
  emu.tilt = function (x, y, z) { feedAccel(x || 0, y || 0, z == null ? 9.8 : z); };
  // gyroscope / compass (DeviceOrientationEvent) — confirmed working on R1 per community apps
  emu.orient = function (alpha, beta, gamma) {
    try {
      var ev = new Event("deviceorientation");
      ev.alpha = alpha || 0; ev.beta = beta || 0; ev.gamma = gamma || 0; ev.absolute = true;
      window.dispatchEvent(ev);
    } catch (_) {}
    toHost("orient", { alpha: alpha || 0, beta: beta || 0, gamma: gamma || 0 });
  };
  emu.shake = function (mag) { var m = mag || 22; feedAccel(m, m, m); };
  // resting gravity for the current orientation (so tilt apps read "down" correctly when rotated)
  emu._emitGravity = function () {
    var g = 9.8, a = emu.orientation * Math.PI / 2;
    feedAccel(Math.sin(a) * g, Math.cos(a) * g, 0);
  };
  emu.setOrientation = function (o) {
    emu.orientation = ((o % 4) + 4) % 4;
    window.dispatchEvent(new CustomEvent("rotate", { detail: emu.orientation }));
    emu._emitGravity();
    return emu.orientation;
  };

  window.creationSensors = {
    accelerometer: {
      start: function (cb) { emu._accel.add(cb); toHost("accel", { active: true }); },
      stop: function () { emu._accel.clear(); toHost("accel", { active: false }); },
    },
  };

  /* ---- touch / pointer synthesis (real R1 uses pointerdown/up; never preventDefault) ---- */
  function dispatchPointer(type, x, y, buttons) {
    var el = document.elementFromPoint(x, y) || document.body;
    var common = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1,
      pointerType: "touch", isPrimary: true, button: 0, buttons: buttons };
    try { el.dispatchEvent(new PointerEvent(type, common)); }
    catch (_) { el.dispatchEvent(new MouseEvent(type.replace("pointer", "mouse"), common)); }
    return el;
  }
  emu.touch = function (type, x, y) {
    if (type === "tap") {
      var el = dispatchPointer("pointerdown", x, y, 1);
      dispatchPointer("pointerup", x, y, 0);
      try { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: y })); } catch (_) {}
    } else {
      dispatchPointer(type.indexOf("pointer") === 0 ? type : "pointer" + type, x, y, type === "up" ? 0 : 1);
    }
    toHost("touch", { type: type, x: Math.round(x), y: Math.round(y) });
  };
  emu.swipe = function (x1, y1, x2, y2, steps) {
    steps = steps || 8;
    dispatchPointer("pointerdown", x1, y1, 1);
    for (var i = 1; i <= steps; i++) { var t = i / steps; dispatchPointer("pointermove", x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 1); }
    dispatchPointer("pointerup", x2, y2, 0);
    toHost("touch", { type: "swipe", from: [Math.round(x1), Math.round(y1)], to: [Math.round(x2), Math.round(y2)] });
  };

  /* ---- storage (per-app namespaced, base64 strings passed through unchanged) ---- */
  function ns(prefix, key) { return prefix + "r1emu::" + location.pathname + "::" + key; }
  function makeStore(prefix) {
    return {
      getItem: function (k) { return Promise.resolve(localStorage.getItem(ns(prefix, k))); },
      setItem: function (k, v) { localStorage.setItem(ns(prefix, k), v); return Promise.resolve(true); },
      removeItem: function (k) { localStorage.removeItem(ns(prefix, k)); return Promise.resolve(true); },
      keys: function () {
        var base = ns(prefix, ""), out = [];
        for (var i = 0; i < localStorage.length; i++) {
          var key = localStorage.key(i);
          if (key.indexOf(base) === 0) out.push(key.slice(base.length));
        }
        return Promise.resolve(out);
      },
    };
  }
  window.creationStorage = { plain: makeStore("p:"), secure: makeStore("s:") };

  /* ---- LLM / TTS / camera (window.creation SDK wrapper) ---- */
  function autoReply(payload) {
    if (payload && payload.image) return "[emulator vision] image received. prompt: " + (payload.prompt || "(none)");
    var msg = (payload && (payload.message || payload.prompt)) || "";
    return "[emulator LLM] " + (msg ? "echo: " + msg : "ok");
  }
  function deliverPluginMessage(text) {
    if (typeof window.onPluginMessage === "function") {
      try { window.onPluginMessage({ data: JSON.stringify({ message: text }), message: text }); } catch (_) {}
    }
  }
  window.creation = {
    sendMessage: function (payload) {
      emu._llmCount++;
      toHost("llm", { payload: payload, mode: emu.config.llmMode });
      if (emu.config.llmMode === "manual") {
        return new Promise(function (resolve) {
          emu._pendingLLM.push(function (text) { deliverPluginMessage(text); resolve({ content: text, text: text }); });
          toHost("llm-pending", { payload: payload });
        });
      }
      if (emu.config.llmMode === "live") {
        var body = { prompt: payload.message || payload.prompt || "" };
        if (payload.system) body.system = payload.system;
        if (payload.image)  body.image  = payload.image;
        return _fetch(emu.config.liveEndpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }).then(function (r) { return r.json(); }).then(function (d) {
          var text = d.result || ("[LLM error] " + (d.error || "unknown"));
          deliverPluginMessage(text);
          return { content: text, text: text };
        }).catch(function (err) {
          var text = "[LLM unreachable] " + err.message;
          deliverPluginMessage(text);
          return { content: text, text: text };
        });
      }
      return new Promise(function (resolve) {
        setTimeout(function () {
          var text = emu.responder ? emu.responder(payload) : autoReply(payload);
          deliverPluginMessage(text);
          resolve({ content: text, text: text });
        }, emu.config.autoDelayMs);
      });
    },
    speak: function (text) { toHost("tts", { text: text }); return Promise.resolve(); },
    captureImage: function () {
      toHost("camera", {});
      if (emu._cameraBlob) return Promise.resolve(emu._cameraBlob);
      var c = document.createElement("canvas"); c.width = 240; c.height = 240;
      var x = c.getContext("2d");
      x.fillStyle = "#222"; x.fillRect(0, 0, 240, 240);
      x.fillStyle = "#a8d85a"; x.font = "13px sans-serif"; x.fillText("emulator camera", 55, 122);
      return new Promise(function (resolve) { c.toBlob(function (b) { resolve(b); }, "image/jpeg", 0.9); });
    },
  };

  /* ---- low-level PluginMessageHandler (LLM/TTS/Journal) ---- */
  window.PluginMessageHandler = {
    postMessage: function (json) {
      emu._llmCount++;
      var payload; try { payload = JSON.parse(json); } catch (_) { payload = { message: json }; }
      toHost("plugin", { payload: payload });
      setTimeout(function () {
        deliverPluginMessage(emu.responder ? emu.responder(payload) : autoReply(payload));
      }, emu.config.autoDelayMs);
    },
  };

  /* ---- TTS (CreationAudioHandler) ---- */
  window.CreationAudioHandler = {
    postMessage: function (j) {
      var payload; try { payload = JSON.parse(j); } catch (_) { payload = { raw: j }; }
      toHost("tts", { payload: payload });
    },
  };

  /* ---- STT (CreationVoiceHandler) ---- */
  window.CreationVoiceHandler = {
    postMessage: function (cmd) {
      var c = String(cmd).replace(/"/g, "");
      toHost("stt", { cmd: c });
      if (c === "stop") {
        setTimeout(function () {
          if (typeof window.onPluginMessage === "function") {
            try { window.onPluginMessage({ data: { type: "sttEnded", transcript: emu._sttTranscript } }); } catch (_) {}
          }
        }, 150);
      }
    },
  };

  /* ---- touch injection bridge (now actually synthesizes pointer events) ---- */
  window.TouchEventHandler = {
    postMessage: function (j) {
      var d; try { d = JSON.parse(j); } catch (_) { d = {}; }
      var x = d.x || 0, y = d.y || 0;
      if (d.type === "tap") emu.touch("tap", x, y);
      else if (d.type === "down") emu.touch("down", x, y);
      else if (d.type === "up") emu.touch("up", x, y);
      else if (d.type === "move") emu.touch("move", x, y);
      else if (d.type === "cancel") emu.touch("cancel", x, y);
      toHost("touch", { raw: j });
    },
  };

  /* ---- exit ---- */
  window.closeWebView = { postMessage: function () { toHost("exit", {}); } };

  /* ---- host control surface ---- */
  emu.replyLLM = function (text) { var f = emu._pendingLLM.shift(); if (f) f(text); };
  emu.setLiveEndpoint = function (url) { emu.config.liveEndpoint = url || "/__r1emu/llm"; };
  emu.setTranscript = function (t) { emu._sttTranscript = t == null ? "" : t; };
  emu.fireSTT = function (t) {
    if (t != null) emu._sttTranscript = t;
    if (typeof window.onPluginMessage === "function") {
      try { window.onPluginMessage({ data: { type: "sttEnded", transcript: emu._sttTranscript } }); } catch (_) {}
    }
  };
  emu.setCameraBlob = function (b) { emu._cameraBlob = b; };
  emu.setMode = function (m) { emu.config.llmMode = m; };

  /* ---- instrumentation read-outs (the automated auditor consumes these) ---- */
  emu.snapshot = function () {
    var active = [];
    document.querySelectorAll(".screen.active, .active").forEach(function (e) { if (e.id) active.push(e.id); });
    var txt = (document.body && document.body.innerText || "").replace(/\s+/g, " ").trim();
    var cv = document.querySelector("canvas"), chash = 0;
    if (cv && cv.width && cv.height) {
      try {
        // Hash the WHOLE canvas (strided), not just a corner — R1 apps draw their action center-screen,
        // so a top-left-only sample misses aim arrows, selected glyphs, sprites and reports them static.
        var d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
        for (var i = 0; i < d.length; i += 53) chash = (chash * 31 + d[i]) % 1000003;
      } catch (_) {}
    }
    return { active: active.join(","), textLen: txt.length, text: txt.slice(0, 140),
      els: document.querySelectorAll("*").length, canvas: chash };
  };

  function lum(r, g, b) {
    var a = [r, g, b].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function parseRGB(s) {
    var m = (s || "").match(/rgba?\(([^)]+)\)/); if (!m) return null;
    var p = m[1].split(",").map(function (x) { return parseFloat(x); });
    return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] };
  }
  function effBg(el) {
    var e = el;
    while (e) { var c = parseRGB(getComputedStyle(e).backgroundColor); if (c && c.a > 0) return c; e = e.parentElement; }
    return { r: 10, g: 10, b: 10, a: 1 }; // R1 apps default to a near-black background
  }
  emu.contrastAudit = function () {
    var fails = [], seen = 0;
    if (!document.body) return fails;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode()) && seen < 500) {
      var t = (n.nodeValue || "").trim(); if (t.length < 2) continue;
      var el = n.parentElement; if (!el) continue;
      var cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
      var fg = parseRGB(cs.color); if (!fg || fg.a === 0) continue;
      var bg = effBg(el);
      var lf = lum(fg.r, fg.g, fg.b), lb = lum(bg.r, bg.g, bg.b);
      var ratio = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
      var size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700;
      var large = size >= 24 || (size >= 18.66 && bold);
      var min = large ? 3 : 4.5;
      seen++;
      if (ratio < min) fails.push({ text: t.slice(0, 40), fg: cs.color,
        bg: "rgb(" + bg.r + "," + bg.g + "," + bg.b + ")", ratio: Math.round(ratio * 100) / 100, size: size, min: min });
    }
    return fails;
  };
  emu.report = function () {
    return {
      path: location.pathname,
      orientation: emu.orientation,
      listeners: emu._listeners,
      hasPluginMessage: typeof window.onPluginMessage === "function",
      llmCalls: emu._llmCount,
      react: emu._react,
      screens: Array.prototype.map.call(document.querySelectorAll(".screen"), function (s) { return s.id; }),
      buttons: document.querySelectorAll("button, [role=button], .btn, [data-action]").length,
      snapshot: emu.snapshot(),
      contrast: emu.contrastAudit(),
      fidelity: emu._fidelity.slice(),
      hw: emu.hw,
      perf: emu._perf,
    };
  };

  toHost("ready", { path: location.pathname });
})();
