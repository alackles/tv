// New year decor (Katie's idea, 2026-12-30): gold fairy lights, a banner, northern
// lights, champagne, confetti, and a cat asleep on a quilt where the tree stood.
// scene.js calls these while it builds the room and draws its frames. The
// drawings follow Katie's reference pictures; the cat's coloring is the
// household's own late cat's.

import { W, hex, mix, mixf, hash, rng, dith, clamp } from './scene.js';

// Paper, foil and glass catch the fairy lights: less of the room's night tint.
const bright = (C, k) => h => mix(C(h), hex(h), k);

export const GOLDS = ['#ffd060', '#ffe7a6', '#ffbc48', '#fff3cf'].map(hex);

// ---------- the banner: HAPPY on one side of the window's bar, the year on the other ----------
const FONT = {   // brushy 7x9 letters, two pixels thick
  H: ['##...##', '##...##', '##...##', '##..###', '#######', '###..##', '##...##', '##...##', '##...##'],
  A: ['..###..', '.##.##.', '.##.##.', '##...##', '##...##', '#######', '#######', '##...##', '##...##'],
  P: ['#####..', '######.', '##..###', '##...##', '##..###', '######.', '####...', '##.....', '##.....'],
  Y: ['##...##', '##...##', '.##.##.', '.#####.', '..###..', '..##...', '..##...', '..##...', '..##...'],
  0: ['..###..', '.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.', '..###..'],
  1: ['..##...', '.###...', '####...', '..##...', '..##...', '..##...', '..##...', '######.', '######.'],
  2: ['.####..', '######.', '#...##.', '....##.', '...##..', '..##...', '.##....', '#######', '#######'],
  3: ['.####..', '######.', '....##.', '..###..', '..####.', '.....##', '##...##', '######.', '.####..'],
  4: ['...###.', '..####.', '.##.##.', '##..##.', '##..##.', '#######', '#######', '....##.', '....##.'],
  5: ['######.', '######.', '##.....', '#####..', '######.', '.....##', '##...##', '######.', '.####..'],
  6: ['..###..', '.###...', '##.....', '#####..', '######.', '##...##', '##...##', '.#####.', '..###..'],
  7: ['#######', '#######', '.....##', '....##.', '....##.', '...##..', '...##..', '..##...', '..##...'],
  8: ['..###..', '.#####.', '##...##', '.##.##.', '.#####.', '##...##', '##...##', '.#####.', '..###..'],
  9: ['..###..', '.#####.', '##...##', '##...##', '.######', '..#####', '.....##', '...###.', '..###..'],
};
const STAR = ['.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '..#######..', '.####.####.', '.##.....##.'];
const STARLET = ['...#...', '..###..', '#######', '.#####.', '.#####.', '.#...#.'];

function star(b, C, cx, cy, rows, main, edge) {
  const w = rows[0].length, h = rows.length, x0 = cx - (w >> 1), y0 = cy - (h >> 1);
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '#') return;
    const lit = Math.hypot(i - w / 2 + 1, j - h / 2 + 1) < w * 0.22;
    b.set(x0 + i, y0 + j, C(lit ? '#fff0bd' : j > h * 0.55 && (rows[j + 1]?.[i] ?? '.') !== '#' ? edge : main));
  }));
}
function ribbon(b, C, x, y, len, ph) {
  for (let k = 0; k < len; k++) {
    const dx = Math.round(1.6 * Math.sin(k * 0.55 + ph)), front = Math.cos(k * 0.55 + ph) > 0;
    b.hline(x + dx, x + dx + (front ? 2 : 1), y + k, C(front ? '#f4b0a6' : '#d58a84'));
  }
}
export function banner(b, room, year, hooks) {
  const C = bright(room, 0.55);
  const cord = C('#8f8a80'), top = 18, sag = 5, cw = 13, ch = 15, step = 17;
  for (const [xa, xb, word] of [[hooks[0], hooks[1], 'HAPPY'], [hooks[1], hooks[2], String(year)]]) {
    const at = x => { const t = (x - xa) / (xb - xa); return top + sag * 4 * t * (1 - t); };
    for (let x = xa; x <= xb; x++) b.set(x, Math.round(at(x)), cord);
    [...word].forEach((letter, n) => {
      const cx = (xa + xb) / 2 + (n - (word.length - 1) / 2) * step, y0 = at(cx), slope = at(cx + 0.5) - at(cx - 0.5);
      const paper = n % 2 ? '#f6ebcf' : '#d3bf9c', lo = n % 2 ? '#dfcfab' : '#b8a27d';
      for (let y = top - 3; y < top + sag + ch + 4; y++) for (let x = Math.floor(cx - cw); x <= cx + cw; x++) {   // each card hangs square to its bit of cord
        const u = x - cx + slope * (y - y0 - slope * (x - cx)), i = Math.round(u) + (cw >> 1), j = Math.round(y - y0 - slope * u);
        if (i < 0 || j < 0 || i >= cw || j >= ch || (j === ch - 1 && (i === 0 || i === cw - 1))) continue;   // soft lower corners
        const g = FONT[letter]?.[j - 3]?.[i - 3] === '#', edge = j === ch - 1 || i === cw - 1;
        b.set(x, y, C(g ? '#4a3826' : edge || hash(i + n * 31, j) > 0.92 ? lo : paper));
      }
    });
  }
  const [l, m, r] = hooks;
  ribbon(b, C, l - 4, 21, 15, 0.4); ribbon(b, C, l + 1, 21, 11, 2.4);
  ribbon(b, C, r + 2, 21, 15, 2.2); ribbon(b, C, r - 3, 21, 11, 0.2);
  star(b, C, l, 17, STAR, '#f7c843', '#d99a2b'); star(b, C, l - 7, 22, STARLET, '#eaa04a', '#c47a30');
  star(b, C, r, 17, STAR, '#f7c843', '#d99a2b'); star(b, C, r + 7, 22, STARLET, '#eaa04a', '#c47a30');
  star(b, C, m, 18, STAR, '#f7c843', '#d99a2b');
}

// ---------- champagne, where the cocoa was ----------
const FLUTES = [{ x: 88, y: 173 }, { x: 98, y: 175 }];   // left edge of the bowl, rim row
const FLUTE = ['g...g', 'g...g', 'g...g', 'g...g', 'gfffg', 'gLlmg', 'gLlmg', 'gLlmg', 'gLlmg', 'gLlmg', 'gLlmg', 'gLlmg', 'gLlmg', '.gmg.', '.gmg.', '..g..', '..g..', '..g..', '..g..', '..g..', '..g..', '..g..', '..g..', '..g..', '.ggg.', 'ggggg'];
// The kid's own: a real glass, just very small, with a little sparkling cider.
const CUP = { x: 109, y: 192 };
const TUMBLER = ['g....g', 'g....g', 'gffffg', 'gLllmg', 'gLllmg', 'gLllmg', 'gggggg'];
export function glasses(b, room, day, shade) {
  const C = bright(room, 0.6);
  for (const [x, y, k] of [[59, 186, 0], [75, 186, 3], [80, 190, 4], [57, 194, 5], [71, 186, 2]]) b.rect(x, y, 2, 1, C(PAPER[k]));   // confetti on the books
  const pal = { g: mix(C('#dfe9ee'), hex('#7f95ab'), day * 0.85),   // pale at night, a darker line against daytime snow
    f: C('#fff6df'), l: C('#f2c558'), L: C('#fbe19a'), m: C('#d49d38') };
  const draw = (rows, { x, y }, colors) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (colors[ch]) b.set(x + i, y + j, colors[ch], ch === 'g' ? 0.85 : 1);
    else if (ch === '.' && j < (rows === FLUTE ? 4 : 2) && i > 0 && i < row.length - 1) b.set(x + i, y + j, pal.g, 0.22);   // the empty top of the glass
  }));
  for (const f of FLUTES) { shade(f.x, f.x + 4, f.y + FLUTE.length); draw(FLUTE, f, pal); }
  shade(CUP.x, CUP.x + 5, CUP.y + TUMBLER.length); draw(TUMBLER, CUP, { ...pal, g: mix(pal.g, hex('#6f86a0'), 0.45 * (1 - day)) });   // thicker glass, so it shows against the snow
}
export function bubbles(px, t) {
  const c = [255, 250, 225];
  FLUTES.forEach((f, n) => {
    for (let k = 0; k < 3; k++) {   // up through the glass, from the point of the bowl
      const p = (t * 0.0045 + k * 3.4 + n * 1.3) % 10, y = f.y + 14 - Math.floor(p);
      px(f.x + (p < 2 ? 2 : 1 + (k + n) % 3), y, c, 0.85);
    }
    const p = (t * 0.003 + n * 4) % 11;   // and one that pops above the foam
    if (p < 3) px(f.x + 1 + n * 2, f.y + 3 - Math.floor(p), c, 0.7 - p * 0.15);
  });
  const p = (t * 0.003) % 7;   // the little glass fizzes too
  if (p < 3) px(CUP.x + 2 + (Math.floor(t * 0.003 / 7) % 2), CUP.y + 5 - Math.floor(p), c, 0.8);
}

// ---------- confetti ----------
const PAPER = ['#f2c14e', '#f2c14e', '#ffe39a', '#e48b86', '#8fb58a', '#7fb0c4', '#f4ead6', '#b79ac8'];
export function confetti(b, room, info) {
  const C = bright(room, 0.75);
  const r = rng(2027);
  info.glints = [];
  for (let i = 0; i < 120; i++) {
    const x = Math.round(48 + r() * 384), y = 196 + Math.floor(Math.pow(r(), 0.8) * 7), kind = r();
    const c = C(PAPER[r() * PAPER.length | 0]);
    b.set(x, y, c);
    if (kind > 0.5) b.set(x + 1, y, c); else if (kind > 0.35 && y > 196) b.set(x + 1, y - 1, c);
    b.set(x, y + 1, [0, 0, 0], 0.18);
    if (i % 5 === 0 && x > 122 && x < 290) info.glints.push({ x, y, p: r() * 6.28 });
  }
  for (const [x0, k, ph] of [[134, 3, 0], [206, 0, 2], [262, 5, 1]])   // curls of streamer
    for (let i = 0; i < 15; i++) b.set(x0 + i, 199 + Math.round(1.7 * Math.sin(i * 0.9 + ph)), C(PAPER[k]));
}

// ---------- the quilt and the cat ----------
const QUILT = { x0: 292, x1: 389, top: 194, fold: 203, hem: 212, patch: 8 };
const CLOTH = ['#8fa688', '#efe4cd', '#c98d72', '#dcb55c', '#8ea4b5', '#d9a3a0', '#efe4cd', '#a9bb9d'];
export function quilt(b, C) {
  const { x0, x1, top, fold, hem, patch } = QUILT;
  for (let x = x0; x < x1; x++) {
    const rise = Math.round(0.7 * Math.sin(x * 0.19) + (Math.min(x - x0, x1 - 1 - x) < 2 ? -2 : 0)), drop = Math.round(0.6 * Math.sin(x * 0.17 + 1));
    for (let y = top - rise; y < hem + drop; y++) {
      const px = Math.floor((x - x0) / patch), py = Math.floor((y - top + 4) / patch), u = (x - x0) % patch, v = (y - top + 4 + patch) % patch;
      const cloth = CLOTH[(px * 3 + (py + 1) * 5) % CLOTH.length], print = (px + py * 2 + 2) % 3;
      let c = hex(cloth);
      if (u === 0 || v === 0) c = mix(c, [70, 50, 45], 0.32);                                      // seams
      else if (print === 0 && u % 3 === 2 && v % 3 === 2) c = mix(c, [255, 255, 255], 0.5);      // dots
      else if (print === 1 && ((u >> 1) + (v >> 1)) % 2) c = mix(c, [255, 255, 255], 0.22);       // checks
      if (y >= hem + drop - 2 || x === x0 || x === x1 - 1) c = hex('#b56a55');                     // binding
      if (y === fold) c = mix(c, [255, 255, 255], 0.25);
      if (y > fold) c = mix(c, [40, 22, 30], 0.2 + 0.1 * (Math.sin(x * 0.17 + 1) > 0.2));
      b.set(x, y, C('#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')));
    }
    b.set(x, hem + drop, [0, 0, 0], 0.25);
  }
}

// The cat, 72x44, asleep with its chin on the quilt and one paw over the edge.
// Fur is laid as short tufts along the coat, in the colors of a photograph.
// pose: breath (0/1, the back rises a pixel), ear, tail, eyes (each 0/1);
// party: the new year's confetti. It came for the new year and stayed.
export const CAT = { x: 310, y: 168, w: 76, h: 46 };
const FUR = { ink: '#1f1917', dark: '#332823', brown: '#54443a', mid: '#705d4e', ginger: '#93603c', tan: '#ab9478', cream: '#d6c4a6', pink: '#c98d84' };
const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

export function cat(b, C, pose = {}) {
  const P = Object.fromEntries(Object.entries(FUR).map(([k, h]) => [k, C(h)]));
  const { x: X, y: Y, w, h } = CAT, lift = pose.breath ? 1 : 0;
  const put = (x, y, c) => b.set(X + x, Y + y, P[c]);
  // a part: a mask, a base color, and tufts running along (dx, dy)
  function part(inside, base, tufts, seed, dir, cols) {
    const m = new Set();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) { m.add(y * w + x); put(x, y, base(x, y)); }
    const r = rng(seed);
    for (let i = 0; i < tufts; i++) {
      const x = r() * w, y = r() * h, len = 2 + r() * 4, c = cols[r() * cols.length | 0], [dx, dy] = dir(x, y);
      for (let k = 0; k < len; k++) {
        const xx = Math.round(x + dx * k), yy = Math.round(y + dy * k);
        if (xx >= 0 && xx < w && m.has(yy * w + xx)) put(xx, yy, c);
      }
    }
    return m;
  }
  // shadow on the quilt
  for (let x = 2; x < 70; x++) for (let y = 29; y < 33; y++) if (inEll(x, y, 35, 29, 34, 4)) b.set(X + x, Y + y, [30, 15, 25], 0.35);

  // body: a big haunch at the left running down to the shoulders, shaggy along the back
  const back = (x, y) => {
    const s = hash(x >> 1, 7) * 1.8;
    return y < 31 && (inEll(x, y + (y < 18 ? lift : 0) - s * (y < 14 ? 1 : 0), 24, 18, 23, 15) || inEll(x, y + (y < 18 ? lift : 0) - s * (y < 14 ? 1 : 0), 40, 20, 15, 11.5));
  };
  part(back, (x, y) => y > 27 ? 'dark' : y < 9 ? 'mid' : 'brown', 520, 4, (x) => [-0.55, 0.85], ['dark', 'dark', 'brown', 'brown', 'mid', 'mid', 'ginger', 'ginger', 'tan']);
  // tabby bands over the back
  for (const bx of [12, 20, 28, 36]) for (let k = 0; k < 11; k++) for (let e = 0; e < 2; e++) {
    const x = Math.round(bx - k * 0.45 + e), y = Math.round(4 + Math.abs(bx - 22) * 0.12 + k - lift * (k < 9));
    if (back(x, y) && hash(x, y) > 0.15) put(x, y, 'dark');
  }
  // the thigh, picked out by its shadow
  const thigh = (x, y) => inEll(x, y, 17, 22, 12, 8.5);
  for (let y = 10; y < 31; y++) for (let x = 0; x < 40; x++) if (!thigh(x, y) && inEll(x, y, 18, 21.5, 12.8, 9.3) && x > 14) put(x, y, 'ink');
  part(thigh, () => 'brown', 420, 9, () => [-0.75, 0.6], ['mid', 'mid', 'ginger', 'tan', 'dark', 'brown', 'brown']);
  // hind paw
  part((x, y) => inEll(x, y, 34, 28.5, 5, 2.4), (x, y) => y < 28 ? 'tan' : 'mid', 0, 1, () => [0, 0], ['tan']);
  // tail: a plume along the front of the quilt, ringed
  for (let i = 0; i <= 60; i++) {
    const u = i / 60, x = 3 + u * 31, y = 25 + 6.5 * Math.sin(Math.min(1, u * 1.5) * 1.57) - (pose.tail ? Math.max(0, u - 0.7) * 11 : 0), rr = u > 0.9 ? 1.6 : 2.6;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.hypot(dx, dy) <= rr)
      put(Math.round(x + dx), Math.round(y + dy), u > 0.88 ? 'ink' : Math.floor(u * 14) % 3 === 0 ? 'dark' : dy < -1 ? 'tan' : dy > 1 ? 'brown' : 'mid');
  }
  // the foreleg, over the edge: first its shadow, then the leg, then a pale paw
  for (const layer of [0, 1]) for (let k = 0; k <= 40; k++) {
    const u = k / 40, x = 45 + 8 * Math.sin(u * 1.45), y = 24 + 16 * u, rr = (u > 0.86 ? 3.3 : 2.6) + (layer ? 0 : 1);
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (Math.hypot(dx, dy) <= rr)
      put(Math.round(x + dx), Math.round(y + dy), !layer ? 'ink' : u > 0.82 ? (dx > 2 ? 'tan' : 'cream') : Math.floor(u * 12) % 3 === 0 ? 'dark' : dx > 1 ? 'brown' : dx < -1 ? 'tan' : 'mid');
  }
  for (const x of [52, 54]) { put(x, 42, 'brown'); put(x, 43, 'brown'); }

  // ruff, then head
  part((x, y) => inEll(x, y, 49, 22, 7.5 + hash(y, 3) * 1.5, 8), () => 'mid', 200, 21, () => [-0.5, 0.8], ['tan', 'cream', 'brown', 'tan']);
  const head = (x, y) => inEll(x, y, 58, 20.5, 11, 9);
  const tri = (x, y, [ax, ay], [bx, by], [cx, cy]) => {
    const s = (px, py, qx, qy) => (x - qx) * (py - qy) - (px - qx) * (y - qy);
    const d1 = s(ax, ay, bx, by), d2 = s(bx, by, cx, cy), d3 = s(cx, cy, ax, ay);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  const eL = pose.ear ? [47, 7] : [49, 4], eR = [69, 6];
  for (let y = 0; y < 22; y++) for (let x = 40; x < w; x++) {
    if (tri(x, y, [48, 17], eL, [58, 12])) put(x, y, tri(x, y, [51, 15], [eL[0] + 1, eL[1] + 4], [55, 13]) ? 'pink' : 'dark');
    if (tri(x, y, [60, 12], eR, [69, 19])) put(x, y, tri(x, y, [63, 13], [eR[0] - 1, eR[1] + 4], [67, 17]) ? 'pink' : 'dark');
  }
  part(head, (x, y) => y > 24 ? 'tan' : y < 14 ? 'brown' : 'mid', 420, 33, (x) => [(x - 58) * 0.06, -0.7], ['ginger', 'tan', 'brown', 'mid', 'mid', 'mid']);
  for (let y = 12; y < 32; y++) for (let x = 44; x < 60; x++) if (!head(x, y) && inEll(x, y, 57.4, 21.2, 11.5, 9.6) && y > 17) put(x, y, 'dark');   // chin and cheek shadow
  for (const [x, y, n] of [[54, 12, 4], [57, 11, 6], [60, 11, 6], [63, 12, 4]]) for (let k = 0; k < n; k++) put(x, y + k, 'ink');   // the M
  for (const [x, y] of [[48, 21], [49, 21], [50, 22], [49, 24], [50, 24], [66, 22], [67, 21], [68, 21], [66, 24], [67, 24]]) put(x, y, 'dark');   // cheek stripes
  for (const [x, y, n] of [[56, 13, 6], [58, 12, 9], [59, 13, 9], [61, 14, 4], [50, 16, 2], [66, 16, 2]]) for (let k = 0; k < n; k++) put(x, y + k, 'ginger');   // the ginger blaze
  // muzzle, nose, mouth
  for (let y = 22; y < 30; y++) for (let x = 53; x < 64; x++) if (inEll(x, y, 58.5, 26, 4.6, 3.2)) put(x, y, 'cream');
  put(58, 23, 'pink'); put(59, 23, 'pink'); put(57, 23, 'pink'); put(58, 24, 'pink');
  put(58, 25, 'dark'); put(57, 26, 'dark'); put(59, 26, 'dark');
  // eyes
  if (pose.eyes) for (const x of [52, 62]) {
    for (let i = 0; i < 4; i++) { put(x + i, 18, 'ink'); put(x + i, 21, 'ink'); for (const y of [19, 20]) b.set(X + x + i, Y + y, i === 1 || i === 2 ? P.ink : C('#d9c257')); }
  } else for (const [x, y] of [[51, 19], [52, 20], [53, 21], [54, 21], [55, 20], [61, 20], [62, 21], [63, 21], [64, 20], [65, 19]]) put(x, y, 'ink');
  // a bit of confetti it hasn't noticed
  if (pose.party) { b.rect(X + 25, Y + 3 - lift, 2, 1, C('#f2c14e')); b.set(X + 14, Y + 7 - lift, C('#e48b86')); b.set(X + 60, Y + 11, C('#f2c14e')); }
}

// ---------- northern lights ----------
// Curtains of light made of upright streaks, brightest along the lower edge,
// after the pixel-art picture Katie sent: pink on the left, a green fold in the
// middle, teal on the right. Repainted three times a second into the still
// pictures the frames start from, so in between it costs nothing.
const SKY_H = 140, STRIPE = 3;
const smooth = v => v * v * (3 - 2 * v);
const CURTAIN = [
  { n: 90, h: 40, seed: 1, pal: ['#ffe9c9', '#ff9fc4', '#b56be0', '#6a4fd0'],
    at: (u, t) => [40 + u * 142, 62 + 30 * u + 5 * Math.sin(u * 7 + t * 0.35) + 2 * Math.sin(u * 17 - t * 0.5)], tall: u => 1 - 0.55 * u },
  { n: 44, h: 18, seed: 2, pal: ['#c9ffb0', '#2fdc84', '#12a892', '#1770c8'],
    at: (u, t) => [262 + u * 62, 62 - 26 * u + 4 * Math.sin(u * 5 + t * 0.4)], tall: u => 0.5 + Math.sin(u * 3.14) },
  { n: 110, h: 34, seed: 3, pal: ['#e6ffb8', '#3fe07c', '#0fae8c', '#1565b8'],
    at: (u, t) => [206 - 10 * u + (26 - 6 * u) * Math.sin(u * 8.4 + 0.6 + 0.25 * Math.sin(t * 0.22)), 20 + 80 * u + 2 * Math.sin(u * 9 + t * 0.4)], tall: u => 0.55 + 0.45 * u },
  { n: 74, h: 16, seed: 4, pal: ['#7df0d8', '#18b8b0', '#138cc4', '#2456c8'],
    at: (u, t) => [226 + u * 110, 104 - 16 * Math.sin(u * 2.6) + 2 * Math.sin(u * 9 - t * 0.4)], tall: u => 0.4 + Math.sin(u * 3.14) },
  { n: 96, h: 42, seed: 5, pal: ['#e2fbff', '#58dfe0', '#12a6d0', '#2466d8'],
    at: (u, t) => [296 + u * 146, 88 - 34 * smooth(u) + 6 * Math.sin(u * 8 + 1 - t * 0.35) + 2 * Math.sin(u * 19 + t * 0.5)], tall: u => 0.45 + 0.55 * u },
].map(c => ({ ...c, pal: c.pal.map(hex) }));

// sky: Float32 weight per pixel (0 = something's in front); lake: 1 where its water shows, from row lakeY.
export function createAurora(sky, lake, lakeY, strength) {
  const A = new Float32Array(W * SKY_H * 4), at = [];
  for (let p = 0; p < W * SKY_H; p++) if (sky[p] || lake[p]) at.push(p);
  function dot(x, y, c, a) {
    if (x < 0 || x >= W || y < 0 || y >= SKY_H) return;
    const i = (y * W + x) * 4, k = 1 - a;
    A[i] = A[i] * k + c[0] * a; A[i + 1] = A[i + 1] * k + c[1] * a; A[i + 2] = A[i + 2] * k + c[2] * a; A[i + 3] = A[i + 3] * k + a;   // premultiplied
  }
  return {
    // fn(p, color, alpha) for every pixel the lights fall on
    paint(ms, fn) {
      const t = ms / 1000; A.fill(0);
      for (const c of CURTAIN) {
        let last = null;
        for (let i = 0; i <= c.n; i++) {
          const u = i / c.n, [fx, fy] = c.at(u, t), col = Math.round(fx / STRIPE), y = Math.round(fy);
          if (last === col * 1000 + y) continue; last = col * 1000 + y;
          const k = t / 3 + hash(col, c.seed), k0 = Math.floor(k), n = hash(col * 7 + k0, c.seed + 50), m = hash(col * 7 + k0 + 1, c.seed + 50);
          const flick = n + (m - n) * smooth(k - k0), ends = Math.min(1, Math.min(u, 1 - u) * 6);
          const h = Math.round(c.h * c.tall(u) * (0.45 + 0.75 * flick) * (0.35 + 0.65 * ends)); if (h < 2) continue;
          const cap = 1 + Math.round(3 * flick * ends);
          for (let j = -2; j < h; j++) {
            const f = j / h, [q, a] = j < 0 ? [c.pal[3], 0.3] : j < cap ? [c.pal[0], 0.95 * ends] : f < 0.36 ? [c.pal[1], 0.85] : f < 0.68 ? [c.pal[2], 0.6] : [c.pal[3], 0.38];
            for (let dx = 0; dx < STRIPE; dx++) dot(col * STRIPE + dx, y - j, q, a);
          }
        }
      }
      const c = [0, 0, 0];
      for (const p of at) {
        let i = p * 4, w = sky[p] * strength;
        if (!w) {   // the lake: a streaky reflection of the sky above it
          const x = p % W, y = (p - x) / W, up = Math.max(0, lakeY - 6 - (y - lakeY) * 5 - (hash(x >> 2, y) * 10 | 0));
          i = (up * W + x) * 4; w = 0.42 * strength;
        }
        const a = A[i + 3];
        if (a) { c[0] = A[i] / a; c[1] = A[i + 1] / a; c[2] = A[i + 2] / a; }
        fn(p, c, a * w);
      }
    },
  };
}
