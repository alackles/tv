// Glass panels on the window panes, which the panels' text sits on: white,
// a little see-through, with crisp pixel-rounded edges. Each view has its own
// set; switching views dissolves one into the other pixel by pixel (slowly
// when going idle: the panels clear off the glass).

import { W, H } from './scene.js';

// Where the frost goes in each view: [x0, y0, x1, y1] inside a pane.
export const PATCHES = {
  // grouped around the point where the panes meet (240, 98)
  home: [[79, 40, 230, 91], [250, 40, 401, 91], [79, 105, 230, 166], [250, 105, 401, 166]],
  daughter: [[69, 36, 230, 91], [250, 36, 411, 91]],
  more: [], idle: [],
};

function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const B8 = (() => {   // 8×8 Bayer matrix, for a crunchy dissolve order
  const m = [[0]];
  let a = m;
  for (let n = 1; n < 8; n *= 2) a = [...a.map(r => [...r.map(v => 4 * v), ...r.map(v => 4 * v + 2)]), ...a.map(r => [...r.map(v => 4 * v + 3), ...r.map(v => 4 * v + 1)])];
  return a.map(r => r.map(v => (v + 0.5) / 64));
})();

// The order pixels appear in: mostly Bayer, roughened with noise.
const ORDER = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ORDER[y * W + x] = 0.65 * B8[y & 7][x & 7] + 0.35 * hash(x + 911, y + 37);

function paint(patches, day) {
  const img = new ImageData(W, H), d = img.data;
  const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const fill = mixc([238, 233, 228], [250, 251, 252], day);   // lamplit at night, white by day
  const rim = [255, 255, 255];
  const notch = [2, 1];                                          // pixel-rounded corners
  for (const [x0, y0, x1, y1] of patches) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dy = Math.min(y - y0, y1 - 1 - y), dx = Math.min(x - x0, x1 - 1 - x);
      if (dy < notch.length && dx < notch[dy]) continue;
      const edge = dx === 0 || dy === 0 || (dy < notch.length && dx === notch[dy]) || (dx < notch.length && dy === notch[dx]);
      const i = (y * W + x) * 4, c = edge ? rim : fill;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = (edge ? 0.95 : 0.74) * 255;
    }
  }
  return img;
}

export function createFrost(canvas) {
  const ctx = canvas.getContext('2d');
  const out = new ImageData(W, H);
  let view = 'home', day = 0, shown = null, from = null, to = null, t0 = 0, dur = 0;

  function frame(now) {
    const p = Math.min(1, (now - t0) / dur), o = out.data, a = from.data, b = to.data;
    for (let i = 0, j = 0; i < ORDER.length; i++, j += 4) {
      const src = ORDER[i] < p ? (b[j + 3] ? b : null) : (a[j + 3] ? a : null);
      if (src) { o[j] = src[j]; o[j + 1] = src[j + 1]; o[j + 2] = src[j + 2]; o[j + 3] = src[j + 3]; }
      else o[j + 3] = 0;
    }
    ctx.putImageData(out, 0, 0);
    if (p < 1) requestAnimationFrame(frame); else shown = to;
  }

  return {
    // Repaint for new light (no animation).
    light(newDay) { day = newDay; shown = paint(PATCHES[view], day); ctx.putImageData(shown, 0, 0); },
    // Move to a view's frost, dissolving over ms.
    view(v, ms) {
      if (v === view && shown) return;
      view = v; from = shown || new ImageData(W, H); to = paint(PATCHES[v], day);
      t0 = performance.now(); dur = ms; requestAnimationFrame(frame);
    },
    jump(v) { view = v; shown = paint(PATCHES[v], day); ctx.putImageData(shown, 0, 0); },
  };
}
