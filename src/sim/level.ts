import { CHAPTERS, GROUND_Y, PLAYER_HEIGHT, VIEW_W } from '../data/content';
import type { EnemyType, PlatformKind, WeatherObjectKind, WeatherType } from '../core/types';

export type { EnemyType, PlatformKind, WeatherObjectKind, WeatherType } from '../core/types';

export interface PlatformDef {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  solid: boolean;
  active: boolean;
  linkedWeatherId?: number;
}

export interface StumpDef {
  id: number;
  x: number;
  groundY: number;
}

export interface CheckpointDef {
  id: number;
  x: number;
  groundY: number;
}

export interface SignDef {
  x: number;
  groundY: number;
  text: string;
}

export interface WeatherObjectDef {
  id: number;
  kind: WeatherObjectKind;
  x: number;
  groundY: number;
  w: number;
  h: number;
  linkedPlatformId?: number;
  active: boolean;
  progress: number;
  charged: number;
}

export interface EnemySpawn {
  id: number;
  type: EnemyType;
  x: number;
  groundY: number;
  patrolMin: number;
  patrolMax: number;
  isBoss: boolean;
}

export interface PickupSpawn {
  type: 'log' | 'ringLog' | 'eggLog' | 'crystal' | 'heart';
  x: number;
  y: number;
}

export interface GoalDef {
  x: number;
  groundY: number;
}

export interface LevelData {
  id: string;
  chapter: number;
  stage: number;
  isBoss: boolean;
  daily: boolean;
  seed: number;
  width: number;
  title: string;
  platforms: PlatformDef[];
  stumps: StumpDef[];
  checkpoints: CheckpointDef[];
  signs: SignDef[];
  weatherObjects: WeatherObjectDef[];
  enemies: EnemySpawn[];
  pickups: PickupSpawn[];
  goal: GoalDef;
  playerSpawn: { x: number; y: number };
  weatherSequence: WeatherType[];
  weatherDuration?: number;
  hint: string;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rotate<T>(arr: T[], n: number): T[] {
  const k = ((n % arr.length) + arr.length) % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
}

const WEATHER_OBJECT_FOR_CHAPTER: WeatherObjectKind[] = [
  'sunbloom',
  'puddle',
  'windVent',
  'thunderRod',
  'snowbank',
];

const ENEMY_POOLS: EnemyType[][] = [
  ['vine', 'vine', 'vine'],
  ['slime', 'slime', 'vine'],
  ['raven', 'raven', 'slime'],
  ['beetle', 'beetle', 'raven'],
  ['fluff', 'fluff', 'beetle'],
];

// Every route has a distinct rhythm. The finale revisits the weather object
// with different approaches, so returning for hidden wood is a new traversal.
const ROUTES = [
  [
    null,
    'grove steps weather gap combat tower gap grove',
    'tower weather grove gap steps combat weather gap grove',
  ],
  [
    'grove gap weather combat steps gap weather',
    'steps weather grove combat gap tower gap combat',
    'weather tower gap grove steps weather combat gap tower',
  ],
  [
    'steps gap weather combat tower gap weather combat',
    'grove weather gap tower combat steps weather gap grove',
    'weather gap steps tower grove combat gap weather combat',
  ],
  [
    'steps weather tower gap combat weather gap grove',
    'grove combat weather steps gap tower combat weather steps',
    'weather tower combat gap steps weather grove gap combat',
  ],
  [
    'gap weather tower combat gap weather steps combat',
    'steps grove weather gap tower combat weather gap steps',
    'weather gap steps combat weather tower gap combat grove',
  ],
] as const;

export function buildLevel(chapter: number, stage: number, daily = false, dailySeed = 0): LevelData {
  const chapterDef = CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, chapter))];
  const isBoss = !daily && stage === 3;
  const seed = daily ? dailySeed : 0x9e3779b1 ^ (chapter * 7919 + stage * 313 + 17);

  if (isBoss) return buildBossLevel(chapterDef, seed);

  const rand = mulberry32(seed);
  const route = daily
    ? 'grove steps gap weather combat steps gap weather tower combat grove gap weather'
    : ROUTES[chapterDef.id][stage];
  const skeleton = route?.split(' ') ?? [];

  const platforms: PlatformDef[] = [];
  const stumps: StumpDef[] = [];
  const checkpoints: CheckpointDef[] = [];
  const signs: SignDef[] = [];
  const weatherObjects: WeatherObjectDef[] = [];
  const enemies: EnemySpawn[] = [];
  const pickups: PickupSpawn[] = [];

  let platformId = 1;
  let enemyId = 1;
  let weatherId = 1;
  let cursor = 0;
  let currentY = GROUND_Y;
  let checkpointThreshold = 420;
  let lastCheckpoint = 20;
  let checkpointId = 1;

  const addPlatform = (
    x: number,
    y: number,
    w: number,
    h: number,
    kind: PlatformKind,
    solid = false,
    linkedWeatherId?: number,
  ): PlatformDef => {
    const active = !linkedWeatherId;
    const p: PlatformDef = {
      id: platformId++,
      x,
      y,
      w,
      h,
      kind,
      solid,
      active,
      linkedWeatherId,
    };
    platforms.push(p);
    return p;
  };

  const addGround = (x: number, w: number, y: number) => addPlatform(x, y, w, 34, 'ground', true);

  const addPickup = (type: PickupSpawn['type'], x: number, y: number) => {
    pickups.push({ type, x, y });
  };

  const addLogs = (x: number, y: number, count = 3, spacing = 12) => {
    for (let i = 0; i < count; i++) addPickup('log', x + i * spacing, y);
  };

  const maybeCheckpoint = (groundX: number, groundW: number, groundY: number) => {
    if (cursor >= checkpointThreshold && groundX + groundW - lastCheckpoint > 150 && groundW > 105) {
      checkpoints.push({ id: checkpointId++, x: groundX + 20, groundY });
      lastCheckpoint = groundX + 20;
      checkpointThreshold += 430;
    }
  };

  const addEnemy = (groundX: number, groundW: number, groundY: number, slot: number) => {
    const pool = ENEMY_POOLS[chapterDef.id];
    const type = pool[(slot + stage) % pool.length];
    const x = groundX + groundW * (0.42 + (slot % 3) * 0.18) + (rand() - 0.5) * 14;
    enemies.push({
      id: enemyId++,
      type,
      x,
      groundY,
      patrolMin: groundX + 26,
      patrolMax: groundX + groundW - 24,
      isBoss: false,
    });
  };

  const opening = !daily && chapter === 0 && stage === 0;
  // Two safe detours. The first introduces the bell, the second rewards using it under pressure.
  if (opening) {
    addGround(0, 379, GROUND_Y);
    stumps.push({ id: 1, x: 82, groundY: GROUND_Y });
    addPickup('crystal', 120, 172);
    for (const x of [193, 740]) {
      const id = weatherId++;
      const ledge = addPlatform(x - 23, 156, 46, 6, 'sun', false, id);
      weatherObjects.push({
        id,
        kind: 'bellflower',
        x: x - 17,
        groundY: GROUND_Y,
        w: 34,
        h: 30,
        linkedPlatformId: ledge.id,
        active: false,
        progress: 0,
        charged: 0,
      });
      addPlatform(x + 30, 130, 52, 6, 'wood');
      addPickup('ringLog', x + 55, 118);
      addLogs(x + 92, 149, 2, 15);
      addPickup('crystal', x + 145, 172);
    }
    // Log arcs mark take-off points. Both gaps have a forgiving catch platform.
    for (const x of [379, 942]) {
      addPlatform(x + 3, 169, 35, 6, 'wood');
      addPickup('log', x - 19, 164);
      addPickup('log', x + 12, 146);
      addPickup('log', x + 39, 154);
      checkpoints.push({ id: checkpointId++, x: x - 76, groundY: GROUND_Y });
    }
    addGround(420, 522, GROUND_Y);
    addGround(983, 242, GROUND_Y);
    signs.push({ x: 463, groundY: GROUND_Y, text: '挥剑打藤怪，也可以翻滚穿过它' });
    addEnemy(492, 152, GROUND_Y, 0);
    // Keep the second pickup and its approach outside the thorn launch radius.
    addEnemy(997, 126, GROUND_Y, 0);
    stumps.push({ id: 2, x: 638, groundY: GROUND_Y });
    addPickup('heart', 1001, 170);
    addLogs(1078, 170, 3, 16);
    return {
      id: 'c0-s0',
      chapter,
      stage,
      isBoss: false,
      daily,
      seed,
      width: 1225,
      title: chapterDef.stageNames[0],
      platforms,
      stumps,
      checkpoints,
      signs,
      weatherObjects,
      enemies,
      pickups,
      goal: { x: 1176, groundY: GROUND_Y },
      playerSpawn: { x: 28, y: GROUND_Y - PLAYER_HEIGHT },
      weatherSequence: ['sunny', 'rain'],
      weatherDuration: 8,
      hint: '在花苞旁摇铃，跳上花台寻找年轮木。',
    };
  }

  // Start clearing with sign, logs, and a safe first interaction.
  const startW = 128;
  addGround(0, startW, currentY);
  signs.push({ x: 14, groundY: currentY, text: chapterDef.hint });
  stumps.push({ id: 1, x: 82, groundY: currentY });
  addPickup('crystal', 112, currentY - 13);
  cursor = startW;

  for (let i = 0; i < skeleton.length; i++) {
    const kind = skeleton[i];
    if (kind === 'grove') {
      const w = 132 + Math.floor(rand() * 22);
      const x = cursor;
      addGround(x, w, currentY);
      stumps.push({ id: stumps.length + 1, x: x + 36, groundY: currentY });
      addLogs(x + 76, currentY - 10, 3);
      addPickup('crystal', x + w - 24, currentY - 12);
      if (chapterDef.id > 0 && rand() > 0.35) addEnemy(x, w, currentY, i);
      maybeCheckpoint(x, w, currentY);
      cursor += w;
    } else if (kind === 'combat') {
      const w = 152 + Math.floor(rand() * 20);
      const x = cursor;
      addGround(x, w, currentY);
      addEnemy(x, w, currentY, i);
      addEnemy(x, w, currentY, i + 1);
      addPlatform(x + 34, currentY - 30, 44, 6, 'wood');
      addLogs(x + 48, currentY - 39, 2, 12);
      addPickup('crystal', x + w - 22, currentY - 12);
      maybeCheckpoint(x, w, currentY);
      cursor += w;
    } else if (kind === 'steps') {
      const w = 146;
      const x = cursor;
      addGround(x, w, currentY);
      addPlatform(x + 28, currentY - 30, 44, 6, 'wood');
      addLogs(x + 42, currentY - 39, 2, 12);
      addPlatform(x + 82, currentY - 56, 42, 6, 'wood');
      addPickup('ringLog', x + 104, currentY - 67);
      if (chapterDef.id > 0) addEnemy(x, w, currentY, i + 2);
      maybeCheckpoint(x, w, currentY);
      cursor += w;
    } else if (kind === 'tower') {
      const w = 126;
      const x = cursor;
      addGround(x, w, currentY);
      addPlatform(x + 18, currentY - 28, 38, 6, 'wood');
      addPlatform(x + 62, currentY - 54, 38, 6, 'wood');
      addLogs(x + 72, currentY - 63, 2, 13);
      if (stage >= 1) addPickup('ringLog', x + 110, currentY - 12);
      maybeCheckpoint(x, w, currentY);
      cursor += w;
    } else if (kind === 'gap') {
      const gap = Math.floor(34 + rand() * 8);
      const x = cursor;
      addPlatform(x + gap / 2 - 14, currentY - 24, 28, 6, 'wood');
      addLogs(x + gap / 2 - 7, currentY - 34, 2, 10);
      cursor += gap;
      const delta = rand() < 0.34 ? -8 : rand() < 0.22 ? 8 : 0;
      const nextY = Math.max(168, Math.min(GROUND_Y, currentY + delta));
      const w = 132 + Math.floor(rand() * 18);
      addGround(cursor, w, nextY);
      addPickup('crystal', cursor + w * 0.55, nextY - 12);
      if (chapterDef.id >= 2 && rand() > 0.45) addEnemy(cursor, w, nextY, i + 1);
      maybeCheckpoint(cursor, w, nextY);
      currentY = nextY;
      cursor += w;
    } else if (kind === 'weather') {
      const w = 158;
      const x = cursor;
      addGround(x, w, currentY);
      const weatherKind = daily
        ? (['puddle', 'windVent', 'snowbank'] as const)[weatherObjects.length]
        : WEATHER_OBJECT_FOR_CHAPTER[chapterDef.id];
      const objX = x + 66;
      const wid = weatherId++;

      const linkedPlatformByKind: Partial<
        Record<WeatherObjectKind, { y: number; w: number; kind: PlatformKind } | null>
      > = {
        sunbloom: { y: currentY - 32, w: 42, kind: 'sun' },
        puddle: { y: currentY - 32, w: 42, kind: 'lily' },
        windVent: null,
        thunderRod: { y: currentY - 32, w: 42, kind: 'thunder' },
        snowbank: { y: currentY - 26, w: 42, kind: 'snow' },
      };
      const linked = linkedPlatformByKind[weatherKind] ?? null;
      let linkedPlatformId: number | undefined;
      if (linked) {
        const p = addPlatform(objX - 12, linked.y, linked.w, 6, linked.kind, false, wid);
        linkedPlatformId = p.id;
      }
      if (weatherKind === 'windVent') {
        linkedPlatformId = addPlatform(objX - 16, currentY - 56, 46, 6, 'wood').id;
      }

      weatherObjects.push({
        id: wid,
        kind: weatherKind,
        x: objX,
        groundY: currentY,
        w: 34,
        h: 30,
        linkedPlatformId,
        active: false,
        progress: 0,
        charged: 0,
      });

      // A second step holds the reward. Chapter-final normal stages hide an egg log here.
      addPlatform(x + 110, currentY - 56, 38, 6, 'wood');
      const eggStage = !daily && stage === 2;
      if (eggStage) {
        addPickup('eggLog', x + 129, currentY - 67);
        addPickup('ringLog', x + 94, currentY - 15);
      } else {
        addPickup('ringLog', x + 129, currentY - 67);
        addLogs(x + 90, currentY - 10, 2, 12);
      }
      addPickup('crystal', x + 22, currentY - 12);
      maybeCheckpoint(x, w, currentY);
      cursor += w;
    }
  }

  // Finish clearing and totem.
  const finishW = 168;
  addGround(cursor, finishW, currentY);
  addPlatform(cursor + 42, currentY - 28, 48, 6, 'wood');
  addLogs(cursor + 56, currentY - 37, 2, 13);
  checkpoints.push({ id: checkpointId++, x: cursor + 18, groundY: currentY });
  const goal: GoalDef = { x: cursor + 126, groundY: currentY };
  cursor += finishW;

  const seq = daily
    ? (['sunny', 'rain', 'wind', 'thunder', 'snow', 'thunderstorm', 'blizzard'] as WeatherType[])
    : rotate(chapterDef.sequence, stage === 0 ? 0 : stage % chapterDef.sequence.length);

  return {
    id: daily ? `daily-${dailySeed}` : `c${chapter}-s${stage}`,
    chapter: chapterDef.id,
    stage,
    isBoss: false,
    daily,
    seed,
    width: cursor,
    title: daily ? '每日天气挑战' : chapterDef.stageNames[stage],
    platforms,
    stumps,
    checkpoints,
    signs,
    weatherObjects,
    enemies,
    pickups,
    goal,
    playerSpawn: { x: 28, y: GROUND_Y - PLAYER_HEIGHT },
    weatherSequence: seq,
    weatherDuration: daily ? 5 : 11,
    hint: chapterDef.hint,
  };
}

function buildBossLevel(chapterDef: (typeof CHAPTERS)[number], seed: number): LevelData {
  const platforms: PlatformDef[] = [];
  const weatherObjects: WeatherObjectDef[] = [];
  let pid = 1;
  const ground = {
    id: pid++,
    x: 0,
    y: GROUND_Y,
    w: VIEW_W,
    h: 34,
    kind: 'ground' as PlatformKind,
    solid: true,
    active: true,
  };
  platforms.push(ground);

  const kind = WEATHER_OBJECT_FOR_CHAPTER[chapterDef.id];
  const wid = 1;
  let linkedPlatformId: number | undefined;
  platforms.push({
    id: pid++,
    x: 62,
    y: GROUND_Y - 30,
    w: 54,
    h: 6,
    kind: 'wood',
    solid: false,
    active: true,
  });
  const rightPlatformId = pid++;
  linkedPlatformId = rightPlatformId;
  const rightKind: PlatformKind =
    kind === 'sunbloom'
      ? 'sun'
      : kind === 'puddle'
        ? 'lily'
        : kind === 'thunderRod'
          ? 'thunder'
          : kind === 'snowbank'
            ? 'snow'
            : 'wood';
  platforms.push({
    id: rightPlatformId,
    x: 266,
    y: GROUND_Y - 30,
    w: 54,
    h: 6,
    kind: rightKind,
    solid: false,
    active: rightKind === 'wood',
    linkedWeatherId: rightKind === 'wood' ? undefined : wid,
  });
  platforms.push({
    id: pid++,
    x: 166,
    y: GROUND_Y - 56,
    w: 52,
    h: 6,
    kind: 'wood',
    solid: false,
    active: true,
  });

  weatherObjects.push({
    id: wid,
    kind,
    x: 292,
    groundY: GROUND_Y,
    w: 34,
    h: 30,
    linkedPlatformId,
    active: false,
    progress: 0,
    charged: 0,
  });

  const bossX = 292;
  return {
    id: `c${chapterDef.id}-boss`,
    chapter: chapterDef.id,
    stage: 3,
    isBoss: true,
    daily: false,
    seed,
    width: VIEW_W,
    title: chapterDef.bossName,
    platforms,
    stumps: [],
    checkpoints: [],
    signs: [],
    weatherObjects,
    enemies: [
      {
        id: 1,
        type: chapterDef.bossType,
        x: bossX,
        groundY: GROUND_Y,
        patrolMin: 42,
        patrolMax: VIEW_W - 42,
        isBoss: true,
      },
    ],
    pickups: [
      { type: 'crystal', x: 148, y: GROUND_Y - 12 },
      { type: 'crystal', x: 228, y: GROUND_Y - 12 },
    ],
    goal: { x: 362, groundY: GROUND_Y },
    playerSpawn: { x: 28, y: GROUND_Y - PLAYER_HEIGHT },
    weatherSequence: [...chapterDef.bossSequence],
    weatherDuration: 8,
    hint: `Boss 弱点：${chapterDef.hint}`,
  };
}
