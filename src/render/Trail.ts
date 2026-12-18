import { type Ctx, grass, layer, light, oval, path, random, shroom, star, wash } from './Illustration';
import { WEATHER_EFFECTS } from '../data/content';
import type { GameSimulation, RuntimePickup } from '../sim/GameSimulation';
import type { PlatformDef, WeatherObjectDef } from '../sim/level';

const ink = '#392538';
// Cache each strip separately. The scene only needs the handful inside the camera.
export class Trail {
  private surfaces = new WeakMap<PlatformDef, HTMLCanvasElement>();
  ground(c: Ctx, p: PlatformDef, sim: GameSimulation) {
    const fx = WEATHER_EFFECTS[sim.weather.current];
    let tile = this.surfaces.get(p);
    if (!tile) {
      const rng = random(13773 + p.id),
        autumn = sim.level.chapter === 2;
      tile = layer(p.w, 68, (g) => {
        g.translate(0, 18);
        g.fillStyle = wash(g, 0, 35, '#291833', '#674037', '#39283a', '#132333');
        g.fillRect(0, 0, p.w, 50);
        for (let i = 0; i < p.w * 1.6; i++) {
          const x = rng() * p.w,
            y = 5 + rng() * 38,
            w = 1 + rng() * 7;
          oval(g, x, y, w, w * 0.51, '#140f2375', -0.19);
          oval(g, x, y - 0.86, w * 0.96, w * 0.49, i % 2 ? '#92625555' : '#bc855023', -0.19);
        }
        for (let x = 0; x < p.w; x += 7 + rng() * 14) {
          const d = `M${x} 1q-6 9 3 14t-7 ${6 + rng() * 14}`;
          path(g, d, null, '#251c2e', 1.6);
          path(g, d, null, '#b27048', 0.5);
        }
        g.fillStyle = wash(
          g,
          -1,
          8,
          autumn ? '#ffcb52' : '#c3e95d',
          autumn ? '#b25228' : '#56963f',
          '#193d31',
        );
        g.fillRect(0, -1, p.w, 8);
        for (let x = 0; x < p.w; x += 1 + rng() * 3) {
          const y = 4 + rng() * 5;
          oval(g, x, y, 3 + rng() * 3, 1 + rng() * 4, mossColor(rng(), autumn), rng());
          if (rng() < 0.23) {
            const len = 9 + rng() * 19;
            path(g, `M${x} 4q-2 7 1 ${len}`, null, '#2d5932', 0.55);
            for (let i = 7; i < len; i += 2.4)
              oval(g, x + Math.cos(i) * 1.45, i, 1.9, 1.05, mossColor(rng(), autumn), Math.sin(i));
          }
          grass(g, x, 0, rng() * 4 + 1, autumn ? '#de8a29' : '#72ab3a', rng);
          if (rng() < 0.12) {
            grass(g, x, 0, rng() * 8 + 4, '#498136', rng);
            oval(g, x, -5, 0.89, 0.86, rng() > 0.5 ? '#fffceb' : '#ffab49');
          }
          if (rng() < 0.042) shroom(g, x, 0, rng() * 0.75 + 0.36);
          oval(g, x, 1, 1 + rng() * 2, 0.35 + rng() * 0.5, autumn ? '#ffcb62' : '#cbee69');
        }
      });
      this.surfaces.set(p, tile);
    }
    c.drawImage(tile, p.x, p.y - 18, p.w, 68);
    if (fx.snowy || fx.wet) {
      c.fillStyle = wash(
        c,
        p.y - 2,
        p.y + 7,
        fx.snowy ? '#ffffff' : '#5cbbccac',
        fx.snowy ? '#a4deeecc' : '#26598616',
      );
      c.fillRect(p.x, p.y - 2, p.w, 8);
    }
  }
}
function mossColor(v: number, autumn: boolean) {
  return autumn
    ? ['#672f30', '#a73e29', '#e67a26', '#fca631'][Math.floor(v * 4)]
    : ['#173a31', '#285a32', '#3e7732', '#739c36'][Math.floor(v * 4)];
}
export function ledge(c: Ctx, p: PlatformDef, t: number) {
  if (p.kind === 'ground') return;
  c.save();
  c.translate(p.x, p.y);
  const w = p.w;
  if (!p.active) {
    c.setLineDash([2, 2]);
    path(c, `M0 0H${w}`, null, '#fff9ccbb', 0.75);
    c.restore();
    return;
  }
  if (p.kind === 'wood') {
    path(c, `M0 0H${w}l-2 6 -9 1 -4 -1 H2Z`, wash(c, 0, 7, '#ffdb81', '#b96f37', '#6a352b'), ink, 0.9);
    for (let i = 3; i < w - 3; i += 12) {
      path(c, `M${i} 1l.8 4 m1 -4l.7 4`, null, '#723627', 0.52);
      oval(c, i + 4, 3, 2.3, 0.53, '#ffc4709c');
    }
    for (const x of [4, w - 6]) {
      path(c, `M${x} -.5l1 7 M${x + 2} -.5l1 7`, null, '#f9ce7a', 1.1);
      oval(c, x + 1, 8, 2.1, 1.2, '#743932');
    }
    for (let i = 1; i < w / 2; i += 3.5) oval(c, i, 0.1, 2.5, 1, i % 2 ? '#609134' : '#9dc547', -0.21);
    path(c, 'M7 7q9 13 19 0', null, '#345730', 0.72);
    for (let i = 0; i < 5; i++)
      oval(
        c,
        10 + i * 2.7,
        11 + Math.sin(i * 0.83) * 2.8,
        2.1,
        1.13,
        i % 2 ? '#446e32' : '#84b53e',
        0.9 - i * 0.52,
      );
  } else {
    const hue = { sun: '#ffce43', lily: '#7aeac2', thunder: '#bbafff', snow: '#e9ffff' }[p.kind];
    light(c, w * 0.5, 2, w * 0.62, hue + '65');
    path(c, `M0 0H${w}Q${w * 0.56} 17 0 0`, wash(c, 0, 9, hue, '#28685b'), '#285053', 0.86);
    for (let i = 0; i < 9; i++) oval(c, ((i + 0.5) * w) / 9, 1, w / 12, 1.68, hue, Math.cos(i) * 0.18);
    path(c, `M1 0H${w - 1}`, null, '#ffffd9', 0.76);
    star(c, w * 0.19, -3, 1.9 + Math.sin(t * 4), '#fffccb');
  }
  c.restore();
}
export function bellflower(c: Ctx, o: WeatherObjectDef, t: number, wet: boolean) {
  const k = o.progress;
  c.save();
  c.translate(o.x + 17, o.groundY);
  c.lineCap = 'round';
  path(c, 'M0 0 Q-5 -10 0 -18', null, '#19533d', 3);
  path(c, 'M0 0 Q-5 -10 0 -18', null, '#8eca41', 1.3);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    path(c, 'M0 -3Q2 -14 13 -12Q10 -3 0 -3', '#579e34', '#174f3b', 0.8);
    path(c, 'M0 -3L10 -11', null, '#acd952', 0.7);
    c.restore();
  }
  c.translate(0, -16 - 6 * k);
  light(c, 0, 0, 15 + Math.sin(t * 4) * 2, '#ffe3759c');
  for (let i = -3; i <= 3; i++) {
    const a = i * (0.26 + k * 0.37);
    oval(c, Math.sin(a) * (3 + k * 6), -Math.cos(a) * 3, 3, 6, ink, a);
    oval(
      c,
      Math.sin(a) * (3 + k * 6),
      -Math.cos(a) * 3,
      2.6,
      5.5,
      wet ? '#a2fcf3' : i % 2 ? '#ff8b38' : '#ffdb57',
      a,
    );
  }
  oval(c, 0, -1, 3.8, 3.5, '#ffe693');
  star(c, 0, -2, 3, '#fffef2');
  if (!o.charged) {
    c.translate(0, -20 + Math.sin(t * 3));
    path(c, 'M-6 0 A6 6 0 1 1 6 0 A6 6 0 1 1 -6 0', '#172d32', '#ffda60', 0.6);
    path(c, 'M-3 1Q-2 0 -2 -2 Q0 -5 2 -2 Q2 0 3 1Z M0 2v.2', '#ffdf68', '#ffdf68', 1);
  }
  c.restore();
}
export function stump(c: Ctx, x: number, y: number, used: boolean, t: number) {
  c.save();
  c.translate(x, y);
  oval(c, 0, 0, 14, 2, '#271c3388');
  path(
    c,
    'M-9 -12Q-8 -5 -14 0L-6 -1L-3 1L2 -1L6 1L13 0Q8 -4 9 -12Z',
    wash(c, -12, 1, '#c06e38', '#6b362d'),
    ink,
    0.84,
  );
  for (let i = -7; i <= 7; i += 3)
    path(c, `M${i} -10q1 4 ${i * 0.4} 9`, null, i % 2 ? '#68322b' : '#ea9854', 0.8);
  for (let i = 0; i < 6; i++) oval(c, 0, -12, 9.8 - i * 1.75, 3.8 - i * 0.66, i % 2 ? '#ffcb70' : '#a45b2f');
  if (!used) {
    path(c, 'M0 -13L8 -24', null, ink, 2.8);
    path(c, 'M0 -13L8 -24', null, '#ffa14c', 1.4);
    path(c, 'M3 -22L7 -19L2 -15L-3 -20Z', '#adcad5', ink, 0.75);
    path(c, 'M-3 -20L2 -15', null, '#fffdde', 1.1);
    star(c, -2, -20, 1.7 + Math.sin(t * 4), '#fff9bb');
  } else {
    oval(c, -2, -15, 3, 1.6, '#65ae45', 0.6);
    oval(c, 2, -16, 3, 1.7, '#97d142', -0.7);
  }
  c.restore();
}
export function treasure(c: Ctx, p: RuntimePickup, t: number) {
  c.save();
  c.translate(p.x, p.y);
  const crystal = p.type === 'crystal',
    rare = p.type === 'ringLog' || p.type === 'eggLog';
  light(c, 0, 0, rare ? 15 : 10, crystal ? '#a2fffffa' : rare ? '#fff151eb' : '#ffda7769');
  if (crystal) {
    path(c, 'M0 -7L4 -2L3 3L0 7L-4 1L-3 -4Z', '#20b8da', '#174568', 0.8);
    path(c, 'M0 -7L1 0L0 6L-3 -3Z', '#eaffff');
    path(c, 'M0 -7L4 -2L1 0Z', '#7affff');
  } else if (p.type === 'heart') path(c, 'M0 5C-14 -4 -3 -9 0 -4C4 -10 13 -4 0 5', '#fa5354', ink, 0.74);
  else {
    c.rotate(-0.28);
    if (rare) c.scale(1.19, 1.19);
    path(c, 'M-4 -3H4V3H-4Q-7 0 -4 -3', rare ? '#ffba38' : '#af522a', ink, 0.87);
    path(c, 'M-4 -1.5H3M-4 1H2', null, '#ffd379', 0.76);
    for (let i = 0; i < 4; i++)
      oval(c, 3, 0, 3 - i * 0.72, 3.7 - i * 0.88, i % 2 ? '#ffe396' : i === 0 ? ink : '#a85023');
    if (rare) {
      oval(c, -2, -4, 2.8, 1.2, p.type === 'eggLog' ? '#ff84a8' : '#82d040', 0.45);
      oval(c, 1, -5, 2.7, 1.1, '#bdea54', -0.64);
    }
  }
  if (rare || crystal) star(c, 3, -5, 1.8 + Math.cos(t * 5 + p.id), '#ffffe0');
  c.restore();
}
