// The whiteboard on the sill (Acacia's idea, 2026-12-19): a small handheld
// dry-erase board in portrait, leaning against the window at the sill's right
// end, beside the little tree (Katie's layout; it first stood just right of the
// center bar). Either of them draws on it from the phone remote; tv/remote saves
// the board and pushes it here as board.json. The design is the mockup at
// hub/www/mockups/whiteboard/.
//
// The frame is pixel art on the scene's 480×270 grid. The ink is its own canvas
// on top, at twice that resolution (the panel lettering's grid), snapped solid.
// The page rereads board.json every few seconds; a changed board draws itself
// in, stroke by stroke. No file: the board stands blank.
import { roomColor } from './scene.js';
import { render, units, loadFont } from './ink.js';

const LEFT = 393;          // the board's left edge: right of the little tree, where the books stood (Katie's layout)
const FOOT = 200;          // the row its bottom edge stands on, a little forward on the sill
const [w, h] = [34, 51];   // the writing surface, 2:3
const INK = 2;             // ink pixels per scene pixel
const B = 3, T = 2;        // frame: 3px at the bottom, 2px at the top (it leans back, so the top is narrower)
const W = w + 2 * B, H = h + B + T + 1, X = LEFT, Y = FOOT - (h + B + T);
const READ_EVERY = 3000;

let L = { day: 1 }, doc = { marks: [] }, drawIn = null, lastText = null;

const box = document.createElement('div');
box.id = 'board';
box.style.cssText = 'position:absolute;left:0;top:0;width:480px;height:270px;pointer-events:none';
const frame = document.createElement('canvas'), ink = document.createElement('canvas');
frame.width = W; frame.height = H; ink.width = w * INK; ink.height = h * INK;
Object.assign(frame.style, { position: 'absolute', left: X + 'px', top: Y + 'px', width: W + 'px', height: H + 'px', imageRendering: 'pixelated' });
Object.assign(ink.style, { position: 'absolute', left: X + B + 'px', top: Y + T + 'px', width: w + 'px', height: h + 'px', imageRendering: 'pixelated' });
box.append(frame, ink);
// In front of the glass panels, behind Daughter's posters (they hang in front of the sill).
document.getElementById('stage').insertBefore(box, document.getElementById('daughter'));

function drawFrame() {
  const c = frame.getContext('2d'), C = hx => roomColor(hx, L);
  const px = (x, y, w_, h_, col) => { c.fillStyle = col; c.fillRect(x, y, w_, h_); };
  const bottom = h + B + T, half = Math.round(bottom / 2);   // above `half`, the sides step in by one
  c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(70,40,20,.3)'; c.fillRect(1, bottom, W - 2, 1);   // shadow on the sill
  const alu = C('#b9bfc5'), hi = C('#eef1f3'), side = C('#dfe3e6'), lo = C('#878e95');
  px(1, 0, W - 2, half, alu); px(0, half, W, bottom - half, alu);
  px(2, 0, W - 4, 1, hi);
  px(1, 1, 1, half - 1, side); px(0, half, 1, bottom - half - 1, side);
  px(W - 2, 1, 1, half - 1, lo); px(W - 1, half, 1, bottom - half - 1, lo);
  px(1, bottom - 1, W - 2, 1, lo);
  px(B, T, w, h, C('#fbfbf7'));                                         // the white surface
  px(B, T, w, 1, C('#e9e9e4'));
  for (let i = 0; i < 5; i++) px(B + w - 7 + i, T + 2 + i, 2, 1, C('#ffffff'));   // a faint gloss
}

const drawInk = upto => render(ink.getContext('2d'), doc, ink.width, ink.height,
  { tint: hx => roomColor(hx, L), upto, crisp: true });

// How much of board b is already up: the ink in the marks it shares, from the start, with a.
// Each send carries the whole board, so a board that was added to starts with the old one.
function shared(a, b) {
  let n = 0;
  for (let i = 0; i < Math.min(a.marks.length, b.marks.length); i++) {
    if (JSON.stringify(a.marks[i]) !== JSON.stringify(b.marks[i])) break;
    n += units({ marks: [a.marks[i]] });
  }
  return n;
}

// A new board draws itself in at 12 fps (the scene's rate): only what's new, the rest stays
// put. 1.5 to 5 s depending on how much is new. Nothing runs between boards.
function show(d, animate) {
  const from = shared(doc, d);
  doc = d; clearTimeout(drawIn); drawIn = null;
  if (!animate) return drawInk();
  const total = units(d), fresh = total - from;
  const secs = Math.min(5, Math.max(1.5, fresh / 90)), t0 = performance.now();
  const step = () => {
    const f = Math.min(1, (performance.now() - t0) / (secs * 1000));
    drawInk(from + f * fresh);
    drawIn = f < 1 ? setTimeout(step, 1000 / 12) : null;
  };
  step();
}

// The board that's up when the page loads just appears; any board after that draws itself in.
let loaded = false;
async function read() {
  const animate = loaded;
  loaded = true;
  let text;
  try { text = await (await fetch('board.json', { cache: 'no-store' })).text(); } catch (err) { return; }
  if (text === lastText) return;
  let d;
  try { d = JSON.parse(text); } catch (err) { return; }   // no file (a 404 page) or half a file: keep what's up
  if (!Array.isArray(d?.marks)) return;
  lastText = text;
  show(d, animate);
}

// ui.js calls this whenever the room's light changes.
window.boardLight = l => { L = l; drawFrame(); if (!drawIn) drawInk(); };

drawFrame();
loadFont('fonts/PatrickHand-Regular.ttf').then(read);
setInterval(read, READ_EVERY);
