import { type Ctx, light, oval, path, random, star, wash } from './Illustration';

/** A fixed point of reference beyond the playable ledges. */
export function landmark(c: Ctx, id: number) {
  const rng = random(14576 + id);
  c.save();
  c.translate(286, 147);
  if (id === 0 || id === 1) {
    c.globalAlpha = 0.63;
    const rock = wash(c, -55, 0, '#619987', '#3c7776', '#265c65');
    path(c, 'M-65 1L-55 -7L-51 -23L-41 -24L-36 -50L11 -50L15 -39L26 -31L28 -12L45 -4L51 1Z', rock);
    for (let j = 0; j < 20; j++) {
      const x = rng() * 64 - 43;
      oval(
        c,
        x,
        -47 + Math.max(0, (x - 4) * 0.91),
        4 + rng() * 9,
        2 + rng() * 6,
        j % 3 ? '#2e735c' : '#5d9b5c',
      );
    }
    path(c, 'M-26 -50 Q-23 -36 -32 1H-2 Q-15 -26 -12 -50Z', wash(c, -50, 0, '#a6e5d3', '#e4fff1', '#9ee9ea'));
    for (let i = 0; i < 12; i++) {
      const x = -25 + rng() * 12;
      path(
        c,
        `M${x} -50q1 26 ${(x + 19) * 1.2} 50`,
        null,
        i % 2 ? '#ffffffb0' : '#70bfc89a',
        0.28 + rng() * 0.72,
      );
      oval(c, -19 + rng() * 37 - 18, 0, 2 + rng() * 7, 1 + rng() * 3, '#edfffca9');
    }
    for (let j = 0; j < 4; j++) oval(c, -18, 1 + j * 1.6, 8 + rng() * 17, 0.48, '#d8fbfc');
    if (id === 1) {
      path(c, 'M-122 -11Q-80 -48 -31 -36M-122 -27Q-90 -25 -31 -52', null, '#28434a', 1.2);
      for (let i = 0; i < 12; i++) {
        const x = -119 + i * 8;
        path(c, `M${x} ${-27 - i * i * 0.17}v15`, null, '#355154', 0.83);
      }
    }
  } else if (id === 2) {
    c.globalAlpha = 0.86;
    for (const [x, y, scale] of [
      [-30, -78, 1.2],
      [22, -56, 0.67],
      [-119, -91, 0.61],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      c.rotate(0.28);
      path(c, 'M0 -13L11 -3L0 14L-11 -3Z', '#f15535', '#893843', 0.58);
      path(c, 'M0 -13L-11 -3H0V14L11 -3H0Z', '#ffe3a6');
      path(c, 'M-11 -3H11 M0 -13V14C-9 27 9 32 -13 46', null, '#a24b34', 0.65);
      for (let i = 0; i < 3; i++) path(c, `M${-5 - i * i} ${18 + i * 12}l7 3v-4l-7 4Z`, '#ef5e40');
      c.restore();
    }
  } else {
    c.globalAlpha = 0.76;
    const snow = id === 4;
    for (const [x, scale] of [
      [-66, 0.63],
      [-39, 1],
      [-10, 0.77],
    ]) {
      c.save();
      c.translate(x, 0);
      c.scale(scale, scale);
      const wall = wash(c, -77, 0, snow ? '#597999' : '#3d355b', snow ? '#b3d2d8' : '#a87ca4');
      path(c, 'M-15 0L-11 -78H11L15 0Z', wall);
      path(c, 'M0 -78L11 -78L15 0H0Z', '#19254853');
      path(c, 'M-18 -73Q-3 -87 0 -106Q3 -87 18 -73L0 -76Z', snow ? '#355980' : '#322952');
      path(c, 'M-17 -73Q-3 -87 0 -106Q-4 -80 -7 -76Z', snow ? '#dceff9' : '#946f9b');
      path(c, 'M0 -102V-114l12 3 -12 4', '#ec7c53', '#462a50', 0.56);
      for (const y of [-73, -67, -49, -29]) {
        path(c, `M-13 ${y}Q0 ${y - 2} 13 ${y}`, null, snow ? '#d2ebff' : '#ac849e', 1.1);
        path(c, `M-13 ${y + 1}Q0 ${y - 1} 13 ${y + 1}`, null, '#1a294b80', 0.7);
      }
      for (const dx of [-6, 0, 6]) {
        path(c, `M${dx - 1.9} -51v-10q1.9 -6 3.8 0v10Z`, '#243157');
        path(c, `M${dx} -52v-9`, null, '#ffeeb0', 1.5);
        light(c, dx, -57, 6, '#ffc97187');
      }
      path(c, 'M-16 -74Q-3 -87 0 -106Q-1 -85 -8 -75 M0 -106Q2 -88 11 -75', null, '#bedaf68c', 0.59);
      path(c, 'M-1 -103Q5 -100 11 -109Q7 -110 1 -110Z', '#e46042');
      oval(c, 0, -39, 7, 7, '#273b67');
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        oval(c, Math.cos(angle) * 5.75, -39 + Math.sin(angle) * 5.75, 0.48, 0.48, '#ffe3a2');
      }
      path(c, 'M-3 -42L0 -39L3 -43', null, '#fff8b8', 0.7);
      star(c, 0, -39, 2, '#ffda8d');
      light(c, 0, -39, 13, '#ffe49a9e');
      c.restore();
    }
  }
  c.restore();
}
