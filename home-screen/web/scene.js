// The windowsill: a window onto Valentine, drawn in code at 480×270 and
// scaled up whole (exactly ×4 on the TV). Three static layers are rebuilt
// when the state changes (outside, glass, room); small moving things
// (snow, lights, candle, steam) are drawn each frame at 12 fps.

import { GOLDS, banner, glasses, bubbles, confetti, quilt, cat, CAT, createAurora } from './newyear.js';

export const W = 480, H = 270;

const CASE = { x0: 30, y0: 8, x1: 450, y1: 206 };
const PANES = [
  { x0: 40, y0: 16, x1: 237, y1: 96 }, { x0: 243, y0: 16, x1: 440, y1: 96 },
  { x0: 40, y0: 100, x1: 237, y1: 196 }, { x0: 243, y0: 100, x1: 440, y1: 196 },
];
const LAMP = { x: 300, y: 134 };
const FLAME = { x: 65, y: 163 };
const HOOKS = [30, 135, 240, 345, 450];
const BULBS = ['#ff5a5a', '#5ee08a', '#ffd75a', '#6aa8ff', '#ff8ad0'].map(h => hex(h));
const HOUSES = [
  { x: 116, w: 20, h: 12, wall: '#9a6450' }, { x: 150, w: 16, h: 11, wall: '#6f8396' },
  { x: 184, w: 24, h: 14, wall: '#a8735c' }, { x: 254, w: 18, h: 12, wall: '#62806e' },
  { x: 334, w: 22, h: 13, wall: '#ad8458' }, { x: 398, w: 18, h: 11, wall: '#7d6d92' },
];

// Wall colors (daylight values; the room is tinted for time of day).
export const WALLS = {
  sage: ['#a9b89f', '#b9c7af'], cream: ['#e4d9c6', '#eee6d6'], plum: ['#b79aa6', '#c8adb8'],
  blue: ['#a2b3c3', '#b3c3d1'], clay: ['#c99c84', '#d6ad97'],
};

// Lamplight at night: dimmer and a little warm, not moonlight-blue.
const NIGHT_ROOM = [0.62, 0.55, 0.56];

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + 0.5) / 16));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
export const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t));
export const mixf = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);  // unrounded, for light multipliers
const mul = (c, m) => [0, 1, 2].map(i => clamp(Math.round(c[i] * m[i]), 0, 255));
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
export const dith = (x, y) => BAYER[y & 3][x & 3];
const groundY = x => Math.round(172 + 2 * Math.sin(x * 0.035) + Math.sin(x * 0.11 + 1));

export function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// A full-screen RGBA pixel buffer with "over" blending.
class Buf {
  constructor() { this.img = new ImageData(W, H); this.d = this.img.data; }
  set(x, y, c, a = 1) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const i = (y * W + x) * 4, d = this.d;
    const da = d[i + 3] / 255, oa = a + da * (1 - a);
    for (let k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * da * (1 - a)) / oa;
    d[i + 3] = oa * 255;
  }
  rect(x, y, w, h, c, a = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
  hline(x0, x1, y, c, a = 1) { for (let x = x0; x <= x1; x++) this.set(x, y, c, a); }
  clear(x, y, w, h) { for (let j = y; j < y + h; j++) this.d.fill(0, (j * W + x) * 4, (j * W + x + w) * 4); }
  // Warm light falling on whatever is already drawn.
  glow(cx, cy, r, c, a, [x0, y0, x1, y1] = [0, 0, W, H]) {
    if (a <= 0) return;
    for (let y = Math.max(y0, cy - r); y < Math.min(y1, cy + r); y++)
      for (let x = Math.max(x0, cx - r); x < Math.min(x1, cx + r); x++) {
        const i = (y * W + x) * 4; if (!this.d[i + 3]) continue;
        const f = 1 - Math.hypot(x - cx, y - cy) / r; if (f <= 0) continue;
        const t = a * f * f, d = this.d;
        for (let k = 0; k < 3; k++) d[i + k] = d[i + k] + (c[k] - d[i + k]) * t;
      }
  }
  canvas() {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    cv.getContext('2d').putImageData(this.img, 0, 0); return cv;
  }
}

// How light it is outside: day 0..1, and how near sunrise/sunset (glow).
export function light(s) {
  const toRise = s.hour - s.sunrise, toSet = s.sunset - s.hour;
  const day = clamp((Math.min(toRise, toSet) + 0.5) / 1.0, 0, 1);
  const glow = Math.max(0, 1 - Math.min(Math.abs(toRise), Math.abs(toSet)) / 1.2);
  return { day, glow };
}

// The room's color for a hex value at this light, as CSS (for HTML things hung in the room).
export function roomColor(h, L) {
  const c = mul(hex(h), mixf(NIGHT_ROOM, [1, 1, 1], L.day));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function skyColors(s, L) {
  let top = mix(hex('#0d1230'), hex('#4f9fd6'), L.day), bot = mix(hex('#27315c'), hex('#bfe3f2'), L.day);
  top = mix(top, hex('#33407e'), L.glow * 0.6); bot = mix(bot, hex('#ea917c'), L.glow * 0.8);
  const ovT = mix(hex('#1c1d2d'), hex('#8d9aa9'), L.day), ovB = mix(hex('#4e3f58'), hex('#c3cbd3'), L.day);
  return { top: mix(top, ovT, s.cloud * 0.85), bot: mix(bot, ovB, s.cloud * 0.85) };
}

function ditherGradient(b, x0, y0, x1, y1, c0, c1, steps) {
  const cols = Array.from({ length: steps }, (_, i) => mix(c0, c1, i / (steps - 1)));
  for (let y = y0; y < y1; y++) {
    const f = (y - y0) / (y1 - y0 - 1) * (steps - 1), base = Math.floor(f), fr = f - base;
    for (let x = x0; x < x1; x++) b.set(x, y, cols[fr > dith(x, y) ? Math.min(base + 1, steps - 1) : base]);
  }
}

function disc(b, cx, cy, r, c, a = 1) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
    if (x * x + y * y <= r * r + r * 0.6) b.set(cx + x, cy + y, c, a);
}

function pine(b, cx, baseY, h, col, snowCol) {
  cx = Math.round(cx);
  b.rect(cx, baseY, 1, 2, mix(col, [40, 25, 20], 0.5));
  for (let i = 0; i < h; i++) {
    const y = baseY - h + i, tier = Math.floor(i / 5), pos = i % 5;
    const half = Math.min(Math.floor(pos * 0.7 + tier * 1.2), 8);
    for (let dx = -half; dx <= half; dx++) {
      const snowy = snowCol && pos <= 1 && dx <= 0 && hash(cx + dx, y) > 0.25;
      b.set(cx + dx, y, snowy ? snowCol : col);
    }
  }
}

function clouds(b, s, L, top, bot, r) {
  if (s.cloud < 0.1) return;
  const midSky = mix(top, bot, 0.5);
  const cl = L.day > 0.5 ? mix(midSky, [255, 255, 255], 0.45) : mix(midSky, hex('#8a7d9a'), 0.35);
  const sh = mix(cl, top, 0.45);
  if (s.cloud > 0.7) {
    for (let y = 0; y < 130; y++) for (let x = 0; x < W; x++) {
      const n = Math.sin(x * 0.021 + y * 0.13) + Math.sin(x * 0.047 - y * 0.21 + 1.7) + Math.sin(x * 0.009 + y * 0.05);
      const v = (n + 3) / 6;
      if (v > 0.62 + dith(x, y) * 0.12) b.set(x, y, cl, 0.5);
      else if (v < 0.3 - dith(x, y) * 0.1) b.set(x, y, sh, 0.4);
    }
    return;
  }
  const n = Math.round(3 + s.cloud * 6);
  for (let i = 0; i < n; i++) {
    const cx = 30 + r() * 420, cy = 26 + r() * 60, size = 10 + r() * 14;
    const blobs = [0, 1, 2, 3, 4].map(k => ({
      x: cx + (k - 2) * size * 0.45, y: cy - (k === 2 ? size * 0.35 : k % 2 ? size * 0.2 : 0),
      r: size * (k === 2 ? 0.55 : 0.4),
    }));
    for (let y = Math.floor(cy - size); y <= cy + size * 0.25; y++)
      for (let x = Math.floor(cx - size * 1.6); x <= cx + size * 1.6; x++)
        if (blobs.some(o => Math.hypot(x - o.x, y - o.y) < o.r)) b.set(x, y, y > cy + size * 0.05 ? sh : cl);
  }
}

function house(b, hs, L, info, snowy, lights) {
  const base = 172, { x, w, h } = hs;
  const wall = mul(hex(hs.wall), mixf([0.4, 0.4, 0.55], [1, 1, 1], L.day));
  const roof = snowy ? mix(hex('#8793bb'), hex('#f4f7fb'), L.day) : mix(hex('#2a2020'), hex('#6b3b32'), L.day);
  b.rect(x, base - h, w, h, wall);
  const rh = Math.ceil(w / 2) + 1;
  b.rect(x + w - 6, base - h - rh + 2, 3, 5, mix(wall, [0, 0, 0], 0.25));
  if (snowy) b.hline(x + w - 6, x + w - 4, base - h - rh + 1, roof);
  for (let i = 0; i < rh; i++) {
    const xa = x - 2 + i, xb = x + w + 1 - i; if (xa > xb) break;
    b.hline(xa, xb, base - h - 1 - i, i === 0 ? mix(roof, [0, 0, 0], 0.3) : roof);
  }
  const lit = L.day < 0.55;
  const win = lit ? hex('#ffd27a') : mix(hex('#2b3b55'), hex('#9fb8cf'), L.day);
  const door = x + (w >> 1) - 1;
  for (const wx of [x + 3, x + w - 6]) if (wx + 3 <= door || wx >= door + 3) {
    b.rect(wx, base - h + 3, 3, 3, win);
    if (lit) b.rect(wx - 1, base - h + 2, 5, 5, hex('#ffd27a'), 0.18);
  }
  b.rect(door, base - 5, 3, 5, mix(wall, [30, 15, 10], 0.55));
  if (lights) for (let xx = x - 2, i = 0; xx <= x + w + 1; xx += 2, i++) info.roofLights.push({ x: xx, y: base - h, i });
}

// The lake in the distance (a Great Lake, with a flat horizon), and the
// headland with its lighthouse, behind the treeline in the lower left pane.
const LAKE = { y: 124, depth: 14, x0: 200, x1: 262 };   // horizon row and how far down the water shows; the far hills slope into it from x0 to x1
const LIGHTHOUSE = { x: 112, y: 119 };           // base of the tower, on top of the headland
// A lopsided headland: steep on the left, a long point running out into the lake on the right.
const headY = x => Math.round(LIGHTHOUSE.y + ((x - LIGHTHOUSE.x) / (x < LIGHTHOUSE.x ? 16 : 40)) ** 2 * 9 + Math.sin(x * 0.4) * 0.6);

function lake(b, L, bot, far) {
  const r = rng(21);   // its own seed, so the trees keep their places
  const deep = mix(mix(hex('#141c38'), hex('#3f6f96'), L.day), bot, 0.35);
  const sheen = mix(bot, [255, 255, 255], 0.15 + 0.15 * L.day);
  for (let y = LAKE.y; y < 196; y++) {   // water, then the near shore under the trees
    const c = y >= LAKE.y + LAKE.depth ? far : mix(sheen, deep, Math.min(1, (y - LAKE.y) / 6 + dith(0, y) * 0.2));
    b.hline(0, LAKE.x1, y, c);
  }
  b.hline(0, LAKE.x1, LAKE.y, sheen);
  // little glints on the water
  for (let i = 0; i < 26; i++) {
    const y = LAKE.y + 2 + (r() * (LAKE.depth - 3) | 0), x = r() * LAKE.x1 | 0, len = 2 + (r() * 4 | 0);
    b.hline(x, x + len, y, sheen, 0.5);
  }
}

function headland(b, L, info, farBase, bot, snowy) {
  const land = mix(farBase, bot, 0.3), edge = mix(land, [255, 255, 255], snowy ? 0.25 : 0.1);
  for (let x = LIGHTHOUSE.x - 40; x <= LIGHTHOUSE.x + 80; x++) {
    const hy = headY(x); if (hy >= LAKE.y + LAKE.depth) continue;   // its shore is hidden by the trees
    for (let y = hy; y < 196; y++) b.set(x, y, y === hy ? edge : land);
  }

  // A white tower with red bands, a gallery, the lantern, and a red cap.
  const tint = mixf([0.55, 0.55, 0.68], [1, 1, 1], L.day);   // a little paler than the houses at night: its own lamp lights it
  const C = h => mix(mul(hex(h), tint), bot, 0.2);
  const white = C('#f2eee4'), shade = C('#c9c2b4'), red = C('#c4473a'), redSh = C('#9a3329'), iron = C('#2c2a30');
  const x = LIGHTHOUSE.x, base = LIGHTHOUSE.y;
  info.lighthouse = { x, y: base - 13, lit: L.day < 0.55 };
  for (let y = base - 10; y <= base; y++) {
    const half = y > base - 5 ? 2 : 1, band = (y >= base - 8 && y <= base - 7) || (y >= base - 3 && y <= base - 2);
    for (let dx = -half; dx <= half; dx++) b.set(x + dx, y, band ? (dx === half ? redSh : red) : (dx === half ? shade : white));
  }
  b.hline(x - 2, x + 2, base - 11, iron);                          // gallery
  b.set(x - 1, base - 13, iron); b.set(x + 1, base - 13, iron);    // lantern frame
  b.set(x - 1, base - 12, iron); b.set(x + 1, base - 12, iron);
  const glass = info.lighthouse.lit ? hex('#ffe9a0') : C('#9fb3c4');
  b.set(x, base - 13, glass); b.set(x, base - 12, glass);
  b.hline(x - 1, x + 1, base - 14, red);                           // cap
  b.set(x, base - 15, iron);
  if (snowy) { b.set(x - 1, base - 15, edge); b.set(x + 1, base - 15, edge); }
  if (info.lighthouse.lit) {   // a soft glow around the lantern
    const warm = hex('#ffd890'), ly = base - 13;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -5; dx <= 5; dx++) {
      const d = Math.hypot(dx, dy * 1.3);
      if (d > 1.5 && d < 5 && dith(x + dx, ly + dy) < 0.45 * (1 - d / 5)) b.set(x + dx, ly + dy, warm, 0.5);
    }
  }
}

// Totoro waits by the street lamp, under his umbrella, only when it rains
// (Katie's request, after a pixel-art picture she found: the lamp stands in
// for the bus-stop sign). Drawn before the lamp so its light falls on him.
const TOTORO = {
  x: 304,
  pal: { u: '#2b2d3d', r: '#454a63', m: '#7d7872', d: '#5e5a56', w: '#e8dfc6', e: '#f6f4ee', k: '#1f1d1f', g: '#78b05a' },
  rows: [
    '.........uuuuuuu.........',
    '......uuuuurrruuuuu......',
    '....uuuuruuuuuuuruuuu....',
    '...uuuruuuuuuuuuuuruuu...',
    '..uuuruuuuuuuuuuuuuruuu..',
    '.uu.uu.uu.uukuu.uu.uu.uu.',
    '.......m.....k...m.......',
    '......mmm....k..mmm......',
    '......mmmmgggkgmmmm......',
    '.....mmmmmggmkmmmmmm.....',
    '....mmmmmmmmmkmmmmmmm....',
    '....mmeeemmmmkmeeemmm....',
    '...mmmekemmkkkmekemmmm...',
    '...mmmeeemmmmkmeeemmmm...',
    '.kkmmmmmmmmmmkmmmmmmmkk..',
    '..kkmmmmmmmmmkmmmmmmkk...',
    '..mmmmmmmmmmmkmmmmmmmm...',
    '..mmmmmmmmmmdddmmmmmmm...',
    '.mmmmmwwwwwmmmmmmmmmmmd..',
    '.mmmwwwwwwwwwmmmmmmmmmd..',
    '.mmwmwwwmwwwmwmmmmmmmmd..',
    '.mwmwmwmwmwmwmwmmmmmmmd..',
    '.mwwwwwwwwwwwwmmmmmmmmd..',
    'mmwwwwwwwwwwwwwmmmmmmmmd.',
    'mmwwwwmwwwmwwwwmmmmmmmmd.',
    'mmwwwmwmwmwmwwwmmmmmmmmd.',
    'mmwwwwwwwwwwwwwmmmmmmmmd.',
    'mmwwwwwwwwwwwwwmmmmmmmmd.',
    'mmwwwwwwwwwwwwwmmmmmmmmd.',
    'mmwwwwwwwwwwwwwmmmmmmmmd.',
    'mmwwwwwwwwwwwwwmmmmmmmmd.',
    'mmmwwwwwwwwwwwmmmmmmmmmd.',
    '.mmmwwwwwwwwwmmmmmmmmmdd.',
    '.mmmmwwwwwwwmmmmmmmmmmdd.',
    '..mmmmmwwwmmmmmmmmmmmdd..',
    '..dmmmmmmmmmmmmmmmmmmdd..',
    '...dkdkdmmmmmmmmdkdkdd...',
  ],
};

function totoro(b, L) {
  const tint = mixf([0.42, 0.42, 0.58], [1, 1, 1], L.day);
  const pal = Object.fromEntries(Object.entries(TOTORO.pal).map(([k, h]) => [k, mul(hex(h), tint)]));
  pal.e = mul(hex(TOTORO.pal.e), mixf(tint, [1, 1, 1], 0.6));   // his eyes still catch the light after dark
  const n = TOTORO.rows.length, base = groundY(TOTORO.x + 12) + 1;
  TOTORO.rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.') b.set(TOTORO.x + i, base - n + j, pal[ch]);
  }));
}

// A Great Lakes freighter (Katie's request): once a day it crosses the lake,
// about an hour from end to end (ui.js picks the time and says how far along it
// is). A laker's profile: pilothouse at the bow, a long flat deck of hatches,
// the engine house and stack at the stern. Drawn facing left; mirrored to go
// right. y = lit windows, l = running lights (both only after dark).
const SHIP = {
  water: 129,                         // its waterline, just below the horizon
  path: [266, -44],                   // left edge of the ship at the start and end of a leftward trip
  pal: { h: '#6e2b24', b: '#3a1c1a', d: '#8a3a30', w: '#e9e4d8', s: '#b8452f', k: '#26222a', y: '#e9e4d8', l: null },
  lit: { y: '#ffd98a', l: '#fff4dc' },
  rows: [
    '..l......................kk.....l.',
    '..ww.....................ss.......',
    '.wwww..................wwssww.....',
    '.wyyw..................wyyyyw.....',
    '.wwww..................wwwwww.....',
    'hhhhhhdhhdhhdhhdhhdhhdhhhhhhhhhhh.',
    '.hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh..',
    '..bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb..',
  ],
};

function drawOutside(s, L, info) {
  const b = new Buf(), r = rng(11), snowy = s.ground === 'snow', newyear = s.holiday === 'newyear';
  const { top, bot } = skyColors(s, L);
  info.sky = bot;
  ditherGradient(b, 0, 0, W, 175, top, bot, 9);

  const clearNight = (1 - L.day) * (1 - s.cloud);
  info.stars = [];
  if (clearNight > 0.2) for (let i = 0; i < 90; i++)
    info.stars.push({ x: r() * W | 0, y: r() * 120 | 0, p: r() * 6.28, a: (0.4 + 0.6 * r()) * clearNight });
  const plain = newyear && b.d.slice();
  if (s.cloud < 0.6) {
    if (L.day < 0.4) { disc(b, 392, 40, 6, hex('#f3ecd2'), 1 - s.cloud); b.set(390, 38, hex('#d9cfae')); b.set(394, 42, hex('#d9cfae')); }
    else {
      const f = clamp((s.hour - s.sunrise) / (s.sunset - s.sunrise), 0, 1);
      disc(b, 60 + f * 360 | 0, 100 - Math.sin(f * Math.PI) * 72 | 0, 7, hex('#fff2c2'), 1 - s.cloud * 0.8);
    }
  }
  const moonlit = newyear && b.d.slice();
  clouds(b, s, L, top, bot, r);
  const cloudy = newyear && b.d.slice();

  const farBase = snowy ? mix(hex('#3e4a72'), hex('#d5e0ec'), L.day) : mix(hex('#1c2836'), hex('#7da38a'), L.day);
  const far = mix(farBase, bot, 0.45);
  lake(b, L, bot, far);
  const behindShip = b.d.slice();   // everything drawn after this point hides the freighter
  for (let x = 0; x < W; x++) {
    let hy = Math.round(126 + 6 * Math.sin(x * 0.012 + 1) + 4 * Math.sin(x * 0.029 + 2.3) + 2 * Math.sin(x * 0.071));
    if (x < LAKE.x1) {   // the far hills run down into the lake
      const m = clamp((x - LAKE.x0) / (LAKE.x1 - LAKE.x0), 0, 1);
      hy = Math.round(hy * m + (LAKE.y + LAKE.depth) * (1 - m));
      if (hy >= LAKE.y + LAKE.depth) continue;
    }
    for (let y = hy; y < 196; y++) b.set(x, y, y === hy ? mix(far, [255, 255, 255], 0.12) : far);
  }
  headland(b, L, info, farBase, bot, snowy);

  const pineCol = mix(hex('#15232b'), hex('#2f5847'), L.day);
  const snowCol = snowy ? mix(hex('#7f8db5'), hex('#f1f5fa'), L.day) : null;
  for (const row of [{ y: 147, fade: 0.45, lo: 3, hi: 6, tall: 14 }, { y: 158, fade: 0.1, lo: 5, hi: 11, tall: 20 }]) {
    for (let x = -4; x < W + 4; x += row.lo + r() * (row.hi - row.lo)) {
      let h = 10 + r() * row.tall | 0;
      if (x < LAKE.x0 + 10) h = Math.min(h, row.y - LAKE.y - LAKE.depth + 2);   // lower along the shore, so the water shows
      pine(b, x, row.y + (r() * 3 | 0), h, mix(pineCol, bot, row.fade), snowCol && mix(snowCol, bot, row.fade));
    }
  }

  info.roofLights = [];
  for (const hs of HOUSES) house(b, hs, L, info, snowy, newyear || s.holiday === 'christmas');

  const gTop = snowy ? mix(hex('#8b97c0'), hex('#f6f8fc'), L.day) : mix(hex('#24402d'), hex('#6e9a5a'), L.day);
  const gLo = snowy ? mix(hex('#5a6590'), hex('#d3dbe8'), L.day) : mix(hex('#1a2e22'), hex('#4f7a45'), L.day);
  info.snow = gTop;
  for (let x = 0; x < W; x++) {
    const gy = groundY(x);
    for (let y = gy; y < 196; y++) {
      const t = (y - gy) / (196 - gy), k = Math.min(1, Math.floor(t * 3 + dith(x, y)) / 3);
      b.set(x, y, y === gy ? mix(gTop, [255, 255, 255], 0.2) : mix(gTop, gLo, k));
    }
  }

  // a little fence on the left
  const wood = mix(hex('#2e211b'), hex('#6e5040'), L.day);
  for (let x = 46; x <= 202; x += 12) {
    const gy = groundY(x);
    b.rect(x, gy - 8, 2, 8, wood);
    if (snowy) b.hline(x, x + 1, gy - 9, gTop);
    if (x < 202) for (const dy of [6, 3]) {
      b.hline(x + 2, x + 11, gy - dy, wood);
      if (snowy) for (let xx = x + 2; xx <= x + 11; xx++) if (hash(xx, dy) > 0.35) b.set(xx, gy - dy - 1, gTop);
    }
  }

  if (s.weather === 'rain') totoro(b, L);

  // a street lamp, lit after dark
  info.lampOn = L.day < 0.5;
  const pole = mix(hex('#1b1a22'), hex('#3a3a44'), L.day), lg = groundY(LAMP.x);
  b.rect(LAMP.x, LAMP.y + 3, 1, lg - LAMP.y - 3, pole);
  b.rect(LAMP.x - 2, LAMP.y, 5, 3, pole); b.hline(LAMP.x - 1, LAMP.x + 1, LAMP.y - 1, pole);
  if (snowy) b.hline(LAMP.x - 1, LAMP.x + 1, LAMP.y - 2, gTop);
  b.hline(LAMP.x - 1, LAMP.x + 1, LAMP.y + 1, info.lampOn ? hex('#fff0c0') : mix(pole, [200, 200, 200], 0.4));
  if (info.lampOn) {
    const warm = hex('#ffd890');
    for (let y = LAMP.y + 3; y < lg; y++) {
      const hw = (y - LAMP.y - 3) * 0.5;
      for (let x = Math.floor(LAMP.x - hw); x <= LAMP.x + hw; x++)
        if (dith(x, y) < 0.2 * (1 - (y - LAMP.y) / 70)) b.set(x, y, warm, 0.3);
    }
    for (let dx = -16; dx <= 16; dx++) for (let dy = -2; dy <= 3; dy++)
      if ((dx * dx) / 256 + (dy * dy) / 9 < 1 && dith(LAMP.x + dx, lg + dy) < 0.6) b.set(LAMP.x + dx, lg + dy, warm, 0.4);
  }

  if (s.weather === 'fog') {
    const fog = mix(bot, [255, 255, 255], 0.35);
    for (let y = 80; y < 196; y++) for (let x = 0; x < W; x++)
      if (dith(x, y) < 0.35 + 0.35 * Math.sin((y - 80) / 116 * Math.PI)) b.set(x, y, fog, 0.55);
  }
  // Where the freighter can show: pixels nothing was drawn over after the lake
  // (the far shore, the headland, the trees and the fog all hide it).
  info.shipShows = new Uint8Array(W * H);
  for (let y = SHIP.water - SHIP.rows.length - 1; y <= SHIP.water + 1; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    info.shipShows[y * W + x] = b.d[i] === behindShip[i] && b.d[i + 1] === behindShip[i + 1] && b.d[i + 2] === behindShip[i + 2] ? 1 : 0;
  }
  if (newyear && L.day < 0.5) {   // the northern lights: every night, dimmer under cloud, behind the moon and any clouds
    const same = (a, z, i) => a[i] === z[i] && a[i + 1] === z[i + 1] && a[i + 2] === z[i + 2];
    const sky = new Float32Array(W * H), water = new Uint8Array(W * H);
    for (let p = 0, i = 0; p < W * 140; p++, i += 4) {
      if (same(b.d, cloudy, i)) sky[p] = !same(plain, moonlit, i) ? 0 : s.cloud > 0.7 || same(moonlit, cloudy, i) ? 1 : 0.35;
      else if (p >= LAKE.y * W && p % W < LAKE.x1 && same(b.d, behindShip, i)) water[p] = 1;
    }
    info.aurora = createAurora(sky, water, LAKE.y, (1 - L.day * 2) * (1 - 0.55 * s.cloud));
  }
  {   // its colors at this light, a little hazy with distance
    const tint = mixf([0.42, 0.42, 0.58], [1, 1, 1], L.day), night = L.day < 0.55;
    info.shipPal = {};
    for (const [k, h] of Object.entries(SHIP.pal)) {
      const lit = night && SHIP.lit[k];
      info.shipPal[k] = lit ? hex(lit) : h ? mix(mul(hex(h), tint), bot, 0.25) : null;
    }
    info.wake = mix(bot, [255, 255, 255], 0.35);
  }
  return b;
}

function drawGlass(s, L) {
  const b = new Buf();
  if (s.ground === 'snow') {
    const sn = mix(hex('#9aa5cc'), hex('#f7f9fc'), L.day);
    const lit = mix(sn, hex('#f1d9b5'), (1 - L.day) * 0.45);
    for (const p of PANES.slice(2)) for (let x = p.x0; x < p.x1; x++) {
      const hm = Math.round(3 + 1.6 * Math.sin(x * 0.09 + p.x0) + Math.sin(x * 0.23));
      for (let k = 0; k < hm; k++) b.set(x, p.y1 - 1 - k, k === hm - 1 ? mix(lit, [255, 255, 255], 0.3) : lit);
    }
  }
  const f = clamp((32 - s.tempF) / 30, 0, 1);
  if (f > 0) {
    const frost = hex('#e6f0fb'), R = 8 + f * 26;
    for (const p of PANES) for (const [cx, cy, sx, sy, k] of [
      [p.x0, p.y0, 1, 1, 0.7], [p.x1 - 1, p.y0, -1, 1, 0.7], [p.x0, p.y1 - 1, 1, -1, 1.2], [p.x1 - 1, p.y1 - 1, -1, -1, 1.2]]) {
      const RR = R * k, seed = hash(cx, cy) * 10;
      for (let dy = 0; dy < RR; dy++) for (let dx = 0; dx < RR; dx++) {
        const d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        const spike = 0.5 + 0.5 * Math.sin(ang * 13 + seed) * Math.sin(ang * 5 + seed * 2);
        const x = cx + dx * sx, y = cy + dy * sy;
        const lim = RR * (0.42 + 0.4 * spike + 0.15 * hash(x, y));
        if (d >= lim) continue;
        const edge = d > lim - 3;
        if (edge && dith(x, y) > 0.5) continue;
        b.set(x, y, frost, edge ? 0.4 : 0.6);
      }
    }
  }
  if (s.weather === 'rain') {
    const r = rng(5), drop = mix(hex('#8fa0c0'), hex('#e8f0f8'), L.day);
    for (let i = 0; i < 90; i++) {
      const p = PANES[i % 4], x = p.x0 + 2 + r() * (p.x1 - p.x0 - 4) | 0, y = p.y0 + 2 + r() * (p.y1 - p.y0 - 8) | 0;
      b.set(x, y, drop, 0.7); const tail = r() * 5 | 0;
      for (let k = 1; k <= tail; k++) b.set(x, y + k, drop, 0.35);
    }
  }
  return b;
}

// The hearth: on its day (config "hearth"), a brick fireplace stands where the
// window and curtains were. What burns in it is a sheet of ready-dithered
// frames (tools/hearth.py), played in the opening; everything else is drawn here.
export const HEARTH = { x: 96, y: 30, w: 288, h: 166, frames: 24, cols: 4 };
// Inside the opening? Its top corners are rounded off.
function inHearth(x, y) {
  const { x: x0, y: y0, w, h } = HEARTH, R = 44;
  if (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h) return false;
  const dx = Math.max(0, x0 + R - x - 0.5, x + 0.5 - (x0 + w - R)), dy = Math.max(0, y0 + R - y - 0.5);
  return dx * dx + dy * dy <= R * R;
}

function fireplace(b, C) {
  const mortar = C('#6b4a40'), bricks = ['#a4553f', '#96493a', '#b0624a', '#8a4436'].map(C);
  for (let y = 12; y < 196; y++) for (let x = CASE.x0; x < CASE.x1; x++) {
    const row = Math.floor(y / 7), bx = x + (row % 2) * 8, i = Math.floor(bx / 16);
    let c = y % 7 === 6 || bx % 16 === 15 ? mortar : bricks[hash(i, row) * 4 | 0];
    if (c !== mortar && y % 7 === 0) c = mix(c, [255, 255, 255], 0.1);
    b.set(x, y, c);
  }
  b.rect(CASE.x1, 12, 2, 184, [0, 0, 0], 0.25);
  // a ring of pale stone around the opening, then the opening itself
  const stone = ['#b9a48c', '#a8937c', '#c6b299'].map(C), joint = C('#7d6a58');
  const { x: hx, y: hy, w, h } = HEARTH, cx = hx + w / 2, cy = hy + 44;
  for (let y = hy - 8; y < hy + h; y++) for (let x = hx - 8; x < hx + w + 8; x++) {
    if (inHearth(x, y)) { b.clear(x, y, 1, 1); continue; }
    const ix = clamp(x, hx + 44, hx + w - 45), dx = x - ix, dy = Math.min(0, y - cy);
    const d = y < cy ? Math.hypot(dx, dy) : Math.abs(dx);
    if (d > 52) continue;
    const along = y >= cy ? y - cy : ix === x ? x - cx : Math.abs(Math.atan2(dy, Math.abs(dx))) * 48;
    const k = Math.floor(along / 14), j = along - k * 14 < 1;
    b.set(x, y, j ? joint : d < 45.2 ? mix(stone[0], [0, 0, 0], 0.45) : stone[hash(k, x < cx ? 5 : 9) * 3 | 0]);
  }
  // the mantel
  b.rect(18, 3, 444, 9, C('#80593a')); b.rect(14, 1, 452, 4, C('#a0714c'));
  b.hline(14, 465, 1, C('#c08d63')); b.hline(18, 461, 11, C('#5e3f28'));
  b.rect(CASE.x0, 12, CASE.x1 - CASE.x0, 2, [0, 0, 0], 0.3);
}

function drawRoom(s, L, info) {
  const b = new Buf(), christmas = s.holiday === 'christmas', newyear = s.holiday === 'newyear';
  const tint = mixf(NIGHT_ROOM, [1, 1, 1], L.day);
  const C = h => mul(hex(h), tint);

  const [wallHex, dotHex] = WALLS[s.wall] || WALLS.sage;
  info.day = L.day; info.newyear = newyear;
  const wall = C(wallHex), dot = C(dotHex);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    b.set(x, y, y % 10 === 5 && (x + (y % 20 === 5 ? 0 : 5)) % 10 === 0 ? dot : wall);

  if (s.hearth) fireplace(b, C); else {
  // window casing, with the panes cut out
  const wood = C('#a0714c'), woodHi = C('#c08d63'), woodLo = C('#76502f');
  b.rect(CASE.x0, CASE.y0, CASE.x1 - CASE.x0, CASE.y1 - CASE.y0, wood);
  b.hline(CASE.x0, CASE.x1 - 1, CASE.y0, woodHi);
  b.rect(CASE.x0, CASE.y0, 1, CASE.y1 - CASE.y0, woodHi);
  b.rect(CASE.x1 - 1, CASE.y0, 1, CASE.y1 - CASE.y0, woodLo);
  b.rect(CASE.x1, CASE.y0 + 1, 2, CASE.y1 - CASE.y0, mix(wall, [0, 0, 0], 0.25));
  for (const p of PANES) {
    b.clear(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
    b.hline(p.x0 - 1, p.x1, p.y0 - 1, woodLo);
    b.rect(p.x0 - 1, p.y0, 1, p.y1 - p.y0, woodLo);
    b.rect(p.x1, p.y0, 1, p.y1 - p.y0, woodHi);
  }
  }

  // sill
  b.rect(22, 196, 436, 7, C('#c0915f')); b.hline(22, 457, 196, C('#dcae7a'));
  b.rect(22, 203, 436, 6, C('#80593a')); b.hline(22, 457, 208, C('#5e3f28'));
  b.rect(24, 209, 432, 3, mix(wall, [0, 0, 0], 0.3), 0.6);

  objects(b, C, info, christmas, newyear);
  info.bulbs = [];
  if (christmas || newyear) {
    const wire = C(newyear ? '#6e5a35' : '#1e3a27'), gap = newyear ? 5 : 7;
    let n = 0;
    for (let i = 0; i < HOOKS.length - 1; i++) {
      const xa = HOOKS[i], xb = HOOKS[i + 1], sag = newyear && s.banner && (i === 1 || i === 2) ? 8 : 40;   // pulled up out of the banner's way
      for (let x = xa; x <= xb; x++) {
        const t = (x - xa) / (xb - xa), y = Math.round(11 + sag * t * (1 - t));
        b.set(x, y, wire);
        if ((x - xa) % gap === gap >> 1) info.bulbs.push({ x, y: y + 1, c: n++ % BULBS.length });
      }
      b.rect(xa - 1, 10, 3, 2, C('#3a2a20'));
    }
  }
  if (!s.hearth) {   // the lights' ends tuck behind the curtains
    curtains(b, C, s.curtain);
    info.bulbs = info.bulbs.filter(({ x, y }) => x >= 4 + curtainWidth(y) && x + 1 < W - 4 - curtainWidth(y));
  }


  if (newyear && s.banner) banner(b, C, s.banner, HOOKS.slice(1, 4));

  const night = 1 - L.day;
  const lamps = (buf, clip) => {
    buf.glow(FLAME.x + 1, FLAME.y + 3, 95, hex('#ffb357'), 0.34 * night, clip);
    buf.glow(470, 250, 230, hex('#ffc070'), 0.2 * night, clip);
    if (christmas) buf.glow(278, 178, 40, hex('#ffcf80'), 0.18 * night, clip);
    buf.glow(350, 188, 60, hex('#ffcf80'), 0.22 * night, clip);
  };
  if (s.hearth) cat(b, C, { party: newyear });
  else {   // the cat, and what each of its small moves changes
    const bare = b.d.slice(), clip = [CAT.x, CAT.y, CAT.x + CAT.w, CAT.y + CAT.h];
    info.cat = {};
    for (const move of ['breath', 'ear', 'tail', 'eyes']) {
      const v = new Buf(); v.d.set(bare); cat(v, C, { party: newyear, [move]: 1 }); lamps(v, clip); info.cat[move] = v.d;
    }
    cat(b, C, { party: newyear });
  }
  lamps(b);
  return b;
}

// Curtain fabrics. Each maps a point on the unfolded fabric (u across, y down)
// to a color; folds and light are applied on top.
const SPRIG = ['..g..', '.ggg.', '..g.r', '.....'];   // a tiny leaf and a berry
export const CURTAINS = {
  linen: (u, y) => (hash(u * 7 + 3, y) > 0.93 ? '#e2dccf' : '#efebe3'),
  gingham: (u, y) => {
    const a = (u >> 2) & 1, b = (y >> 2) & 1;
    return a && b ? '#8fa688' : a || b ? '#c9d3c0' : '#f0ebe0';
  },
  ticking: (u, y) => { const k = u % 14; return k === 2 || k === 3 || k === 6 ? '#7d93a6' : '#efe9dd'; },
  sprig: (u, y) => {
    const row = Math.floor(y / 9), cu = (u + (row % 2) * 6) % 12, cy = y % 9;
    const ch = cy < SPRIG.length && cu < 5 ? SPRIG[cy][cu] : '.';
    return ch === 'g' ? '#8aa37e' : ch === 'r' ? '#c0704a' : '#f1ece1';
  },
  plaid: (u, y) => {
    const a = u % 14, b = y % 14, sv = a === 5 || a === 6, sh = b === 5 || b === 6;
    return sv && sh ? '#7f9479' : sv || sh ? '#b4c2a9' : a === 10 || b === 10 ? '#c0704a' : '#ece6d8';
  },
  mustard: (u, y) => {
    const a = (u >> 2) & 1, b = (y >> 2) & 1;
    return a && b ? '#c08a2e' : a || b ? '#dfb764' : '#f3e7c9';
  },
};

const curtainWidth = y => y <= 128 ? Math.round(52 - (y - 4) * 26 / 124) : Math.round(26 + (y - 128) * 0.24);
function curtains(b, C, style) {
  const fabric = CURTAINS[style] || CURTAINS.linen;
  const tie = C('#b4976a'), tieLo = C('#8c7149');
  for (let y = 4; y < 206; y++) {
    const w = curtainWidth(y);
    for (let u = 0; u < w; u++) {
      const uu = Math.floor(u * 52 / w);                // the fabric bunches up at the tieback
      const fold = 0.5 + 0.5 * Math.cos(uu / 8.5 * Math.PI * 2);
      const k = Math.min(2, Math.floor(fold * 2.2 + dith(u, y) * 0.9));
      let c = C(fabric(uu, y));
      c = mix(c, mul(c, [0.8, 0.78, 0.76]), k / 2);      // shadow in the folds
      if (u === w - 1) c = mul(c, [0.75, 0.72, 0.7]);   // inner edge
      if (y >= 203) c = mul(c, [0.85, 0.83, 0.8]);       // hem
      b.set(4 + u, y, c); b.set(W - 5 - u, y, c);
    }
  }
  for (let y = 124; y < 130; y++) for (let u = 0; u < 29; u++) {
    const c = (u + y) % 3 === 0 ? tieLo : tie;          // twisted jute tieback
    b.set(4 + u, y, c); b.set(W - 5 - u, y, c);
  }
  const rod = C('#3e2b22');
  b.rect(2, 2, W - 4, 2, rod); b.rect(0, 1, 4, 4, rod); b.rect(W - 4, 1, 4, 4, rod);
  for (let x = 6; x < 58; x += 7) { b.rect(x, 3, 2, 3, rod); b.rect(W - 8 - (x - 6), 3, 2, 3, rod); }
}

function objects(b, C, info, christmas, newyear) {
  if (newyear) confetti(b, C, info);
  const shade = (x0, x1, y) => { b.hline(x0, x1, y, [30, 14, 8], 0.35); b.hline(x0 + 2, x1 + 2, y + 1, [30, 14, 8], 0.18); };   // where a thing stands on the sill
  shade(56, 84, 199);
  // stack of books, with the candle standing on it (Katie's layout, 2026-12-19)
  for (const [x, y, w, col] of [[56, 195, 28, '#8e3b35'], [58, 191, 25, '#3e5b6e'], [55, 187, 27, '#c9a04a']]) {
    b.rect(x, y, w, 4, C(col)); b.rect(x + w - 2, y + 1, 2, 2, C('#f2e8d2')); b.hline(x, x + w - 1, y, mix(C(col), [255, 255, 255], 0.2));
  }
  // the candle
  const wax = C('#f1e8d2'), waxLo = C('#d2c4a4');
  b.rect(62, 170, 7, 17, wax); b.rect(67, 170, 2, 17, waxLo);
  b.set(62, 171, waxLo); b.set(63, 172, wax); b.rect(62, 170, 1, 3, C('#e8dcc0'));
  b.set(65, 168, C('#2b2020')); b.set(65, 169, C('#2b2020'));
  quilt(b, C);
  if (newyear) { glasses(b, C, info.day, shade); info.treeLights = []; return; }
  // mug of cocoa with a little heart
  const mug = C('#ece2cf'), mugLo = C('#cbbfa8');
  shade(88, 101, 199);
  b.rect(88, 187, 13, 12, mug); b.rect(98, 187, 3, 12, mugLo);
  b.hline(88, 100, 187, C('#f8f1e3')); b.hline(89, 99, 188, C('#6b3f2a'));
  for (const [x, y] of [[101, 190], [102, 190], [103, 191], [103, 192], [103, 193], [103, 194], [102, 195], [101, 195]]) b.set(x, y, mugLo);
  for (const [x, y] of [[92, 191], [94, 191], [91, 192], [92, 192], [93, 192], [94, 192], [95, 192], [92, 193], [93, 193], [94, 193], [93, 194]]) b.set(x, y, C('#d0505a'));
  // a little pot beside the quilt: Christmas tree in December, a sprout otherwise
  const pot = C('#b5603c');
  shade(272, 283, 198);
  b.rect(272, 190, 12, 8, pot); b.rect(271, 189, 14, 2, C('#cf7a52')); b.rect(281, 191, 2, 6, C('#934a2d'));
  info.treeLights = [];
  if (christmas) {
    const g = C('#2f6a45'), gl = C('#4a8a5c');
    for (let i = 0; i < 22; i++) {
      const y = 167 + i, half = Math.min(Math.floor((i % 7) * 0.9 + Math.floor(i / 7) * 1.7), 9);
      for (let dx = -half; dx <= half; dx++) b.set(277 + dx, y, dx < 0 && i % 7 < 2 ? gl : g);
      if (i > 3 && i % 3 === 1) info.treeLights.push({ x: 277 + (i % 2 ? -1 : 1) * Math.floor(half * 0.6), y });
    }
    const star = C('#f5cf4f');
    for (const [x, y] of [[277, 163], [276, 164], [277, 164], [278, 164], [277, 165], [275, 164], [279, 164]]) b.set(x, y, star);
    // a gift
    const red = C('#b8333a'), gold = C('#e8c25a');
    shade(244, 256, 198);
    b.rect(244, 190, 13, 8, red); b.rect(249, 190, 3, 8, gold); b.hline(244, 256, 193, gold);
    for (const [x, y] of [[248, 188], [249, 189], [252, 189], [253, 188], [250, 189], [251, 189]]) b.set(x, y, gold);
  } else {
    const leaf = C('#6fae5a');
    b.rect(277, 180, 1, 9, C('#4f8a40'));
    disc(b, 273, 180, 3, leaf); disc(b, 281, 178, 3, leaf);
  }
}

function makeParticles(s) {
  const r = rng(3), out = [];
  if (s.weather === 'snow') {
    const n = Math.round(60 + 220 * s.intensity);
    for (let i = 0; i < n; i++) {
      const near = r() > 0.6;
      out.push({ x: r() * W, y: r() * 196, near, big: near && r() < 0.3, v: near ? 14 + r() * 9 : 6 + r() * 5, ph: r() * 6.28 });
    }
  } else if (s.weather === 'rain') {
    for (let i = 0; i < 150 * s.intensity + 30; i++) out.push({ x: r() * W, y: r() * 196, v: 150 + r() * 70, rain: true });
  }
  return out;
}

export function createScene(canvas) {
  const ctx = canvas.getContext('2d');   // GPU canvas: a software one (willReadFrequently) measured worse on the TV
  let s, L, info, parts, fire = null, prev = 0, frame = 0, shipAt = null;
  const r = rng(99);

  // Each frame starts from a still picture (outside, then glass, then room)
  // and changes only the pixels that move, in one pixel buffer that goes to
  // the canvas with a single putImageData. (Drawing them one fillRect at a
  // time cost the TV's small ARM cores about a quarter of their time.)
  const img = new ImageData(W, H), F = img.data;   // the frame
  let OUT, OV, STILL, SKY, lastSky = -1e9;                                // outside; glass+room overlay; the still frame
  const U = new Float32Array(W * H * 4);             // outside + movers, for pixels behind the glass
  const touched = new Uint8Array(W * H), dirty = [];

  function set(state) {
    s = state; L = light(s); info = {};
    if (s.hearth) return setHearth();
    fire = null;
    const out = drawOutside(s, L, info), glass = drawGlass(s, L), room = drawRoom(s, L, info);
    OUT = out.d;
    const ov = new Buf(); ov.d.set(glass.d);
    overInto(ov.d, room.d);
    OV = ov.d;
    const still = new Buf(); still.d.set(OUT);
    overInto(still.d, OV);
    STILL = still.d;
    if (info.aurora) { SKY = OUT.slice(); lastSky = -1e9; }
    for (const [move, d] of Object.entries(info.cat || {})) {   // the pixels each of the cat's moves changes
      const list = info.cat[move] = [], c = [0, 0, 0];
      for (let y = CAT.y; y < CAT.y + CAT.h; y++) for (let x = CAT.x; x < CAT.x + CAT.w; x++) {
        const i = (y * W + x) * 4, a = d[i + 3] / 255;
        for (let k = 0; k < 3; k++) c[k] = Math.round(d[i + k] * a + OUT[i + k] * (1 - a));
        if (Math.abs(c[0] - STILL[i]) + Math.abs(c[1] - STILL[i + 1]) + Math.abs(c[2] - STILL[i + 2]) > 6) list.push([i, ...c]);
      }
    }
    parts = makeParticles(s);
  }

  // The hearth's still pictures: the room lit by the fire at three strengths,
  // and the list of pixels where the fire shows (the sill's things stand in front).
  function setHearth() {
    const room = drawRoom(s, L, info), at = [];
    for (let y = HEARTH.y; y < HEARTH.y + HEARTH.h; y++) for (let x = HEARTH.x; x < HEARTH.x + HEARTH.w; x++)
      if (!room.d[(y * W + x) * 4 + 3]) at.push(y * W + x);
    const lit = [0.3, 0.36, 0.42].map(a => {
      const b = new Buf(); b.d.set(room.d);
      b.glow(240, 150, 260, hex('#ff9a45'), a * (1 - 0.45 * L.day));
      return b.d;
    });
    const mask = new Uint8Array(W * H); for (const p of at) mask[p] = 1;
    fire = { at, lit, mask, sheet: s.hearth, embers: fire ? fire.embers : Array.from({ length: 16 }, () => ember(r() * 120)) };
  }
  const ember = (up = 0) => ({ x: HEARTH.x + 50 + r() * (HEARTH.w - 100), y: 160 - up, v: 14 + r() * 18, ph: r() * 6.28, top: 36 + r() * 60 });
  const EMBER = ['#ffe08a', '#ffab3d', '#f0602a'].map(hex);
  function drawFire(t, dt) {
    const f = Math.floor(t / 125) % HEARTH.frames, S = fire.sheet;   // 8 of the 12 frames a second: a slower, softer flicker
    F.set(fire.lit[Math.min(2, hash(Math.floor(t / 250), 3) * 3 | 0)]);
    const ox = (f % HEARTH.cols) * HEARTH.w - HEARTH.x, oy = Math.floor(f / HEARTH.cols) * HEARTH.h - HEARTH.y;
    for (const p of fire.at) {
      const x = p % W, y = (p - x) / W, j = ((y + oy) * S.width + x + ox) * 4, i = p * 4;
      F[i] = S.data[j]; F[i + 1] = S.data[j + 1]; F[i + 2] = S.data[j + 2]; F[i + 3] = 255;
    }
    for (const e of fire.embers) {
      e.y -= e.v * dt;
      if (e.y < e.top) Object.assign(e, ember());
      const x = Math.round(e.x + Math.sin(t * 0.002 + e.ph) * 5), y = Math.round(e.y), k = (e.y - e.top) / (160 - e.top);
      if (fire.mask[y * W + x] && hash(Math.floor(t / 160), e.ph * 99) > 0.2) px(x, y, EMBER[k > 0.66 ? 0 : k > 0.33 ? 1 : 2]);
    }
  }

  // "over" for whole buffers: src drawn on top of dst (both straight alpha).
  function overInto(dst, src) {
    for (let i = 0; i < dst.length; i += 4) {
      const a = src[i + 3] / 255; if (!a) continue;
      if (a === 1) { dst[i] = src[i]; dst[i + 1] = src[i + 1]; dst[i + 2] = src[i + 2]; dst[i + 3] = 255; continue; }
      const da = dst[i + 3] / 255, oa = a + da * (1 - a);
      for (let k = 0; k < 3; k++) dst[i + k] = (src[i + k] * a + dst[i + k] * da * (1 - a)) / oa;
      dst[i + 3] = oa * 255;
    }
  }
  function blend(d, i, c, a) {
    const da = d[i + 3] / 255, oa = a + da * (1 - a);
    for (let k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * da * (1 - a)) / oa;
    d[i + 3] = oa * 255;
  }
  // A pixel behind the glass (stars, house lights, snow, rain).
  function back(x, y, c, a = 1) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const p = y * W + x, i = p * 4;
    if (!touched[p]) { touched[p] = 1; dirty.push(p); for (let k = 0; k < 4; k++) U[i + k] = OUT[i + k]; }
    blend(U, i, c, a);
  }
  // A pixel in front of everything (bulbs, candle, steam).
  function px(x, y, c, a = 1) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    blend(F, (y * W + x) * 4, c, a);
  }
  // Put the glass and room back over the pixels that moved behind them.
  function settle() {
    for (const p of dirty) {
      const i = p * 4, a = OV[i + 3] / 255;
      for (let k = 0; k < 4; k++) F[i + k] = U[i + k];
      if (a) blend(F, i, [OV[i], OV[i + 1], OV[i + 2]], a);
      touched[p] = 0;
    }
    dirty.length = 0;
  }

  const LH_FLASH = hex('#fff6d0'), WARM = hex('#ffe6b0'), GLOW = hex('#ffc860'), STEAM = [245, 240, 235], STAR = [235, 235, 255], WIRE = [40, 50, 40];
  const F_ROWS = [
    ['.y.', '.y.', 'yyy', 'ywy', 'ywy', '.o.'], ['..y', '.y.', 'yyy', 'ywy', 'ywy', '.o.'],
    ['y..', '.y.', 'yyy', 'ywy', 'oyo', '.o.'], ['...', '.y.', 'yyy', 'ywy', 'ywy', '.o.']];
  const FCOL = { y: hex('#ffd24a'), w: hex('#fff8e0'), o: hex('#ff8a2a') };

  function draw(t, dt) {
    frame++;
    if (fire) drawFire(t, dt); else drawWindow(t, dt);
    drawFront(t);
    ctx.putImageData(img, 0, 0);
  }

  // The northern lights go into the still pictures themselves, three times a second.
  function drawAurora(t) {
    if (t - lastSky < 330) return;
    lastSky = t;
    info.aurora.paint(t, (p, c, a) => {
      const i = p * 4, o = OV[i + 3] / 255;
      for (let k = 0; k < 3; k++) {
        const v = OUT[i + k] = SKY[i + k] + (c[k] - SKY[i + k]) * a;
        STILL[i + k] = v + (OV[i + k] - v) * o;
      }
    });
  }

  // Asleep: it breathes, and now and then an ear or the tail moves. When the
  // freighter's out there, it opens its eyes for a few seconds to check on it.
  function drawCat(t) {
    const show = list => { for (const [i, r, g, b] of list) { F[i] = r; F[i + 1] = g; F[i + 2] = b; } };
    const m = info.cat, slot = Math.floor(t / 7000), into = t % 7000;
    if (t % 3600 > 1900) show(m.breath);
    const what = hash(slot, 17);
    if (what < 0.35 && (into < 160 || (into > 330 && into < 500))) show(m.ear);
    else if (what > 0.7 && into < 1400) show(m.tail);
    if (shipAt && shipAt() && slot % 4 === 0 && into > 1500 && into < 6000 && !(into > 3600 && into < 3780)) show(m.eyes);
  }

  // The window: everything that moves behind the glass.
  function drawWindow(t, dt) {
    if (info.aurora) drawAurora(t);
    F.set(STILL);
    for (const st of info.stars) back(st.x, st.y, STAR, st.a * (0.6 + 0.4 * Math.sin(t * 0.002 + st.p)));
    // the lighthouse flashes once every five seconds
    const lh = info.lighthouse;
    if (lh.lit && t % 5000 < 500) {
      const k = 1 - (t % 5000) / 500;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -9; dx <= 9; dx++) {
        const d = Math.hypot(dx * 0.6, dy * 1.4);
        if (d < 3.2 && dith(lh.x + dx, lh.y + dy) < k * (1 - d / 3.2) + 0.1) back(lh.x + dx, lh.y + dy, LH_FLASH, 0.8 * k);
      }
      back(lh.x, lh.y, LH_FLASH); back(lh.x, lh.y + 1, LH_FLASH);
    }
    // the freighter, when ui.js says it's crossing
    const sp = shipAt && shipAt();
    if (sp) {
      const [a, z] = SHIP.path, n = SHIP.rows.length, len = SHIP.rows[0].length;
      const left = Math.round(sp.dir < 0 ? a + (z - a) * sp.f : z + (a - z) * sp.f);
      SHIP.rows.forEach((row, j) => {
        for (let i = 0; i < len; i++) {
          const c = info.shipPal[row[sp.dir < 0 ? i : len - 1 - i]]; if (!c) continue;
          const x = left + i, y = SHIP.water - n + 1 + j;
          if (x >= 0 && x < W && info.shipShows[y * W + x]) back(x, y, c);
        }
      });
      for (let k = 1; k <= 5; k++) {   // a little wake behind the stern
        const x = sp.dir < 0 ? left + len - 2 + k : left + 1 - k, y = SHIP.water + 1;
        if (x >= 0 && x < W && info.shipShows[y * W + x]) back(x, y, info.wake, 0.6 - k * 0.1);
      }
    }
    for (const l of info.roofLights) {
      const on = (Math.floor(t / 700) + l.i) % 3 !== 0;
      back(l.x, l.y, info.newyear ? GOLDS[l.i % GOLDS.length] : BULBS[l.i % BULBS.length], on ? 1 : 0.25);
    }

    const flake = mix(info.snow, [255, 255, 255], 0.5), farFlake = mix(info.snow, info.sky, 0.3);
    const rainCol = mix(hex('#7f8db0'), hex('#c4d0e0'), L.day);
    for (const p of parts) {
      p.y += p.v * dt;
      if (p.rain) {
        p.x += s.wind * 40 * dt;
        for (let k = 0; k < 4; k++) back(p.x - s.wind * k * 0.4, p.y - k, rainCol, 0.55);
      } else {
        p.x += s.wind * p.v * 0.8 * dt + Math.sin(t * 0.0015 + p.ph) * 0.15;
        const inLamp = info.lampOn && p.y > LAMP.y + 3 && Math.abs(p.x - LAMP.x) < (p.y - LAMP.y - 3) * 0.5;
        const c = inLamp ? WARM : p.near ? flake : farFlake;
        back(p.x, p.y, c, p.near ? 1 : 0.8);
        if (p.big) { back(p.x + 1, p.y, c); back(p.x, p.y + 1, c); back(p.x + 1, p.y + 1, c, 0.7); }
      }
      if (p.y > 197) { p.y = -3; p.x = r() * W; }
      if (p.x < -4) p.x += W + 8; else if (p.x > W + 4) p.x -= W + 8;
    }
    settle();
  }

  // In the room: the lights, the candle, the cocoa.
  function drawFront(t) {
    if (info.cat) drawCat(t);
    if (info.newyear) for (let i = 0; i < info.bulbs.length; i++) {   // new year: small gold fairy lights, each breathing on its own
      const { x, y } = info.bulbs[i], c = GOLDS[(i * 3 + (i >> 2)) % GOLDS.length], k = 0.62 + 0.38 * Math.sin(t * 0.0016 * (1 + (i % 4) * 0.3) + i * 2.1);
      px(x, y, c, 0.35 + 0.65 * k); px(x, y + 1, c, 0.45 + 0.55 * k);
      for (const [dx, dy] of [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2], [0, -1]]) px(x + dx, y + dy, c, 0.42 * k);
      for (const [dx, dy] of [[-2, 0], [2, 0], [-2, 1], [2, 1], [0, 3], [-1, 2], [1, 2]]) px(x + dx, y + dy, c, 0.16 * k);
    } else for (let i = 0; i < info.bulbs.length; i++) {
      const bl = info.bulbs[i], c = BULBS[bl.c];
      const on = Math.sin(t * 0.0019 * (1 + (i % 3) * 0.35) + i * 1.7) > -0.55;
      px(bl.x, bl.y, WIRE);
      const body = on ? c : mix(c, [20, 20, 30], 0.6);
      for (let j = 1; j <= 3; j++) { px(bl.x, bl.y + j, body); px(bl.x + 1, bl.y + j, body); }
      if (on) {
        for (const [dx, dy] of [[-1, 2], [2, 2], [0, 4], [1, 4], [0, 0], [1, 0]]) px(bl.x + dx, bl.y + dy, c, 0.35);
        for (const [dx, dy] of [[-2, 2], [3, 2], [0, 5], [1, 5]]) px(bl.x + dx, bl.y + dy, c, 0.15);
      }
    }
    for (let i = 0; i < info.treeLights.length; i++) {
      const tl = info.treeLights[i];
      if (hash(Math.floor(t / 450), i) > 0.3) px(tl.x, tl.y, BULBS[i % BULBS.length]);
    }

    // candle flame
    const fr = F_ROWS[Math.floor(hash(Math.floor(t / 110), 7) * 4)];
    fr.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') px(FLAME.x - 1 + i, FLAME.y + j, FCOL[ch]); }));
    const fl = 0.18 + 0.06 * Math.sin(t * 0.013);
    for (let dy = -4; dy <= 8; dy++) for (let dx = -5; dx <= 5; dx++) {
      const d = Math.hypot(dx, dy - 2); if (d > 2.5 && d < 6 && dith(FLAME.x + dx, FLAME.y + dy) < 0.5) px(FLAME.x + dx, FLAME.y + dy, GLOW, fl);
    }

    if (info.newyear) {   // champagne, and the odd glint in the confetti
      bubbles(px, t);
      for (const g of info.glints) if (Math.sin(t * 0.0013 + g.p) > 0.93) px(g.x, g.y, [255, 250, 220]);
      return;
    }
    // steam from the cocoa
    for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) {
      if ((i + (frame >> 1) + k) % 4 === 0) continue;
      const y = 185 - i * 1.4, x = 92 + k * 4 + Math.round(Math.sin(i * 0.5 - t * 0.003 + k * 2) * 1.5);
      px(x, y, STEAM, 0.32 * (1 - i / 14));
    }
  }

  // A plain 12 fps timer, not requestAnimationFrame: rAF wakes the page at the
  // screen's 60 Hz just to check the clock, which costs the TV real CPU.
  function tick() {
    const now = performance.now(), dt = prev ? Math.min(0.2, (now - prev) / 1000) : 0;
    prev = now; draw(now, dt);
    for (const fn of onFrame) fn();
    setTimeout(tick, Math.max(0, 1000 / 12 - (performance.now() - now)));
  }

  // Other things that move (the ticker tape) ride on this timer, so they add no frames of their own.
  const onFrame = [];
  return { set, start() { tick(); }, onFrame(fn) { onFrame.push(fn); }, ship(fn) { shipAt = fn; } };
}
