/**
 * r1-stats-engine.js — Gamification + RPG stats layer for R1 Creations
 *
 * Provides: XP, level progression, per-app stat tracking, achievement system,
 * and a full stats panel overlay with attribution footer.
 *
 * Usage:
 *   <script src="../../shared/r1-sdk-helpers.js"></script>
 *   <script src="../../shared/r1-stats-engine.js"></script>
 *
 *   const stats = new R1Stats(STATS_CONFIG);
 *   await stats.load();
 *   await stats.recordSession();                  // +XP, check achievements
 *   await stats.increment('totalScreams');         // track a counter
 *   await stats.update('bestDecibel', 97, Math.max); // track a max
 *   const newAch = await stats.checkAchievements(); // returns newly unlocked []
 *   stats.showPanel();                             // opens stats overlay
 *   // stats.isPanelOpen → true while panel visible; check before handling PTT
 *
 * Config shape:
 *   {
 *     appName:    'Scream Rater',
 *     appIcon:    '🎤',
 *     version:    '1.0.0',
 *     xpPerSession: 10,              // XP awarded on recordSession()
 *     statKeys: [                    // ordered list of stats to display
 *       { key: 'totalScreams', label: 'Total Screams', icon: '🌟' },
 *       { key: 'bestDecibel',  label: 'Best Scream',   icon: '🏆', unit: 'dB' },
 *       { key: 'avgRating',    label: 'Avg Rating',    icon: '📊', decimals: 1 },
 *     ],
 *     levelTitles: [                 // [minLevel, title] ascending
 *       [1, 'Whisperer'], [5, 'Mumbler'], [10, 'Yeller'],
 *       [20, 'Screamer'], [40, 'Banshee'], [75, 'Harbinger'],
 *     ],
 *     achievements: [
 *       { id: 'first_scream', name: 'First Scream', icon: '✅', rarity: 'common',
 *         condition: (s) => s.totalScreams >= 1 },
 *       { id: 'diamond_lungs', name: 'Diamond Lungs', icon: '💎', rarity: 'rare',
 *         condition: (s) => s.bestDecibel >= 100 },
 *     ],
 *   }
 *
 * Rarity values: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
 *
 * Attribution footer: structuredforgrowth.com | Built by Anth
 */

"use strict";

class R1Stats {
  constructor(config) {
    this._cfg  = config || {};
    // Storage key derived from appName — stays stable across sessions
    this._key  = 'r1s:' + (this._cfg.appName || 'app').replace(/\s+/g, '_').toLowerCase();
    this._data = null;
    this._panel      = null;
    this._achScroll  = 0;
    this.isPanelOpen = false;
    this._boundScroll = null;
    this._boundClick  = null;
  }

  // ─── LOAD / SAVE ──────────────────────────────────────────────────────────

  async load() {
    try {
      const raw = await window.creationStorage?.plain?.getItem(this._key);
      if (raw) this._data = JSON.parse(atob(raw));
    } catch (_) {}
    if (!this._data) {
      this._data = { xp: 0, sessions: 0, stats: {}, unlocked: [] };
    }
    return this;
  }

  async save() {
    if (!this._data) return;
    try {
      await window.creationStorage?.plain?.setItem(this._key, btoa(JSON.stringify(this._data)));
    } catch (_) {}
  }

  // ─── XP + LEVEL ───────────────────────────────────────────────────────────

  get xp()      { return this._data?.xp ?? 0; }
  get sessions(){ return this._data?.sessions ?? 0; }

  // Total XP needed to reach level N: N * N * 50  (L1=50, L10=5000, L50=125K)
  _xpForLevel(n) { return n * n * 50; }

  get level() {
    let lv = 1;
    while (this.xp >= this._xpForLevel(lv + 1)) lv++;
    return lv;
  }

  get xpInLevel()  { return this.xp - this._xpForLevel(this.level); }
  get xpToNext()   { return this._xpForLevel(this.level + 1) - this._xpForLevel(this.level); }
  get xpPercent()  { return Math.min(100, Math.round(this.xpInLevel / this.xpToNext * 100)); }

  get title() {
    const titles = this._cfg.levelTitles || [];
    let t = 'Beginner';
    for (const [lvl, name] of titles) {
      if (this.level >= lvl) t = name;
    }
    return t;
  }

  async addXP(amount) {
    if (!this._data) await this.load();
    this._data.xp = (this._data.xp ?? 0) + Math.max(0, amount);
    await this.save();
  }

  // ─── STAT KEYS ────────────────────────────────────────────────────────────

  getStat(key) { return this._data?.stats?.[key] ?? 0; }

  async setStat(key, value) {
    if (!this._data) await this.load();
    this._data.stats[key] = value;
    await this.save();
  }

  async increment(key, amount = 1) {
    if (!this._data) await this.load();
    this._data.stats[key] = (this._data.stats[key] ?? 0) + amount;
    await this.save();
  }

  // Update with a merge function — e.g. update('bestScore', 97, Math.max)
  async update(key, value, mergeFn) {
    if (!this._data) await this.load();
    const prev = this._data.stats[key];
    this._data.stats[key] = (prev === undefined || !mergeFn) ? value : mergeFn(prev, value);
    await this.save();
  }

  // ─── SESSIONS + XP ────────────────────────────────────────────────────────

  async recordSession() {
    if (!this._data) await this.load();
    this._data.sessions = (this._data.sessions ?? 0) + 1;
    await this.addXP(this._cfg.xpPerSession ?? 10);
    return await this.checkAchievements();
  }

  // ─── ACHIEVEMENTS ─────────────────────────────────────────────────────────

  get unlocked() { return this._data?.unlocked ?? []; }
  isUnlocked(id) { return this.unlocked.includes(id); }

  async checkAchievements() {
    if (!this._data || !this._cfg.achievements) return [];
    const fresh = [];
    const ctx = { ...this._data.stats, sessions: this._data.sessions, xp: this._data.xp, level: this.level };
    for (const ach of this._cfg.achievements) {
      if (!this.isUnlocked(ach.id) && ach.condition && ach.condition(ctx)) {
        this._data.unlocked.push(ach.id);
        fresh.push(ach);
      }
    }
    if (fresh.length > 0) await this.save();
    return fresh;
  }

  // ─── STATS PANEL ──────────────────────────────────────────────────────────

  static _RARITY = {
    common:    '#5a5d80',
    uncommon:  '#5ab05a',
    rare:      '#4a90d9',
    epic:      '#EF9F27',
    legendary: '#c070ff',
  };

  _ensurePanel() {
    if (this._panel && this._panel.parentNode) return this._panel;
    const el = document.createElement('div');
    el.id = 'r1-stats-panel';
    el.style.cssText = [
      'position:fixed;inset:0;z-index:9999',
      'background:#07091200;display:none;flex-direction:column',
      'font-family:system-ui,-apple-system,sans-serif',
      'color:#dde0f5;user-select:none;-webkit-user-select:none',
      'transition:background 0.15s',
    ].join(';');
    document.body.appendChild(el);
    this._panel = el;
    return el;
  }

  _renderPanel() {
    const cfg    = this._cfg;
    const allAch = cfg.achievements || [];
    const statKeys = cfg.statKeys || [];
    const RC     = R1Stats._RARITY;

    const statRows = statKeys.map(sk => {
      const raw = this.getStat(sk.key);
      const val = sk.decimals !== undefined ? Number(raw).toFixed(sk.decimals) : raw;
      return `<div style="display:flex;align-items:center;justify-content:space-between;` +
             `padding:4px 10px;border-bottom:1px solid #0d0f1e">` +
               `<div style="display:flex;align-items:center;gap:5px">` +
                 `<span style="font-size:12px">${sk.icon || '▸'}</span>` +
                 `<span style="font-size:11px;color:#7b80a8">${sk.label}</span>` +
               `</div>` +
               `<span style="font-size:12px;font-weight:700;font-variant-numeric:tabular-nums">` +
                 `${val}${sk.unit ? ' ' + sk.unit : ''}` +
               `</span>` +
             `</div>`;
    }).join('');

    const achRows = allAch.map(a => {
      const on = this.isUnlocked(a.id);
      const rc = RC[a.rarity] || RC.common;
      return `<div style="display:flex;align-items:center;gap:6px;padding:5px 10px;` +
             `border-bottom:1px solid #0d0f1e;opacity:${on ? 1 : 0.3}">` +
               `<span style="font-size:14px;flex-shrink:0">${on ? a.icon : '🔒'}</span>` +
               `<div style="flex:1;min-width:0;overflow:hidden">` +
                 `<div style="font-size:11px;font-weight:600;` +
                      `color:${on ? '#dde0f5' : '#3a3c5a'};` +
                      `overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${a.name}</div>` +
                 `<div style="font-size:9px;color:${rc};text-transform:uppercase;letter-spacing:0.08em">${a.rarity}</div>` +
               `</div>` +
             `</div>`;
    }).join('');

    const xpPct  = this.xpPercent;
    const lvlStr = `Lv ${this.level} · ${this.title}`;
    const xpStr  = `${this.xpInLevel} / ${this.xpToNext} XP`;
    const achStr = `${this.unlocked.length}/${allAch.length}`;
    const vStr   = cfg.version ? `v${cfg.version}` : '';

    this._panel.innerHTML =
      // ── HEADER ──────────────────────────────────────────────────────────
      `<div style="flex-shrink:0;background:#0c0e20;border-bottom:1px solid #191b30;padding:7px 10px 5px">` +
        `<div style="display:flex;align-items:center;gap:7px">` +
          `<span style="font-size:20px;flex-shrink:0">${cfg.appIcon || '⭐'}</span>` +
          `<div style="flex:1;min-width:0">` +
            `<div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">` +
              `${cfg.appName || 'App'}` +
            `</div>` +
            `<div style="font-size:10px;color:#7b8fff;font-weight:600;margin-top:1px">${lvlStr}</div>` +
          `</div>` +
          `<div style="text-align:right;flex-shrink:0">` +
            `<div style="font-size:9px;color:#3a3c5a;line-height:1.3">${xpStr}</div>` +
            `<div style="font-size:9px;color:#2a2c48;margin-top:1px">${this.sessions} sessions</div>` +
          `</div>` +
        `</div>` +
        // XP bar
        `<div style="margin-top:6px;height:4px;background:#141628;border-radius:2px;overflow:hidden">` +
          `<div style="height:4px;background:linear-gradient(90deg,#7b8fff,#c070ff);width:${xpPct}%;` +
               `transition:width 0.4s ease"></div>` +
        `</div>` +
      `</div>` +

      // ── STAT ROWS ───────────────────────────────────────────────────────
      (statRows ? `<div style="flex-shrink:0">${statRows}</div>` : '') +

      // ── ACHIEVEMENTS ────────────────────────────────────────────────────
      (allAch.length > 0 ?
        `<div style="flex-shrink:0;padding:4px 10px 3px;background:#080a18;border-top:1px solid #111322">` +
          `<span style="font-size:9px;font-weight:700;color:#2a2c48;text-transform:uppercase;letter-spacing:0.08em">` +
            `ACHIEVEMENTS ${achStr}` +
          `</span>` +
        `</div>` +
        `<div id="r1s-ach-list" style="flex:1;overflow:hidden">` +
          `<div id="r1s-ach-inner" style="transform:translateY(0);transition:transform 0.12s ease">` +
            `${achRows}` +
          `</div>` +
        `</div>`
      : `<div style="flex:1"></div>`) +

      // ── FOOTER ──────────────────────────────────────────────────────────
      `<div style="flex-shrink:0;background:#05060e;border-top:1px solid #0d0f1e;` +
           `padding:4px 10px;display:flex;align-items:center;justify-content:space-between">` +
        `<span style="font-size:9px;color:#24263a;font-weight:600">structuredforgrowth.com</span>` +
        `<span style="font-size:9px;color:#24263a">Built by Anth${vStr ? ' · ' + vStr : ''}</span>` +
      `</div>`;
  }

  showPanel() {
    const panel = this._ensurePanel();
    if (this.isPanelOpen) return;
    this._achScroll = 0;
    this._renderPanel();
    panel.style.display     = 'flex';
    panel.style.background  = '#07091280';
    requestAnimationFrame(() => { panel.style.background = '#080a16'; });
    this.isPanelOpen = true;
    this._attachPanelEvents();
  }

  hidePanel() {
    if (!this._panel || !this.isPanelOpen) return;
    this._panel.style.display = 'none';
    this.isPanelOpen = false;
    this._detachPanelEvents();
  }

  _attachPanelEvents() {
    const ROW_H   = 36;
    const allAch  = this._cfg.achievements || [];
    const maxScroll = Math.max(0, allAch.length * ROW_H - 80); // 80px visible area (approx)

    this._boundScroll = (e) => {
      const inner = document.getElementById('r1s-ach-inner');
      if (!inner) return;
      if (e.type === 'scrollDown') this._achScroll = Math.min(this._achScroll + ROW_H, maxScroll);
      if (e.type === 'scrollUp')   this._achScroll = Math.max(0, this._achScroll - ROW_H);
      inner.style.transform = `translateY(-${this._achScroll}px)`;
    };

    this._boundClick = () => { this.hidePanel(); };

    window.addEventListener('scrollUp',      this._boundScroll);
    window.addEventListener('scrollDown',    this._boundScroll);
    window.addEventListener('sideClick',     this._boundClick);
    window.addEventListener('longPressStart', this._boundClick);
  }

  _detachPanelEvents() {
    if (this._boundScroll) {
      window.removeEventListener('scrollUp',      this._boundScroll);
      window.removeEventListener('scrollDown',    this._boundScroll);
      this._boundScroll = null;
    }
    if (this._boundClick) {
      window.removeEventListener('sideClick',      this._boundClick);
      window.removeEventListener('longPressStart', this._boundClick);
      this._boundClick = null;
    }
  }

  // ─── UNLOCK TOAST ─────────────────────────────────────────────────────────
  // Show a brief 2-second achievement unlock notification

  showUnlockToast(achievement) {
    const existing = document.getElementById('r1s-toast');
    if (existing) existing.remove();

    const RC    = R1Stats._RARITY;
    const color = RC[achievement.rarity] || RC.common;

    const toast = document.createElement('div');
    toast.id = 'r1s-toast';
    toast.style.cssText = [
      'position:fixed;bottom:30px;left:6px;right:6px;z-index:10000',
      `background:#0c0e20;border:1px solid ${color};border-radius:5px`,
      'display:flex;align-items:center;gap:8px;padding:6px 10px',
      'animation:r1s-slide-in 0.2s ease',
      'font-family:system-ui,-apple-system,sans-serif',
    ].join(';');
    toast.innerHTML =
      `<span style="font-size:16px;flex-shrink:0">${achievement.icon}</span>` +
      `<div style="flex:1;min-width:0">` +
        `<div style="font-size:10px;font-weight:700;color:${color};text-transform:uppercase;` +
             `letter-spacing:0.06em">Achievement Unlocked</div>` +
        `<div style="font-size:11px;color:#dde0f5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">` +
          `${achievement.name}` +
        `</div>` +
      `</div>`;

    if (!document.getElementById('r1s-toast-styles')) {
      const s = document.createElement('style');
      s.id = 'r1s-toast-styles';
      s.textContent = '@keyframes r1s-slide-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}';
      document.head.appendChild(s);
    }

    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; }, 1700);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 2100);
  }

  // Convenience: recordSession + show unlock toasts for any new achievements
  async sessionWithToasts() {
    const unlocks = await this.recordSession();
    for (const ach of unlocks) {
      await new Promise(r => setTimeout(r, 400));
      this.showUnlockToast(ach);
    }
    return unlocks;
  }
}

// ─── EXPORTS ──────────────────────────────────────────────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { R1Stats };
} else {
  window.R1Stats = R1Stats;
}
