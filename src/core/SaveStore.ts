import { CHAPTERS, UPGRADE_BY_ID } from '../data/content';
import type { RewardSummary, SaveData, StageRecord, UpgradeId } from './types';

const STORAGE_KEY = 'forest-adventure-save-v1';

export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function emptyStage(): StageRecord {
  return { completed: false, stars: 0, bestTime: 0, bestScore: 0, logs: 0 };
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    logs: 0,
    ringLogs: 0,
    eggLogs: 0,
    crystals: 0,
    upgrades: { roof: 0, lamp: 0, trap: 0, workbench: 0, totem: 0 },
    chapters: CHAPTERS.map(() => [0, 1, 2, 3].map(() => emptyStage())),
    story: { intro: false, twist: false, ending: false, seenTutorial: false },
    daily: { date: '', completed: false, bestScore: 0 },
    settings: { music: 0.62, sfx: 0.78, reducedMotion: false, screenShake: true },
    playSeconds: 0,
  };
}

export class SaveStore {
  data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    const base = createDefaultSave();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return this.migrate(parsed, base);
    } catch {
      return base;
    }
  }

  private migrate(parsed: Partial<SaveData>, base: SaveData): SaveData {
    const merged: SaveData = {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      story: { ...base.story, ...(parsed.story ?? {}) },
      daily: { ...base.daily, ...(parsed.daily ?? {}) },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      chapters: base.chapters.map((chapter, c) =>
        chapter.map((stage, s) => ({
          ...stage,
          ...(parsed.chapters?.[c]?.[s] ?? {}),
        })),
      ),
    };
    if (merged.daily.date !== todayKey()) {
      merged.daily = { date: todayKey(), completed: false, bestScore: 0 };
    }
    return merged;
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Storage may be disabled in private browsing; the in-memory session still works.
    }
  }

  reset(): void {
    this.data = { ...createDefaultSave(), settings: this.data.settings };
    this.data.daily.date = todayKey();
    this.save();
  }

  hasProgress(): boolean {
    const d = this.data;
    return (
      d.story.intro ||
      d.logs > 0 ||
      d.ringLogs > 0 ||
      d.eggLogs > 0 ||
      Object.values(d.upgrades).some((v) => v > 0) ||
      d.chapters.some((ch) => ch.some((s) => s.completed))
    );
  }

  currentStageIndex(): { chapter: number; stage: number } {
    for (let c = 0; c < this.data.chapters.length; c++) {
      for (let s = 0; s < this.data.chapters[c].length; s++) {
        if (!this.data.chapters[c][s].completed) return { chapter: c, stage: s };
      }
    }
    return { chapter: CHAPTERS.length - 1, stage: 3 };
  }

  isChapterUnlocked(chapter: number): boolean {
    if (chapter <= 0) return true;
    return this.data.chapters[chapter - 1]?.[3]?.completed ?? false;
  }

  isStageUnlocked(chapter: number, stage: number): boolean {
    if (!this.isChapterUnlocked(chapter)) return false;
    if (stage <= 0) return true;
    return this.data.chapters[chapter]?.[stage - 1]?.completed ?? false;
  }

  storySeen(key: keyof SaveData['story']): boolean {
    return this.data.story[key];
  }

  markStory(key: keyof SaveData['story']): void {
    this.data.story[key] = true;
    this.save();
  }

  completeStage(chapter: number, stage: number, reward: RewardSummary): void {
    const rec = this.data.chapters[chapter][stage];
    rec.completed = true;
    rec.stars = Math.max(rec.stars, reward.stars);
    rec.bestScore = Math.max(rec.bestScore, reward.score);
    rec.bestTime = rec.bestTime === 0 ? reward.time : Math.min(rec.bestTime, reward.time);
    rec.logs += reward.logs;
    this.data.logs += reward.logs;
    this.data.ringLogs += reward.ringLogs;
    this.data.eggLogs += reward.eggLogs;
    this.data.crystals += reward.crystals;
    this.save();
  }

  completeDaily(reward: RewardSummary): void {
    const isNew = this.data.daily.date !== todayKey() || !this.data.daily.completed;
    if (this.data.daily.date !== todayKey()) this.data.daily.bestScore = 0;
    this.data.daily.date = todayKey();
    this.data.daily.completed = true;
    this.data.daily.bestScore = Math.max(this.data.daily.bestScore, reward.score);
    if (isNew) {
      this.data.logs += 6;
      this.data.ringLogs += 1;
    }
    this.save();
  }

  canBuyUpgrade(id: UpgradeId): boolean {
    const def = UPGRADE_BY_ID[id];
    const level = this.data.upgrades[id];
    if (level >= def.maxLevel) return false;
    const cost = def.costs[level];
    return this.data.logs >= cost.logs && this.data.ringLogs >= cost.ringLogs;
  }

  buyUpgrade(id: UpgradeId): boolean {
    if (!this.canBuyUpgrade(id)) return false;
    const def = UPGRADE_BY_ID[id];
    const level = this.data.upgrades[id];
    const cost = def.costs[level];
    this.data.logs -= cost.logs;
    this.data.ringLogs -= cost.ringLogs;
    this.data.upgrades[id] = level + 1;
    this.save();
    return true;
  }

  getStats() {
    const u = this.data.upgrades;
    return {
      maxHp: 4 + u.roof,
      maxEnergy: 2 + u.lamp,
      attackDamage: 2 + u.workbench,
      dodgeThorns: u.trap,
      skillCooldown: Math.max(0.55, 1.25 * (1 - 0.14 * u.totem)),
      controlBonus: u.totem * 0.28,
      skillPower: 1 + u.totem * 0.18,
    };
  }
}
