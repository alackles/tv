// The whiteboard pad: draw on the little board on Windowsill's sill.
// Four colors and an eraser (a thick white line), picked the same way; text is
// typed, then tapped into place. "Put it on the TV" sends the whole board; the
// server saves it, keeps it in the scrapbook, and pushes it to the TV, where it
// draws itself in. The renderer and font are Windowsill's own (/board/...).
import { render, loadFont, ASPECT } from "/board/ink.js";

const $ = (s) => document.querySelector(s);
const sheet = $("#board-sheet"), pad = $("#pad"), ctx = pad.getContext("2d");
const area = $(".board-area");
let doc = { v: 1, marks: [] }, color = "black", line = null, placing = null;
const hint = (t) => { $("#board-hint").textContent = t; };
const tap = () => { if (typeof buzz === "function") buzz(); };   // app.js's haptics

// ---------- open and close ----------

async function open() {
  sheet.hidden = false;
  hint(""); placing = null; typing(false);
  fit();
  try {
    doc = await (await fetch("/api/board", { cache: "no-store" })).json();   // whatever's on the TV now
  } catch {
    doc = { v: 1, marks: [] };
    hint("couldn't load the board from church");
  }
  draw();
}
$("#open-board").addEventListener("click", open);
$("#board-close").addEventListener("click", () => { $("#board-textin").blur(); sheet.hidden = true; });

// The pad is as big as fits, at the board's 2:3.
function fit() {
  if (sheet.hidden) return;
  const r = area.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const h = Math.min(r.height, r.width / ASPECT), w = h * ASPECT;
  pad.style.width = `${w}px`; pad.style.height = `${h}px`;
  pad.width = Math.round(w * dpr); pad.height = Math.round(h * dpr);
  draw();
}
addEventListener("resize", fit);

const draw = () => render(ctx, doc, pad.width, pad.height);

// ---------- drawing ----------

const at = (e) => {
  const r = pad.getBoundingClientRect();
  return [+((e.clientX - r.left) / r.width).toFixed(4), +((e.clientY - r.top) / r.height).toFixed(4)];
};
pad.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const [x, y] = at(e);
  if (placing) {
    doc.marks.push({ k: "text", c: color === "erase" ? "black" : color, x, y, t: placing });
    placing = null; hint(""); draw(); return;
  }
  pad.setPointerCapture(e.pointerId);
  line = { k: "line", c: color, p: [x, y] };
  doc.marks.push(line);
  draw();
});
pad.addEventListener("pointermove", (e) => {
  if (!line) return;
  for (const ev of e.getCoalescedEvents?.() || [e]) {
    const [x, y] = at(ev), n = line.p.length;
    if (Math.hypot(x - line.p[n - 2], y - line.p[n - 1]) > 0.005) line.p.push(x, y);
  }
  draw();
});
for (const ev of ["pointerup", "pointercancel"]) pad.addEventListener(ev, () => { line = null; });

for (const sw of document.querySelectorAll(".sw")) {
  sw.addEventListener("click", () => {
    color = sw.dataset.c; tap();
    document.querySelectorAll(".sw").forEach((b) => b.classList.toggle("on", b === sw));
  });
}

// ---------- text: type it, then tap where it goes ----------

function typing(on) {
  $("#board-textrow").hidden = !on;
  $("#board-colors").hidden = on;
  if (on) $("#board-textin").focus();   // inside the tap, so the keyboard opens
}
$("#board-text").addEventListener("click", () => typing($("#board-textrow").hidden));
$("#board-textrow").addEventListener("submit", (e) => {
  e.preventDefault();
  const t = $("#board-textin").value.trim();
  $("#board-textin").blur(); typing(false);
  if (!t) return;
  placing = t; $("#board-textin").value = "";
  hint("tap the board where it goes");
});

// ---------- send ----------

// A picture of it for the scrapbook (white behind the ink), and whether it has any ink at all.
function picture() {
  const c = document.createElement("canvas");
  c.width = 400; c.height = Math.round(400 / ASPECT);
  const g = c.getContext("2d");
  render(g, doc, c.width, c.height);
  const a = g.getImageData(0, 0, c.width, c.height).data;
  let blank = true;
  for (let i = 3; i < a.length; i += 4) if (a[i]) { blank = false; break; }
  g.globalCompositeOperation = "destination-over";
  g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, c.width, c.height);
  return { png: c.toDataURL("image/png"), blank };
}

$("#board-done").addEventListener("click", async () => {
  const btn = $("#board-done");
  btn.disabled = true; tap();
  try {
    const { png, blank } = picture();
    const res = await fetch("/api/board", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doc, png, blank }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail ?? `Error ${res.status}`);
    const { on_tv } = await res.json();
    hint(on_tv ? "on the TV ✓" : "saved · it'll go up when the TV is back");
    setTimeout(() => { sheet.hidden = true; }, on_tv ? 700 : 1800);
  } catch (err) {
    hint(err.message.startsWith("Failed") ? "couldn't reach church" : err.message);
  } finally {
    btn.disabled = false;
  }
});

loadFont("/board/font.ttf").then(draw);
