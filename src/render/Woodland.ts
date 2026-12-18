import { landmark } from './Landmarks';
import {
  type Ctx,
  grass,
  layer,
  light,
  oval,
  path,
  random,
  shroom,
  star,
  tau,
  vignette,
  wash,
} from './Illustration';
import { DETAIL_SCALE } from '../data/content';
import type { WeatherType, SaveData } from '../core/types';
import { drawCottage, drawHero } from './Storybook';

// Sky, valley, distant pines, near pines, bark, shade, foliage, leaf light, backlight.
const palettes = [
  ['#368ea3', '#ffedab', '#79b7a3', '#438879', '#214e4b', '#0b4542', '#387b50', '#a7ce59', '#fff591'],
  ['#31647d', '#cee3bc', '#6babb0', '#437d80', '#243f49', '#0c393f', '#266357', '#75b778', '#ace6bf'],
  ['#816daa', '#ffdc99', '#d99880', '#9f6669', '#513748', '#673945', '#ac5151', '#f59b40', '#ffdb75'],
  ['#332c64', '#eea7b0', '#8174a2', '#554f82', '#2a244a', '#292953', '#53507a', '#9977ae', '#f7b0d0'],
  ['#37659a', '#fce7d2', '#a3c2dd', '#638faa', '#284259', '#244a62', '#518499', '#b7e0e1', '#fbffff'],
  ['#071639', '#3daab1', '#23688c', '#113e60', '#101c37', '#072035', '#104052', '#187371', '#6ad4bd'],
];
function pine(c: Ctx, x: number, y: number, h: number, color: string, rng: () => number, snow = false) {
  c.fillStyle = color;
  path(c, `M${x} ${y - h}l${h * 0.015} ${h}h${-h * 0.03}Z`, color);
  if (snow) {
    // Curved whorls, with a broken lip of snow on each bough.
    for (let j = 10; j >= 0; j--) {
      const dy = y - h + j * h * 0.074;
      for (const dir of [-1, 1]) {
        c.save();
        c.translate(x, dy);
        c.scale(dir, 1);
        const w = h * (0.026 + j * 0.016) * (0.72 + rng() * 0.42),
          drop = h * (0.092 + rng() * 0.045);
        c.scale(w, drop);
        path(c, 'M-.04 -.22 Q.42 .68 1 .93Q.73 1.08 .44 .85L.56 1.03L0 .83Z', color);
        path(c, 'M0 .3Q.42 .97 1 .93Q.67 1.04 .36 .87L.44 1L0 .88Z', '#13294469');
        path(
          c,
          'M.02 -.17 Q.38 .52 .98 .92Q.89 1.02 .71 .87Q.57 .91 .5 .72Q.31 .74 .16 .43L.02 .51Z',
          dir === -1 ? '#d5efffc9' : '#9ebedda8',
        );
        for (let k = 0; k < 6; k++) {
          const u = 0.12 + k * 0.145,
            v = 0.2 + u * 0.66 + rng() * 0.08;
          path(c, `M${u} ${v}l.2 .3l-.22 -.15Z`, color);
          oval(c, u, v, 0.047 + rng() * 0.08, 0.075, '#def8ff68', 0.6);
        }
        c.restore();
      }
    }
    return;
  }
  for (let j = 0; j < 10; j++) {
    const dy = y - h + j * h * 0.074,
      w = h * (0.036 + j * 0.014) * (0.75 + rng() * 0.38);
    c.beginPath();
    c.moveTo(x, dy - 2);
    for (const dir of [-1, 1]) {
      for (let i = 1; i <= 5; i++) c.lineTo(x + (dir * w * i) / 5, dy + h * (0.027 * i + rng() * 0.04));
      for (let i = 5; i >= 0; i--) c.lineTo(x + (dir * w * i) / 5, dy + h * (0.14 + rng() * 0.05));
      c.lineTo(x, dy - 2);
    }
    c.fillStyle = color;
    c.fill();
  }
}
function valley(c: Ctx, id: number, extra: number) {
  const night = id === 5,
    p = palettes[id],
    rng = random(379 + id),
    sx = night ? 222 : 223,
    sy = night ? 45 : 57;
  c.fillStyle = wash(c, 0, 161, p[0], p[1], p[1]);
  c.fillRect(0, -extra, 384, 216 + extra);
  if (extra) {
    c.fillStyle = wash(c, -extra, 0, p[4], p[0]);
    c.fillRect(0, -extra, 384, extra);
    const motes = random(64 + id);
    for (let i = 0; i < 120; i++) oval(c, 384 * motes(), -extra * motes(), 0.46, 0.46, '#fff6c393');
  }
  if (night)
    for (let i = 0; i < 460; i++) {
      const x = rng() * 384,
        y = rng() * 100;
      if (i % 17 === 0) star(c, x, y, 1 + rng() * 1.8, '#befdff');
      else oval(c, x, y, 0.12 + rng() * 0.3, 0.28, '#befdffb8');
    }
  light(c, sx, sy, night ? 64 : 110, night ? '#8efaff98' : '#fffacae8');
  light(c, sx, sy, night ? 25 : 53, '#ffffddc5');
  oval(c, sx, sy, night ? 13 : 17, night ? 13 : 17, night ? '#e9ffef' : '#ffffe4');
  if (night)
    for (let i = 0; i < 20; i++) {
      const a = rng() * tau,
        d = rng() * 10;
      oval(c, sx + Math.sin(a) * d, sy + Math.cos(a) * d, rng() * 2, rng() * 1.5, '#89cbcd42');
    }
  for (let j = 0; j < 25; j++) {
    const x = rng() * 420,
      y = rng() * 82 + 16;
    for (let k = 0; k < 9; k++)
      oval(c, x + rng() * 43, y + rng() * 3, rng() * 23 + 2, rng() * 2, night ? '#c2fdff0d' : '#fffcde25');
  }
  for (let k = 0; k < 3; k++) {
    const color = p[k === 0 ? 2 : 3];
    for (let x = -6; x < 394; x += 2) {
      const y =
        103 +
        k * 26 +
        Math.sin(x * 0.032 + k * 5) * 12 +
        Math.cos(x * 0.057 + k) * 5 +
        Math.sin(x * 0.117) * 2;
      c.fillStyle = color;
      c.fillRect(x, Math.floor(y), 2, 220 - y);
      pine(c, x, y + 3, 5 + rng() * (k === 0 ? 6 : k === 1 ? 20 : 39), color, rng);
    }
    c.fillStyle = wash(c, 65 + k * 24, 122 + k * 25, p[1] + '00', p[1] + 'a6');
    c.fillRect(0, 65 + k * 24, 384, 153 - k * 24);
  }
  // Water and broken reflections at the foot of the valley.
  c.fillStyle = wash(c, 147, 216, p[2], p[3], p[4]);
  c.fillRect(0, 147, 384, 69);
  for (let i = 0; i < 550; i++) {
    const y = rng() * 57 + 148,
      x = rng() * 384;
    oval(c, x, y, rng() * 9, 0.12 + rng() * 0.3, Math.abs(x - sx) < rng() * 60 ? '#fffec094' : p[1] + '55');
  }
  if (id === 4 || id === 3) {
    for (let j = 0; j < 3; j++) {
      for (let x = 0; x < 384; x += 0.5) {
        const y = 42 + j * 7 + Math.sin(x * 0.025 + j * 0.44) * 17;
        const color = j === 0 ? '#70f7d6' : '#d0baff';
        const height = 21 + 9 * Math.cos(x * 0.056) + 5 * rng();
        c.fillStyle = wash(
          c,
          y - height,
          y + 4,
          color + '00',
          color + '1b',
          color + (j === 0 ? '68' : '3d'),
          color + '00',
        );
        c.fillRect(x, y - height, 0.5, height + 4);
      }
    }
  }
}
function crown(c: Ctx, x: number, y: number, r: number, p: string[], rng: () => number) {
  for (let k = 0; k < 16; k++) {
    const a = rng() * tau,
      d = rng() * r * 0.94,
      cx = x + Math.cos(a) * d,
      cy = y + Math.sin(a) * d * 0.54;
    const w = r * (0.18 + rng() * 0.28);
    oval(c, cx, cy, w * 1.14, w * .84, p[5]);
    oval(c, cx, cy - w * .14, w * 1.08, w * .76, p[6]);
    oval(c, cx - w * .14, cy - w * .41, w * .81, w * .48, p[7]);
    oval(c, cx - w * .45, cy - w * .64, w * .26, w * .1, p[8], -.32);
    for (let i = 0; i < 4; i++) {
      const t = rng() * tau,
        z = Math.sqrt(rng()),
        ox = w * Math.cos(t) * z,
        oy = w * 0.82 * Math.sin(t) * z;
      const l = 0.45 + rng() * 2.2,
        v = oy / w + rng() * 0.75;
      oval(
        c,
        cx + ox,
        cy + oy,
        l,
        l * 0.44,
        p[v < -0.49 ? 8 : v < -0.22 ? 7 : v < 0.42 ? 6 : 5],
        t * 0.55 + 0.2,
      );
    }
  }
}
function tree(c: Ctx, x: number, y: number, w: number, p: string[], rng: () => number, id: number) {
  c.save();
  c.translate(x, y);
  if (rng() < 0.5) c.scale(-1, 1);
  const lean = rng() * 36 - 18;
  const trunk = new Path2D(
    `M${-w * 1.8} 0 Q${-w * 0.4} -18 ${lean - w * 0.57} -188 L${lean + w * 0.64} -188 Q${w * 0.27} -18 ${w * 1.7} 0 Z`,
  );
  const grad = c.createLinearGradient(-w, 0, w, 0);
  grad.addColorStop(0, p[5]);
  grad.addColorStop(0.47, p[4]);
  grad.addColorStop(1, p[6]);
  c.fillStyle = grad;
  c.fill(trunk);
  c.save();
  c.clip(trunk);
  for (let i = 0; i < 95; i++) {
    const xx = (rng() - 0.5) * w * 2.3,
      yy = -rng() * 194;
    path(
      c,
      `M${xx - (lean * yy) / 188} ${yy} q${rng() * 7 - 4} 13 ${rng() * 6 - 4} ${12 + rng() * 35}`,
      null,
      i % 4 ? '#04162e34' : p[7] + '49',
      0.25 + rng() * 1.2,
    );
  }
  c.restore();
  for (let i = 0; i < 5; i++) {
    const dir = i % 2 === 0 ? -1 : 1,
      bx = lean * 0.6,
      by = -59 - i * 20 - rng() * 9,
      dx = dir * (23 + rng() * 34);
    path(c, `M${bx} ${by + 10} q5 -14 ${dx} -34 q${-dx * 0.62} 5 ${-dx} 23Z`, p[4]);
    if (id === 1 || id === 5 || i === 2)
      for (let j = 0; j < 4; j++) {
        const tx = bx + dx * (0.6 + j * 0.11),
          ty = by - 14 - j * 3,
          len = 12 + rng() * 37;
        path(c, `M${tx} ${ty} q-4 ${len * 0.5} 0 ${len}`, null, p[5], 0.55);
        for (let k = 2; k < len; k += 3.2)
          oval(c, tx - 1 + Math.sin(k) * 1.2, ty + k, 1, 2, p[6], Math.sin(k));
      }
    crown(c, bx + dx, by - 27, 16 + rng() * 17, p, rng);
  }
  // Close the trunk above the old 16:9 crop. A separate seed keeps the existing
  // lower branches, gaps and landmarks stable across aspect ratios.
  if (y < 180) {
    const leaves = random(9123 + Math.round(x));
    for (let i = -1; i <= 1; i++) crown(c, lean + i * 29, -188 + leaves() * 9, 41, p, leaves);
  }
  for (let i = 0; i < 5; i++) crown(c, lean + i * 17 - 33, -143 + rng() * 19, 28, p, rng);
  for (let j = 0; j < 9; j++) {
    const tx = (rng() - 0.5) * w * 3;
    path(c, `M${tx} 0 Q0 -5 0 -32 Q2 -8 ${tx + 7} 1`, p[j % 3 ? 4 : 5]);
  }
  c.restore();
}
function canopy(c: Ctx, id: number, width: number, home: boolean) {
  const p = palettes[id],
    rng = random(id * 648 + 705);
  for (let i = 0; i < width; i += 9 + rng() * 14) {
    const y = 162 + rng() * 15;
    pine(c, i, y, 22 + rng() * (id === 4 ? 114 : 49), p[3], rng, id === 4);
    c.globalAlpha = 1;
  }
  if (home) {
    tree(c, 22, 180, 42, p, rng, id);
    tree(c, 365, 180, 35, p, rng, id);
    if (id === 5) tree(c, 111, 176, 26, p, rng, id);
  } else
    for (let x = 32; x < width + 24; x += 132 + rng() * 100) {
      if (id === 4) {
        pine(c, x, 176, 151, p[4], rng, true);
        pine(c, x + 22, 178, 110, p[5], rng, true);
      } else tree(c, x, 174, 15 + rng() * 14, p, rng, id);
    }
  for (let i = 0; i < width; i += 14 + rng() * 21) crown(c, i, 164 + rng() * 24, 10 + rng() * 13, p, rng);
  c.fillStyle = wash(c, 74, 187, p[2] + '00', p[2] + (home ? '49' : 'b3'));
  c.fillRect(0, 74, width, 110);
  if (id === 0 || id === 2 || id === 5)
    for (let x = 44; x < width + 65; x += 127 + rng() * 55) {
      for (let i = 0; i < 6; i++) {
        const a = x + rng() * 64,
          b = 2 + rng() * 13;
        path(
          c,
          `M${a + 25} -50 l${b} 0 l-117 234 h${-b * 2.8}Z`,
          wash(c, -50, 180, '#ffffcf00', id === 5 ? '#affff51a' : '#ffffcf39', '#fcffc500'),
        );
      }
    }
}
function meadow(c: Ctx, night: boolean, side: boolean) {
  const rng = random(719),
    x0 = night ? 282 : side ? 115 : 192;
  c.fillStyle = wash(
    c,
    159,
    216,
    ...(night ? ['#237578', '#14383c', '#081831'] : ['#bcd95b', '#569049', '#12433a']),
  );
  path(c, 'M0 153 Q95 171 179 160 T384 162 V216 H0Z', c.fillStyle);
  for (let i = 0; i < 1300; i++) {
    const x = rng() * 384,
      y = 162 + rng() * 54;
    if (y > 180 && Math.abs(x - (x0 - (y - 180) * 1.35)) < 13 + (y - 180) * 0.76) continue;
    grass(
      c,
      x,
      y,
      rng() * 4 + 0.3,
      night ? (i % 2 ? '#4bb59580' : '#07343d') : i % 2 ? '#b8d95a' : '#316535',
      rng,
    );
    if (i % 13 === 0) oval(c, x, y - 3, 0.8, 0.8, i % 3 ? '#fffcc8' : '#ff9d5e');
  }
  for (let i = 0; i < 78; i++) {
    const t = rng(),
      x = x0 - t * 50 + (rng() - 0.5) * (23 + 52 * t);
    oval(c, x, 179 + 38 * t, 3 + rng() * 7, 1 + t * 1.5, night ? '#bb908054' : '#f6be8099', -0.06);
  }
  for (let i = 0; i < 39; i++) {
    const x = rng() * 384;
    if (Math.abs(x - x0) < 57) continue;
    shroom(c, x, 168 + rng() * 31, 0.34 + rng() * 0.95, i % 3 ? '#d94938' : '#e9903a');
  }
}
export class Woodland {
  private key = '';
  private sky!: HTMLCanvasElement;
  private trees!: HTMLCanvasElement;
  private edge!: HTMLCanvasElement;
  private paint(id: number, width: number, save?: SaveData, side = false) {
    const home = width === 0,
      night = id === 5,
      rng = random(790);
    const key = `${id}-${width}-${side}-${JSON.stringify(save?.upgrades)}`;
    if (key === this.key) return;
    const extra = home ? 0 : 96;
    this.sky = layer(384, 216 + extra, (c) => {
      c.translate(0, extra);
      valley(c, id, extra);
      if (!home) landmark(c, id);
    });
    const span = 384 + Math.ceil(Math.max(0, width - 384) * 0.33);
    this.trees = layer(span, 216 + extra, (c) => {
      c.translate(0, extra);
      canopy(c, id, span, home);
      if (home) {
        meadow(c, night, side);
        drawCottage(c, night ? 284 : side ? 115 : 192, side ? 169 : 181, night, save?.upgrades);
      }
    });
    this.edge = layer(384, 216, (c) => {
      for (const side of [0, 1]) {
        c.save();
        if (side) {
          c.translate(384, 0);
          c.scale(-1, 1);
        }
        for (let x = -4; x < 90; x += 6) {
          const y = 217 + rng() * 5;
          grass(c, x, y, (home ? 29 : 17) * (1 - x / 96) * (0.48 + rng() * 0.7), palettes[id][5], rng);
          if (x % 4 === 0) shroom(c, x, y, (home ? 2.3 : 1.3) * rng());
        }
        c.restore();
      }
      vignette(c);
    });
    this.key = key;
  }
  draw(
    c: Ctx,
    t: number,
    chapter: number,
    width: number,
    camera: number,
    weather: WeatherType,
    save?: SaveData,
    side = false,
    top = 0,
  ) {
    this.paint(chapter, width, save, side);
    const extra = width ? 96 : 0;
    const overscan = Math.max(top, extra);
    for (const image of [this.sky, this.trees]) {
      const x = image === this.sky ? 0 : -camera * 0.33;
      const w = image.width / DETAIL_SCALE;
      if (overscan > extra) {
        // Only expand the empty sky. Keep the horizon and playable area fixed.
        c.drawImage(image, 0, 0, image.width, 48 * DETAIL_SCALE, x, -overscan, w, overscan - 48);
        c.drawImage(
          image,
          0,
          48 * DETAIL_SCALE,
          image.width,
          image.height - 48 * DETAIL_SCALE,
          x,
          -48,
          w,
          264,
        );
      } else c.drawImage(image, x, -extra, w, 216 + extra);
    }
    if (weather !== 'sunny') {
      c.fillStyle = {
        rain: '#18417152',
        thunder: '#160e4a60',
        thunderstorm: '#1313427a',
        wind: '#ffa55a12',
        snow: '#edffff20',
        blizzard: '#dfffff40',
      }[weather];
      c.fillRect(0, -overscan, 384, 216 + overscan);
    }
    const night = chapter === 5;
    for (let i = 0; i < (night ? 94 : 33); i++) {
      const x = 192 + 190 * Math.sin(i * 63.41) + Math.cos(t * 0.44 + i) * 5 - camera * 0.06;
      const y = 116 + 78 * Math.cos(i * 17.39) + Math.sin(t * 0.63 + i * 4) * 8;
      const k = 0.5 + 0.5 * Math.sin(t * 1.85 + i);
      light(c, x, y, 2 + k * 3, '#f6ff793b');
      oval(c, x, y, k * 0.58 + 0.13, k * 0.58 + 0.13, '#fffab0');
    }
    if (width === 0) {
      // Keep the hero's silhouette clear of the left edge in the portrait crop.
      const heroX = night
        ? innerWidth < innerHeight
          ? Math.max(211, 0.85 * (384 - (216 * innerWidth) / innerHeight) + 30)
          : 211
        : side
          ? 55
          : 132;
      drawHero(c, heroX, night ? 193 : side ? 174 : 186, night ? 1.58 : 1.18, 1, 'idle', t, 0);
      const x = heroX + (night ? 21 : 18) + Math.cos(t * 1.4) * 4,
        y = (night ? 149 : 155) + Math.sin(t * 2) * 3;
      light(c, x, y, 12, '#ffed5cbb');
      oval(c, x - 2, y - 2, 2.7, 1.3, '#d2fffacc', 0.58);
      oval(c, x + 2, y - 2, 2.7, 1.3, '#d2fffacc', -0.58);
      oval(c, x, y, 2, 2.3, '#fffabc');
      this.finish(c);
    }
  }
  private roots?: HTMLCanvasElement;
  drawRoots(c: Ctx, bottom: number, inset: number) {
    if (bottom <= 216) return;
    if (!this.roots) {
      const rng = random(373);
      this.roots = layer(384, 140, (g) => {
        g.fillStyle = wash(g, 0, 140, '#251b2c', '#132630', '#091c23');
        g.fillRect(0, 0, 384, 140);
        for (let x = -5; x < 408; x += 14 + rng() * 20) {
          const len = 80 * (0.17 + 0.7 * rng());
          path(g, `M${x} -15q22 18 0 ${len * 0.4}t-5 ${len * 0.6}q-12 -18 -2 ${-len * 0.65}Z`, '#100f1e66');
          for (let j = 0; j < 10; j++)
            oval(g, x + rng() * 23, rng() * 98, 2 + rng() * 6, 1 + rng() * 2, '#80646a29', rng());
        }
      });
    }
    const w = 384 + 2 * inset;
    c.drawImage(this.roots, -inset, 215, w, Math.max(140, bottom - 214));
    c.fillStyle = wash(c, 197, 233, '#251b2c00', '#251b2c', '#251b2c00');
    c.fillRect(-inset, 197, w, 36);
  }
  finish(c: Ctx) {
    c.drawImage(this.edge, 0, 0, 384, 216);
  }
}
