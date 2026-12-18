export type WeatherType =
  | 'sunny'
  | 'rain'
  | 'wind'
  | 'thunder'
  | 'snow'
  | 'thunderstorm'
  | 'blizzard';

export type EnemyType = 'vine' | 'slime' | 'raven' | 'beetle' | 'fluff' | 'stormBeast';
export type UpgradeId = 'roof' | 'lamp' | 'trap' | 'workbench' | 'totem';
export type PlatformKind = 'ground' | 'wood' | 'sun' | 'lily' | 'thunder' | 'snow';
export type PickupType = 'log' | 'ringLog' | 'eggLog' | 'crystal' | 'heart';
export type WeatherObjectKind = 'bellflower' | 'sunbloom' | 'puddle' | 'lily' | 'windVent' | 'thunderRod' | 'snowbank';
export type GameMode = 'title' | 'hub' | 'playing' | 'result' | 'gameover' | 'ending';
export type PortraitKind = 'granny' | 'firefly' | 'hero' | 'beast' | 'narrator';
export type Action =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'attack'
  | 'dodge'
  | 'interact'
  | 'skill'
  | 'pause'
  | 'confirm'
  | 'skip';

export interface DialogueLine {
  speaker: string;
  portrait: PortraitKind;
  text: string;
}

export interface ChapterDef {
  id: number;
  act: string;
  name: string;
  place: string;
  tagline: string;
  description: string;
  accent: string;
  accentSoft: string;
  bossType: EnemyType;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  sequence: WeatherType[];
  bossSequence: WeatherType[];
  stageNames: [string, string, string, string];
  musicRoot: number;
  hint: string;
}

export interface WeatherInfo {
  label: string;
  short: string;
  glyph: string;
  color: string;
  tint: string;
  tagline: string;
  mechanic: string;
  counter: string;
  skillName: string;
  skillDesc: string;
  duration: number;
}

export interface UpgradeCost {
  logs: number;
  ringLogs: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  glyph: string;
  subtitle: string;
  description: string;
  maxLevel: number;
  costs: UpgradeCost[];
  effectLabel: (level: number) => string;
}

export interface EnemyInfo {
  name: string;
  glyph: string;
  color: string;
  weatherHabit: string;
  weakness: string;
  tip: string;
}

export interface StageRecord {
  completed: boolean;
  stars: number;
  bestTime: number;
  bestScore: number;
  logs: number;
}

export interface SaveData {
  version: number;
  logs: number;
  ringLogs: number;
  eggLogs: number;
  crystals: number;
  upgrades: Record<UpgradeId, number>;
  chapters: StageRecord[][];
  story: {
    intro: boolean;
    twist: boolean;
    ending: boolean;
    seenTutorial: boolean;
  };
  daily: {
    date: string;
    completed: boolean;
    bestScore: number;
  };
  settings: {
    music: number;
    sfx: number;
    reducedMotion: boolean;
    screenShake: boolean;
  };
  playSeconds: number;
}

export interface RewardSummary {
  logs: number;
  ringLogs: number;
  eggLogs: number;
  crystals: number;
  score: number;
  stars: number;
  time: number;
  damageTaken: number;
  defeated: number;
  daily: boolean;
}
