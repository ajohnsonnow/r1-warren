/**
 * r1-backend-client.js — R1 → bring-your-own backend gateway client
 *
 * System-agnostic: point this at ANY compatible backend you run yourself
 * (your own server, a cloud function, a self-hosted gateway — your choice).
 * For zero-config text/voice, use the R1 native on-device LLM instead via
 * sendToLLM() in r1-sdk-helpers.js — no backend required.
 *
 * Handles: HMAC signing, registration bootstrap, async job polling,
 * per-app credential storage via creationStorage.secure.
 *
 * Usage:
 *   <script src="../../shared/r1-sdk-helpers.js"></script>
 *   <script src="../../shared/r1-backend-client.js"></script>
 *
 *   // Initialize once per Creation (usually in boot())
 *   const backend = new R1BackendClient({
 *     baseUrl:           'https://api.yourdomain.com',   // YOUR backend
 *     registrationToken: 'YOUR_REGISTRATION_TOKEN',
 *   });
 *   await backend.init();  // loads/creates device_id + secret
 *
 *   // Async job (long-running):
 *   const taskId = await backend.post('/api/image/generate', {
 *     prompt: 'a rabbit on the moon',
 *     width: 512, height: 512,
 *   });
 *   const result = await backend.waitForTask(taskId, {
 *     onProgress: (pct) => renderProgressBar(pct),
 *     timeoutMs: 300000,
 *   });
 *
 *   // Sync LLM call (short responses only):
 *   const { result } = await backend.postSync('/api/llm/sync', { prompt: 'Hello' });
 */

"use strict";

class R1BackendClient {
  constructor({ baseUrl, registrationToken, pollIntervalMs = 1500 }) {
    this._base     = baseUrl.replace(/\/$/, '');
    this._regToken = registrationToken;
    this._pollMs   = pollIntervalMs;
    this._deviceId = null;
    this._secret   = null;
  }

  // ── Init / registration ──────────────────────────────────────────────────

  async init() {
    // Load cached device_id from plain storage (not secret — it's a public ID)
    this._deviceId = await this._storageGet('backend:device_id');
    this._secret   = await this._secureGet('backend:secret');

    if (!this._deviceId) {
      this._deviceId = this._genUUID();
      await this._storagePlain('backend:device_id', this._deviceId);
    }

    if (!this._secret) {
      await this._register();
    }
  }

  async _register() {
    const resp = await fetch(`${this._base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        registration_token: this._regToken,
        device_id: this._deviceId,
      }),
    });

    if (!resp.ok) {
      const err = await resp.text();
      throw new Error(`Registration failed (${resp.status}): ${err}`);
    }

    const data = await resp.json();
    this._secret = data.secret;
    // Store in hardware-backed secure storage — never in plain storage
    await window.creationStorage?.secure?.setItem(
      'backend:secret', btoa(JSON.stringify(this._secret))
    );
  }

  // ── Signed fetch ─────────────────────────────────────────────────────────

  async _sign(method, path, bodyStr) {
    const ts   = String(Math.floor(Date.now() / 1000));
    const bodyBytes = new TextEncoder().encode(bodyStr);
    const bodyHash  = await this._sha256hex(bodyBytes);
    const message   = `${ts}:${method.toUpperCase()}:${path}:${bodyHash}`;
    const sig       = await this._hmacHex(this._secret, message);
    return { ts, sig };
  }

  async post(path, body) {
    if (!this._secret) throw new Error('R1BackendClient not initialized — call init() first');

    const bodyStr = JSON.stringify(body);
    const { ts, sig } = await this._sign('POST', path, bodyStr);

    const resp = await fetch(`${this._base}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type':   'application/json',
        'X-Device-ID':    this._deviceId,
        'X-Timestamp':    ts,
        'X-Signature':    sig,
        'User-Agent':     'R1Creation/1.0',
      },
      body: bodyStr,
    });

    if (resp.status === 401) throw new Error('Auth failed — device may need re-registration');
    if (resp.status === 429) throw new Error('Rate limit exceeded — try again later');
    if (!resp.ok) {
      const err = await resp.text();
      throw new Error(`Backend error (${resp.status}): ${err}`);
    }

    return resp.json();
  }

  async postSync(path, body) {
    return this.post(path, body);
  }

  // ── Task polling ─────────────────────────────────────────────────────────

  async waitForTask(taskId, { onProgress, timeoutMs = 300000 } = {}) {
    const start = Date.now();

    return new Promise((resolve, reject) => {
      const poll = setInterval(async () => {
        if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          reject(new Error('Task timeout'));
          return;
        }

        try {
          const ts  = String(Math.floor(Date.now() / 1000));
          const bodyStr = '';
          const { sig } = await this._sign('GET', `/api/tasks/${taskId}`, bodyStr);

          const resp = await fetch(`${this._base}/api/tasks/${taskId}`, {
            headers: {
              'X-Device-ID':  this._deviceId,
              'X-Timestamp':  ts,
              'X-Signature':  sig,
              'User-Agent':   'R1Creation/1.0',
            },
          });

          if (!resp.ok) return; // transient error, keep polling

          const data = await resp.json();

          if (onProgress && data.progress != null) {
            onProgress(data.progress);
          }

          if (data.status === 'done') {
            clearInterval(poll);
            resolve(data.result);
          } else if (data.status === 'error') {
            clearInterval(poll);
            reject(new Error(data.error || 'Task failed'));
          }
          // else 'pending' or 'running' — keep polling
        } catch (_) {
          // Network error — keep polling
        }
      }, this._pollMs);
    });
  }

  // ── Storage helpers ──────────────────────────────────────────────────────

  async _storageGet(key) {
    try {
      const raw = await window.creationStorage?.plain?.getItem(key);
      return raw ? JSON.parse(atob(raw)) : null;
    } catch (_) { return null; }
  }

  async _storagePlain(key, value) {
    try {
      await window.creationStorage?.plain?.setItem(key, btoa(JSON.stringify(value)));
    } catch (_) {}
  }

  async _secureGet(key) {
    try {
      const raw = await window.creationStorage?.secure?.getItem(key);
      return raw ? JSON.parse(atob(raw)) : null;
    } catch (_) { return null; }
  }

  // ── Crypto helpers (WebCrypto API — available in R1 WebView) ────────────

  async _sha256hex(data) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async _hmacHex(secret, message) {
    const enc     = new TextEncoder();
    const keyBuf  = enc.encode(secret);
    const msgBuf  = enc.encode(message);
    const key     = await crypto.subtle.importKey(
      'raw', keyBuf, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, msgBuf);
    return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  _genUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }
}

// Backwards-compatible alias (legacy name) — prefer R1BackendClient.

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { R1BackendClient };
} else {
  window.R1BackendClient = R1BackendClient;
}
