import {
  CHAPTERS,
  GROUND_Y,
  PLAYER_HEIGHT,
  VIEW_H,
  VIEW_W,
  WEATHER_EFFECTS,
  WEATHER_INFO,
  WEATHER_WARNING_SECONDS,
} from '../data/content';
import type { EnemyType, PickupType, PlatformKind, WeatherType } from '../core/types';
import type { Input } from '../core/Input';
import type { LevelData, PlatformDef, WeatherObjectDef } from './level';

export const FIXED_DT = 1 / 60;
const CHARGE_SECONDS = 1.18;

export interface PlayerStats {
  maxHp: number;
  maxEnergy: number;
  attackDamage: number;
  dodgeThorns: number;
  skillCooldown: number;
  controlBonus: number;
  skillPower: number;
}

export type PlayerState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'attack'
  | 'dodge'
  | 'hurt'
  | 'harvest'
  | 'celebrate';

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: number;
  grounded: boolean;
  state: PlayerState;
  stateTime: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  invuln: number;
  coyote: number;
  jumpBuffer: number;
  attackBuffer: number;
  attackCooldown: number;
  attackTimer: number;
  dodgeCooldown: number;
  dodgeTimer: number;
  hurtTimer: number;
  checkpointX: number;
  checkpointY: number;
  sunReveal: number;
  skillCooldown: number;
  skillCooldownMax: number;
  flash: number;
}

export type EnemyState =
  | 'idle'
  | 'windup'
  | 'attack'
  | 'recover'
  | 'hop'
  | 'rest'
  | 'charge'
  | 'dive'
  | 'stunned'
  | 'leap'
  | 'dead';

export type BossAttack = 'charge' | 'volley' | 'lightning' | 'leap' | 'slam';

export interface Enemy {
  id: number;
  type: EnemyType;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  state: EnemyState;
  stateTime: number;
  stun: number;
  invuln: number;
  flash: number;
  groundY: number;
  homeY: number;
  patrolMin: number;
  patrolMax: number;
  isBoss: boolean;
  cooldown: number;
  attackKind: BossAttack;
  phase: number;
  shield: number;
  overload: number;
  dead: boolean;
  patrolDir: number;
  attackIndex: number;
}

export interface EnemyProjectile {
  id: number;
  kind: 'thorn' | 'orb' | 'snowball' | 'bolt';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  gravity: number;
  life: number;
  damage: number;
  dead: boolean;
}

export interface LightningHazard {
  id: number;
  x: number;
  radius: number;
  timer: number;
  total: number;
  struck: boolean;
  flash: number;
}

export interface TempPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  timer: number;
  maxTimer: number;
  kind: PlatformKind;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  kind: 'dust' | 'leaf' | 'wood' | 'spark' | 'heal' | 'magic' | 'snow';
}

export interface SkillFx {
  arc?: { x: number; y: number }[];
  id: number;
  kind: WeatherType;
  x: number;
  y: number;
  timer: number;
  total: number;
  radius: number;
}

export interface RuntimePickup {
  id: number;
  type: PickupType;
  x: number;
  y: number;
  baseY: number;
  collected: boolean;
  hidden: boolean;
  revealed: boolean;
  phase: number;
}

export interface RuntimeStump {
  id: number;
  x: number;
  groundY: number;
  used: boolean;
  shake: number;
}

export interface RuntimeCheckpoint {
  id: number;
  x: number;
  groundY: number;
  activated: boolean;
}

export interface WeatherState {
  current: WeatherType;
  next: WeatherType;
  timeLeft: number;
  warning: boolean;
  index: number;
}

export interface SimEvent {
  type:
    | 'sfx'
    | 'toast'
    | 'weather'
    | 'warning'
    | 'checkpoint'
    | 'complete'
    | 'dead'
    | 'bossPhase'
    | 'bossDefeated'
    | 'shake';
  value?: string;
  amount?: number;
}

const ENEMY_SIZE: Record<EnemyType, { w: number; h: number; hp: number; name: string }> = {
  vine: { w: 24, h: 26, hp: 4, name: '腐化藤怪' },
  slime: { w: 24, h: 18, hp: 4, name: '雨史莱姆' },
  raven: { w: 26, h: 18, hp: 3, name: '风鸦' },
  beetle: { w: 28, h: 20, hp: 5, name: '雷甲虫' },
  fluff: { w: 24, h: 22, hp: 4, name: '雪绒兽' },
  stormBeast: { w: 46, h: 40, hp: 56, name: '雷暴巨兽' },
};

const BOSS_SIZE: Record<EnemyType, { w: number; h: number }> = {
  vine: { w: 36, h: 38 },
  slime: { w: 40, h: 32 },
  raven: { w: 42, h: 32 },
  beetle: { w: 40, h: 32 },
  fluff: { w: 40, h: 36 },
  stormBeast: { w: 48, h: 42 },
};

function approach(current: number, target: number, delta: number): number {
  if (current < target) return Math.min(current + delta, target);
  if (current > target) return Math.max(current - delta, target);
  return target;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function overlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class GameSimulation {
  readonly level: LevelData;
  readonly stats: PlayerStats;
  readonly platforms: PlatformDef[];
  readonly stumps: RuntimeStump[];
  readonly checkpoints: RuntimeCheckpoint[];
  readonly weatherObjects: WeatherObjectDef[];
  readonly pickups: RuntimePickup[];
  readonly particles: Particle[] = [];
  readonly projectiles: EnemyProjectile[] = [];
  readonly hazards: LightningHazard[] = [];
  readonly tempPlatforms: TempPlatform[] = [];
  readonly skillFx: SkillFx[] = [];
  readonly enemies: Enemy[] = [];
  readonly events: SimEvent[] = [];
  readonly reward = {
    logs: 0,
    ringLogs: 0,
    eggLogs: 0,
    crystals: 0,
    score: 0,
    stars: 0,
    time: 0,
    damageTaken: 0,
    defeated: 0,
    daily: false,
  };

  player: Player;
  weather: WeatherState;
  time = 0;
  elapsed = 0;
  status: 'playing' | 'won' | 'dead' = 'playing';
  cameraX = 0;
  shake = 0;
  hitstop = 0;
  lightningTimer = 2.2;
  victoryTimer = -1;
  goalActivated = false;
  fellToDeath = false;
  readonly chapterDef: (typeof CHAPTERS)[number];

  private random: () => number;
  private nextEntityId = 1;
  private attackHitIds = new Set<number>();
  private dodgeHitIds = new Set<number>();
  private skillFxId = 1;
  private lastCheckpointX = 0;
  private readonly atmosphereRandom: () => number;

  constructor(level: LevelData, stats: PlayerStats) {
    this.level = level;
    this.stats = stats;
    this.chapterDef = CHAPTERS[level.chapter] ?? CHAPTERS[0];
    this.atmosphereRandom = seededRandom(level.seed ^ 0xb1e55);
    this.random = seededRandom(level.seed ^ 0x41c64e6d);

    this.platforms = level.platforms.map((p) => ({ ...p }));
    this.weatherObjects = level.weatherObjects.map((o) => ({ ...o }));
    this.stumps = level.stumps.map((s) => ({ ...s, used: false, shake: 0 }));
    this.checkpoints = level.checkpoints.map((c) => ({ ...c, activated: false }));
    this.pickups = level.pickups.map((p, i) => ({
      id: i + 1,
      type: p.type,
      x: p.x,
      y: p.y,
      baseY: p.y,
      collected: false,
      hidden: p.type === 'eggLog',
      revealed: p.type !== 'eggLog',
      phase: i * 0.71,
    }));

    const seq = level.weatherSequence.length ? level.weatherSequence : (['sunny'] as WeatherType[]);
    this.weather = {
      current: seq[0],
      next: seq[1 % seq.length],
      timeLeft: level.weatherDuration ?? WEATHER_INFO[seq[0]].duration,
      warning: false,
      index: 0,
    };

    this.player = {
      x: level.playerSpawn.x,
      y: level.playerSpawn.y,
      w: 12,
      h: PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      state: 'idle',
      stateTime: 0,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      energy: stats.maxEnergy,
      maxEnergy: stats.maxEnergy,
      invuln: 0,
      coyote: 0,
      jumpBuffer: 0,
      attackBuffer: 0,
      attackCooldown: 0,
      attackTimer: 0,
      dodgeCooldown: 0,
      dodgeTimer: 0,
      hurtTimer: 0,
      checkpointX: level.playerSpawn.x,
      checkpointY: level.playerSpawn.y + PLAYER_HEIGHT,
      sunReveal: 0,
      skillCooldown: 0,
      skillCooldownMax: stats.skillCooldown,
      flash: 0,
    };

    this.enemies = level.enemies.map((spawn) => this.createEnemy(spawn));
    this.syncWeatherPlatforms();
  }

  private createEnemy(spawn: LevelData['enemies'][number]): Enemy {
    const base = ENEMY_SIZE[spawn.type];
    const size = spawn.isBoss ? BOSS_SIZE[spawn.type] : { w: base.w, h: base.h };
    const hp = spawn.isBoss ? this.chapterDef.bossHp : base.hp + Math.floor(this.level.chapter / 2);
    const homeY = spawn.type === 'raven' && !spawn.isBoss ? spawn.groundY - 40 : spawn.groundY;
    return {
      id: spawn.id,
      type: spawn.type,
      name: spawn.isBoss ? this.chapterDef.bossName : base.name,
      x: spawn.x,
      y: homeY,
      w: size.w,
      h: size.h,
      vx: 0,
      vy: 0,
      facing: -1,
      hp,
      maxHp: hp,
      state: 'idle',
      stateTime: 0,
      stun: 0,
      invuln: 0,
      flash: 0,
      groundY: spawn.groundY,
      homeY,
      patrolMin: spawn.patrolMin,
      patrolMax: spawn.patrolMax,
      isBoss: spawn.isBoss,
      cooldown: 0.8 + this.random() * 0.5,
      attackKind: 'charge',
      phase: 0,
      shield: spawn.type === 'fluff' && WEATHER_EFFECTS[this.weather.current].snowy ? 2 : 0,
      overload: 0,
      dead: false,
      patrolDir: 1,
      attackIndex: 0,
    };
  }

  private emit(type: SimEvent['type'], value?: string, amount?: number): void {
    this.events.push({ type, value, amount });
  }

  private sfx(name: string): void {
    this.emit('sfx', name);
  }

  private burst(
    x: number,
    y: number,
    color: string,
    count: number,
    kind: Particle['kind'],
    speed = 42,
    gravity = 90,
  ): void {
    const room = Math.max(0, 190 - this.particles.length);
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const angle = this.random() * Math.PI * 2;
      const mag = speed * (0.3 + this.random() * 0.7);
      const life = 0.28 + this.random() * 0.45;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - speed * 0.16,
        life,
        maxLife: life,
        size: kind === 'spark' || kind === 'wood' ? 2 : 1 + Math.floor(this.random() * 2),
        color,
        gravity,
        kind,
      });
    }
  }

  private syncWeatherPlatforms(): void {
    for (const obj of this.weatherObjects) {
      if (obj.linkedPlatformId === undefined) continue;
      const platform = this.platforms.find((p) => p.id === obj.linkedPlatformId);
      if (platform) platform.active = obj.active;
    }
  }

  private applyWeather(w: WeatherType): void {
    const snow = WEATHER_EFFECTS[w].snowy;
    for (const e of this.enemies) {
      if (e.dead || e.type !== 'fluff') continue;
      if (snow) e.shield = Math.max(e.shield, 2);
      else if (WEATHER_EFFECTS[w].sunny) e.shield = 0;
    }
    this.lightningTimer = Math.max(this.lightningTimer, 1.5);
    this.syncWeatherPlatforms();
  }

  setWeather(w: WeatherType, timeLeft?: number): void {
    const seq = this.level.weatherSequence;
    const found = seq.indexOf(w);
    const previous = this.weather.current;
    this.weather.current = w;
    if (found >= 0) this.weather.index = found;
    this.weather.next = seq[(this.weather.index + 1) % seq.length] ?? w;
    this.weather.timeLeft = timeLeft ?? this.level.weatherDuration ?? WEATHER_INFO[w].duration;
    this.weather.warning = false;
    this.applyWeather(w);
    if (previous !== w) {
      this.emit('weather', w);
      this.sfx('weather');
      this.burst(this.player.x + 6, this.player.y + 8, WEATHER_INFO[w].color, 10, 'magic', 34, -18);
    }
  }

  private updateWeather(dt: number): void {
    this.weather.timeLeft -= dt;
    if (
      this.weather.current !== this.weather.next &&
      !this.weather.warning &&
      this.weather.timeLeft <= WEATHER_WARNING_SECONDS &&
      this.weather.timeLeft > 0
    ) {
      this.weather.warning = true;
      this.emit('warning', this.weather.next);
      this.sfx('warning');
    }
    if (this.weather.timeLeft <= 0) {
      const seq = this.level.weatherSequence;
      this.weather.index = (this.weather.index + 1) % seq.length;
      const previous = this.weather.current;
      const next = seq[this.weather.index] ?? 'sunny';
      this.weather.current = next;
      this.weather.next = seq[(this.weather.index + 1) % seq.length] ?? next;
      this.weather.timeLeft = this.level.weatherDuration ?? WEATHER_INFO[next].duration;
      this.weather.warning = false;
      this.lightningTimer = 1.6;
      if (previous === next) return;
      this.applyWeather(next);
      this.emit('weather', next);
      this.sfx('weather');
    }
  }

  private updateWeatherObjects(dt: number): void {
    const w = this.weather.current;
    const fx = WEATHER_EFFECTS[w];
    for (const obj of this.weatherObjects) {
      let active = false;
      switch (obj.kind) {
        case 'bellflower': {
          if (obj.charged > 0) obj.progress = Math.min(1, obj.progress + dt * 4);
          active = obj.progress >= 0.72;
          break;
        }
        case 'sunbloom': {
          const condition = fx.sunny;
          obj.progress = clamp(obj.progress + (condition ? dt * 2.6 : -dt * 2.2), 0, 1);
          obj.active = obj.progress >= 0.72;
          obj.charged = 0;
          active = obj.active;
          break;
        }
        case 'puddle':
        case 'lily': {
          const condition = fx.wet;
          obj.progress = clamp(obj.progress + (condition ? dt * 2.8 : -dt * 2.1), 0, 1);
          obj.active = obj.progress >= 0.72;
          obj.charged = 0;
          active = obj.active;
          break;
        }
        case 'windVent': {
          obj.progress = clamp(obj.progress + (fx.windy ? dt * 3 : -dt * 2), 0, 1);
          obj.active = fx.windy || obj.progress >= 0.72;
          active = obj.active;
          break;
        }
        case 'thunderRod': {
          const condition = fx.stormy;
          obj.progress = clamp(
            obj.progress + (condition ? dt * (w === 'thunderstorm' ? 0.86 : 0.5) : -dt * 0.1),
            0,
            1,
          );
          obj.charged = Math.max(0, obj.charged - dt);
          obj.active = obj.charged > 0 || obj.progress >= 0.78;
          active = obj.active;
          break;
        }
        case 'snowbank': {
          const condition = fx.snowy;
          const growth = w === 'blizzard' ? 0.46 : 0.27;
          obj.progress = clamp(obj.progress + (condition ? dt * growth : -dt * 0.055), 0, 1);
          obj.active = obj.progress >= 0.88;
          active = obj.active;
          break;
        }
      }
      obj.active = active;
      if (obj.linkedPlatformId !== undefined) {
        const platform = this.platforms.find((p) => p.id === obj.linkedPlatformId);
        if (platform) platform.active = obj.active;
      }
    }
  }

  private applyUpdrafts(dt: number): void {
    if (this.player.state === 'hurt' || this.player.state === 'dodge') return;
    const px = this.player.x + this.player.w / 2;
    for (const obj of this.weatherObjects) {
      if (obj.kind !== 'windVent' || !obj.active) continue;
      const inColumn = px > obj.x - 6 && px < obj.x + obj.w + 6;
      const inHeight = this.player.y + this.player.h > obj.groundY - 108 && this.player.y < obj.groundY - 5;
      if (inColumn && inHeight) {
        this.player.vy = Math.max(-155, this.player.vy - 760 * dt);
        this.player.grounded = false;
        if (this.random() < dt * 8) {
          this.burst(px + (this.random() - 0.5) * 20, this.player.y + 18, '#e7f7d3', 1, 'leaf', 18, -38);
        }
      }
    }
  }

  private updateLightning(dt: number): void {
    for (const h of this.hazards) {
      if (!h.struck) {
        h.timer -= dt;
        if (h.timer <= 0) {
          h.struck = true;
          h.flash = 0.34;
          h.timer = 0;
          this.strikeLightning(h);
        }
      } else {
        h.flash -= dt;
      }
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      if (this.hazards[i].struck && this.hazards[i].flash <= 0) this.hazards.splice(i, 1);
    }

    if (!WEATHER_EFFECTS[this.weather.current].stormy) return;
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      const storm = this.weather.current === 'thunderstorm';
      this.lightningTimer = storm ? 2.2 + this.random() * 0.55 : 2.9 + this.random() * 0.7;
      const playerX = this.player.x + this.player.w / 2;
      const rod = this.weatherObjects.find(
        (o) => o.kind === 'thunderRod' && Math.abs(o.x + o.w / 2 - playerX) < 100,
      );
      let x = clamp(playerX + (this.random() - 0.5) * 82, 24, this.level.width - 24);
      if (rod && this.random() < 0.62) x = rod.x + rod.w / 2;
      this.spawnHazard(x, storm ? 0.82 : 1.05, storm ? 20 : 18);
    }
  }

  private spawnHazard(x: number, timer: number, radius = 18): void {
    if (this.hazards.filter((h) => !h.struck).length >= 5) return;
    this.hazards.push({
      id: this.nextEntityId++,
      x: clamp(x, 16, this.level.width - 16),
      radius,
      timer,
      total: timer,
      struck: false,
      flash: 0,
    });
  }

  private strikeLightning(h: LightningHazard): void {
    this.sfx('thunder');
    this.addShake(0.26);
    this.burst(h.x, 174, '#d6d1ff', 12, 'spark', 86, 120);
    const rod = this.weatherObjects.find(
      (o) => o.kind === 'thunderRod' && Math.abs(o.x + o.w / 2 - h.x) < 24,
    );
    if (rod) {
      rod.charged = 7;
      rod.progress = 1;
      rod.active = true;
      this.syncWeatherPlatforms();
      if (this.player.energy < this.player.maxEnergy)
        this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + 1);
      this.emit('toast', '引雷成功：天气铃已充能');
      this.burst(rod.x + rod.w / 2, rod.groundY - 26, '#ffe69a', 12, 'spark', 58, -20);
    }
    const pcx = this.player.x + this.player.w / 2;
    const pcy = this.player.y + this.player.h / 2;
    if (Math.abs(pcx - h.x) < h.radius && pcy > 148) {
      this.hurtPlayer(1, h.x);
    }
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.abs(e.x - h.x) < h.radius + 6 && Math.abs(e.y - GROUND_Y) < 40) {
        this.damageEnemy(e, 2, h.x < e.x ? 1 : -1, 0.7, true);
      }
    }
  }

  private addShake(amount: number): void {
    this.shake = Math.min(1.3, Math.max(this.shake, amount));
  }

  private getPlayerRect() {
    return { x: this.player.x, y: this.player.y, w: this.player.w, h: this.player.h };
  }

  private getEnemyRect(e: Enemy) {
    return { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
  }

  private hurtPlayer(amount: number, sourceX: number): void {
    const p = this.player;
    if (this.status !== 'playing' || p.invuln > 0 || p.state === 'dodge') return;
    p.hp = Math.max(0, p.hp - amount);
    this.reward.damageTaken += amount;
    p.invuln = 1.15;
    p.flash = 0.16;
    p.state = 'hurt';
    p.stateTime = 0.28;
    p.hurtTimer = 0.28;
    const dir = p.x + p.w / 2 < sourceX ? -1 : 1;
    p.vx = dir * 118;
    p.vy = -122;
    p.grounded = false;
    this.hitstop = Math.max(this.hitstop, 0.035);
    this.addShake(0.24);
    this.sfx('hurt');
    this.burst(p.x + p.w / 2, p.y + 9, '#ffb184', 8, 'spark', 48, 80);
    if (p.hp <= 0) {
      this.status = 'dead';
      p.state = 'hurt';
      this.emit('dead');
    }
  }

  private fallRespawn(): void {
    const p = this.player;
    p.hp = Math.max(0, p.hp - 1);
    this.reward.damageTaken += 1;
    this.addShake(0.25);
    this.sfx('hurt');
    if (p.hp <= 0) {
      this.status = 'dead';
      this.fellToDeath = true;
      this.emit('dead');
      return;
    }
    p.x = p.checkpointX;
    p.y = p.checkpointY - p.h - 2;
    p.vx = 0;
    p.vy = 0;
    p.invuln = 1.6;
    p.state = 'idle';
    p.stateTime = 0;
    p.coyote = 0;
    this.emit('toast', '别担心，灯灯把你从坑边捞回来了');
  }

  private findStumpNear(): RuntimeStump | null {
    const pcx = this.player.x + this.player.w / 2;
    let best: RuntimeStump | null = null;
    let bestD = 29;
    for (const s of this.stumps) {
      if (s.used) continue;
      const d = Math.abs(pcx - s.x);
      if (d < bestD && Math.abs(this.player.y + this.player.h - s.groundY) < 25) {
        best = s;
        bestD = d;
      }
    }
    return best;
  }

  private stepPlayer(dt: number, input: Input): void {
    const p = this.player;
    p.stateTime += dt;
    p.invuln = Math.max(0, p.invuln - dt);
    p.flash = Math.max(0, p.flash - dt);
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);
    p.skillCooldown = Math.max(0, p.skillCooldown - dt);
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    p.attackBuffer = Math.max(0, p.attackBuffer - dt);
    p.sunReveal = Math.max(0, p.sunReveal - dt);

    const moveDir = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
    const jumpPressed = input.consume('jump');
    const attackPressed = input.consume('attack');
    const dodgePressed = input.consume('dodge');
    const interactPressed = input.consume('interact');
    const skillPressed = input.consume('skill');
    const jumpHeld = input.isDown('jump');
    const fx = WEATHER_EFFECTS[this.weather.current];

    if (jumpPressed) p.jumpBuffer = 0.13;
    if (attackPressed) p.attackBuffer = 0.14;

    // Recharge weather energy; sunshine makes it noticeably faster.
    if (this.status === 'playing') {
      const recharge = fx.sunny ? 0.32 : 0.055;
      p.energy = Math.min(p.maxEnergy, p.energy + recharge * dt);
    }

    if (p.state === 'hurt') {
      p.hurtTimer -= dt;
      p.vx = approach(p.vx, 0, 180 * dt);
      if (p.hurtTimer <= 0) {
        p.state = p.grounded ? 'idle' : 'fall';
        p.stateTime = 0;
      }
    } else if (p.state === 'harvest') {
      p.vx = approach(p.vx, 0, 500 * dt);
      if (p.stateTime >= 0.28) {
        p.state = 'idle';
        p.stateTime = 0;
      }
    } else if (p.state === 'dodge') {
      p.dodgeTimer -= dt;
      p.invuln = Math.max(p.invuln, 0.06);
      const dodgeSpeed = 198;
      p.vx = p.facing * dodgeSpeed * (p.dodgeTimer > 0.07 ? 1 : p.dodgeTimer / 0.07);
      this.checkDodgeContact();
      if (this.random() < dt * 24) {
        this.burst(p.x + p.w / 2, p.y + p.h - 2, '#e6d49e', 1, 'dust', 12, 20);
      }
      if (p.dodgeTimer <= 0) {
        p.state = p.grounded ? 'idle' : 'fall';
        p.stateTime = 0;
      }
    } else {
      // Start actions. Buffered inputs stay alive for a few frames.
      if (dodgePressed && p.dodgeCooldown <= 0) {
        p.state = 'dodge';
        p.stateTime = 0;
        p.dodgeTimer = 0.25;
        p.dodgeCooldown = 0.62;
        p.invuln = Math.max(p.invuln, 0.3);
        p.vy = p.grounded ? 0 : Math.min(p.vy, 10);
        p.facing = moveDir !== 0 ? moveDir : p.facing;
        this.dodgeHitIds.clear();
        this.sfx('dodge');
      } else if (p.attackBuffer > 0 && p.attackCooldown <= 0 && p.state !== 'attack') {
        p.attackBuffer = 0;
        p.state = 'attack';
        p.stateTime = 0;
        p.attackTimer = 0.25;
        p.attackCooldown = 0.29;
        this.attackHitIds.clear();
        if (moveDir !== 0) p.facing = moveDir;
        p.vx *= 0.45;
        this.sfx('slash');
      } else if (interactPressed && this.groveAction() === 'bounce') {
        this.grove.launch = this.time;
        p.vy = this.weather.current === 'rain' ? -312 : -290;
        p.vx = p.coyote = p.jumpBuffer = 0;
        p.grounded = false;
        p.state = 'jump';
        p.stateTime = 0;
        this.sfx('jump');
        this.burst(this.grove.mushroom, 130, '#fff89c', 14, 'spark', 44, 60);
      } else if (interactPressed && this.groveAction() === 'rescue') {
        this.grove.savedAt = this.time;
        p.hp = Math.min(p.maxHp, p.hp + 1);
        this.burst(this.grove.tree, 145, '#ff9372', 16, 'magic', 56, 90);
        this.sfx('collect');
        this.emit('toast', '松果得救了！它送你一颗心，陪你走到图腾');
      } else if (interactPressed && this.findStumpNear()) {
        const stump = this.findStumpNear();
        if (stump) {
          stump.used = true;
          stump.shake = 0.35;
          this.reward.logs += 2;
          p.state = 'harvest';
          p.stateTime = 0;
          p.vx = 0;
          this.sfx('stump');
          this.sfx('collect');
          this.burst(stump.x, stump.groundY - 8, '#d89b5e', 10, 'wood', 52, 130);
          this.emit('toast', '+2 原木 · 已收入背包');
        }
      } else if (skillPressed && p.energy >= 1 && p.skillCooldown <= 0) {
        this.useWeatherSkill();
      }

      if (p.state === 'attack') {
        p.attackTimer -= dt;
        p.vx = approach(p.vx, 0, (p.grounded ? 760 : 120) * dt);
        if (p.stateTime >= 0.045 && p.stateTime <= 0.17) this.applyAttackHit();
        if (p.attackTimer <= 0) {
          p.state = p.grounded ? 'idle' : 'fall';
          p.stateTime = 0;
        }
      } else if (p.state !== 'dodge') {
        if (moveDir !== 0) p.facing = moveDir;
        const slow = fx.snowy ? (this.weather.current === 'blizzard' ? 0.72 : 0.84) : 1;
        const maxSpeed = 86 * slow;
        const target = moveDir * maxSpeed;
        if (moveDir !== 0) {
          const accel = (p.grounded ? (fx.wet ? 590 : 980) : 560) * dt;
          p.vx = approach(p.vx, target, accel);
        } else {
          const friction = p.grounded ? (fx.wet ? 155 : 880) : 125;
          p.vx = approach(p.vx, 0, friction * dt);
        }

        if (jumpPressed) p.jumpBuffer = 0.13;
        if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) {
          p.vy = -226;
          p.grounded = false;
          p.coyote = 0;
          p.jumpBuffer = 0;
          p.state = 'jump';
          p.stateTime = 0;
          if (fx.windy) p.vx += this.weather.current === 'blizzard' ? 19 : 12;
          this.sfx('jump');
          this.burst(p.x + p.w / 2, p.y + p.h, '#d9c89a', 4, 'dust', 16, 10);
        } else if (!jumpHeld && p.vy < -92 && input.wasReleased('jump')) {
          p.vy = Math.max(p.vy, -92);
        }
      }
    }

    // Passive gravity, wind and integration.
    if (p.state !== 'dodge') {
      p.vy += 620 * dt;
      if (fx.windy && !p.grounded) {
        const wind = this.weather.current === 'blizzard' ? 22 : 15;
        p.vx = clamp(p.vx + wind * dt, -118, 122);
      }
    }
    p.vy = Math.min(p.vy, 345);

    this.applyUpdrafts(dt);
    this.movePlayer(dt);
    const g = this.grove;
    if (!g.chest && this.time - g.launch < 1 && Math.abs(p.x + p.w/2 - g.mushroom) < 26 && p.y + p.h <= 80) {
      g.chest = true;
      this.reward.logs += 3;
      this.sfx('collect');
      this.burst(g.mushroom, 64, '#ffe577', 24, 'spark', 75, 95);
      this.emit('toast', '发现云朵宝箱！原木 +3');
    }

    if (p.y > VIEW_H + 28) this.fallRespawn();

    // Landing feedback.
    if (
      p.grounded &&
      p.state !== 'attack' &&
      p.state !== 'dodge' &&
      p.state !== 'harvest' &&
      p.state !== 'hurt'
    ) {
      p.state = Math.abs(p.vx) > 10 ? 'run' : 'idle';
    } else if (!p.grounded && (p.state === 'idle' || p.state === 'run')) {
      p.state = p.vy < 0 ? 'jump' : 'fall';
    }
  }

  private movePlayer(dt: number): void {
    const p = this.player;
    const wasGrounded = p.grounded;
    const prevBottom = p.y + p.h;

    // Horizontal against solid terrain.
    let nx = clamp(p.x + p.vx * dt, 0, this.level.width - p.w);
    for (const platform of this.platforms) {
      if (!platform.solid || !platform.active) continue;
      const rect = { x: platform.x, y: platform.y, w: platform.w, h: platform.h };
      if (!overlap({ x: nx, y: p.y + 1, w: p.w, h: p.h - 2 }, rect)) continue;
      if (p.vx > 0 && p.x + p.w <= platform.x + 2) {
        nx = platform.x - p.w;
        p.vx = 0;
      } else if (p.vx < 0 && p.x >= platform.x + platform.w - 2) {
        nx = platform.x + platform.w;
        p.vx = 0;
      }
    }
    p.x = nx;

    p.grounded = false;
    let ny = p.y + p.vy * dt;
    const candidates = [
      ...this.platforms.filter((platform) => platform.active),
      ...this.tempPlatforms.map((t) => ({
        ...t,
        id: -1,
        solid: false,
        active: true,
        linkedWeatherId: undefined,
      })),
    ];
    for (const platform of candidates) {
      const horizontal = p.x + p.w > platform.x + 1 && p.x < platform.x + platform.w - 1;
      if (!horizontal) continue;
      if (platform.solid) {
        if (p.vy >= 0 && prevBottom <= platform.y + 3 && ny + p.h >= platform.y) {
          ny = platform.y - p.h;
          p.vy = 0;
          p.grounded = true;
        } else if (p.vy < 0 && p.y >= platform.y + platform.h - 3 && ny <= platform.y + platform.h) {
          ny = platform.y + platform.h;
          p.vy = 0;
        }
      } else if (p.vy >= 0 && prevBottom <= platform.y + 3 && ny + p.h >= platform.y) {
        ny = platform.y - p.h;
        p.vy = 0;
        p.grounded = true;
      }
    }
    p.y = ny;

    if (!p.grounded) {
      p.coyote = wasGrounded && p.vy >= 0 ? 0.1 : Math.max(0, p.coyote - dt);
    } else {
      p.coyote = 0.1;
      if (!wasGrounded && p.vy >= 0 && p.state !== 'dodge') {
        this.sfx('land');
        this.burst(p.x + p.w / 2, p.y + p.h, '#d9c89a', 3, 'dust', 14, 16);
      }
    }
  }

  private getAttackHitbox() {
    const p = this.player;
    return {
      x: p.facing > 0 ? p.x + 5 : p.x - 17,
      y: p.y - 2,
      w: 24,
      h: 23,
    };
  }

  private applyAttackHit(): void {
    const hitbox = this.getAttackHitbox();
    for (const e of this.enemies) {
      if (e.dead || this.attackHitIds.has(e.id)) continue;
      if (!overlap(hitbox, this.getEnemyRect(e))) continue;
      this.attackHitIds.add(e.id);
      const dir = e.x >= this.player.x + 6 ? 1 : -1;
      this.damageEnemy(e, this.stats.attackDamage, dir, 0);
    }
  }

  private checkDodgeContact(): void {
    if (this.stats.dodgeThorns <= 0) return;
    const rect = this.getPlayerRect();
    for (const e of this.enemies) {
      if (e.dead || this.dodgeHitIds.has(e.id)) continue;
      if (overlap(rect, this.getEnemyRect(e))) {
        this.dodgeHitIds.add(e.id);
        this.damageEnemy(e, this.stats.dodgeThorns, this.player.facing, 0.35, false, 'thorn');
      }
    }
  }

  private damageEnemy(
    e: Enemy,
    baseDamage: number,
    dir: number,
    stun = 0,
    quiet = false,
    source: 'weapon' | 'skill' | 'thorn' = 'weapon',
  ): void {
    if (e.dead || e.invuln > 0) return;
    let damage = baseDamage;
    const fx = WEATHER_EFFECTS[this.weather.current];

    if (e.type === 'fluff' && e.shield > 0) {
      if (fx.sunny) {
        e.shield = 0;
        damage += 1;
        this.burst(e.x, e.y - e.h / 2, '#f9d57b', 8, 'spark', 42, 30);
      } else {
        const absorbed = Math.min(e.shield, damage);
        e.shield -= absorbed;
        damage -= absorbed;
      }
    }
    if (e.type === 'slime' && fx.sunny) damage += 1;
    if (e.type === 'vine' && fx.sunny) damage += 1;
    if (e.type === 'beetle' && fx.wet) damage += 1;
    if (e.isBoss && e.overload > 0) damage += 1;
    damage = Math.max(0, Math.floor(damage));

    if (damage <= 0) {
      e.flash = 0.08;
      this.sfx('hurtBlocked');
      this.burst(e.x, e.y - e.h / 2, '#d7f4fa', 5, 'snow', 34, 24);
      return;
    }

    e.hp = Math.max(0, e.hp - damage);
    e.flash = 0.14;
    e.invuln = e.isBoss ? 0.16 : 0.12;
    e.stun = Math.max(e.stun, stun);
    // A normal hit must not cancel every boss attack. Explicit stuns interrupt it.
    if (stun > 0) {
      e.state = 'stunned';
      e.stateTime = stun;
      e.vx = 0;
    } else {
      if (!e.isBoss) e.vx += dir * 54;
    }
    if (!quiet) {
      this.hitstop = Math.max(this.hitstop, e.isBoss ? 0.055 : 0.042);
      this.addShake(e.isBoss ? 0.2 : 0.12);
      this.sfx(source === 'thorn' ? 'hurtBlocked' : 'hit');
      this.burst(e.x, e.y - e.h * 0.55, source === 'skill' ? '#b6ecff' : '#ffe2a0', 6, 'spark', 56, 70);
    }

    if (e.hp <= 0) {
      e.dead = true;
      e.state = 'dead';
      e.vx = 0;
      this.reward.defeated += 1;
      this.addShake(e.isBoss ? 0.65 : 0.22);
      this.burst(
        e.x,
        e.y - e.h / 2,
        e.isBoss ? '#b8a8ff' : '#9ed781',
        e.isBoss ? 34 : 14,
        'magic',
        e.isBoss ? 96 : 62,
        -15,
      );
      if (e.isBoss) {
        this.sfx('bossDown');
        this.victoryTimer = 1.35;
        this.player.invuln = 1.65;
        this.projectiles.length = 0;
        this.hazards.length = 0;
        this.emit('bossDefeated');
        this.emit('toast', `黑雾散去 · ${e.name}恢复了平静`);
      } else {
        this.sfx('hit');
      }
      return;
    }

    if (e.isBoss) {
      const ratio = e.hp / e.maxHp;
      const nextPhase = ratio <= 0.33 ? 2 : ratio <= 0.66 ? 1 : 0;
      if (nextPhase > e.phase) {
        e.phase = nextPhase;
        // A phase change can hasten the next move, never postpone a ready one.
        e.cooldown = Math.min(e.cooldown, 0.15);
        this.emit('bossPhase', String(e.phase));
        this.sfx('boss');
        this.addShake(0.36);
        this.burst(e.x, e.y - e.h / 2, '#bbaeff', 18, 'spark', 72, 0);
      }
    }
  }

  private nearestEnemies(x: number, y: number, maxDist: number, count: number): Enemy[] {
    return this.enemies
      .filter((e) => !e.dead)
      .map((e) => ({ e, d: Math.hypot(e.x - x, e.y - e.h / 2 - y) }))
      .filter((v) => v.d <= maxDist)
      .sort((a, b) => a.d - b.d)
      .slice(0, count)
      .map((v) => v.e);
  }

  private useWeatherSkill(): void {
    const p = this.player;
    const w = this.weather.current;
    p.energy -= 1;
    p.skillCooldown = this.stats.skillCooldown;
    p.skillCooldownMax = this.stats.skillCooldown;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const power = this.stats.skillPower;

    const fx: SkillFx = {
      id: this.skillFxId++,
      kind: w,
      x: cx,
      y: cy,
      timer: 0.5,
      total: 0.5,
      radius: w === 'rain' ? 70 : w === 'thunder' ? 180 : 60,
    };
    this.skillFx.push(fx);
    this.sfx('skill');

    const flower = this.nearbyFlower();
    if (flower) {
      flower.charged = 1;
      const platform = this.platforms.find((p) => p.id === flower.linkedPlatformId);
      if (platform) platform.kind = WEATHER_EFFECTS[w].wet ? 'lily' : 'sun';
      this.burst(flower.x + 17, flower.groundY - 26, WEATHER_INFO[w].tint, 18, 'spark', 55, 32);
      this.emit('toast', '花台开了！沿着花瓣跳上树梢');
      this.sfx('bloom');
    }
    switch (w) {
      case 'sunny': {
        p.hp = Math.min(p.maxHp, p.hp + 1);
        p.sunReveal = 6;
        for (const pickup of this.pickups) {
          if (!pickup.collected && pickup.hidden && Math.abs(pickup.x - cx) < 180) {
            pickup.revealed = true;
            pickup.hidden = false;
            this.emit('toast', '暖阳照出一根隐藏彩蛋木');
          }
        }
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - cx, e.y - e.h / 2 - cy) < 68) {
            if (e.type === 'fluff') e.shield = 0;
            this.damageEnemy(e, Math.max(1, Math.floor(power)), e.x >= cx ? 1 : -1, 0.3, true, 'skill');
          }
        }
        this.burst(cx, cy, '#ffe083', 20, 'heal', 44, -32);
        break;
      }
      case 'rain': {
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - cx, e.y - e.h / 2 - cy) < 68) {
            this.damageEnemy(e, Math.max(2, Math.ceil(2 * power)), e.x >= cx ? 1 : -1, 0.45, false, 'skill');
          }
        }
        this.burst(cx, cy + 4, '#8fe0f0', 22, 'magic', 72, 60);
        break;
      }
      case 'wind': {
        p.vy = -292;
        p.vx += p.facing * 42;
        p.grounded = false;
        this.burst(cx, cy + 8, '#f0efcf', 18, 'leaf', 64, -30);
        break;
      }
      case 'thunder': {
        const targets = this.nearestEnemies(cx, cy, 190, 1);
        const target = targets[0];
        const tx = target ? target.x : cx + p.facing * 72;
        const ty = target ? target.y - target.h / 2 : cy;
        fx.x = tx;
        fx.y = ty;
        fx.radius = 54;
        fx.arc = [
          { x: tx, y: 0 },
          { x: tx, y: ty },
        ];
        this.burst(tx, ty, '#e0dcff', 18, 'spark', 80, 30);
        if (target) {
          const stun = 2.1 * (1 + this.stats.controlBonus);
          this.damageEnemy(
            target,
            Math.max(3, Math.ceil(3 * power)),
            tx >= cx ? 1 : -1,
            stun,
            false,
            'skill',
          );
          if (target.isBoss && !target.dead) {
            target.overload = Math.max(target.overload, 3.5);
            target.stun = Math.max(target.stun, 3.5);
            target.state = 'stunned';
            target.vx = 0;
            this.emit('toast', `${target.name}过载了！趁现在集中攻击`);
          }
        }
        break;
      }
      case 'snow': {
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - cx, e.y - e.h / 2 - cy) < 74) {
            this.damageEnemy(
              e,
              Math.max(1, Math.floor(power)),
              e.x >= cx ? 1 : -1,
              2.2 * (1 + this.stats.controlBonus),
              true,
              'skill',
            );
          }
        }
        if (this.tempPlatforms.length < 3) {
          this.tempPlatforms.push({
            x: p.x - 14,
            y: p.y + p.h - 2,
            w: 40,
            h: 6,
            timer: 5.5,
            maxTimer: 5.5,
            kind: 'snow',
          });
        }
        this.burst(cx, cy, '#d9fbff', 20, 'snow', 52, 18);
        this.sfx('freeze');
        break;
      }
      case 'thunderstorm': {
        const targets = this.nearestEnemies(cx, cy, 170, 3);
        let prevX = cx;
        fx.arc = [{ x: cx, y: cy }];
        for (const target of targets) {
          const ty = target.y - target.h / 2;
          fx.x = target.x;
          fx.y = ty;
          fx.radius = 70;
          this.damageEnemy(
            target,
            Math.max(2, Math.ceil(2 * power)),
            target.x >= prevX ? 1 : -1,
            1.25 * (1 + this.stats.controlBonus),
            true,
            'skill',
          );
          if (target.type === 'stormBeast' && !target.dead && target.overload <= 0) {
            target.overload = 1.8;
            this.emit('toast', '雷角过载了，快用木剑反击！');
          }
          this.burst(target.x, ty, '#e2deff', 8, 'spark', 54, 0);
          prevX = target.x;
          fx.arc.push({ x: target.x, y: ty });
        }
        if (!targets.length) this.burst(cx + p.facing * 50, cy, '#e2deff', 12, 'spark', 60, 0);
        if (!targets.length) fx.arc.push({ x: cx + p.facing * 50, y: cy });
        this.sfx('thunder');
        break;
      }
      case 'blizzard': {
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - cx, e.y - e.h / 2 - cy) < 82) {
            this.damageEnemy(
              e,
              Math.max(1, Math.floor(power)),
              e.x >= cx ? 1 : -1,
              2.25 * (1 + this.stats.controlBonus),
              true,
              'skill',
            );
          }
        }
        p.vy = -288;
        p.grounded = false;
        this.burst(cx, cy, '#e7fbff', 24, 'snow', 72, 5);
        this.sfx('freeze');
        break;
      }
    }
  }

  private updateStumps(dt: number): void {
    for (const s of this.stumps) s.shake = Math.max(0, s.shake - dt);
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    for (const pickup of this.pickups) {
      if (pickup.collected) continue;
      pickup.phase += dt;
      pickup.y = pickup.baseY + Math.sin(this.time * 3 + pickup.phase) * 2;
      if (pickup.hidden && !pickup.revealed) {
        const d = Math.hypot(pickup.x - pcx, pickup.y - pcy);
        if (d < 52 || p.sunReveal > 0) pickup.revealed = true;
      }
      if (pickup.hidden && !pickup.revealed) continue;
      if (Math.hypot(pickup.x - pcx, pickup.y - pcy) > 12.5) continue;
      pickup.collected = true;
      switch (pickup.type) {
        case 'log':
          this.reward.logs += 1;
          this.sfx('collect');
          this.emit('toast', '+1 原木');
          break;
        case 'ringLog':
          this.reward.ringLogs += 1;
          this.sfx('ring');
          this.emit('toast', '+1 年轮木 · 稀有建材');
          break;
        case 'eggLog':
          this.reward.eggLogs += 1;
          this.sfx('egg');
          this.emit('toast', '+1 彩蛋木 · 它好像会唱歌');
          break;
        case 'crystal':
          this.reward.crystals += 1;
          p.energy = Math.min(p.maxEnergy, p.energy + 0.55);
          this.sfx('collect');
          break;
        case 'heart':
          p.hp = Math.min(p.maxHp, p.hp + 1);
          this.sfx('collect');
          break;
      }
      const color =
        pickup.type === 'crystal'
          ? '#9eeefa'
          : pickup.type === 'eggLog'
            ? '#ff9f83'
            : pickup.type === 'ringLog'
              ? '#f6cf77'
              : '#ddab6a';
      this.burst(
        pickup.x,
        pickup.y,
        color,
        pickup.type === 'eggLog' || pickup.type === 'ringLog' ? 12 : 6,
        'spark',
        42,
        -24,
      );
    }
  }

  private updateCheckpointsAndGoal(): void {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    for (const cp of this.checkpoints) {
      const passed = pcx >= cp.x - 2 && cp.x > this.lastCheckpointX;
      if (!passed) continue;
      cp.activated = true;
      this.lastCheckpointX = cp.x;
      if (cp.x > this.level.playerSpawn.x + 20) {
        p.checkpointX = cp.x;
        p.checkpointY = cp.groundY;
        this.emit('checkpoint');
        this.sfx('checkpoint');
        this.burst(cp.x, cp.groundY - 22, '#ffe391', 10, 'magic', 34, -18);
      }
    }

    if (!this.level.isBoss && !this.goalActivated) {
      const goal = this.level.goal;
      if (Math.abs(pcx - goal.x) < 17 && Math.abs(p.y + p.h - goal.groundY) < 18) {
        this.goalActivated = true;
        this.finishStage();
      }
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    const fx = WEATHER_EFFECTS[this.weather.current];

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.invuln = Math.max(0, e.invuln - dt);
      e.stateTime = Math.max(0, e.stateTime - dt);
      if (e.stun > 0) e.stun = Math.max(0, e.stun - dt);

      if (e.state === 'stunned' && e.stun <= 0 && e.overload <= 0) {
        e.state = e.type === 'slime' && !e.isBoss ? 'rest' : 'recover';
        e.stateTime = 0.24;
        e.cooldown = Math.max(e.cooldown, 0.42);
        e.y = e.homeY;
        e.vy = 0;
      }
      if (e.isBoss) {
        this.updateBoss(e, dt, pcx, pcy);
        continue;
      }

      if (e.overload > 0) e.overload -= dt;
      if (e.stun > 0) {
        e.vx = approach(e.vx, 0, 360 * dt);
        e.x += e.vx * dt;
        continue;
      }

      const dx = pcx - e.x;
      const distX = Math.abs(dx);
      const eye = Math.sign(dx) || 1;

      switch (e.type) {
        case 'vine': {
          e.cooldown -= dt;
          if (e.state === 'idle') {
            e.vx = 0;
            if (distX < 126 && Math.abs(p.y + p.h - e.y) < 38 && e.cooldown <= 0) {
              e.facing = eye;
              e.state = 'windup';
              e.stateTime = fx.stormy ? 0.4 : 0.56;
            }
          } else if (e.state === 'windup') {
            if (e.stateTime <= 0) {
              e.state = 'recover';
              e.stateTime = 0.36;
              this.fireProjectile(e, 'thorn', e.facing * 78, -18, 0.9);
              e.cooldown = fx.stormy ? 1.02 : 1.48;
            }
          } else if (e.state === 'recover' && e.stateTime <= 0) {
            e.state = 'idle';
          }
          break;
        }
        case 'slime': {
          const speedMod = fx.wet ? 1.48 : fx.sunny ? 0.76 : 1;
          e.cooldown -= dt;
          if (e.state === 'idle') {
            if (e.cooldown <= 0 && distX < 145) {
              e.facing = eye;
              e.state = 'hop';
              e.vy = -144 * Math.min(1.25, speedMod);
              e.vx = e.facing * 66 * speedMod;
              e.cooldown = 0.95 / speedMod;
            }
          } else if (e.state === 'hop' || e.state === 'rest') {
            e.vy += 540 * dt;
            e.y += e.vy * dt;
            e.x = clamp(e.x + e.vx * dt, e.patrolMin, e.patrolMax);
            if (e.y >= e.groundY) {
              e.y = e.groundY;
              e.vy = 0;
              if (e.state === 'hop') {
                e.state = 'rest';
                e.stateTime = 0.5 / speedMod;
              }
              e.vx = 0;
            }
            if (e.state === 'rest' && e.stateTime <= 0) e.state = 'idle';
          }
          break;
        }
        case 'raven': {
          const speedMod = fx.windy ? 1.36 : 1;
          e.cooldown -= dt;
          if (e.state === 'idle') {
            e.x = clamp(e.x + eye * 22 * dt, e.patrolMin + 12, e.patrolMax - 12);
            e.y = e.homeY + Math.sin(this.time * 3.2 + e.id) * 5;
            e.facing = eye;
            if (e.cooldown <= 0 && distX < 132) {
              e.state = 'windup';
              e.stateTime = 0.48;
            }
          } else if (e.state === 'windup') {
            e.y = e.homeY + Math.sin(this.time * 9 + e.id) * 2;
            if (e.stateTime <= 0) {
              e.state = 'dive';
              e.stateTime = 0.46;
              const duration = e.stateTime;
              e.vx = e.facing * 112 * speedMod;
              e.vy = clamp((pcy + 4 - e.y) / duration, -115 * speedMod, 115 * speedMod);
              e.cooldown = 1.55 / speedMod;
            }
          } else if (e.state === 'dive') {
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            if (e.stateTime <= 0 || e.y > e.groundY - 8) {
              e.state = 'recover';
              e.stateTime = 0.55;
              e.vx = 0;
              e.vy = 0;
            }
          } else if (e.state === 'recover') {
            e.x = clamp(e.x + eye * 18 * dt, e.patrolMin + 8, e.patrolMax - 8);
            e.y = approach(e.y, e.homeY, 68 * dt);
            if (e.stateTime <= 0) e.state = 'idle';
          }
          e.x = clamp(e.x, e.patrolMin, e.patrolMax);
          break;
        }
        case 'beetle': {
          const wetSlow = fx.wet ? 0.64 : 1;
          const rage = fx.stormy ? 1.28 : 1;
          e.cooldown -= dt;
          if (e.state === 'idle') {
            e.facing = eye;
            e.x = clamp(e.x + e.facing * 18 * wetSlow * dt, e.patrolMin, e.patrolMax);
            if (distX < 120 && e.cooldown <= 0) {
              e.state = 'windup';
              e.stateTime = 0.64 / rage;
            }
          } else if (e.state === 'windup') {
            e.vx = 0;
            if (e.stateTime <= 0) {
              e.state = 'charge';
              e.stateTime = 0.8;
              e.vx = e.facing * 136 * wetSlow * rage;
              e.cooldown = 1.75 / wetSlow;
            }
          } else if (e.state === 'charge') {
            e.x += e.vx * dt;
            const atEdge = e.x <= e.patrolMin + 2 || e.x >= e.patrolMax - 2;
            if (atEdge) {
              e.x = clamp(e.x, e.patrolMin, e.patrolMax);
              e.state = 'stunned';
              e.stateTime = 0.95;
              e.stun = 0.95;
              e.vx = 0;
              this.burst(e.x, e.y - e.h / 2, '#ffe29a', 6, 'spark', 35, 30);
            } else if (e.stateTime <= 0) {
              e.state = 'recover';
              e.stateTime = 0.35;
              e.vx = 0;
            }
          } else if (e.state === 'recover' || e.state === 'stunned') {
            e.vx = 0;
            if (e.stateTime <= 0) e.state = 'idle';
          }
          break;
        }
        case 'fluff': {
          e.cooldown -= dt;
          if (fx.snowy) e.shield = Math.max(e.shield, 2);
          if (e.state === 'idle') {
            e.facing = eye;
            e.x = clamp(e.x + eye * 14 * dt, e.patrolMin + 6, e.patrolMax - 6);
            if (e.cooldown <= 0 && distX < 170) {
              e.state = 'windup';
              e.stateTime = 0.45;
            }
          } else if (e.state === 'windup') {
            if (e.stateTime <= 0) {
              e.state = 'recover';
              e.stateTime = 0.45;
              e.cooldown = 1.8;
              const vx = e.facing * 64;
              const flight = 0.6;
              const vy = (pcy - (e.y - e.h + 2) - 0.5 * 125 * flight * flight) / flight;
              this.projectiles.push({
                id: this.nextEntityId++,
                kind: 'snowball',
                x: e.x + e.facing * 14,
                y: e.y - e.h + 2,
                vx,
                vy,
                radius: 5,
                gravity: 125,
                life: 3,
                damage: 1,
                dead: false,
              });
            }
          } else if (e.state === 'recover' && e.stateTime <= 0) {
            e.state = 'idle';
          }
          break;
        }
        default:
          break;
      }
    }

    // Contact damage and dodge thorns.
    const pr = this.getPlayerRect();
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (!overlap(pr, this.getEnemyRect(e))) continue;
      if (p.state === 'dodge') {
        if (this.stats.dodgeThorns > 0 && !this.dodgeHitIds.has(e.id)) {
          this.dodgeHitIds.add(e.id);
          this.damageEnemy(e, this.stats.dodgeThorns, p.facing, 0.35, false, 'thorn');
        }
        continue;
      }
      if (e.state === 'stunned' || e.state === 'recover') continue;
      if (e.invuln > 0.02) continue;
      this.hurtPlayer(1, e.x);
    }

    // Boss victory resolves after a short celebration beat.
    if (this.level.isBoss && this.victoryTimer >= 0) {
      this.victoryTimer -= dt;
      if (this.victoryTimer <= 0 && this.status === 'playing') this.finishStage();
    }
  }

  private bossSpeed(e: Enemy): number {
    const stormy = WEATHER_EFFECTS[this.weather.current].stormy;
    return Math.min(1.42, 1 + e.phase * 0.13 + (stormy && e.type !== 'fluff' ? 0.08 : 0));
  }

  private chargeSpeed(e: Enemy): number {
    return (88 + e.phase * 13) * this.bossSpeed(e);
  }

  // Mark the leading edge of the boss, including the last fixed step of the dash.
  chargeReach(e: Enemy): number {
    const edge = e.facing > 0 ? e.patrolMax : e.patrolMin;
    const distance = this.chargeSpeed(e) * Math.ceil(CHARGE_SECONDS / FIXED_DT) * FIXED_DT;
    return Math.min(Math.abs(edge - e.x), distance + e.w / 2);
  }

  private updateBoss(e: Enemy, dt: number, pcx: number, _pcy: number): void {
    const p = this.player;
    if (e.overload > 0) {
      e.overload -= dt;
      e.stun = Math.max(e.stun, 0.1);
      e.state = 'stunned';
      e.vx = 0;
      e.stateTime = 0;
      if (e.overload <= 0) this.emit('toast', `${e.name}从过载中缓过神来`);
      return;
    }
    if (e.stun > 0) {
      e.vx = 0;
      e.state = 'stunned';
      return;
    }

    const speedMod = this.bossSpeed(e);
    const dx = pcx - e.x;
    const eye = Math.sign(dx) || 1;

    if (e.state === 'idle' || e.state === 'recover') {
      e.vx = 0;
      if (e.state === 'idle') {
        e.x = clamp(e.x + e.patrolDir * (24 + e.phase * 8) * dt, e.patrolMin + 18, e.patrolMax - 18);
        if (e.x <= e.patrolMin + 18 || e.x >= e.patrolMax - 18) e.patrolDir *= -1;
        e.facing = eye;
      }
      if (e.state === 'recover' && e.stateTime > 0) return;
      e.state = 'idle';
      e.cooldown -= dt;
      if (e.cooldown <= 0) {
        e.facing = eye;
        e.attackKind = this.chooseBossAttack(e);
        e.state = 'windup';
        e.stateTime = e.attackKind === 'charge' ? 0.68 / speedMod : e.attackKind === 'leap' ? 0.5 : 0.58;
        this.sfx('boss');
        this.emit('toast', this.bossTelegraph(e.attackKind));
      }
      return;
    }

    if (e.state === 'windup') {
      e.vx = 0;
      if (e.stateTime <= 0) this.executeBossAttack(e, speedMod);
      return;
    }

    if (e.state === 'charge') {
      e.x += e.vx * dt;
      const edge = e.x <= e.patrolMin + e.w / 2 + 2 || e.x >= e.patrolMax - e.w / 2 - 2;
      if (edge) {
        e.x = clamp(e.x, e.patrolMin + e.w / 2, e.patrolMax - e.w / 2);
        e.vx = 0;
        e.state = 'stunned';
        e.stateTime = 0.85;
        e.stun = 0.85;
        this.addShake(0.22);
        this.burst(e.x, e.y - e.h / 2, '#ffe2a0', 10, 'spark', 55, 40);
      } else if (e.stateTime <= 0) {
        e.vx = 0;
        e.state = 'recover';
        e.stateTime = 0.38 / speedMod;
        e.cooldown = Math.max(0.52, 1.45 - e.phase * 0.28) / speedMod;
      }
      return;
    }

    if (e.state === 'leap') {
      e.vy += 670 * dt;
      e.x = clamp(e.x + e.vx * dt, e.patrolMin + e.w / 2, e.patrolMax - e.w / 2);
      e.y += e.vy * dt;
      if (e.y >= e.groundY) {
        e.y = e.groundY;
        e.vy = 0;
        e.vx = 0;
        e.state = 'recover';
        e.stateTime = 0.48 / speedMod;
        e.cooldown = Math.max(0.58, 1.5 - e.phase * 0.25) / speedMod;
        this.spawnHazard(e.x - 30, 0.72, 19);
        this.spawnHazard(e.x + 30, 0.82, 19);
        if (e.phase >= 1) this.spawnHazard(p.x + p.w / 2, 0.88, 18);
        this.addShake(0.28);
      }
    }
  }

  private chooseBossAttack(e: Enemy): BossAttack {
    const w = this.weather.current;
    const fx = WEATHER_EFFECTS[w];
    if (e.type === 'stormBeast' && fx.stormy) {
      e.attackIndex++;
      return e.attackIndex % 2 === 0 ? 'charge' : 'lightning';
    }
    const sets: Record<EnemyType, BossAttack[]> = {
      vine: ['volley', 'slam', 'volley', 'charge'],
      slime: ['leap', 'volley', 'leap', 'slam'],
      raven: ['charge', 'volley', 'charge', 'lightning'],
      beetle: ['charge', 'slam', 'charge', 'volley'],
      fluff: ['volley', 'leap', 'slam', 'volley'],
      stormBeast: ['charge', 'leap', 'volley', 'lightning'],
    };
    const set = sets[e.type];
    e.attackIndex++;
    return set[(e.attackIndex + e.phase) % set.length];
  }

  private bossTelegraph(kind: BossAttack): string {
    switch (kind) {
      case 'charge':
        return '巨兽伏低身子，准备冲撞！看准时机翻滚';
      case 'leap':
        return '地面在震动，跳起躲开落点';
      case 'lightning':
        return '即将落雷，注意躲开地上的光圈';
      case 'volley':
        return '弹幕来袭，找空隙闪避';
      default:
        return '即将震地，拉开距离';
    }
  }

  private executeBossAttack(e: Enemy, speedMod: number): void {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    switch (e.attackKind) {
      case 'charge': {
        e.state = 'charge';
        e.stateTime = CHARGE_SECONDS;
        e.vx = e.facing * this.chargeSpeed(e);
        break;
      }
      case 'leap': {
        e.state = 'leap';
        e.vy = -192 - e.phase * 16;
        e.vx = clamp((pcx - e.x) * 0.9, -74, 74);
        break;
      }
      case 'lightning': {
        const storm = WEATHER_EFFECTS[this.weather.current].stormy;
        this.spawnHazard(pcx, storm ? 0.68 : 0.86, 19);
        this.spawnHazard(pcx - 46, 0.92, 18);
        this.spawnHazard(pcx + 46, 1.0, 18);
        if (e.phase >= 1) this.spawnHazard(pcx + (this.random() - 0.5) * 90, 1.08, 17);
        e.state = 'recover';
        e.stateTime = 0.48 / speedMod;
        e.cooldown = Math.max(0.52, 1.5 - e.phase * 0.25) / speedMod;
        break;
      }
      case 'slam': {
        this.spawnHazard(e.x - 22, 0.72, 20);
        this.spawnHazard(e.x + 22, 0.78, 20);
        if (e.phase >= 1) this.spawnHazard(pcx, 0.92, 19);
        this.addShake(0.26);
        e.state = 'recover';
        e.stateTime = 0.42 / speedMod;
        e.cooldown = Math.max(0.55, 1.45 - e.phase * 0.24) / speedMod;
        break;
      }
      case 'volley': {
        const count = 3 + e.phase;
        const baseAngle = Math.atan2(pcy - (e.y - e.h * 0.58), pcx - e.x);
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0 : i / (count - 1) - 0.5;
          const angle = baseAngle + t * 0.48;
          const speed = 74 + e.phase * 10;
          this.projectiles.push({
            id: this.nextEntityId++,
            kind: e.type === 'slime' ? 'orb' : e.type === 'fluff' ? 'snowball' : 'bolt',
            x: e.x + Math.cos(angle) * e.w * 0.4,
            y: e.y - e.h * 0.58 + Math.sin(angle) * e.h * 0.3,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: e.type === 'slime' ? 5 : 4,
            gravity: e.type === 'fluff' ? 75 : 0,
            life: 3.4,
            damage: 1,
            dead: false,
          });
        }
        this.sfx('slash');
        e.state = 'recover';
        e.stateTime = 0.48 / speedMod;
        e.cooldown = Math.max(0.52, 1.5 - e.phase * 0.25) / speedMod;
        break;
      }
    }
  }

  private fireProjectile(
    e: Enemy,
    kind: EnemyProjectile['kind'],
    vx: number,
    vy: number,
    gravity: number,
  ): void {
    this.projectiles.push({
      id: this.nextEntityId++,
      kind,
      x: e.x + e.facing * (e.w * 0.38),
      y: e.y - e.h * 0.55,
      vx,
      vy,
      radius: kind === 'thorn' ? 4 : 4,
      gravity,
      life: 2.8,
      damage: 1,
      dead: false,
    });
  }

  private updateProjectiles(dt: number): void {
    const pr = this.getPlayerRect();
    for (const proj of this.projectiles) {
      if (proj.dead) continue;
      proj.life -= dt;
      proj.vy += proj.gravity * dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      if (proj.life <= 0 || proj.y > VIEW_H + 15 || proj.x < -20 || proj.x > this.level.width + 20) {
        proj.dead = true;
        continue;
      }
      if (
        overlap(pr, {
          x: proj.x - proj.radius,
          y: proj.y - proj.radius,
          w: proj.radius * 2,
          h: proj.radius * 2,
        })
      ) {
        if (this.player.state !== 'dodge') this.hurtPlayer(proj.damage, proj.x);
        proj.dead = true;
        this.burst(proj.x, proj.y, '#d9f6ff', 4, 'spark', 28, 24);
      }
    }
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (this.projectiles[i].dead) this.projectiles.splice(i, 1);
    }
  }

  private updateAtmosphere(dt: number): void {
    const fx = WEATHER_EFFECTS[this.weather.current];
    if (fx.windy && this.atmosphereRandom() < dt * 2.4) {
      this.particles.push({
        x: this.cameraX + this.atmosphereRandom() * VIEW_W,
        y: 46 + this.atmosphereRandom() * 100,
        vx: -28 - this.atmosphereRandom() * 22,
        vy: 7 + this.atmosphereRandom() * 12,
        life: 1.3,
        maxLife: 1.3,
        size: 2,
        color: this.atmosphereRandom() < 0.5 ? '#f0c677' : '#9fc76f',
        gravity: -3,
        kind: 'leaf',
      });
    }
    if (fx.snowy && this.atmosphereRandom() < dt * 9 && this.particles.length < 170) {
      this.particles.push({
        x: this.cameraX + this.atmosphereRandom() * VIEW_W,
        y: 34,
        vx: fx.windy ? -34 : -4,
        vy: 24,
        life: 2.5,
        maxLife: 2.5,
        size: 1,
        color: '#e9fcff',
        gravity: 0,
        kind: 'snow',
      });
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      if (this.particles[i].life <= 0) this.particles.splice(i, 1);
    }
    for (const fx of this.skillFx) fx.timer -= dt;
    for (let i = this.skillFx.length - 1; i >= 0; i--) {
      if (this.skillFx[i].timer <= 0) this.skillFx.splice(i, 1);
    }
    for (const t of this.tempPlatforms) t.timer -= dt;
    for (let i = this.tempPlatforms.length - 1; i >= 0; i--) {
      if (this.tempPlatforms[i].timer <= 0) this.tempPlatforms.splice(i, 1);
    }
  }

  private updateCamera(dt: number): void {
    const target =
      this.level.width <= VIEW_W
        ? 0
        : clamp(this.player.x + this.player.w / 2 - VIEW_W * 0.38, 0, this.level.width - VIEW_W);
    this.cameraX += (target - this.cameraX) * Math.min(1, dt * 7.5);
  }

  step(dt: number, input: Input): void {
    if (this.status !== 'playing') {
      this.time += dt;
      this.updateParticles(dt);
      this.shake = Math.max(0, this.shake - dt * 3.5);
      return;
    }
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      this.time += dt * 0.2;
      this.shake = Math.max(0, this.shake - dt * 1.8);
      return;
    }

    this.time += dt;
    this.elapsed += dt;
    this.shake = Math.max(0, this.shake - dt * 3.4);
    this.updateWeather(dt);
    this.updateWeatherObjects(dt);
    this.stepPlayer(dt, input);
    this.updateStumps(dt);
    if (this.status !== 'playing') return;
    this.updatePickups(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    if (this.victoryTimer < 0) this.updateLightning(dt);
    this.updateCheckpointsAndGoal();
    this.updateAtmosphere(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);
  }

  finishStage(): void {
    if (this.status !== 'playing') return;
    this.status = 'won';
    const bonusLogs = this.level.isBoss ? 3 : 1;
    this.reward.logs += bonusLogs;
    this.reward.eggLogs = this.reward.eggLogs || 0;
    this.reward.time = Math.round(this.elapsed * 10) / 10;
    this.reward.daily = this.level.daily;
    const timeBonus = Math.max(0, Math.round((this.level.isBoss ? 140 : 100) - this.elapsed));
    const noDamage = this.reward.damageTaken === 0 ? 120 : this.reward.damageTaken <= 1 ? 45 : 0;
    this.reward.score =
      this.reward.logs * 12 +
      this.reward.ringLogs * 40 +
      this.reward.eggLogs * 100 +
      this.reward.crystals * 16 +
      this.reward.defeated * 24 +
      timeBonus +
      noDamage +
      (this.level.isBoss ? 100 : 0);
    const exploration = this.level.isBoss
      ? this.reward.crystals >= 2
      : this.reward.eggLogs > 0 ||
        this.reward.ringLogs >= 2 ||
        this.reward.defeated >= Math.max(2, Math.ceil(this.level.enemies.length * 0.5));
    this.reward.stars = 1 + (this.reward.damageTaken <= 1 ? 1 : 0) + (exploration ? 1 : 0);
    this.reward.stars = Math.min(3, this.reward.stars);
    this.sfx('clear');
    this.emit('complete');
  }

  // ----- Read helpers used by the interface and automated browser checks -----

  getNearbyStump(): RuntimeStump | null {
    return this.findStumpNear();
  }

  private nearbyFlower() {
    const p = this.player;
    return this.weatherObjects.find(
      (o) =>
        o.kind === 'bellflower' &&
        !o.charged &&
        Math.abs(p.x + p.w / 2 - o.x - o.w / 2) <= 56 &&
        Math.abs(p.y + p.h - o.groundY) < 48,
    );
  }

  readonly grove = { mushroom: 248, tree: 1104, launch: -10, savedAt: -10, chest: false };

  private groveAction() {
    const p = this.player, g = this.grove;
    if (this.level.id !== 'c0-s0' || this.level.daily || !p.grounded) return null;
    const x = p.x + p.w / 2, y = p.y + p.h;
    if (!g.chest && Math.abs(x-g.mushroom) <= 22 && Math.abs(y-130) < 3) return 'bounce';
    if (g.savedAt < 0 && Math.abs(x-g.tree) <= 26 && Math.abs(y-184) < 3) return 'rescue';
    return null;
  }

  nodeHint() {
    if (this.status !== 'playing') return null;
    const p = this.player, cx = p.x + p.w / 2, feet = p.y + p.h;
    const hint = (x: number, y: number, key: string, text: string) => ({ x, y, key, text });
    const action = this.groveAction();
    if (action === 'bounce') return hint(this.grove.mushroom, 87, 'E', '蘑菇弹跳 · 寻找宝箱');
    if (action === 'rescue') return hint(this.grove.tree, 112, 'E', '摇树救下小松鼠');
    const stump = this.getNearbyStump();
    if (stump) return hint(stump.x, stump.groundY - 35, 'E', '采木 · +2 原木');
    const flower = this.nearbyFlower();
    if (flower) {
      const x = flower.x + 17, y = flower.groundY - 44;
      if (p.energy < 1) return hint(x, y, '', '拾取蓝色结晶补充能量');
      if (p.skillCooldown > 0) return hint(x, y, '', `天气铃还需 ${Math.ceil(p.skillCooldown)} 秒`);
      return hint(x, y, 'Q', '摇铃唤醒花台');
    }
    if (!p.grounded) return null;
    const bloom = this.weatherObjects.find(o => o.kind === 'bellflower' && o.charged &&
      Math.abs(cx - o.x - 17) < 44 && Math.abs(feet - o.groundY) < 6);
    if (bloom) return hint(bloom.x + 17, bloom.groundY - 52, '空格', '跳上花台');
    if (!this.level.isBoss) {
      const goal = this.level.goal;
      if (cx >= goal.x - 64 && !this.goalActivated) return hint(goal.x, goal.groundY - 54, '→', '走近图腾通关');
      const edge = this.platforms.find(v => v.solid && Math.abs(v.y - feet) < 3 &&
        cx >= v.x && v.x + v.w - cx <= 48 && v.x + v.w >= cx && v.x + v.w < goal.x &&
        !this.platforms.some(next => next.solid && next.x === v.x + v.w));
      if (edge) return hint(edge.x + edge.w, edge.y - 34, '空格', '按住跳过缺口');
    }
    const enemy = this.enemies.find(e => !e.dead && !e.isBoss && Math.abs(e.x - cx) < 56 && Math.abs(e.y - feet) < 50);
    if (enemy) return hint(enemy.x, enemy.y - enemy.h - 15, 'J', '挥剑 · K 翻滚');
    const cp = this.checkpoints.find(c => !c.activated && c.x > this.level.playerSpawn.x + 20 && Math.abs(cx - c.x) < 36);
    if (cp) return hint(cp.x + 5, cp.groundY - 42, '→', '经过灯笼激活复活点');
    const sign = this.level.signs.find(s => Math.abs(s.x - cx) < 42);
    if (sign) return sign.text.includes('挥剑') ? hint(sign.x, sign.groundY - 36, 'J', '挥剑 · K 翻滚') : hint(sign.x, sign.groundY - 36, '', sign.text);
    if (!this.level.isBoss && cx < 52) return hint(54, feet - 34, '→', '向右移动');
    return null;
  }

  getNearbySign(): string | null {
    const pcx = this.player.x + this.player.w / 2;
    const sign = this.level.signs.find((s) => Math.abs(s.x - pcx) < 42);
    return sign?.text ?? null;
  }

  getBoss(): Enemy | null {
    return this.enemies.find((e) => e.isBoss && !e.dead) ?? this.enemies.find((e) => e.isBoss) ?? null;
  }

  getSnapshot() {
    const boss = this.getBoss();
    return {
      status: this.status,
      chapter: this.level.chapter,
      stage: this.level.stage,
      daily: this.level.daily,
      title: this.level.title,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      energy: this.player.energy,
      maxEnergy: this.player.maxEnergy,
      x: this.player.x,
      y: this.player.y,
      grounded: this.player.grounded,
      playerState: this.player.state,
      weather: this.weather.current,
      nextWeather: this.weather.next,
      weatherTime: this.weather.timeLeft,
      warning: this.weather.warning,
      logs: this.reward.logs,
      ringLogs: this.reward.ringLogs,
      eggLogs: this.reward.eggLogs,
      crystals: this.reward.crystals,
      defeated: this.reward.defeated,
      enemies: this.enemies.filter((e) => !e.dead).length,
      bossHp: boss?.hp ?? 0,
      bossMaxHp: boss?.maxHp ?? 0,
      bossPhase: boss?.phase ?? 0,
      bossOverload: boss?.overload ?? 0,
      time: this.elapsed,
      skillCooldown: this.player.skillCooldown,
      cameraX: this.cameraX,
      goalX: this.level.goal.x,
      atFlower: Boolean(this.nearbyFlower()),
      flowers: this.weatherObjects.filter((o) => o.kind === 'bellflower' && o.active).length,
      bossState: boss?.state,
      bossAttack: boss?.attackKind,
      width: this.level.width,
      reward: { ...this.reward },
    };
  }

  debugWarp(x: number, y?: number): void {
    const p = this.player;
    p.x = clamp(x, 0, this.level.width - p.w);
    if (y !== undefined) {
      p.y = y;
    } else {
      p.y = GROUND_Y - p.h - 2;
      for (const plat of this.platforms) {
        if (plat.active && p.x + p.w > plat.x && p.x < plat.x + plat.w && plat.y < 186)
          p.y = Math.min(p.y, plat.y - p.h);
      }
    }
    p.vx = 0;
    p.vy = 0;
    p.grounded = false;
    p.checkpointX = p.x;
    p.checkpointY = p.y + p.h;
    this.cameraX = clamp(p.x - VIEW_W * 0.38, 0, Math.max(0, this.level.width - VIEW_W));
  }

  debugFillEnergy(): void {
    this.player.energy = this.player.maxEnergy;
    this.player.skillCooldown = 0;
  }

  debugDefeatBoss(): void {
    const boss = this.getBoss();
    if (boss && !boss.dead) this.damageEnemy(boss, boss.hp + 99, 1, 0, false, 'skill');
    else this.finishStage();
  }

  debugDamageBoss(amount: number): void {
    const boss = this.getBoss();
    if (boss && !boss.dead) this.damageEnemy(boss, amount, 1, 0, false, 'weapon');
  }

  debugRevealPickups(): void {
    for (const p of this.pickups) (p.hidden = false), (p.revealed = true);
  }
}
