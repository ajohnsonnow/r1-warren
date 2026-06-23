/**
 * R1 Gamification Helper
 * Provides common gamification patterns for cognitive games
 */

(function() {
  'use strict';

  window.R1Gamification = {
    /**
     * Track game scores with persistence
     */
    ScoreTracker: class {
      constructor(appId) {
        this.appId = appId;
        this.scores = [];
      }

      async load() {
        const raw = await R1.storageGet(`${this.appId}:scores`);
        this.scores = raw ?? [];
        return this;
      }

      async addScore(score, metadata = {}) {
        const entry = {
          score,
          timestamp: Date.now(),
          ...metadata
        };
        this.scores.push(entry);
        await R1.storageSet(`${this.appId}:scores`, this.scores);
        return entry;
      }

      getScores(limit = null) {
        if (limit) return this.scores.slice(-limit);
        return this.scores;
      }

      getStats() {
        if (this.scores.length === 0) return null;
        const scoreValues = this.scores.map(s => s.score);
        const sum = scoreValues.reduce((a, b) => a + b, 0);
        const mean = sum / scoreValues.length;
        const sorted = [...scoreValues].sort((a, b) => a - b);
        const median = sorted.length % 2 === 0
          ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
          : sorted[Math.floor(sorted.length / 2)];

        return {
          mean,
          median,
          best: Math.max(...scoreValues),
          worst: Math.min(...scoreValues),
          count: scoreValues.length,
          total: sum
        };
      }
    },

    /**
     * Difficulty progression system
     */
    Difficulty: {
      EASY: 1,
      NORMAL: 2,
      HARD: 3,
      EXPERT: 4,

      getName(level) {
        const names = ['Easy', 'Normal', 'Hard', 'Expert'];
        return names[level - 1] || 'Unknown';
      },

      getMultiplier(level) {
        return 0.5 + (level * 0.25);
      }
    },

    /**
     * Achievement/badge system
     */
    AchievementTracker: class {
      constructor(appId) {
        this.appId = appId;
        this.achievements = {};
      }

      async load() {
        const raw = await R1.storageGet(`${this.appId}:achievements`);
        this.achievements = raw ?? {};
        return this;
      }

      async unlock(achievementId, metadata = {}) {
        if (!this.achievements[achievementId]) {
          this.achievements[achievementId] = {
            unlockedAt: Date.now(),
            ...metadata
          };
          await R1.storageSet(`${this.appId}:achievements`, this.achievements);
          return true;
        }
        return false;
      }

      isUnlocked(achievementId) {
        return !!this.achievements[achievementId];
      }

      getAll() {
        return this.achievements;
      }
    },

    /**
     * Streak tracker for daily engagement
     */
    StreakTracker: class {
      constructor(appId) {
        this.appId = appId;
        this.count = 0;
        this.lastDate = null;
      }

      async load() {
        const raw = await R1.storageGet(`${this.appId}:streak`);
        const data = raw ?? { count: 0, lastDate: null };
        this.count = data.count;
        this.lastDate = data.lastDate;
        return this;
      }

      async updateStreak() {
        const today = new Date().toDateString();
        const last = this.lastDate ? new Date(this.lastDate).toDateString() : null;

        if (last === today) {
          return this.count; // Already updated today
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        if (last === yesterday.toDateString()) {
          this.count++;
        } else if (last !== today) {
          this.count = 1;
        }

        this.lastDate = new Date().toISOString();
        await R1.storageSet(`${this.appId}:streak`, { count: this.count, lastDate: this.lastDate });
        return this.count;
      }

      getStreak() {
        return this.count;
      }
    }
  };
})();
