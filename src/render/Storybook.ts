import type { SaveData } from '../core/types';
import type { PlayerState, Enemy } from '../sim/GameSimulation';
import { type Ctx, grass, light, oval, path, random, shroom, star, tau, wash } from './Illustration';

const ink = '#392634';
function roundWindow(c: Ctx, x: number, y: number, r: number, on: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(r / 10, r / 10);
  oval(c, 0, 1, 12, 12, '#422436');
  oval(c, 0, 0, 11, 11, '#b36938');
  oval(c, 0, 0, 9.6, 9.6, '#683833');
  oval(
    c,
    0,
    0,
    8.5,
    8.5,
    on ? wash(c, -8, 8, '#fffaca', '#ffd364', '#ff983b') : wash(c, -8, 8, '#225077', '#9ed9d5'),
  );
  path(c, 'M0 -9V9 M-9 0H9 M-7 -6 Q0 1 7 -6', null, '#754136', 1.4);
  if (on) light(c, 0, 0, 24, '#ffb6416c');
  c.restore();
}
export function drawCottage(c: Ctx, x: number, y: number, night: boolean, u?: SaveData['upgrades']) {
  const rng = random(986),
    roof = u?.roof ?? 2,
    lamps = u?.lamp ?? 2;
  c.save();
  c.translate(x, y);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  oval(c, 3, 2, 71, 8, '#06202c88');
  // Clay walls, carved beams and stone footings.
  const walls = 'M-44 -69 C-37 -45 -42 -21 -51 -2 Q-3 4 50 -2 Q39 -35 45 -68Z';
  path(c, walls, wash(c, -70, 0, '#542434', '#ac5634', '#fcc775', '#b8653d'), ink, 2);
  c.save();
  c.clip(new Path2D(walls));
  for (let i = 0; i < 125; i++) {
    const xx = rng() * 98 - 49,
      yy = -rng() * 62;
    oval(c, xx, yy, 1 + rng() * 4, 0.3 + rng() * 0.7, i % 2 ? '#f6dd973a' : '#60232b42');
  }
  for (const dir of [-1, 1]) {
    c.save();
    c.scale(dir, 1);
    path(
      c,
      'M39 -63 Q39 -30 45 -5 M16 -57 Q14 -29 18 0 M15 -34 Q20 -52 41 -52 M39 -29 Q35 -50 17 -51',
      null,
      '#5b2e2e',
      3.4,
    );
    path(c, 'M38 -63 Q38 -30 44 -5 M15 -57 Q13 -29 17 0', null, '#b0703d', 0.85);
    roundWindow(c, 29, -28, 9, night || lamps > 0);
    path(c, 'M17 -16H41 L39 -12H19Z', '#874734', ink, 1);
    for (let i = 0; i < 20; i++) {
      const bx = 19 + rng() * 20;
      oval(c, bx, -16 - rng() * 2, 2.6, 1.3, i % 2 ? '#457331' : '#7d9c3f', rng() * 2);
      if (i % 3 === 0) oval(c, bx, -19, 0.95, 0.9, i % 2 ? '#ff9b5c' : '#ffedaa');
    }
    c.restore();
  }
  for (let i = 0; i < 12; i++) oval(c, -48 + i * 8.6, -3, 5, 3 + rng() * 3, i % 2 ? '#694038' : '#8a5b46');
  c.restore();
  path(c, 'M-15 1V-23 C-15 -45 15 -45 15 -23V1Z', '#482737', '#d48340', 1.4);
  path(c, 'M-12 0V-23 C-12 -40 12 -40 12 -23V0Z', wash(c, -32, 0, '#397773', '#1c4546'), '#efaa5b', 1.1);
  for (let xx = -8; xx <= 8; xx += 4) path(c, `M${xx} -29V-1`, null, '#0c303e', 0.56);
  roundWindow(c, 0, -22, 6, true);
  oval(c, 7, -10, 1.7, 1.7, '#ffcf58');
  for (let i = 0; i < 3; i++) {
    oval(c, 0, 2 * i, 16 + i * 2, 2.3, '#643934');
    oval(c, 0, 2 * i - 0.8, 16 + i * 2, 1.6, '#cb905f');
  }
  // Chimney, curled roof and radiating gills below the cap.
  path(c, 'M27 -85 L30 -119 L44 -119 L43 -81Z', '#82433d', ink, 1.6);
  for (let i = 0; i < 5; i++) path(c, `M30 ${-115 + i * 5}h13`, null, '#d08150', 1);
  path(c, 'M26 -116L27 -123 L47 -121 L46 -114Z', '#bb6644', ink, 1.6);
  c.save();
  c.scale(0.95 + 0.025 * roof, 0.94 + 0.025 * roof);
  oval(c, 0, -62, 72, 14, '#54202c');
  for (let i = -34; i <= 34; i++)
    path(c, `M${i * 0.94} -52 Q${i * 1.6} -54 ${i * 2.06} -63`, null, i % 2 ? '#f8ab50' : '#a95739', 1.1);
  const cap =
    'M-75 -59 C-71 -80 -51 -83 -42 -102 C-28 -132 15 -126 34 -103 C48 -86 69 -89 76 -61 Q76 -54 59 -57 C25 -65 5 -52 -22 -58 C-44 -63 -71 -50 -75 -59Z';
  path(c, cap, wash(c, -125, -55, '#ffa247', '#ee5433', '#b12e36', '#661e39'), ink, 2.2);
  c.save();
  c.clip(new Path2D(cap));
  light(c, -24, -105, 47, '#ffb745ac');
  for (let i = 0; i < 55; i++) {
    const a = rng() * 152 - 76;
    path(
      c,
      `M${a * 0.25} -123 Q${a * 0.55} -82 ${a} -53`,
      null,
      i % 3 ? '#ffb85621' : '#52132e30',
      rng() * 2.7,
    );
  }
  for (const [xx, yy, rx, ry, angle] of [
    [-47, -84, 9, 4, -0.64],
    [-27, -104, 11, 6, -0.5],
    [-10, -114, 4, 2, 0],
    [15, -104, 8, 4, 0.48],
    [38, -87, 6, 3, 0.78],
    [53, -76, 9, 4, 0.37],
    [-48, -69, 5, 3, 0],
    [25, -69, 7, 4, -0.1],
    [-17, -87, 4, 3, 0],
  ]) {
    oval(c, xx, yy + 1.8, rx, ry, '#922c2c', angle);
    oval(c, xx, yy, rx, ry, wash(c, yy - ry, yy + ry, '#fff2ba', '#f1b675'), angle);
  }
  for (let i = 0; i < 195; i++) {
    const xx = rng() * 146 - 74,
      yy = -123 + rng() * 62;
    oval(c, xx, yy, rng() * 1.45, rng() * 0.88, i % 2 ? '#ffefaa5a' : '#6e18343d');
  }
  path(c, 'M-74 -59 C-62 -85 -51 -77 -39 -102 Q-21 -130 15 -117', null, '#ffd381', 2.8);
  c.restore();
  path(c, 'M-74 -59 C-59 -54 -47 -63 -24 -59 C8 -51 35 -66 59 -58 Q72 -55 75 -60', null, '#ff9960', 2.1);
  if (roof === 0) {
    path(c, 'M-26 -98l5 8l5 -2l-3 6l4 5l-8 -1l-3 7l-3 -10l-6 -1l8 -3Z', '#522033', '#ffa365', 0.9);
  } else {
    c.save();
    c.translate(-26, -86);
    c.rotate(-0.28);
    for (const y of [-3, 2]) {
      path(c, `M-8 ${y}h16v4h-16Z`, '#b96c3a', '#5a3029', 0.62);
      for (const x of [-6, 6]) oval(c, x, y + 2, 0.68, 0.68, '#4d3844');
    }
    c.restore();
  }
  // Round dormer and a copper leaf finial.
  path(c, 'M-19 -59 Q-18 -81 -2 -91 Q16 -84 18 -59Z', '#914033', ink, 1.7);
  path(c, 'M-21 -69 Q-7 -84 -3 -94 Q4 -82 20 -72', null, '#592535', 4);
  path(c, 'M-21 -71 Q-7 -86 -3 -96 Q4 -84 20 -74', null, '#ffae57', 1.5);
  roundWindow(c, -2, -71, 9, true);
  for (let i = 0; i < roof * 22; i++) {
    const xx = (i % 2 ? 1 : -1) * (21 + rng() * 46);
    oval(c, xx, -58 - rng() * 4, 1 + rng() * 4, 1 + rng() * 2, i % 3 ? '#44723b' : '#92aa49', -0.21);
  }
  c.restore();
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    path(c, 'M9 -54 Q34 -34 66 -54', null, '#482736', 0.85);
    for (let i = 0; i < lamps * 3; i++) {
      const t = (i + 0.5) / (lamps * 3),
        xx = 9 + t * 57,
        yy = -51 + 40 * t * (1 - t);
      oval(c, xx, yy, 1.3, 1.9, '#fff6ad');
      light(c, xx, yy, 7, '#ffc342bd');
    }
    path(c, 'M54 -55V-30 M48 -29L54 -34L60 -29Z', '#965331', ink, 1.1);
    path(c, 'M49 -29H59L57 -18H51Z', '#ffd154', ink, 1);
    oval(c, 54, -24, 2.5, 4, '#fffacc');
    light(c, 54, -24, 21, '#ffb6329c');
    for (let i = 0; i < 28; i++) {
      const xx = 39 + rng() * 27;
      grass(c, xx, 2 + rng() * 3, rng() * 11 + 2, i % 2 ? '#2a6043' : '#70943e', rng);
    }
    for (let i = 0; i < 5; i++) shroom(c, 39 + rng() * 27, 3 + rng() * 4, 0.6 + rng());
    c.restore();
  }
  if (night) light(c, 0, -13, 59, '#ff973534');
  c.restore();
}

export function drawHero(
  c: Ctx,
  x: number,
  y: number,
  size: number,
  dir: number,
  state: PlayerState,
  t: number,
  progress: number,
) {
  const run = state === 'run',
    air = state === 'jump' || state === 'fall',
    hurt = state === 'hurt';
  const stride = run ? Math.sin(t * 19) * 3 : air ? 2.4 : 0,
    bob = run ? Math.abs(stride) * 0.43 : Math.sin(t * 3) * 0.33;
  c.save();
  c.translate(x, y);
  c.scale(dir * size, size);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (!air) oval(c, 0, 0.6, 8, 1.7, '#07193063');
  if (state === 'dodge') {
    c.translate(0, -8);
    c.rotate(progress * tau);
    c.scale(0.73, 0.61);
    c.translate(0, 13);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 2 + stride * side, -Math.max(0, side * stride));
    path(c, 'M-1.8 -6 H1.6V-3 Q4 -3 3 0H-2Z', '#794131', ink, 0.85);
    path(c, 'M-1.6 -3H1.7', null, '#e6a255', 0.9);
    c.restore();
  }
  c.translate(0, -bob);
  const flutter = Math.sin(t * 8) * (run ? 2.2 : 1.3);
  path(
    c,
    `M-3 -13 Q-9 ${-17 + flutter} -15 ${-14 - flutter} L-12 -12 L-15 ${-10 - flutter} Q-8 ${-14 + flutter} -4 -9Z`,
    '#d6382d',
    ink,
    0.6,
  );
  path(c, 'M-4 -13 Q-4 -9 -6 -5 Q0 -2 6 -5 L4 -13Z', wash(c, -13, -4, '#4da75c', '#136350'), ink, 1);
  path(c, 'M-5 -6 Q0 -4 5 -6 M-3 -13L4 -6', null, '#e7ae58', 0.9);
  oval(c, -5, -8, 2.2, 3.1, ink);
  oval(c, -5, -8.5, 1.8, 2.4, '#c17435');
  oval(c, -5, -9, 0.75, 0.75, '#ffe49c');
  // Oversized acorn hood, soft cheeks and glossy, expressive eyes.
  c.save();
  c.translate(0, -10);
  c.scale(1.47, 1.17);
  c.translate(0, 10);
  oval(c, 0, -18, 8.5, 7.8, ink);
  oval(c, 0, -18.3, 7.75, 7, '#b85529');
  oval(c, 0.8, -17.2, 6.9, 5.65, '#ffe2b5');
  for (const side of [-1, 1]) {
    const a = 1.1 + side * 3.25;
    oval(c, a + side * 1.25, -15.7, 1.45, 0.85, '#ff9383');
    if (hurt || t % 4.8 > 4.66) path(c, `M${a-1} -17q1 -1.5 2 0`, null, ink, .65);
    else {
      oval(c, a, -17.6, 1.52, 2.22, ink);
      oval(c, a, -16.6, .94, .72, '#b55a37');
      oval(c, a-.43, -18.5, .6, .66, '#fff');
      oval(c, a+.56, -17.2, .28, .32, '#fff');
    }
  }
  if (air) oval(c, 1.2, -15, .7, .85, ink);
  else path(c, 'M0 -15.4 Q1 -13.7 2.3 -15.4', null, ink, .5);
  path(c, 'M-5 -14 Q0 -12 5 -13 L6 -10 Q0 -9 -6 -11Z', '#ff5331', ink, 0.7);
  oval(c, 4, -10.7, 1.45, 1.55, '#8b4127');
  oval(c, 4, -11, 1.1, 1.1, '#ffdb63');
  path(
    c,
    'M-8 -20 C-10 -30 4 -31 7 -23 Q11 -21 8 -20 Q1 -22 -8 -19Z',
    wash(c, -29, -20, '#ffbe53', '#ba6328', '#753121'),
    ink,
    1,
  );
  for (let i = -5; i <= 4; i += 3) path(c, `M${i} -24l1.4 1.3 1.4 -1.7`, null, '#ffce796e', 0.56);
  path(c, 'M-8 -20 Q1 -23 8 -20', null, '#ffb44c', 1.05);
  c.save();
  c.translate(-1, -27);
  c.rotate(Math.sin(t * 4) * 0.085 + (run ? -0.23 : 0));
  path(c, 'M0 0Q-1 -6 5 -6 M0 -2Q-1 -5 -4 -5', null, ink, 1.2);
  path(c, 'M1 -4 Q3 -10 10 -8 Q8 -2 1 -4Z', '#97d438', '#264934', 0.65);
  path(c, 'M-1 -3 Q-6 -2 -7 -7 Q-2 -8 -1 -3Z', '#65ac45', '#264934', 0.6);
  path(c, 'M1 -4L7 -7', null, '#eaff87', 0.65);
  c.restore();
  c.restore();
  c.save();
  c.translate(4, -8);
  if (state === 'attack' || state === 'harvest') {
    c.rotate(-1.4 + Math.min(1, progress * 1.65) * 2.14);
    if (state === 'attack') {
      path(c, 'M3 -1 L15 -2 L19 0 L15 2 L3 1Z', '#fff6cd', ink, 0.72);
      path(c, 'M4 0L17 0L14 1.5H4Z', '#e6a24a');
      path(c, 'M3 -3V3', null, '#ffaf3e', 1.5);
      if (progress < 0.76) path(c, 'M10 -17 Q26 -8 18 6 Q21 -7 10 -17', '#fffbd5cd');
    } else {
      path(c, 'M0 0H12', null, '#944924', 2);
      path(c, 'M9 -3L13 -4L15 4L8 4Z', '#e0f0ef', ink, 0.7);
    }
  }
  oval(c, 0, 0, 2.3, 2.1, ink);
  oval(c, 0.35, -0.3, 1.7, 1.5, '#ffcf81');
  c.restore();
  c.restore();
}

/** The last guardian wears a cracked weather bell. The horns carry its charge. */
function thunderGuardian(c: Ctx, e: Enemy, t: number, charged: boolean, dizzy: boolean) {
  const line = '#241936';
  const energy = dizzy ? '#b1b5ce' : charged ? '#ff7843' : e.phase === 2 ? '#ffd17b' : '#70fbf3';
  const gold = wash(c, -34, -18, '#fff9da', '#ffdc75', '#cf6744');
  const fur = wash(c, -25, -2, '#b8ccff', '#6368b1', '#383469', '#27204b');
  const drift = Math.sin(4 * t) * 1.5;
  // Cloud tail, paws and bronze cuffs.
  c.save();
  c.translate(-9, -8);
  c.rotate(drift * 0.07);
  path(
    c,
    'M2 1C-9 6 -12 -1 -10 -6Q-8 -10 -12 -13Q-5 -12 -5 -9Q-1 -11 -2 -6C-2 -3 -8 -5 -6 -1Q-4 1 2 -4Z',
    wash(c, -13, 2, '#e2fcff', '#989cfc', '#453272'),
    line,
    0.78,
  );
  path(c, 'M-10 -11Q-6 -9 -8 -5Q-5 -8 -4 -6', null, energy, 0.5);
  c.restore();
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    path(c, 'M3 -9L4 -1Q7 1 12 -.5 Q13 -3 10 -4L10 -10Z', fur, line, 0.8);
    path(c, 'M4 -5L10 -6L10 -4L4 -3Z', '#f6af50', line, 0.5);
    path(c, 'M8 -.2l-.1 -1.2 M10 -.3l-.2 -1.2', null, '#aca7e7', 0.5);
    c.restore();
  }
  c.save();
  c.translate(0, dizzy ? 2 : charged ? 1 : 0);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    path(c, 'M2 -19C5 -26 11 -23 13 -34Q17 -30 13 -24L17 -25Q16 -20 7 -16Z', gold, line, 0.85);
    path(c, 'M13 -31Q13 -24 6 -21L11 -22L8 -18Q13 -21 14 -23L11 -22Z', '#c4704b');
    path(c, 'M12 -22L16 -24 M8 -21Q14 -26 13 -32', null, '#fff6b6', 0.51);
    path(c, 'M5 -19 Q13 -21 18 -19Q16 -15 12 -15L15 -14Q13 -10 7 -12Z', '#9088cc', line, 0.82);
    path(c, 'M9 -18Q14 -19 16 -18Q14 -16 10 -16Z', '#553562');
    if (charged && !dizzy) {
      light(c, 13, -32, 9, '#ffb541b2');
      path(c, `M13 -33L${10 + drift} -36L${15 + drift} -37L9 -40`, null, '#fff4a6', 0.6);
    }
    c.restore();
  }
  // Mantle of storm clouds. Taper the locks toward the pendant.
  path(
    c,
    'M0 -25C-5 -26 -8 -24 -10 -20C-16 -21 -17 -13 -13 -12Q-18 -10 -15 -6L-12 -7Q-12 -3 -6 -3L-7 -5Q-3 -2 0 -2Q5 -2 7 -5L6 -3Q12 -3 12 -7L15 -6Q18 -9 13 -12C17 -14 16 -20 10 -20Q7 -25 0 -25Z',
    fur,
    line,
    0.92,
  );
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    path(
      c,
      'M7 -20 C17 -21 16 -12 12 -13C9 -13 10 -17 13 -16Q10 -19 8 -16 M8 -11Q11 -11 14 -9Q11 -10 11 -7Q10 -5 7 -6',
      null,
      '#b1b7f8',
      0.69,
    );
    path(c, 'M10 -12Q9 -9 5 -9L8 -8L3 -5Q11 -5 10 -12Z', '#808cd6');
    path(c, 'M7 -10L11 -12L9 -10L12 -10L8 -8Z', energy);
    c.restore();
  }
  path(
    c,
    'M-9 -16Q-7 -23 1 -22Q10 -22 11 -15L9 -11Q6 -6 1 -6 Q-9 -7 -9 -16Z',
    wash(c, -21, -7, '#433b73', '#161734'),
    line,
    0.64,
  );
  c.save();
  c.translate(1, 0);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    path(c, 'M1 -16L7 -19L5 -17L8 -17L3 -14Z', '#b3d7f7');
    if (dizzy) path(c, 'M2 -12l2 -1l2 1', null, energy, 0.7);
    else {
      light(c, 4.6, -13.5, 5, energy + '9c');
      path(c, 'M2 -13.9L7 -15.6Q6 -10 2 -13.9Z', energy);
      oval(c, 4.2, -13.8, 0.42, 1, line);
    }
    path(c, 'M4 -9l1 2l1 -3Z', '#fff1c7');
    c.restore();
  }
  path(c, 'M-3 -10Q-2 -13 0 -11Q2 -13 3 -10Q2 -8 0 -9Q-2 -8 -3 -10Z', '#8f8bcb');
  path(c, 'M-1.7 -11.5Q0 -12.3 1.7 -11.5L0 -10Z', line);
  path(c, 'M0 -16L-4 -21L-1 -24L0 -27L2 -23L5 -22Z', gold, line, 0.55);
  path(c, 'M0 -18L-1.7 -21L.3 -24L2 -21Z', energy, line, 0.36);
  c.restore();
  path(c, 'M-8 -7Q0 -3 8 -7', null, '#ee6742', 1.2);
  oval(c, 0, -5, 2.65, 2.65, line);
  oval(c, 0, -5, 2.2, 2.2, wash(c, -7, -3, '#fffda0', '#ffa837', '#b5472c'));
  path(c, 'M-2 -4H2 M0 -6L-.5 -5L.5 -4L0 -3', null, line, 0.43);
  c.restore();
}

/** Feet stay on the simulation baseline. The wind-up contracts before the strike. */
export function creature(c: Ctx, e: Enemy, t: number) {
  const charged = e.state === 'windup' || e.state === 'charge' || e.state === 'dive';
  const dizzy = e.stun > 0 || e.state === 'stunned' || e.overload > 0;
  const boss = e.isBoss;
  c.save();
  c.translate(e.x, e.y);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  oval(c, 0, e.groundY - e.y, e.w * 0.49, 2, '#09182944');
  if (charged) {
    light(c, 0, -e.h * 0.6, e.w, '#ff71337a');
    if (boss && e.state === 'windup') {
      c.save();
      c.translate(0, -e.h * 1.48 - 11);
      c.scale(e.facing, 1);
      const glyph = {
        lightning: 'M2 -5L-3 1H0L-2 5L3 -1H0Z',
        leap: 'M-5 3 Q0 -9 5 3 M2 2L5 3L5 0',
        charge: 'M-4 -3L-1 0L-4 3 M1 -3L4 0L1 3',
        volley: 'M-4 0L3 -4 M-4 0H5 M-4 0L3 4',
        slam: 'M0 -5V1 M-3 -2L0 1L3 -2 M-5 3H5',
      }[e.attackKind];
      oval(c, 0, 0, 8, 8, '#4b2038');
      oval(c, 0, 0, 7, 7, '#be4229');
      path(c, glyph, e.attackKind === 'lightning' ? '#ffde6d' : null, '#fff0bc', 1.4);
      c.restore();
    } else if (!boss) star(c, 0, -e.h - 11, 4 + Math.sin(t * 18), '#fff1a2');
  }
  if (dizzy)
    for (let i = 0; i < 3; i++)
      star(
        c,
        Math.cos(t * 5 + i * 2) * 11,
        -e.h * (boss ? 1.42 : 1) - 7 + Math.sin(t * 5 + i * 2) * 2,
        2.5,
        '#ffe772',
      );
  c.scale((e.facing * e.w) / 26, (e.h / 24) * (charged ? 0.91 : 1 + Math.sin(t * 4 + e.id) * 0.025));
  const fur = e.type === 'fluff',
    beast = e.type === 'stormBeast',
    bug = e.type === 'beetle',
    bird = e.type === 'raven',
    plant = e.type === 'vine';
  if (boss || plant) {
    for (let i = 0; i < 7; i++)
      oval(c, Math.sin(i * 8 + t) * 11, -14 + Math.sin(i + t * 2) * 8, 4, 5, '#58285542');
  }
  if (beast) {
    thunderGuardian(c, e, t, charged, dizzy);
    if (e.flash > 0) light(c, 0, -12, 18, '#fffaddf0');
    c.restore();
    return;
  }
  if (plant) {
    for (const dir of [-1, 1]) {
      c.save();
      c.scale(dir, 1);
      c.rotate(Math.sin(t * 3) * 0.07);
      path(c, 'M3 -2Q13 -13 16 -6Q18 -2 13 -4Q15 -6 13 -6Q10 -5 9 0Z', '#4b8b40', ink, 0.9);
      path(c, 'M1 -16Q4 -28 15 -26Q14 -18 1 -16', '#77b63c', ink, 0.8);
      path(c, 'M2 -18L12 -24', null, '#dbef70', 0.64);
      c.restore();
    }
    path(c, 'M-2 -21 Q-9 -28 2 -31 Q8 -25 1 -20Z', '#addc45', ink, 0.9);
    path(
      c,
      'M-10 -5 Q-14 -23 0 -24 Q14 -22 10 -5 L6 0 L1 -3L-3 0 L-6 -3L-11 -1Z',
      wash(c, -23, 0, '#c1d956', '#579044', '#20463e'),
      ink,
      1.2,
    );
    for (let i = 0; i < 7; i++) oval(c, Math.sin(i) * 7, -18 + Math.cos(i) * 2, 2, 3, '#88b732', i);
    oval(c, 1, -11, 8, 6, '#382541');
  } else if (fur) {
    for (const dir of [-1, 1]) {
      c.save();
      c.scale(dir, 1);
      path(c, 'M2 -8L3 -1Q6 1 10 -1L8 -9Z', '#7aaabb', ink, 0.9);
      path(c, 'M3 -16Q2 -31 8 -28Q12 -26 7 -15Z', '#dbffff', '#384460', 0.9);
      c.restore();
    }
    const pale = '#f0ffff',
      dark = '#8fcee3';
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10;
      oval(c, 10 * Math.cos(a), -13 + 7 * Math.sin(a), 4.5, 4.7, ink);
    }
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10;
      oval(c, 10 * Math.cos(a), -13 + 7 * Math.sin(a), 3.7, 4, Math.sin(a) < 0 ? pale : dark);
    }
    oval(c, 0, -13, 11.8, 9.2, wash(c, -22, -5, pale, dark));
    oval(c, 0.8, -12, 8, 7, '#5288a6');
    if (e.shield > 0) {
      c.strokeStyle = '#d8ffff';
      c.lineWidth = 0.7;
      c.beginPath();
      c.arc(0, -13, 16.5, 0, tau);
      c.stroke();
    }
  } else if (bird) {
    for (const d of [-1, 1]) {
      c.save();
      c.translate(0, -11);
      c.scale(d, 1);
      c.rotate(0.65 * Math.sin(t * 11));
      path(
        c,
        'M0 0Q-10 -12 -19 -9L-15 -5L-19 -4L-12 0L-14 2Q-6 5 0 3Z',
        wash(c, -11, 5, '#847ec3', '#2a2553'),
        ink,
        1,
      );
      c.restore();
    }
    path(
      c,
      'M-7 -15L-11 -25L-2 -21Q9 -24 10 -13Q10 -4 0 0Q-12 -3 -7 -15Z',
      wash(c, -23, 0, '#7e78b4', '#312e57'),
      ink,
      1,
    );
    path(c, 'M1 -9L13 -8L4 -5Z', '#ffb348', ink, 0.7);
  } else if (bug) {
    for (let i = -1; i <= 1; i++) path(c, `M${i * 8} -6l-3 5 M${i * 8} -6l3 5`, null, ink, 1.9);
    path(
      c,
      'M-13 -5 Q-15 -22 -1 -22 Q12 -22 12 -5 Q2 -1 -13 -5Z',
      wash(c, -22, -5, '#b7caf0', '#585295', '#22274e'),
      ink,
      1,
    );
    path(c, 'M0 -16L7 -27L7 -22L12 -25L7 -14Z', '#ffca4b', ink, 0.85);
    oval(c, 3, -10, 9, 6, '#211d41');
    path(c, 'M-11 -9 Q-13 -19 -3 -19L-9 -14L-5 -13Z', '#acb6ff');
  } else {
    path(
      c,
      'M-13 -4 C-14 -12 -6 -14 -2 -24 Q14 -15 13 -4Q11 1 0 -1Q-11 1 -13 -4Z',
      wash(c, -23, 0, '#a5ffff', '#41a7ca', '#444787'),
      ink,
      1.15,
    );
    oval(c, -4, -15, 3, 1.5, '#e2ffff', -0.9);
    oval(c, -8, -10, 1, 1, '#b2ffff');
  }
  for (const x of [-2.8, 5.1]) {
    oval(c, x + Math.sign(x)*2.1, -7.8, 2, 1, '#ff9298');
    oval(c, x, -11, 2.9, dizzy ? 0.6 : 3.45, ink);
    if (!dizzy) {
      oval(c, x, -9.8, 1.9, 1.5, charged ? '#ff6127' : '#a378ae');
      oval(c, x-.8, -12.5, 1.08, 1.18, '#fff');
      oval(c, x+.9, -10.7, .55, .55, '#fff');
      if (charged || boss) path(c, `M${x - 2} ${x < 0 ? -16 : -14}l4 ${x < 0 ? 2 : -2}`, null, ink, 1.2);
    }
  }
  if (boss) {
    path(c, 'M-7 -22L-9 -30L-4 -27L0 -33L4 -27L9 -30L7 -22Z', '#ffb238', ink, 0.9);
    path(c, 'M0 -30L2 -26L0 -24L-2 -26Z', '#ff544e');
  }
  if (e.flash > 0) light(c, 0, -12, 18, '#fffaddf0');
  c.restore();
}
