// The whiteboard's ink: one renderer shared by the phone pad and the TV.
// The remote serves this same file to the phone (tv/remote, /board/ink.js), so edit it here only.
//
// A board is a list of marks in the order they were made, in coordinates
// normalized to the board (x and y both 0..1; the board is always 2:3, portrait):
//   { k: 'line', c: 'black', p: [x0, y0, x1, y1, ...] }   c may be 'erase'
//   { k: 'text', c: 'blue', x, y, t: 'milk?' }            centered on x, y
// Strokes, not a picture, so the TV can draw it at its own resolution, tint it
// for the room's light, and draw a new board in stroke by stroke.

export const ASPECT = 2 / 3;   // width / height
export const COLORS = { black: '#1d1d22', red: '#d3343c', blue: '#2a5bd7', green: '#1d8a4a' };
export const LINE = 0.0375;    // line width, as a share of the board's width (0.05 until Acacia's 75%, 2026-12-19)
export const ERASER = 0.15;    // the eraser's, likewise: a thick white line
export const TEXT = 0.25;      // text height, as a share of the board's width
export const FONT = 'Patrick Hand';

export function loadFont(url) {
  if ([...document.fonts].some(f => f.family === FONT)) return document.fonts.load(`10px "${FONT}"`);
  const face = new FontFace(FONT, `url(${url})`);
  document.fonts.add(face);
  return face.load().catch(() => {});
}

// How much "ink" a board has, for drawing it in a bit at a time: one unit per
// point of a line, three per letter of text.
export function units(doc) {
  return doc.marks.reduce((n, m) => n + (m.k === 'line' ? m.p.length / 2 : m.t.length * 3), 0);
}

// Draw the board's ink into ctx (w × h canvas pixels), on a transparent canvas.
//   tint(hex) -> css color, for the room's light (default: as is)
//   upto: draw only this many units (for the draw-in), default all
//   crisp: snap every pixel to solid or empty, so the ink sits on a pixel grid
export function render(ctx, doc, w, h, { tint = c => c, upto = Infinity, crisp = false } = {}) {
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = ctx.lineJoin = 'round';
  let left = upto;
  for (const m of doc.marks) {
    if (left <= 0) break;
    const erase = m.c === 'erase';
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = erase ? '#000' : tint(COLORS[m.c] || COLORS.black);
    if (m.k === 'line') {
      const n = Math.min(m.p.length / 2, left); left -= m.p.length / 2;
      const lw = Math.max(1, (erase ? ERASER : LINE) * w);
      const X = i => m.p[2 * i] * w, Y = i => m.p[2 * i + 1] * h;
      ctx.lineWidth = lw;
      if (n === 1) { ctx.beginPath(); ctx.arc(X(0), Y(0), lw / 2, 0, 7); ctx.fill(); continue; }
      ctx.beginPath(); ctx.moveTo(X(0), Y(0));
      for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
      ctx.lineTo(X(n - 1), Y(n - 1));
      ctx.stroke();
    } else {
      const chars = Math.min(m.t.length, Math.ceil(left / 3)); left -= m.t.length * 3;
      ctx.font = `${TEXT * w}px "${FONT}"`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      const full = ctx.measureText(m.t).width;
      ctx.fillText(m.t.slice(0, chars), m.x * w - full / 2, m.y * h);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  if (crisp) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0;
    ctx.putImageData(img, 0, 0);
  }
}
