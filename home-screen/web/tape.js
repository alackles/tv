// New York Timeless (alackles/nytl): a strip of ticker tape running across the clay wall under the sill,
// shown only on the screensaver (idle). Typed in a 5×7 teletype face drawn here,
// like the clock's own bitmap digits. The paper's fibers are baked into the strip,
// so the paper moves with the text.
//
// The canvas covers the wall from the sill's shadow (y 212) to the bottom of the
// screen. The tape comes out of a ticker machine on a little shelf at the right,
// so new letters appear where you start reading, and runs off the left edge.
//
// Options: size (dot size, 1 = thin tape), motion ('type' = a letter at a time, or 'smooth'),
// every (scene frames per letter: 2 at the scene's 12 fps = 6 letters a second), machine (false = a plain strip).
// It has no timer of its own: call frame() on every scene frame (scene.onFrame), so it adds no extra frames.

const F = {
  A: '01110 10001 10001 10001 11111 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110', D: '11100 10010 10001 10001 10001 10010 11100',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110', J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 10001 01010 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111', 3: '11111 00010 00100 00010 00001 10001 01110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  ' ': '00000 00000 00000 00000 00000 00000 00000',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000',
  "'": '01100 00100 01000 00000 00000 00000 00000', '"': '01010 01010 01010 00000 00000 00000 00000',
  '-': '00000 00000 00000 11111 00000 00000 00000', ':': '00000 01100 01100 00000 01100 01100 00000',
  ';': '00000 01100 01100 00000 01100 00100 01000', '!': '00100 00100 00100 00100 00100 00000 00100',
  '?': '01110 10001 00001 00010 00100 00000 00100', '&': '01100 10010 10100 01000 10101 10010 01101',
  '/': '00000 00001 00010 00100 01000 10000 00000', '(': '00010 00100 01000 01000 01000 00100 00010',
  ')': '01000 00100 00010 00010 00010 00100 01000', '$': '00100 01111 10100 01110 00101 11110 00100',
  '%': '11000 11001 00010 00100 01000 10011 00011', '+': '00000 00100 00100 11111 00100 00100 00000',
  '#': '01010 01010 11111 01010 11111 01010 01010',
  '*': '00000 00100 01110 11111 01110 00100 00000',   // the diamond between headlines
};
const GLYPH = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v.split(' ').map(r => [...r].map(Number))]));

// Wire copy is plain ASCII capitals: strip accents, straighten quotes, drop the rest.
function wire(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-').toUpperCase().replace(/[^A-Z0-9 .,'"\-:;!?&/()$%+#]/g, ' ');
}

// Tiny seeded random, so the paper's fibers and the ink's wear are the same every load.
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

const PAPER = [239, 229, 203], FIBER = [[228, 216, 186], [247, 240, 222]], EDGE_HI = [251, 246, 232], EDGE_LO = [214, 199, 165];
const INK = [43, 33, 52];
const TOP = 212;                    // the canvas's top edge in the scene (just under the sill's shadow)
const SLOT = 428;                   // where the tape leaves the machine's base

// Draw the ticker machine for one frame of its typewheel (0 or 1), in scene coordinates.
function machine(g, frame) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y - TOP, w, h); };
  const disk = (cx, cy, r, fill, rim) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y; if (d > r * r + r * 0.6) continue;
      R(cx + x, cy + y, 1, 1, d > (r - 1) * (r - 1) + r * 0.6 ? rim : fill);
    }
  };
  const wood = ['#a87550', '#8a5a3a', '#6b4429'], brass = ['#e6c676', '#c9a24a', '#8f6e2a'];

  // the shelf it sits on, with a bracket and a shadow on the wall
  R(420, 262, 56, 1, wood[0]); R(420, 263, 56, 2, wood[1]); R(420, 265, 56, 1, wood[2]);
  R(422, 266, 52, 1, 'rgba(0,0,0,.18)');
  R(447, 266, 6, 1, wood[1]); R(448, 267, 4, 1, wood[1]); R(449, 268, 2, 1, wood[2]);

  // the wooden base; the tape comes out of a slot in its left side
  R(468, 243, 1, 19, 'rgba(0,0,0,.2)');
  R(428, 241, 40, 21, '#553823'); R(428, 241, 40, 1, '#7a5236'); R(464, 242, 4, 20, '#3f2919');
  R(427, 243, 2, 15, '#24160f');
  R(428, 258, 40, 1, brass[1]); R(428, 259, 40, 1, brass[2]);
  R(441, 247, 14, 6, brass[1]); R(441, 247, 14, 1, brass[0]); R(441, 252, 14, 1, brass[2]);   // name plate
  for (const x of [443, 446, 449, 452]) R(x, 249, 2, 2, brass[2]);                         // its engraving, too small to read

  // the works, seen through the glass
  R(443, 234, 2, 7, '#efe5cb');                       // tape coming down from the typewheel into the base
  R(447, 229, 2, 11, brass[2]);                       // post
  disk(448, 227, 6, brass[1], brass[2]);              // typewheel
  if (frame) { R(445, 224, 1, 1, brass[2]); R(451, 230, 1, 1, brass[2]); R(451, 224, 1, 1, brass[2]); R(445, 230, 1, 1, brass[2]); }
  else { R(448, 222, 1, 3, brass[2]); R(448, 230, 1, 3, brass[2]); R(443, 227, 3, 1, brass[2]); R(451, 227, 3, 1, brass[2]); }
  R(447, 226, 2, 2, brass[0]);
  disk(440, 233, 2, '#2b2134', '#2b2134'); R(439, 232, 1, 1, '#5a4c66');                     // ink roller
  R(454, 232, 3, 8, '#4a2424'); R(458, 232, 3, 8, '#4a2424');                                  // the magnet's coils
  R(454, 232, 3, 1, '#b0683a'); R(458, 232, 3, 1, '#b0683a');
  R(453, frame ? 231 : 230, 9, 1, '#4b4b55');                                                  // armature: it strikes on each letter

  // the glass bell over it, in a brass ring
  const rows = { 214: [440, 455], 215: [437, 458], 216: [435, 460], 217: [434, 461], 218: [433, 462] };
  for (let y = 214; y <= 238; y++) {
    const [a, b] = rows[y] || [432, 463];
    R(a, y, b - a + 1, 1, 'rgba(225,238,242,.16)');
    R(a, y, 1, 1, 'rgba(236,246,248,.6)'); R(b, y, 1, 1, 'rgba(236,246,248,.45)');
    if (y === 214) R(a, y, b - a + 1, 1, 'rgba(236,246,248,.6)');
  }
  R(435, 220, 1, 13, 'rgba(255,255,255,.6)'); R(436, 218, 2, 1, 'rgba(255,255,255,.6)'); R(458, 222, 1, 3, 'rgba(255,255,255,.35)');
  R(431, 239, 34, 1, brass[0]); R(431, 240, 34, 1, brass[2]);
}

// A copy of a layer with the room's light on it, keeping its transparency.
function tinted(src, color) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0);
  return c;
}

export function createTape(canvas, items, opts = {}) {
  const s = opts.size || 1;                         // dot size in native px
  const ADV = 6 * s, PAD_T = 2 + s, H = 7 * s + 2 * PAD_T + 1;   // advance per letter; tape height (+1 for its shadow)
  const W = canvas.width, CH = 270 - TOP;
  const withMachine = opts.machine !== false;
  canvas.height = CH; canvas.style.height = CH + 'px'; canvas.style.top = TOP + 'px';
  const tapeY = withMachine ? 244 - TOP : Math.round((CH - H) / 2);   // with the machine: level with its slot
  const end = withMachine ? SLOT : W;
  const ctx = canvas.getContext('2d');

  // One long strip: every headline, a diamond between each. Typed once, scrolled forever.
  const text = items.map(wire).join('   *   ') + '   *   ';
  const len = text.length * ADV;
  const strip = new ImageData(len, H);
  const r = rng(1903);
  const put = (x, y, c, a = 255) => { const i = (y * len + x) * 4; strip.data.set([c[0], c[1], c[2], a], i); };
  for (let x = 0; x < len; x++) {
    for (let y = 0; y < H - 1; y++) {
      const f = r(); put(x, y, f < 0.05 ? FIBER[0] : f > 0.97 ? FIBER[1] : PAPER);
    }
    put(x, 0, EDGE_HI); put(x, H - 2, EDGE_LO); put(x, H - 1, [0, 0, 0], 60);   // top edge, bottom edge, shadow on the wall
  }
  [...text].forEach((ch, n) => {
    const g = GLYPH[ch] || GLYPH[' '];
    const wear = r() * 0.5;   // some letters strike lighter than others, like a typewheel
    for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) {
      if (!g[gy][gx]) continue;
      const a = r() < 0.06 ? 0.45 : 1 - wear * 0.4;
      for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
        const x = n * ADV + gx * s + dx, y = PAD_T + gy * s + dy, i = (y * len + x) * 4;
        for (let k = 0; k < 3; k++) strip.data[i + k] = Math.round(strip.data[i + k] * (1 - a) + INK[k] * a);
      }
    }
  });
  const stripCv = document.createElement('canvas'); stripCv.width = len; stripCv.height = H;
  stripCv.getContext('2d').putImageData(strip, 0, 0);
  const frames = [0, 1].map(f => {
    const c = document.createElement('canvas'); c.width = W; c.height = CH;
    if (withMachine) machine(c.getContext('2d'), f);
    return c;
  });

  let lit = { strip: stripCv, frames }, n = 0, on = false, count = 0;
  // Start so the tape's first letter has just come out of the machine.
  let x = ((opts.offset || 0) - end) % len; if (x < 0) x += len;
  const smooth = opts.motion === 'smooth';
  const step = smooth ? 1 : ADV, every = opts.every || (smooth ? 1 : 2);

  function draw() {
    ctx.clearRect(0, 0, W, CH);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, end, CH); ctx.clip();
    for (let at = -(x % len); at < end; at += len) ctx.drawImage(lit.strip, at, tapeY);
    ctx.restore();
    ctx.drawImage(lit.frames[n & 1], 0, 0);
  }
  return {
    light(color) { lit = { strip: tinted(stripCv, color), frames: frames.map(f => tinted(f, color)) }; draw(); },
    run(v) { on = v; },
    frame() { if (!on || ++count % every) return; x = (x + step) % len; n++; draw(); },
  };
}
