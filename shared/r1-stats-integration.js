/**
 * r1-stats-integration.js — Drop-in stats/achievements system for R1 apps.
 *
 * Minimal configuration: just provide appName + appIcon, and you get:
 * - XP tracking (10 XP per session)
 * - Level progression (Beginner → Champion)
 * - Session counter
 * - Achievements system
 * - Full stats panel overlay
 *
 * Usage in any app:
 *   <script src="../../shared/r1-stats-engine.js"></script>
 *   <script src="../../shared/r1-stats-integration.js"></script>
 *
 *   // Customize in your app script:
 *   window.R1StatsConfig = {
 *     appName: 'My App',
 *     appIcon: '🎯',
 *     // Optional: add custom stat keys and achievements
 *   };
 *
 *   // Then in your code:
 *   await R1StatsIntegration.recordAction('completed');
 *   R1StatsIntegration.showStats();  // Opens stats panel
 *
 * The stats panel opens when user holds PTT for 800ms during activity
 * (PTT tap closes it). If you want manual control, call showStats() directly.
 */
"use strict";
(function () {
  let stats = null;
  let pttPressTime = 0;
  const STATS_LONG_PRESS_MS = 800;

  // Default config for minimal setup
  const DEFAULT_CONFIG = {
    appName: 'R1 App',
    appIcon: '⭐',
    version: '1.0',
    xpPerSession: 10,
    statKeys: [
      { key: 'sessions', label: 'Sessions', icon: '📊' },
      { key: 'actions', label: 'Actions', icon: '⚡' },
    ],
    levelTitles: [
      [1, 'Novice'],
      [5, 'Familiar'],
      [10, 'Adept'],
      [20, 'Expert'],
      [40, 'Master'],
      [75, 'Champion'],
    ],
    achievements: [
      {
        id: 'first_session',
        name: 'First Steps',
        icon: '✨',
        rarity: 'common',
        condition: (s) => s.sessions >= 1,
      },
      {
        id: 'ten_sessions',
        name: 'Regular',
        icon: '🔄',
        rarity: 'uncommon',
        condition: (s) => s.sessions >= 10,
      },
      {
        id: 'hundred_xp',
        name: 'Rising Star',
        icon: '⭐',
        rarity: 'rare',
        condition: (s) => s.xp >= 100,
      },
      {
        id: 'level_ten',
        name: 'Rank 10',
        icon: '🏅',
        rarity: 'epic',
        condition: (s) => s.level >= 10,
      },
    ],
  };

  async function init() {
    // Merge user config with defaults
    const userConfig = window.R1StatsConfig || {};
    const config = { ...DEFAULT_CONFIG, ...userConfig };

    // Merge user achievements with defaults (not replace)
    if (userConfig.achievements) {
      config.achievements = [...DEFAULT_CONFIG.achievements, ...userConfig.achievements];
    }

    // Create and initialize stats engine
    stats = new R1Stats(config);
    await stats.load();

    // Record first session of the app lifecycle
    const newAchs = await stats.recordSession();
    if (newAchs.length > 0) {
      // Optional: show achievement toast
      showAchievementToast(newAchs[0]);
    }

    // Wire up stats panel via long PTT press
    hookStatsPTT();

    // Expose the API globally
    if (!window.R1StatsIntegration) {
      window.R1StatsIntegration = {
        getStats: () => stats,
        recordAction: (key, increment = 1) =>
          stats ? stats.increment(key, increment) : Promise.resolve(),
        updateStat: (key, value, mergeFn) =>
          stats ? stats.update(key, value, mergeFn) : Promise.resolve(),
        addXP: (amount) => (stats ? stats.addXP(amount) : Promise.resolve()),
        showStats: () => stats && stats.showPanel(),
        checkAchievements: () =>
          stats ? stats.checkAchievements() : Promise.resolve([]),
      };
    }
  }

  function hookStatsPTT() {
    if (!stats) return;

    // Track PTT press duration
    try {
      window.addEventListener('sideDown', () => {
        pttPressTime = Date.now();
      });

      window.addEventListener('sideUp', () => {
        if (!pttPressTime) return;
        const duration = Date.now() - pttPressTime;
        pttPressTime = 0;

        // Long-hold = open stats
        if (duration >= STATS_LONG_PRESS_MS && !stats.isPanelOpen) {
          stats.showPanel();
        }
      });
    } catch (_) {}
  }

  function showAchievementToast(ach) {
    // Minimal achievement toast (optional visual feedback)
    try {
      const toast = document.createElement('div');
      toast.style.cssText =
        'position:fixed;top:20px;right:20px;background:#0d0f1e;' +
        'border:1px solid #2a3050;color:#dde0f5;padding:10px 15px;' +
        'border-radius:6px;font-size:12px;z-index:9999;' +
        'box-shadow:0 4px 12px rgba(0,0,0,0.3);animation:slideIn 0.3s ease-out';

      const style = document.createElement('style');
      style.textContent =
        '@keyframes slideIn { from { opacity:0;transform:translateX(20px) } ' +
        'to { opacity:1;transform:translateX(0) } }';
      if (!document.querySelector('style[data-ach]')) {
        style.setAttribute('data-ach', '1');
        document.head.appendChild(style);
      }

      toast.innerHTML = `<strong>${ach.icon} ${ach.name}</strong>`;
      document.body.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
      }, 2500);
    } catch (_) {}
  }

  // Auto-init when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
