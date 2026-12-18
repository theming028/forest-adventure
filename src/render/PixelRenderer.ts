import { Trail, ledge, stump, bellflower, treasure } from './Trail';
import { light, oval, path, star, wash } from './Illustration';
import { Woodland } from './Woodland';
import { drawHero, creature } from './Storybook';
import { DETAIL_SCALE, VIEW_H, VIEW_W, WEATHER_EFFECTS, WEATHER_INFO } from '../data/content';
import type { SaveData } from '../core/types';
import type { GameSimulation, SkillFx } from '../sim/GameSimulation';

export interface RenderOptions {
  reducedMotion: boolean;
  screenShake: boolean;
  touch: boolean;
}

const ravines = ['#123b34', '#284f5d', '#352c34', '#1d2034', '#36566b'];

function fract(n: number): number {
  return n - Math.floor(n);
}

function hash(n: number): number {
  return fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function snap(v: number): number {
  return Math.round(v * DETAIL_SCALE) / DETAIL_SCALE;
}

function fillRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  const x1 = Math.round(x * DETAIL_SCALE) / DETAIL_SCALE;
  const y1 = Math.round(y * DETAIL_SCALE) / DETAIL_SCALE;
  let x2 = Math.round((x + w) * DETAIL_SCALE) / DETAIL_SCALE;
  let y2 = Math.round((y + h) * DETAIL_SCALE) / DETAIL_SCALE;
  if (x2 <= x1) x2 = x1 + 1 / DETAIL_SCALE;
  if (y2 <= y1) y2 = y1 + 1 / DETAIL_SCALE;
  ctx.fillStyle = color;
  ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
}

function alphaRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  fillRect(ctx, x, y, w, h, color);
  ctx.restore();
}

export class PixelRenderer {
  private readonly trail = new Trail();
  private readonly woodland = new Woodland();
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    canvas.width = VIEW_W * DETAIL_SCALE;
    canvas.height = VIEW_H * DETAIL_SCALE;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = true;
  }

  private setSurface(width: number, height: number) {
    // The simulation always uses the same units. Match the visible canvas to the
    // viewport while bounding allocation on tall phones and ultra-wide panels.
    const density = Math.min(
      Math.max(DETAIL_SCALE, innerWidth / width),
      Math.sqrt(3800000 / (width * height)),
    );
    const w = Math.round(width * density),
      h = Math.round(height * density);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
    this.ctx.globalAlpha = 1;
    this.ctx.imageSmoothingEnabled = true;
  }

  private viewport(sim: GameSimulation, options: Pick<RenderOptions, 'touch'>) {
    const ratio = Math.max(1, innerWidth) / Math.max(1, innerHeight);
    const width = Math.max(156 * ratio, sim.level.isBoss ? VIEW_W : clamp(ratio * 262, 192, VIEW_W));
    const height = width / ratio;
    const inset = Math.max(0, (width - VIEW_W) * 0.5);
    const crop =
      width < VIEW_W
        ? clamp(sim.player.x + sim.player.w / 2 - sim.cameraX - width * 0.38, 0, VIEW_W - width)
        : 0;
    const floor = height * (options.touch ? (ratio < 1 ? 0.64 : 0.755) : ratio < 1 ? 0.7 : 0.845);
    // In short landscape windows lift the camera only when the head would
    // otherwise hit the upper edge on a wind-assisted jump.
    const top = Math.max(floor - 184, Math.min(0, 22 - sim.player.y));
    return { width, height, inset, crop, top };
  }

  projectHint(sim: GameSimulation, touch: boolean) {
    const hint = sim.nodeHint();
    if (!hint) return null;
    const { width, height, inset, crop, top } = this.viewport(sim, { touch });
    const x = (hint.x + inset - snap(crop) - snap(sim.cameraX)) / width;
    const y = (hint.y + top) / height;
    if (x < 0 || x > 1 || y > 1) return null;
    const key = touch && hint.key === '空格' ? '▲' : touch && hint.key === '→' ? '▶' : hint.key;
    return { x: x * 100, y: y * 100, key, text: hint.text };
  }

  render(sim: GameSimulation, options: RenderOptions): void {
    const { ctx } = this;
    const { width, height, inset, crop, top } = this.viewport(sim, options);
    this.setSurface(width, height);
    ctx.translate(inset - snap(crop), top);
    const time = sim.time;
    const reduced = options.reducedMotion;
    const shake = options.screenShake && !reduced ? sim.shake : 0;
    const shakeX = shake > 0.01 ? snap(Math.sin(time * 91) * shake * 3.2) : 0;
    const shakeY = shake > 0.01 ? snap(Math.cos(time * 73) * shake * 2.1) : 0;

    ctx.save();
    // Fill extra sky and roots independently of character and platform scale.
    ctx.save();
    if (inset) {
      ctx.translate(-inset, 0);
      ctx.scale(width / VIEW_W, 1);
    }
    this.woodland.draw(
      ctx,
      reduced ? 0 : time,
      sim.level.chapter,
      sim.level.width,
      sim.cameraX,
      sim.weather.current,
      undefined,
      false,
      top,
    );
    ctx.restore();
    ctx.translate(shakeX, shakeY);
    this.drawWeatherBack(sim, time, reduced);

    ctx.save();
    ctx.translate(-snap(sim.cameraX), 0);
    this.drawWorldFloorDepth(sim, reduced ? 0 : time);
    this.drawPlatforms(sim, time);
    this.drawWorldProps(sim, reduced ? 0 : time);
    if (sim.level.id === 'c0-s0' && !sim.level.daily) this.drawGrove(sim, reduced);
    this.drawHazards(sim, time);
    this.drawPickups(sim, options.reducedMotion);
    this.drawEnemies(sim, time);
    this.drawPlayer(sim, time);
    this.drawProjectiles(sim);
    this.drawParticles(sim);
    this.drawSkillFx(sim, reduced ? 0 : time);
    ctx.restore();

    this.woodland.drawRoots(ctx, height - top + 4, inset + 4);
    this.drawWeatherOverlay(sim, reduced ? 0 : time, reduced);
    this.drawLightFlash(sim, time, reduced);
    ctx.restore();

    ctx.save();
    ctx.translate(-inset, -top);
    ctx.scale((VIEW_W + 2 * inset) / VIEW_W, height / VIEW_H);
    this.woodland.finish(ctx);
    ctx.restore();
  }

  private drawGrove(sim: GameSimulation, reduced: boolean) {
    const c = this.ctx, g = sim.grove, p = sim.player, t = reduced ? 0 : sim.time;
    const ink = '#522b3a', age = sim.time - g.savedAt, bounce = sim.time - g.launch;
    const wet = sim.weather.current === 'rain';
    c.save();
    c.translate(g.mushroom, 130);
    c.save();
    c.scale(1, (wet ? 1.2 : 1) * (reduced ? 1 : 1 + .33*Math.sin(bounce*24)*Math.exp(-6*bounce)));
    path(c,'M-9 1Q-13 17 0 17Q13 17 9 1Z','#ffecc1',ink,1.3);
    for (const x of [-3,3]) oval(c,x,10,1,1.55,ink);
    path(c,'M-1 12Q0 14 1 12',null,ink,.7);
    path(c,'M-24 4Q-23 -4 0 -3Q23 -4 24 4C24 11 -24 11 -24 4Z',wet?'#45cfe2':'#ff655c',ink,1.4);
    for (const x of [-16,-6,5,15]) oval(c,x,1.4,2.7,1.9,'#fff7de');
    c.restore();
    if (!g.chest || bounce < 1.6) {
      c.translate(0,-66 + Math.sin(t*3)*1.5);
      if (bounce < 1.6) {
        light(c,0,0,24,'#ffdb6688');
        path(c,'M-10 -3H10V6Q10 9 7 9H-7Q-10 9 -10 6Z','#e77938',ink,1.3);
        c.save(); c.translate(0,g.chest?-6:0);
        path(c,'M-11 -2Q-11 -10 -5 -10H5Q11 -10 11 -2V0H-11Z','#ffbe40',ink,1.3);
        c.restore();
        oval(c,0,1,3,3,'#fff08c');
      } else {
        for (const x of [-8,0,8]) oval(c,x,0,x?6:9,x?5:8,'#fff9ee');
        star(c,0,0,4,'#ffb321');
      }
    }
    c.restore();
    c.save();
    c.translate(g.tree,184);
    if (!reduced && age<.6) c.rotate(.09*Math.sin(age*36)*(1-age/.6));
    path(c,'M-12 0Q-4 -9 -8 -48H7Q5 -9 13 0Z','#b66a49',ink,1.6);
    path(c,'M-7 -8Q-2 -19 -4 -33',null,'#f9ac62',2);
    for (const x of [-18,18,0]) {
      const y=x?-39:-53;
      oval(c,x,y,19,17,'#224e44'); oval(c,x,y-1,17.5,15,'#53bb62');
      oval(c,x-2,y-6,14,9,'#a4e359'); oval(c,x-8,y-9,4,1.8,'#e5f984',-.4);
      if (g.savedAt<0) { oval(c,x+6,y+2,4.4,4.6,ink); oval(c,x+6,y+1.5,3.8,4,'#ff6261'); oval(c,x+5,y,1,1,'#fff'); }
    }
    c.restore();
    const k = g.savedAt < 0 ? 0 : reduced ? 1 : Math.min(1,age*1.7);
    const x = (g.tree-16)*(1-k)+(p.x+p.w/2-p.facing*21)*k;
    const y = 151*(1-k)+(p.y+p.h-2)*k-22*Math.sin(k*Math.PI)-Math.abs(Math.sin(t*6))*2;
    c.save(); c.translate(x,y); c.scale(k?p.facing:1,1);
    path(c,'M-2 -1C-18 1 -19 -19 -10 -17C-4 -16 -7 -10 -11 -11Q-10 -6 -2 -7Z','#f58a3d',ink,1);
    oval(c,0,-5,5.5,5.5,ink); oval(c,0,-5,4.5,4.5,'#ffbc67');
    for (const s of [-1,1]) oval(c,s*4,-15,2.8,3.5,ink);
    oval(c,0,-11,7.5,6.6,ink); oval(c,0,-11,6.6,5.7,'#fa9544'); oval(c,1,-9,5,3,'#fff0bb');
    for (const s of [-1,1]) { oval(c,1+s*3,-11,1.2,1.7,ink); oval(c,.7+s*3,-11.6,.45,.5,'white'); }
    oval(c,1,-9,.8,.6,ink);
    if (!k) { oval(c,0,-25,5,5,'#fff5dc'); path(c,'M0 -28V-25M0 -24V-23',null,ink,1.3); }
    c.restore();
  }

  renderHub(save: SaveData, time: number, reducedMotion = false): void {
    const { ctx } = this;
    this.setSurface(VIEW_W, VIEW_H);
    ctx.save();
    if (reducedMotion) time = 0;
    const side = innerWidth > innerHeight && innerWidth >= 620;
    this.woodland.draw(ctx, time, 0, 0, 0, 'sunny', save, side);
    if (side) ctx.translate(-77, -12);
    this.drawGarden(save.upgrades, time, side);
    ctx.restore();
  }

  renderTitle(time: number, reducedMotion = false): void {
    this.setSurface(VIEW_W, VIEW_H);
    this.woodland.draw(this.ctx, reducedMotion ? 0 : time, 5, 0, 0, 'sunny');
  }

  private drawWorldFloorDepth(sim: GameSimulation, time: number): void {
    const { ctx } = this;
    const left = sim.cameraX - 8;
    const shade = ravines[sim.level.chapter];
    ctx.fillStyle = wash(ctx, 185, 216, '#39778b', shade, '#10192e');
    ctx.fillRect(left, 185, VIEW_W + 16, 31);
    for (let i = 0; i < 85; i++) {
      const x = left + ((i * 57 + Math.sin(time + i) * 4) % 418);
      oval(ctx, x, 187 + hash(i) * 27, 1 + hash(i + 2) * 6, 0.24, '#a2fff955');
    }
  }

  private drawPlatforms(sim: GameSimulation, time: number): void {
    const { ctx } = this;
    for (const p of sim.platforms) {
      if (p.x + p.w < sim.cameraX - 4 || p.x > sim.cameraX + VIEW_W + 4) continue;
      if (p.kind === 'ground') this.trail.ground(ctx, p, sim);
      else ledge(ctx, p, time);
    }

    for (const p of sim.tempPlatforms) {
      const a = clamp(p.timer / 0.5, 0.25, 1);
      ctx.save();
      ctx.globalAlpha = a;
      fillRect(ctx, p.x, p.y, p.w, p.h, p.kind === 'sun' ? '#ffd86e' : '#dff5f2');
      fillRect(ctx, p.x + 2, p.y + 1, p.w - 4, 2, p.kind === 'sun' ? '#fff1b0' : '#ffffff');
      fillRect(ctx, p.x + 6, p.y - 2, p.w - 18, 2, p.kind === 'sun' ? '#f3b955' : '#b6dce2');
      ctx.restore();
    }
  }

  private drawWorldProps(sim: GameSimulation, time: number): void {
    const { ctx } = this;
    const left = sim.cameraX - 40;
    const right = sim.cameraX + VIEW_W + 40;

    // Signs with tiny graphic symbols instead of tiny unreadable canvas text.
    for (const s of sim.level.signs) {
      if (s.x < left || s.x > right) continue;
      ctx.save();
      ctx.translate(s.x, s.groundY);
      path(ctx, 'M-1 0L0 -25', null, '#582d26', 3);
      path(ctx, 'M-11 -27L6 -26L12 -21L7 -15L-11 -16Z', '#dd9a4d', '#492631', 1);
      path(ctx, 'M-7 -21H6M2 -24L6 -21L2 -18', null, '#5f3328', 1.5);
      ctx.restore();
    }

    // Stumps: solid silhouette, cut rings and axe mark. Used stumps sprout new growth.
    for (const st of sim.stumps) {
      if (st.x < left || st.x > right) continue;
      const sx = st.x + (st.shake > 0 ? Math.sin(time * 70) * 1.4 : 0);
      const y = st.groundY;
      stump(ctx, sx, y, st.used, time);
    }

    // Checkpoint lanterns.
    for (const cp of sim.checkpoints) {
      if (cp.x < left || cp.x > right) continue;
      const y = cp.groundY;
      ctx.save();
      ctx.translate(cp.x, y);
      path(ctx, 'M0 0V-32 M-3 -28H11', null, '#492833', 2.3);
      path(ctx, 'M1 -22L6 -28L11 -22Z', '#b74c32', '#352039');
      path(ctx, 'M2 -22H10L9 -14H3Z', cp.activated ? '#ffdf65' : '#668789', '#402538', 0.92);
      if (cp.activated) {
        light(ctx, 6, -18, 14, '#ffcb42bf');
        star(ctx, 6, -18, 3, '#ffffdf');
      }
      ctx.restore();
    }

    if (!sim.level.isBoss) {
      const g = sim.level.goal;
      ctx.save();
      ctx.translate(g.x, g.groundY);
      path(ctx, 'M-11 0L-6 -36H6L11 0Z', '#845136', '#382037', 1.4);
      path(ctx, 'M-6 -1L-4 -32H4L6 -1Z', '#259281', '#ffcf7c', 1);
      for (let j = 0; j < 3; j++) path(ctx, `M-5 ${-8 - j * 6}l5 3 5 -3`, null, '#ffde7a', 1.2);
      oval(ctx, 0, -37, 13, 13, '#6b3337');
      oval(ctx, 0, -37, 11, 11, '#ffb335');
      oval(ctx, 0, -37, 9, 9, '#195259');
      star(ctx, 0, -37, 7, '#fff7ab');
      light(ctx, 0, -37, 25, '#ffcb4256');
      for (let i = 0; i < 5; i++) {
        const a = time * 1.25 + i * 1.257;
        star(ctx, Math.cos(a) * 17, -37 + Math.sin(a) * 17, 2, '#fff69c');
      }
      ctx.restore();
    }

    for (const obj of sim.weatherObjects) {
      if (obj.x + obj.w < left || obj.x > right) continue;
      this.drawWeatherObject(sim, obj, time);
    }
  }

  private drawWeatherObject(
    sim: GameSimulation,
    obj: GameSimulation['weatherObjects'][number],
    time: number,
  ): void {
    const { ctx } = this;
    const cx = obj.x + obj.w / 2;
    const gy = obj.groundY;
    const active = obj.active;
    const progress = clamp(obj.progress, 0, 1);

    if (obj.kind === 'bellflower')
      return bellflower(ctx, obj, time, WEATHER_EFFECTS[sim.weather.current].wet);
    ctx.save();
    ctx.translate(cx, gy);
    if (obj.kind === 'sunbloom') {
      path(ctx, 'M0 0Q-3 -9 0 -23', null, '#306640', 2.6);
      for (const d of [-1, 1]) oval(ctx, d * 5, -11, 6, 2.4, '#68ae44', -d * 0.54);
      ctx.translate(0, -20);
      ctx.rotate(time * 0.09);
      for (let i = 0; i < 11; i++) {
        ctx.rotate((Math.PI * 2) / 11);
        oval(ctx, 0, 6 + progress * 2, 2.5, 4, active ? '#ffcb38' : '#a0806d');
      }
      oval(ctx, 0, 0, 6, 6, '#9e542c');
      oval(ctx, 0, 0, 4.6, 4.6, active ? '#ffed80' : '#715043');
      if (active) light(ctx, 0, 0, 18, '#ffd04c89');
    } else if (obj.kind === 'puddle' || obj.kind === 'lily') {
      oval(ctx, 0, -2, 13 + progress * 9, 3, '#245563');
      oval(ctx, 0, -2.5, 12 + progress * 9, 2, '#8cdfda');
      if (active) {
        oval(ctx, 6, -4, 9, 1.8, '#497c42');
        for (let i = -2; i <= 2; i++)
          oval(ctx, 6 + i * 1.4, -6, 1.3, 3, i % 2 ? '#f07796' : '#ffdee0', i * 0.5);
      }
    } else if (obj.kind === 'windVent') {
      for (let i = -3; i <= 3; i++) oval(ctx, i * 4, -2, 4.2, 5 - Math.abs(i), '#504257');
      oval(ctx, 0, -5, 11, 2, '#ffcf86');
      oval(ctx, 0, -5, 9, 1.6, '#175551');
      if (active)
        for (let i = 0; i < 6; i++) {
          const f = (time * 1.28 + i / 6) % 1;
          ctx.globalAlpha = 1 - f;
          ctx.save();
          ctx.translate(Math.sin(i + f * 3) * 9, -6 - f * 60);
          path(ctx, 'M0 0 q6 -6 0 -14 q-4 -5 -5 0 q0 3 2 2', null, '#ecffff', 0.8);
          ctx.restore();
        }
    } else if (obj.kind === 'thunderRod') {
      path(ctx, 'M-7 0L-3 -6L-1 -34H1L3 -6L7 0Z', '#6975ab', '#222440', 1);
      for (let i = 0; i < 4; i++) oval(ctx, 0, -9 - i * 6, 6 - i * 0.5, 1.3, active ? '#ffe59e' : '#c6c9e9');
      path(ctx, 'M0 -49 L6 -40 L0 -31L-6 -40Z', active ? '#fff3ab' : '#bdb1ec', '#41305e', 1.3);
      if (active) light(ctx, 0, -40, 18, '#cebbffcd');
    } else {
      const height = 5 + progress * 18;
      oval(ctx, 0, 0, 18, height, wash(ctx, -height, 0, '#ffffff', '#b6def4'));
      oval(ctx, -12, -2, 9, height * 0.54, '#e3f6ff');
      oval(ctx, 12, -1, 9, height * 0.7, '#d4f1ff');
      star(ctx, 3, -height, 2, '#fff');
    }
    ctx.restore();

    // Compact progress readout above important weather props.
    if (progress > 0.03 && progress < 0.99) {
      alphaRect(ctx, cx - 12, gy - 54, 24, 3, '#182d35', 0.62);
      fillRect(
        ctx,
        cx - 11,
        gy - 53,
        Math.max(1, Math.round(22 * progress)),
        1,
        active ? '#ffe08a' : '#bde6df',
      );
    }
  }

  private drawHazards(sim: GameSimulation, time: number): void {
    const { ctx } = this;
    for (const h of sim.hazards) {
      if (!h.struck) {
        const remain = clamp(h.timer / h.total, 0, 1);
        const pulse = 0.5 + Math.sin(time * 22 + h.id) * 0.16;
        // Clear ground warning circle: outer ring + contracting ring + icon.
        ctx.save();
        ctx.globalAlpha = 0.22 + pulse * 0.22;
        ctx.fillStyle = '#a99bff';
        ctx.beginPath();
        ctx.ellipse(h.x, 184, h.radius + 5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#f0e8ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(h.x, 184, h.radius, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#a99bff';
        ctx.lineWidth = 1;
        const r = h.radius * remain;
        ctx.beginPath();
        ctx.ellipse(h.x, 184, Math.max(3, r), Math.max(1.5, r * 0.27), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(h.x, 165 + Math.sin(time * 10) * 1.6);
        path(ctx, 'M3 -8L-6 1H-1L-3 8L6 -2H1Z', '#fff6a2', '#702951', 1);
        ctx.restore();
      } else {
        const a = clamp(h.flash / 0.34, 0, 1);
        this.drawBolt(ctx, h.x, 0, h.x, 184, a, h.id, sim.time);
        ctx.save();
        ctx.globalAlpha = a * 0.55;
        ctx.fillStyle = '#e7e0ff';
        ctx.beginPath();
        ctx.ellipse(h.x, 184, h.radius + 9, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawBolt(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    alpha: number,
    seed: number,
    time: number,
  ): void {
    const segments = 9;
    const points: [number, number][] = [[x1, y1]];
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitter = (hash(i * 13 + seed + Math.floor(time * 28)) - 0.5) * 17;
      const horizontal = Math.abs(x2 - x1) > Math.abs(y2 - y1);
      points.push([
        x1 + (x2 - x1) * t + (horizontal ? 0 : jitter),
        y1 + (y2 - y1) * t + (horizontal ? jitter : 0),
      ]);
    }
    points.push([x2, y2]);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = '#9d8cf2';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = '#fff6dc';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  private drawPickups(sim: GameSimulation, reduced: boolean): void {
    const { ctx } = this;
    for (const p of sim.pickups) {
      if (p.collected) continue;
      if (p.x < sim.cameraX - 14 || p.x > sim.cameraX + VIEW_W + 14 || (p.hidden && !p.revealed)) continue;
      treasure(ctx, reduced ? { ...p, y: p.baseY } : p, reduced ? 0 : sim.time);
    }
  }

  private drawEnemies(sim: GameSimulation, time: number): void {
    for (const e of sim.enemies) {
      if (e.dead) continue;
      if (e.x < sim.cameraX - 42 || e.x > sim.cameraX + VIEW_W + 42) continue;
      if (e.isBoss && e.state === 'windup' && e.attackKind === 'charge') {
        const c = this.ctx;
        c.save();
        c.translate(e.x, e.groundY - 3);
        const distance = sim.chargeReach(e);
        c.scale(e.facing, 1);
        const direction = c.createLinearGradient(0, 0, Math.max(1, distance), 0);
        direction.addColorStop(0, '#f24c2caa');
        direction.addColorStop(1, '#ff782868');
        c.fillStyle = direction;
        c.fillRect(0, -5, distance, 6);
        path(c, `M${distance} 1v-8l-3 2.5`, null, '#9d3525', 1.8);
        path(c, `M${distance} 1v-8l-3 2.5`, null, '#ffed9e', 0.87);
        for (let i = 18; i < distance - 4; i += 15) path(c, `M${i} -5l3 3 -3 3`, null, '#fff0a2', 1);
        c.restore();
      }
      creature(this.ctx, e, time);
      if (!e.isBoss && e.hp < e.maxHp) {
        const w = 20;
        const x = Math.round(e.x - w / 2);
        const y = Math.round(e.y - e.h - (e.type === 'raven' ? 10 : 7));
        fillRect(this.ctx, x - 1, y - 1, w + 2, 4, '#193033');
        fillRect(this.ctx, x, y, w, 2, '#563f42');
        fillRect(this.ctx, x, y, Math.max(1, Math.round((w * e.hp) / e.maxHp)), 2, '#e97859');
      }
    }
  }

  private drawPlayer(sim: GameSimulation, time: number): void {
    const { ctx } = this;
    const p = sim.player;
    const duration = p.state === 'harvest' ? 0.28 : 0.25;
    ctx.save();
    if (p.invuln > 0 && p.state !== 'dodge') ctx.globalAlpha = 0.7 + 0.25 * Math.cos(time * 31);
    drawHero(ctx, p.x + p.w / 2, p.y + p.h, 1, p.facing, p.state, time, Math.min(1, p.stateTime / duration));
    ctx.restore();
  }

  private drawProjectiles(sim: GameSimulation): void {
    const { ctx } = this;
    for (const pr of sim.projectiles) {
      if (pr.dead) continue;
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      light(ctx, 0, 0, 10, '#fa90ff84');
      if (pr.kind === 'thorn') path(ctx, 'M-7 -3L-1 -4L6 0L-1 4L-7 3L-4 0Z', '#ca4c75', '#49213e', 0.88);
      else {
        oval(ctx, 0, 0, pr.radius, pr.radius, '#492457');
        oval(ctx, 0, 0, pr.radius - 0.8, pr.radius - 0.8, pr.kind === 'snowball' ? '#deffff' : '#b580eb');
      }
      star(ctx, -1, -1, 2.6, '#fff');
      ctx.restore();
    }
  }

  private drawParticles(sim: GameSimulation): void {
    const { ctx } = this;
    for (const p of sim.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.4);
      if (p.kind === 'spark' || p.kind === 'magic' || p.kind === 'heal')
        star(ctx, p.x, p.y, p.size * (0.5 + a), p.color);
      else oval(ctx, p.x, p.y, p.size * 0.78, p.size * 0.4, p.color, p.life * 3);
      ctx.restore();
    }
  }

  private drawSkillFx(sim: GameSimulation, time: number): void {
    const { ctx } = this;
    for (const fx of sim.skillFx) this.drawSkillEffect(ctx, fx, time);
  }

  private drawSkillEffect(ctx: CanvasRenderingContext2D, fx: SkillFx, time: number): void {
    const progress = 1 - fx.timer / fx.total;
    const alpha = clamp(Math.sin(progress * Math.PI), 0, 1);
    const r = fx.radius * (1 - (1 - progress) ** 2);
    const tint = WEATHER_INFO[fx.kind].tint;
    const wind = fx.kind === 'wind' || fx.kind === 'blizzard';
    const frost = fx.kind === 'snow' || fx.kind === 'blizzard';
    if (fx.arc && progress < 0.68) {
      for (let i = 1; i < fx.arc.length; i++) {
        const a = fx.arc[i - 1],
          b = fx.arc[i];
        this.drawBolt(ctx, a.x, a.y, b.x, b.y, alpha * 0.88, i, time);
      }
    }
    ctx.save();
    ctx.translate(fx.x, fx.y);
    ctx.globalAlpha = alpha;
    light(ctx, 0, 0, 26, tint + 'a0');
    for (let i = 0; i < (wind ? 5 : 2); i++) {
      const size = Math.max(1, r * (wind ? 0.28 + i * 0.055 : 1 - i * 0.14));
      const y = wind ? -i * 8 - progress * 18 : 0;
      const angle = time * 7 + i * 2;
      ctx.beginPath();
      ctx.ellipse(0, y, size, size * (wind ? 0.25 : 0.39), 0, angle, angle + (wind ? 4.6 : Math.PI * 2));
      ctx.lineWidth = 1.7 - progress;
      ctx.strokeStyle = i % 2 ? tint : WEATHER_INFO[fx.kind].color;
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7 + time * (wind ? 5 : 1.5);
      const x = Math.cos(a) * r * (wind ? 0.44 : 0.86);
      const y = Math.sin(a) * r * 0.32 - (wind ? i * 2.6 : 0);
      if (frost) {
        for (let j = 0; j < 3; j++) {
          const dx = 2.7 * Math.cos((j * Math.PI) / 3),
            dy = 2.7 * Math.sin((j * Math.PI) / 3);
          path(ctx, `M${x - dx} ${y - dy}l${2 * dx} ${2 * dy}`, null, '#faffff', 0.63);
        }
      } else if (fx.kind === 'rain') oval(ctx, x, y, 1, 2.1, '#bcffff', a);
      else star(ctx, x, y, 2.8, tint);
    }
    ctx.restore();
  }

  // Weather layers

  private drawWeatherBack(sim: GameSimulation, time: number, reduced: boolean): void {
    if (reduced) return;
    const { ctx } = this;
    const w = sim.weather.current;
    const fx = WEATHER_EFFECTS[w];
    if (fx.wet) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = '#c5e1e4';
      ctx.lineWidth = 0.47;
      for (let i = 0; i < 42; i++) {
        const x =
          ((hash(i * 4.3) * (VIEW_W + 80) -
            ((time * (100 + (i % 5) * 16) + i * 19) % (VIEW_W + 80)) +
            VIEW_W +
            80) %
            (VIEW_W + 80)) -
          40;
        const y = (hash(i + 17) * 180 + time * (155 + (i % 4) * 20)) % 176;
        ctx.beginPath();
        ctx.moveTo(Math.round(x), Math.round(y));
        ctx.lineTo(Math.round(x - 4), Math.round(y + 12));
        ctx.stroke();
      }
      ctx.restore();
    }
    if (fx.windy) {
      const speed = w === 'blizzard' ? 90 : 55;
      for (let i = 0; i < 13; i++) {
        const y = 46 + hash(i * 3.7) * 130;
        const x = ((time * speed * (0.6 + hash(i) * 0.7) + i * 63) % (VIEW_W + 80)) - 40;
        const len = 12 + Math.floor(hash(i + 8) * 18);
        oval(ctx, x, y, len * 0.5, 0.27, '#fff7cd56');
        if (i % 3 === 0) oval(ctx, x - 3, y - 2, 2.1, 1, '#9fbc72', time + i);
      }
    }
  }

  private drawWeatherOverlay(sim: GameSimulation, time: number, reduced: boolean): void {
    const { ctx } = this;
    const w = sim.weather.current;
    const fx = WEATHER_EFFECTS[w];
    const p = sim.player;
    const psx = p.x + p.w / 2 - sim.cameraX;
    const psy = p.y + p.h / 2;

    // Keep the character and telegraph zone clear even in the foreground particle pass.
    const blocked = (x: number, y: number, pad = 0): boolean => {
      if (Math.abs(x - psx) < 26 + pad && Math.abs(y - psy) < 30 + pad) return true;
      for (const h of sim.hazards) {
        if (Math.abs(x - (h.x - sim.cameraX)) < h.radius + 8 && y > 145) return true;
      }
      return false;
    };

    if (fx.wet) {
      const count = reduced ? 18 : w === 'thunderstorm' ? 72 : 52;
      ctx.save();
      ctx.strokeStyle = w === 'thunderstorm' ? '#bdc8f6' : '#c6e5e6';
      ctx.globalAlpha = w === 'thunderstorm' ? 0.3 : 0.26;
      ctx.lineWidth = 0.47;
      for (let i = 0; i < count; i++) {
        const speed = 180 + (i % 5) * 22;
        const x =
          ((hash(i * 6.1) * (VIEW_W + 80) - ((time * speed * 0.22 + i * 13) % (VIEW_W + 80)) + VIEW_W + 80) %
            (VIEW_W + 80)) -
          40;
        const y = ((hash(i + 27) * 230 + time * speed) % 220) - 4;
        if (blocked(x, y, 3)) continue;
        ctx.beginPath();
        ctx.moveTo(Math.round(x), Math.round(y));
        ctx.lineTo(Math.round(x - 2), Math.round(y + 7));
        ctx.stroke();
      }
      ctx.restore();
    }

    if (fx.windy) {
      const count = reduced ? 5 : w === 'blizzard' ? 16 : 11;
      for (let i = 0; i < count; i++) {
        const speed = (w === 'blizzard' ? 120 : 64) * (0.65 + hash(i + 40) * 0.7);
        const x = ((time * speed + i * 71) % (VIEW_W + 40)) - 20;
        const y = 28 + hash(i * 9.3) * 158 + Math.sin(time * 2 + i) * 8;
        if (blocked(x, y, 5)) continue;
        oval(ctx, x, y, 6, 0.25, '#fff6ce5c');
        if (i % 3 === 0) oval(ctx, x + 4, y, 2.5, 0.98, '#ec9532', time * 4 + i);
      }
      // Wind currents curl around the screen edges in a calm, orderly way.
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = '#f5e6be';
      ctx.lineWidth = 0.47;
      for (let i = 0; i < 3; i++) {
        const x = ((time * 34 + i * 121) % (VIEW_W + 100)) - 50;
        const y = 58 + i * 42;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 22, y - 5, x + 38, y);
        ctx.quadraticCurveTo(x + 46, y + 3, x + 41, y + 7);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (fx.snowy) {
      const count = reduced ? 16 : w === 'blizzard' ? 64 : 46;
      for (let i = 0; i < count; i++) {
        const drift = w === 'blizzard' ? 64 : 10;
        const x =
          ((time * drift * (0.5 + hash(i) * 0.5) + i * 37 + Math.sin(time * 1.6 + i) * 7) % (VIEW_W + 20)) -
          10;
        const y = ((time * (17 + (i % 5) * 5) + hash(i * 5.7) * 240) % 220) - 3;
        if (blocked(x, y, 2)) continue;
        const size = i % 11 === 0 ? 2 : 1;
        oval(ctx, x, y, size * 0.52, size * 0.52, '#f7fff8ce');
        if (i % 9 === 0) star(ctx, x, y, 1.8, '#faffff');
      }
    }

    if (w === 'sunny' && !reduced) {
      // Warm dust motes, kept tiny and below the character's contrast threshold.
      for (let i = 0; i < 14; i++) {
        const x = (hash(i * 8.3) * VIEW_W + Math.sin(time * 0.7 + i) * 9 + time * 5) % VIEW_W;
        const y = 34 + hash(i + 7) * 132 + Math.cos(time * 0.9 + i) * 5;
        if (blocked(x, y, 5)) continue;
        star(ctx, x, y, 1.2, '#fff1b191');
      }
    }
  }

  private drawLightFlash(sim: GameSimulation, time: number, reduced: boolean): void {
    if (reduced) return;
    const { ctx } = this;
    let flash = 0;
    for (const h of sim.hazards) if (h.struck) flash = Math.max(flash, h.flash / 0.34);
    if (flash <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.25, flash * 0.24);
    fillRect(ctx, 0, 0, VIEW_W, VIEW_H, '#d9d1ff');
    ctx.restore();
  }

  private drawGarden(u: SaveData['upgrades'], t: number, side: boolean) {
    const c = this.ctx;
    c.save();
    c.translate(side ? 100 : 64, 181);
    path(c, 'M-11 0L-6 -8L-4 -41H4L6 -8L11 0Z', '#955130', '#392638', 1.1);
    for (let j = 0; j < 3; j++)
      path(c, `M-7 ${-10 - j * 7}l7 3 7 -3`, null, j < u.totem ? '#ffe679' : '#543039', 2.7);
    oval(c, 0, -40, 11, 11, '#68352b');
    oval(c, 0, -40, 9, 9, '#eaa14b');
    oval(c, 0, -40, 7, 7, '#21444c');
    star(c, 0, -40, 6, u.totem ? '#ffef89' : '#95b6a6');
    if (u.totem) light(c, 0, -40, 19 + 3 * u.totem + Math.sin(t * 3) * 3, '#ffe47d99');
    c.restore();
    // The fish from the opening story lives in the pail by the front step.
    c.save();
    c.translate(224, 186);
    oval(c, 0, 0, 11, 2, '#30212b6a');
    path(c, 'M-8 -10L-6 0Q0 2 6 0L8 -10Z', '#ad6941', '#4b2c28', 0.85);
    path(c, 'M-6 -3Q0 -1.3 6 -3M-7 -7Q0 -5 7 -7', null, '#613e34', 1.3);
    oval(c, 0, -10, 8.1, 2.8, '#46252c');
    oval(c, 0, -10, 7, 2, '#7acdd1');
    const bob = Math.sin(t * 2.3) * 0.68;
    c.translate(Math.cos(t * 2.3) * 1.5, -11 + bob);
    path(c, 'M-2 -1l-3 -2v4l3 -1Z', '#ee6633', '#89412a', 0.46);
    oval(c, 0.4, -0.5, 3.3, 1.9, '#ff932c');
    oval(c, 2, -1, 0.54, 0.54, '#351c24');
    path(c, 'M-6 1Q0 2.2 5 1', null, '#daffff', 0.48);
    c.restore();
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(303 + (i % 3) * 11 + (i > 2 ? 5 : 0), 175 - Math.floor(i / 3) * 9);
      c.rotate(-0.22);
      path(c, 'M0 -5H18V5H0Z', '#855133', '#46242c', 1);
      oval(c, 0, 0, 5, 5, '#4b2729');
      oval(c, 0, 0, 4, 4, '#f4c27a');
      oval(c, 0, 0, 2, 2, '#ba6c36');
      c.restore();
    }
    if (u.workbench) {
      c.save();
      c.translate(282, 178);
      path(c, 'M-14 0L-12 -21 M14 0L12 -21', null, '#482832', 5);
      path(c, 'M-20 -22H20L18 -16H-18Z', '#c37f3d', '#5e3327', 1.3);
      path(c, 'M-12 -22L-6 -33M-11 -35L-2 -30', null, '#4a343a', 3.6);
      if (u.workbench > 1) path(c, 'M1 -22L14 -22L16 -10L3 -9Z', '#efe6af', '#966338');
      if (u.workbench > 2) star(c, 8, -26, 4 + Math.sin(t * 4), '#fff572');
      c.restore();
    }
    if (u.trap)
      for (const x of [38, 248]) {
        const span = 38 + u.trap * 15;
        path(c, `M${x} 190h${span}`, null, '#4c2925', 4);
        for (let i = 0; i <= span; i += 10)
          path(c, `M${x + i} 195l-1 -16 4 -6 4 6 -1 16Z`, '#c07c42', '#4e2b26', 1);
      }
  }
}
