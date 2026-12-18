/** Ink, translucent washes and seeded foliage. All coordinates are world units. */
import { DETAIL_SCALE, VIEW_H, VIEW_W } from '../data/content';
export type Ctx = CanvasRenderingContext2D;
export type Paint = string | CanvasGradient;
export const tau = Math.PI * 2;
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function layer(width: number, height: number, paint: (c: Ctx) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * DETAIL_SCALE);
  canvas.height = Math.ceil(height * DETAIL_SCALE);
  const c = canvas.getContext('2d')!;
  c.scale(DETAIL_SCALE, DETAIL_SCALE);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  paint(c);
  return canvas;
}
export function wash(c: Ctx, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
export function path(c: Ctx, d: string, fill: Paint | null, stroke?: Paint, width = 0.6) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
}
export function oval(c: Ctx, x: number, y: number, w: number, h: number, paint: Paint, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  c.fillStyle = paint;
  c.fill();
}
export function light(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
export function star(c: Ctx, x: number, y: number, r: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  path(c, 'M0 -1 Q.08 -.09 .75 0 Q.08 .09 0 1 Q-.08 .09 -.75 0 Q-.08 -.09 0 -1', color);
  c.restore();
}
export function grass(c: Ctx, x: number, y: number, size: number, paint: Paint, rng: () => number) {
  c.beginPath();
  for (let i = -3; i <= 3; i++) {
    const dx = i * size * 0.24,
      h = (0.45 + 0.55 * rng()) * size;
    c.moveTo(x + i * 0.28, y);
    c.quadraticCurveTo(x + dx * 0.55, y - h * 0.85, x + dx, y - h);
    c.quadraticCurveTo(x + dx * 0.48, y - h * 0.72, x + i * 0.28 + 0.6, y);
  }
  c.fillStyle = paint;
  c.fill();
}
export function shroom(c: Ctx, x: number, y: number, s: number, hue = '#d64b38') {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  path(c, 'M-1 0 Q-2 -1 0 -5 L1 -5 Q0 -2 1 0Z', '#ffe3aa', '#603b3b', 0.3);
  path(c, 'M-4 -4 Q-2 -10 1 -8 Q4 -7 4 -4 Q1 -2 -4 -4', hue, '#582637', 0.45);
  oval(c, 0, -4, 3.6, 0.58, '#ffb265');
  oval(c, -1.3, -6.5, 1, 0.6, '#fff2bf', -0.5);
  oval(c, 1.8, -5.6, 0.7, 0.5, '#ffdcb0');
  c.restore();
}
export function vignette(c: Ctx) {
  const g = c.createRadialGradient(192, 117, 78, 192, 117, 223);
  g.addColorStop(0, '#06183300');
  g.addColorStop(0.68, '#0618330c');
  g.addColorStop(1, '#03142591');
  c.fillStyle = g;
  c.fillRect(0, 0, VIEW_W, VIEW_H);
}
