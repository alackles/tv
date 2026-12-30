// The home screen. Drawing and layout are the settled mockup's
// (www/mockups/tv-home); what's new here is config.json, the live clock and
// weather, the idle timer, and the Android bridge (window.TV) for opening apps.
import { createScene, light, roomColor, HEARTH } from './scene.js';
import { createFrost } from './frost.js';
import { createTape } from './tape.js';

const $ = s => document.querySelector(s);
const stage = $('#stage');
const CFG = await (await fetch('config.json', { cache: 'no-store' })).json();
// This household's real values (name, posters, location), gitignored. Each top-level key replaces config.json's.
try {
  const r = await fetch('config.local.json', { cache: 'no-store' });
  if (r.ok) Object.assign(CFG, await r.json());
} catch (err) {}

// ---------- state ----------
const now0 = new Date();
const S = {
  hour: now0.getHours() + now0.getMinutes() / 60, sunrise: 7.3, sunset: 16.4,
  weather: 'cloudy', desc: '', tempF: 40, wind: 0.2, tomorrow: '', live: true,
  holiday: 'none', wall: CFG.room.wall, dock: CFG.room.dock, curtain: CFG.room.curtain,
};
const CLOUD = { clear: 0.05, cloudy: 0.55, snow: 0.9, rain: 0.95, fog: 0.8 };
const sceneState = () => ({
  ...S, cloud: CLOUD[S.weather], intensity: S.weather === 'snow' || S.weather === 'rain' ? 0.7 : 0,
  ground: S.tempF <= 40 ? 'snow' : 'grass',
});

// Which holiday's decorations are up: the first config range containing today ("MM-DD", may wrap the new year).
function holidayFor(d) {
  const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const h = (CFG.holidays || []).find(h => h.from <= h.to ? md >= h.from && md <= h.to : md >= h.from || md <= h.to);
  return h ? h.name : 'none';
}
S.holiday = holidayFor(now0);

// The new year banner's year, or null. It comes down before the rest of the decorations:
// "banner" in the holiday's config is its last day.
function bannerFor(d) {
  const md = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const h = (CFG.holidays || []).find(h => h.name === 'newyear');
  if (!h || !h.banner || !(md >= h.from || md <= h.banner)) return null;
  return d.getFullYear() + (d.getMonth() > 5 ? 1 : 0);
}
S.banner = bannerFor(now0);

// The hearth: a fireplace instead of the window, on the days config's "hearth" names
// ({ "sheet", "from", "to" }; the sheet comes from tools/hearth.py). ?hearth=1 previews
// it, ?hearth=0 turns it off. No sheet, or one that won't load: the window stays.
const hearthDay = d => {
  const h = CFG.hearth, force = new URLSearchParams(location.search).get('hearth');
  if (!h) return false;
  if (force !== null) return force === '1';
  const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return md >= h.from && md <= h.to;
};
let hearthSheet = null;
async function loadHearth(d) {
  if (!hearthDay(d)) return null;
  if (!hearthSheet) try {
    const im = new Image(); im.src = CFG.hearth.sheet; await im.decode();
    if (im.width !== HEARTH.w * HEARTH.cols || im.height !== HEARTH.h * HEARTH.frames / HEARTH.cols) throw new Error(`sheet is ${im.width}x${im.height}`);
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
    hearthSheet = c.getImageData(0, 0, im.width, im.height);
  } catch (err) { console.warn('hearth:', err.message); }
  return hearthSheet;
}
S.hearth = await loadHearth(now0);

// ---------- pixel icons ----------
function drawMap(cv, rows, pal, ox = 0, oy = 0) {
  const c = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(ox + x, oy + y, 1, 1); } }));
}
const ICONS = {
  plex: { w: 9, h: 11, pal: { o: '#e5a00d' }, rows: ['ooo......', '.ooo.....', '..ooo....', '...ooo...', '....ooo..', '.....ooo.', '....ooo..', '...ooo...', '..ooo....', '.ooo.....', 'ooo......'] },
  youtube: { w: 16, h: 11, pal: { R: '#ff2a3c', W: '#ffffff' }, rows: ['.RRRRRRRRRRRRRR.', 'RRRRRRRRRRRRRRRR', 'RRRRRRWRRRRRRRRR', 'RRRRRRWWRRRRRRRR', 'RRRRRRWWWRRRRRRR', 'RRRRRRWWWWRRRRRR', 'RRRRRRWWWRRRRRRR', 'RRRRRRWWRRRRRRRR', 'RRRRRRWRRRRRRRRR', 'RRRRRRRRRRRRRRRR', '.RRRRRRRRRRRRRR.'] },
  spotify: { w: 13, h: 13, pal: { G: '#1ed760', K: '#191414' }, rows: ['....GGGGG....', '..GGGGGGGGG..', '.GGGGGGGGGGG.', '.GKKKKKKKGGG.', 'GGGGGGGGGKKGG', 'GGKKKKKKKGGGG', 'GGGGGGGGGKGGG', 'GGGKKKKKKGGGG', '.GGGGGGGGKGG.', '.GGGGGGGGGGG.', '..GGGGGGGGG..', '....GGGGG....', '.............'] },
};
const WX = {
  snow: { pal: { w: '#5b8fb8' }, rows: ['.....w.....', '..w..w..w..', '...w.w.w...', '....www....', '.w..www..w.', 'wwwwwwwwwww', '.w..www..w.', '....www....', '...w.w.w...', '..w..w..w..', '.....w.....'] },
  clear: { pal: { y: '#e8a91c' }, rows: ['.....y.....', '.y.......y.', '....yyy....', '...yyyyy...', '..yyyyyyy..', 'y.yyyyyyy.y', '..yyyyyyy..', '...yyyyy...', '....yyy....', '.y.......y.', '.....y.....'] },
  moon: { pal: { m: '#c9a43c' }, rows: ['....mmm....', '...mm......', '..mm.......', '.mmm.......', '.mmm.......', '.mmm.......', '.mmmm......', '..mmmm...m.', '...mmmmmmm.', '....mmmmm..', '...........'] },
  cloudy: { pal: { o: '#5f6f86', w: '#cfdae6', s: '#9fb0c4' }, rows: ['...........', '...........', '....ooo....', '..oowwwo...', '.owwwwwwoo.', 'owwwwwwwwwo', 'owwwwwwwwwo', 'osswwwwwsso', '.ooooooooo.', '...........', '...........'] },
  rain: { pal: { c: '#8a9ab0', b: '#4f86c6' }, rows: ['....ccc....', '..cccccc...', '.ccccccccc.', 'ccccccccccc', '.cccccccccc', '...........', '.b..b..b...', 'b..b..b....', '...........', '..b..b..b..', '.b..b..b...'] },
  fog: { pal: { f: '#9aa3ad' }, rows: ['...........', '.fffffffff.', '...........', 'fffffff....', '...........', '..fffffffff', '...........', '.ffffffff..', '...........', 'ffffff.....', '...........'] },
};
function gearIcon(cv) {
  const c = cv.getContext('2d'); c.fillStyle = '#3a2b29';
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const dx = x - 5, dy = y - 5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (r > 1.6 && (r <= 3.4 || (r <= 5.2 && Math.cos(8 * a) > 0.35))) c.fillRect(x, y, 1, 1);
  }
}
// The dish towel at the end of the row: select it to wipe the glass clear (idle).
// Sage gingham like the curtains, in a finer check; tinted by the room's light.
const towels = [];
function drawTowel(cv, L) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  const col = h => roomColor(h, L);
  const [dark, mid, light, edge] = ['#8fa688', '#c9d3c0', '#f0ebe0', '#6f8569'].map(col);
  c.clearRect(0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y === H - 1 && x % 2) continue;                           // fringe
    const a = (x >> 1) & 1, b = ((y - 3) >> 1) & 1;
    let f = y < 3 ? light : a && b ? dark : a || b ? mid : light;  // folded top band, then gingham
    if (y === H - 4 || y === H - 3) f = dark;                      // woven stripe near the hem
    if (x === 0 || x === W - 1 || y === 2) f = edge;               // edges and the fold line
    c.fillStyle = f; c.fillRect(x, y, 1, 1);
  }
}
function logSign(cv) {
  const c = cv.getContext('2d'), W = 76, H = 30;
  const p = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  for (let y = 2; y < H - 2; y++) for (let x = 0; x < W; x++) {
    const e = (x < 4 || x > W - 5) ? Math.abs(y - 15) > 11 - Math.min(x, W - 1 - x) * 1.5 : false;
    if (e) continue;
    let col = (y + Math.floor(x / 9)) % 5 === 0 ? '#7a4a30' : '#9a6440';
    if (y === 2 || y === 3) col = '#b97d52';
    if (y >= H - 5) col = '#6e4229';
    p(x, y, col);
  }
  for (let y = 4; y < H - 4; y++) { p(1, y, '#c9955f'); p(2, y, (y % 3) ? '#b88552' : '#8f5c38'); p(W - 2, y, '#c9955f'); }
  for (const [x, y] of [[3, 2], [4, 2], [5, 1], [6, 2], [7, 3], [8, 2], [W - 9, 2], [W - 8, 1], [W - 7, 2], [W - 6, 2], [W - 5, 3], [10, 27], [11, 27], [W - 12, 27]]) p(x, y, '#6faa4f');
  for (const [x, y] of [[5, 2], [7, 2], [W - 8, 2], [W - 6, 3]]) p(x, y, '#9fd07a');
}

// Big clock digits: a 5×7 bitmap font, each dot drawn 3 pixels square.
const DIGITS = {
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], 1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'], 3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], 9: ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ':': ['.', '#', '#', '.', '#', '#', '.'],
};
function drawClock(cv, text) {
  const D = 3, glyphs = [...text].map(ch => DIGITS[ch]);
  const w = glyphs.reduce((s, g) => s + g[0].length * D + D, -D);
  cv.width = w + 2; cv.height = 7 * D + 2; cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
  const c = cv.getContext('2d');
  let x = 0;
  for (const g of glyphs) {
    g.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== '#') return;
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + i * D, j * D + 1, D, D);   // etched highlight
      c.fillStyle = '#1f2a44'; c.fillRect(x + i * D, j * D, D, D);
    }));
    x += g[0].length * D + D;
  }
}

// ---------- the dock and more ----------
const DOCK = [
  { id: 'daughter', kind: 'sign' },
  ...CFG.dock,
  { id: 'more', label: 'more', bg: '#5e4b66', fg: '#f7efdf', icon: 'more' },
  { id: 'settings', kind: 'gear', label: 'Settings' },
  { id: 'towel', kind: 'towel', label: 'clear the glass' },
];
const MORE = CFG.more;

function tileEl(t) {
  const el = document.createElement('div');
  el.className = 'tile' + (t.kind ? ' ' + t.kind : '');
  el.innerHTML = '<div class="ring"></div><span class="spark a"></span><span class="spark b"></span><div class="face"></div>';
  const face = el.querySelector('.face');
  if (t.kind === 'sign') {
    const cv = Object.assign(document.createElement('canvas'), { width: 76, height: 30, className: 'log' }); logSign(cv);
    face.append(cv); face.insertAdjacentHTML('beforeend', '<span class="signtext"></span>');
    face.querySelector('.signtext').textContent = `★ ${CFG.daughter.name.toUpperCase()}`;
  } else if (t.kind === 'towel') {
    const cv = Object.assign(document.createElement('canvas'), { width: 14, height: 20 });
    cv.style.width = '14px'; cv.style.height = '20px'; towels.push(cv); face.append(cv);
  } else if (t.kind === 'gear') {
    face.style.background = 'var(--paper)';
    const cv = Object.assign(document.createElement('canvas'), { width: 11, height: 11 });
    cv.style.width = cv.style.height = '11px'; gearIcon(cv); face.append(cv);
  } else {
    face.style.background = t.bg; face.style.color = t.fg;
    if (t.icon === 'more') {
      const cv = Object.assign(document.createElement('canvas'), { width: 14, height: 14 });
      cv.style.width = cv.style.height = '14px';
      const c = cv.getContext('2d');
      MORE.slice(0, 9).forEach((m, i) => { c.fillStyle = m.bg; c.fillRect((i % 3) * 5, Math.floor(i / 3) * 5, 4, 4); });
      face.append(cv);
    } else if (t.icon) {
      const ic = ICONS[t.icon];
      const cv = Object.assign(document.createElement('canvas'), { width: ic.w, height: ic.h });
      cv.style.width = ic.w + 'px'; cv.style.height = ic.h + 'px';
      drawMap(cv, ic.rows, ic.pal); face.append(cv);
    } else if (t.word) face.insertAdjacentHTML('beforeend', `<span class="word">${t.word}</span>`);
    face.insertAdjacentHTML('beforeend', `<span class="lbl">${t.label}</span>`);
  }
  const w = t.kind === 'sign' ? 76 : t.kind === 'gear' ? 18 : t.kind === 'towel' ? 14 : 48;
  const hg = Object.assign(document.createElement('canvas'), { width: w, height: 10, className: 'hanger' });
  hg.style.width = w + 'px'; el.prepend(hg); hangers.push(hg);
  return el;
}

// A nail and a string for each hung frame, in the room's light.
const hangers = [];
function line(c, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let k = 0; k <= n; k++) c.fillRect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1);
}
function drawHangers(L) {
  const str = roomColor('#d9ccb4', L), nail = roomColor('#6a6058', L), nailHi = roomColor('#b0a69a', L);
  for (const hg of hangers) {
    const c = hg.getContext('2d'), w = hg.width, m = w >> 1, inset = Math.min(8, w >> 2);
    c.clearRect(0, 0, w, 10);
    c.fillStyle = str; line(c, m, 2, inset, 9); line(c, m, 2, w - 1 - inset, 9);
    c.fillStyle = nail; c.fillRect(m - 1, 0, 3, 3); c.fillStyle = nailHi; c.fillRect(m - 1, 0, 1, 1);
  }
}

// ---------- Daughter's rotation ----------
const DAUGHTER = CFG.daughter.shows;
$('#hi').textContent = `hi, ${CFG.daughter.name}!`;
const HOOK = [33, 446];
const LINE_Y = x => 121 + Math.round(16 * 4 * ((x - HOOK[0]) / (HOOK[1] - HOOK[0])) * (1 - (x - HOOK[0]) / (HOOK[1] - HOOK[0])));
const pins = [];
function drawLine(L) {
  const c = $('#line').getContext('2d');
  c.clearRect(0, 0, 480, 270);
  c.fillStyle = roomColor('#efe4cf', L);
  for (let x = HOOK[0]; x <= HOOK[1]; x++) c.fillRect(x, LINE_Y(x), 1, 1);
  for (const hx of HOOK) {   // little brass cup hooks screwed into the casing
    c.fillStyle = roomColor('#8a6a2a', L); c.fillRect(hx - 1, 118, 3, 4);
    c.fillStyle = roomColor('#d9b25a', L); c.fillRect(hx - 1, 118, 1, 3);
  }
  for (const [cx, y] of pins) {   // wooden clothespins
    c.fillStyle = roomColor('#3a2b29', L); c.fillRect(cx - 2, y - 5, 5, 9);
    c.fillStyle = roomColor('#c99a62', L); c.fillRect(cx - 1, y - 4, 3, 7);
    c.fillStyle = roomColor('#e2b884', L); c.fillRect(cx - 1, y - 4, 1, 7);
  }
}
function buildDaughter() {
  const n = DAUGHTER.length, box = $('#posters'), w = 60, gap = n > 1 ? Math.min(30, Math.floor((430 - n * w) / (n - 1))) : 0;
  const x0 = Math.round((480 - (n * w + (n - 1) * gap)) / 2);
  return DAUGHTER.map((p, i) => {
    const x = x0 + i * (w + gap), cx = x + w / 2, y = LINE_Y(cx) + 3;
    const el = document.createElement('div');
    el.className = 'poster';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.setProperty('--rot', (i % 2 ? 1.5 : -1.5) + 'deg');
    el.innerHTML = p.card
      ? `<div class="pic"><div class="card" style="background:${p.card}"><img src="${p.img}" alt=""></div></div><div class="name">${p.name}</div>`
      : `<div class="pic"><img src="${p.img}" alt=""></div><div class="name">${p.name}</div>`;
    box.append(el); pins.push([cx, y]);
    return Object.assign(el, { item: { ...p, kind: 'poster' } });
  });
}

// ---------- views and focus ----------
const lists = { home: [], more: [], daughter: [] };
const idx = { home: 1, more: 0, daughter: 0 };
let view = 'home';

function setView(v) {
  if (v === view) return;
  tape.run(v === 'idle');   // the ticker tape only runs on the screensaver
  frost.view(v, v === 'idle' ? 2600 : view === 'idle' ? 1400 : 600);
  view = v; stage.dataset.view = v; focus();
}
function focus() {
  document.querySelectorAll('.focus').forEach(e => e.classList.remove('focus'));
  const l = lists[view]; if (l && l.length) l[idx[view]].classList.add('focus');
}
let toastTimer;
function toast(msg) {
  $('#toastText').textContent = msg; $('#toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2400);
}

// The bridge to Android (see app/). Without it (a browser on church), say what would happen.
const TV = window.TV;
function open(item) {
  const name = item.title || item.label;
  if (!TV) return toast(item.uri ? `would play ${name}` : `would open ${name}`);
  const ok = item.uri ? TV.openUri(item.uri, item.package || '') : TV.launch(item.package);
  if (!ok) toast(`couldn't open ${name}`);
}
function activate(item) {
  if (item.id === 'daughter') return setView('daughter');
  if (item.id === 'more') return setView('more');
  if (item.id === 'towel') return setView('idle');
  if (item.id === 'settings') return TV ? TV.settings() : toast('would open Settings');
  open(item);
}
function wire(el, v, i, item) {
  el.item = el.item || item;
  el.addEventListener('mouseenter', () => { idx[v] = i; focus(); });
  el.addEventListener('click', () => { idx[v] = i; focus(); activate(el.item); });
  lists[v].push(el);
}

DOCK.forEach((t, i) => { const el = tileEl(t); $('#dock').append(el); wire(el, 'home', i, t); });
MORE.forEach((t, i) => { const el = tileEl(t); $('#grid').append(el); wire(el, 'more', i, t); });
buildDaughter().forEach((el, i) => wire(el, 'daughter', i));

// Idle: after a quiet spell the panels clear off the glass. Any key brings them back.
let idleTimer;
function poke() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => setView('idle'), (CFG.idle_minutes || 5) * 60e3);
}
addEventListener('keydown', e => {
  poke();
  if (view === 'idle') { setView('home'); return e.preventDefault(); }
  const l = lists[view], n = l.length, cols = view === 'more' ? 5 : n;
  const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
  if (move !== undefined) {
    const j = idx[view] + move; if (j >= 0 && j < n) idx[view] = j; focus(); e.preventDefault();
  } else if (e.key === 'Enter' || e.key === ' ') { activate(l[idx[view]].item); e.preventDefault(); }
  else if (e.key === 'Escape' || e.key === 'Backspace') { setView(view === 'home' ? 'idle' : 'home'); e.preventDefault(); }
});
stage.addEventListener('click', () => { poke(); if (view === 'idle') setView('home'); });

// The focused tile's swing and sparkle (see .beat in style.css).
setInterval(() => { if (view !== 'idle') stage.classList.toggle('beat'); }, 600);

// Called by the Android side: Back goes to the home view, Home resets it, resume refreshes.
window.tvBack = () => { poke(); setView(view === 'home' ? 'idle' : 'home'); };   // Back on home clears the glass
window.tvHome = () => { poke(); idx.home = 1; setView('home'); focus(); };
window.tvResume = () => { poke(); if (view === 'idle') setView('home'); tickClock(true); if (Date.now() - lastWeather > 10 * 60e3) fetchWeather(); };

// ---------- panels from state ----------
const fmtHour = h => { const hh = Math.floor(h) % 24, mm = Math.floor((h - Math.floor(h)) * 60 + 1e-6); return `${(hh + 11) % 12 + 1}:${String(mm).padStart(2, '0')}`; };
function updatePanels() {
  drawClock($('#time'), fmtHour(S.hour));
  const now = new Date();
  $('#date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const xmas = new Date(now.getFullYear(), 11, 25), days = Math.round((xmas - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  const count = $('#count');
  if (S.holiday === 'newyear') {
    const left = 32 - now.getDate(), eve = now.getMonth() === 11, day1 = now.getMonth() === 0 && now.getDate() === 1;
    count.style.display = eve || day1 ? '' : 'none';
    count.textContent = day1 ? '✦ Happy New Year! ✦' : `✦ ${left} sleep${left === 1 ? '' : 's'} until ${now.getFullYear() + 1} ✦`;
  } else {
  count.style.display = S.holiday === 'christmas' && days >= 0 ? '' : 'none';
  count.textContent = days === 0 ? '✦ Merry Christmas! ✦' : `✦ ${days} sleep${days === 1 ? '' : 's'} until Christmas ✦`;
  }
  $('#temp').textContent = S.desc ? Math.round(S.tempF) + '°' : '–°';
  $('#wxdesc').textContent = S.desc;
  $('#tomorrow').textContent = S.tomorrow;
  const cv = $('#wxicon'), L = light(sceneState());
  cv.getContext('2d').clearRect(0, 0, 11, 11);
  const key = S.weather === 'clear' && L.day < 0.4 ? 'moon' : S.weather;
  if (S.desc) drawMap(cv, WX[key].rows, WX[key].pal);
}

// ---------- scene ----------
const scene = createScene($('#scene'));
const frost = createFrost($('#frost'));

// ---------- New York Timeless: ticker tape on the screensaver (alackles/nytl) ----------
// nytl.json holds headlines by date ("12-26": [...]). config.json's nytl.date pins one date
// (a demo); without it the tape follows today, and checks for a new day with the clock.
// nytl pushes a fresh nytl.json at 5 AM and 1 PM (today's news), so the file is reread once a
// minute and the tape starts over only when today's headlines actually changed.
const NOTAPE = { run() {}, light() {}, frame() {} };
let tape = NOTAPE, tapeKey = '', tapeText = '', tapeRead = 0, tapeLight = 'rgb(255,255,255)';
scene.onFrame(() => tape.frame());   // the tape moves on the scene's own frames
const mmdd = d => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
async function loadTape() {
  const key = new URLSearchParams(location.search).get('date') || CFG.nytl?.date || mmdd(new Date());
  const newDay = key !== tapeKey;
  if (!newDay && Date.now() - tapeRead < 60e3) return;
  tapeKey = key; tapeRead = Date.now();
  let items;
  try {
    const news = await (await fetch(CFG.nytl?.file || 'nytl.json', { cache: 'no-store' })).json();
    items = news[key] || [];
  } catch (err) {
    if (!newDay) return;   // a read that fails mid-day keeps the tape that's running
    items = [];            // no headlines file yet: the wall stays bare
  }
  const text = JSON.stringify(items);
  if (!newDay && text === tapeText) return;
  tapeText = text; tape.run(false); tape = NOTAPE;
  const cv = $('#tape'); cv.width = cv.width;   // clear the old tape
  if (items.length) tape = createTape(cv, items);
  tape.light(tapeLight); tape.run(view === 'idle');
}
// ---------- today: Acacia's calendar, from alackles/cal ----------
// cal (backend/app/tv.py) pushes cal.json every few minutes when it changes: today's and
// tomorrow's entries, each with the day it's listed under, a ready-made time label, and
// start/end in epoch seconds. Reread once a minute; redrawn on every clock tick, so finished
// events drop off and midnight rolls over without a push. No file leaves the placeholder.
// Titles are real calendar text: textContent only.
const CAL_ROWS = 3;
let calRead = 0, calData = null;
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Whose it is (Acacia's idea): a sage A, a blush K, and an ochre mark for the kid.
// config's daughter.cal_id is the name cal knows her by.
function whoMark(who) {
  const kid = who === CFG.daughter.cal_id;
  const el = document.createElement('div'); el.className = `cal-who ${kid ? 'daughter' : who}`;
  el.textContent = kid ? CFG.daughter.mark : { acacia: 'A', katie: 'K' }[who] || ''; return el;
}
async function loadCal() {
  if (Date.now() - calRead >= 60e3) {
    calRead = Date.now();
    try { calData = await (await fetch(CFG.cal?.file || 'cal.json', { cache: 'no-store' })).json(); } catch (err) {}
  }
  drawCal();
}
function drawCal() {
  if (!calData) return;
  const now = new Date(), t = now / 1000, today = isoDay(now);
  const yesterday = isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const all = calData.events.filter(e => e.day === today);
  const left = all.filter(e => e.end > t);
  const list = $('#cal-list');
  const line = (text, cls = 'small soft') => { const el = document.createElement('div'); el.className = cls; el.textContent = text; return el; };
  if (calData.date < yesterday) return list.replaceChildren(line("can't reach the calendar."));   // cal stopped pushing
  if (!all.length) return list.replaceChildren(line('a free day.'));
  if (!left.length) return list.replaceChildren(line('all done for today.'));
  const shown = left.length > CAL_ROWS ? left.slice(0, CAL_ROWS - 1) : left;
  list.replaceChildren(...shown.map(e => {
    const on = !e.all_day && e.start <= t;   // under way
    const row = document.createElement('div');
    row.className = 'cal-row' + (on ? ' now' : '') + (e.maybe ? ' maybe' : '');
    row.append(whoMark(e.who), line(on ? 'now' : e.time, 'cal-t'), line(e.title, 'cal-w'));
    return row;
  }));
  if (shown.length < left.length) list.append(line(`+${left.length - shown.length} more`));
}

// ---------- in town: one event a day from alackles/town ----------
// town picks it at about 2 AM (out/tv.json) and pushes it here as town.json; reread once a
// minute. No file, or one that won't read, leaves the placeholder; event null says so.
// Event text comes from the web, so it only ever goes in as textContent.
let townRead = 0;
async function loadTown() {
  if (Date.now() - townRead < 60e3) return;
  townRead = Date.now();
  let pick;
  try { pick = await (await fetch(CFG.town?.file || 'town.json', { cache: 'no-store' })).json(); }
  catch (err) { return; }
  const ev = pick.event;
  $('#town-title').textContent = ev ? ev.title : '';
  $('#town-line').textContent = ev ? [ev.when, ev.venue].filter(Boolean).join(' · ') : 'not much.';
}
function apply() {
  const st = sceneState(), L = light(st);
  scene.set(st); frost.light(L.day);
  const root = document.documentElement.style;
  root.setProperty('--frame', roomColor('#8a5a3a', L)); root.setProperty('--frame-hi', roomColor('#a87550', L));
  root.setProperty('--frame-lo', roomColor('#6b4429', L));
  tapeLight = roomColor('#ffffff', L); tape.light(tapeLight);
  drawHangers(L); drawLine(L); towels.forEach(cv => drawTowel(cv, L));
  window.boardLight?.(L);   // the whiteboard on the sill (board.js)
  $('#dock').className = S.dock;
  updatePanels();
}

// ---------- live weather (Open-Meteo, no key) and clock ----------
const WMO = c => c <= 1 ? ['clear', c ? 'mostly clear' : 'clear'] : c <= 3 ? ['cloudy', c === 2 ? 'partly cloudy' : 'overcast']
  : c === 45 || c === 48 ? ['fog', 'fog'] : (c >= 71 && c <= 77) || c === 85 || c === 86 ? ['snow', c >= 85 ? 'snow showers' : 'snow']
  : c >= 95 ? ['rain', 'thunderstorms'] : ['rain', c <= 57 ? 'drizzle' : c >= 80 ? 'showers' : 'rain'];
let lastWeather = 0, wxTimer;
async function fetchWeather() {
  clearTimeout(wxTimer);
  const w = CFG.weather;
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}`
      + '&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m'
      + '&daily=sunrise,sunset,temperature_2m_max,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph'
      + `&timezone=${encodeURIComponent(w.tz)}&forecast_days=2`;
    const j = await (await fetch(u)).json();
    const toH = iso => { const [h, m] = iso.slice(11, 16).split(':').map(Number); return h + m / 60; };
    [S.weather, S.desc] = WMO(j.current.weather_code);
    S.tempF = j.current.temperature_2m;
    S.wind = Math.max(-1, Math.min(1, -Math.sin(j.current.wind_direction_10m * Math.PI / 180) * j.current.wind_speed_10m / 20));
    S.sunrise = toH(j.daily.sunrise[0]); S.sunset = toH(j.daily.sunset[0]);
    S.tomorrow = `tomorrow ${Math.round(j.daily.temperature_2m_max[1])}° · ${WMO(j.daily.weather_code[1])[1]}`;
    lastWeather = Date.now();
    if (S.live) apply();
    wxTimer = setTimeout(fetchWeather, 15 * 60e3);
  } catch (err) {
    wxTimer = setTimeout(fetchWeather, 2 * 60e3);   // offline or the service hiccuped: try again soon
  }
}
function tickClock(force) {
  loadTape();   // a new day means a new tape
  loadTown();
  loadCal();
  if (!S.live) return;
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  const big = force || Math.abs(h - S.hour) > 0.1; S.hour = h;
  if (hearthDay(d) !== !!S.hearth && (CFG.hearth && !tickClock.busy)) {   // its day began or ended
    tickClock.busy = true;
    loadHearth(d).then(sh => { const changed = sh !== S.hearth; S.hearth = sh; if (changed) apply(); }).finally(() => { tickClock.busy = false; });
  }
  const hol = holidayFor(d), ban = bannerFor(d); if (hol !== S.holiday || ban !== S.banner) { S.holiday = hol; S.banner = ban; S.hour = h; return apply(); }
  if (big) apply(); else updatePanels();
}
setInterval(tickClock, 15000);

// ---------- the freighter (Katie): once a day, crossing the lake ----------
// Some time between 7 AM and 11 PM it takes about an hour to cross, on every
// view (behind the glass panels it's just a peek), whether or not anyone is watching. The day's start time and
// direction come from a hash of the date: random-looking, the same every time
// the page loads, and nothing to fetch. ?ship=0.4 shows it 40% of the way across.
const SHIP = { from: 7 * 60, to: 23 * 60, minutes: 60 };
function shipDay(d) {
  let h = 2166136261;
  for (const ch of `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;   // mix, or neighboring dates land in a pattern
  h >>>= 0;
  return { start: SHIP.from + h % (SHIP.to - SHIP.minutes - SHIP.from + 1), dir: (h >>> 16) & 1 ? 1 : -1 };
}
window.shipToday = () => { const { start, dir } = shipDay(new Date()); return `${Math.floor(start / 60)}:${String(start % 60).padStart(2, '0')} ${dir < 0 ? 'westward (right to left)' : 'eastward'}`; };
scene.ship(() => {
  const d = new Date(), { start, dir } = shipDay(d);
  if (q.has('ship')) return { f: +q.get('ship'), dir: +(q.get('dir') || dir) };
  const now = S.live ? d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60 : S.hour * 60;
  const f = (now - start) / SHIP.minutes;
  return f >= 0 && f <= 1 ? { f, dir } : null;
});

// ---------- fit the stage to the screen ----------
function fit() {
  const k = Math.min(innerWidth / 480, innerHeight / 270);
  stage.style.transform = `scale(${k})`;
}
addEventListener('resize', fit);
fit();

// URL parameters, for previews and screenshots on church: ?view=daughter&hour=12&weather=clear&temp=70&holiday=none&focus=7&date=11-17&shot=1
// Any of hour/weather/temp freezes the scene instead of following the real clock and sky.
const q = new URLSearchParams(location.search);
if (q.has('hour')) { S.hour = +q.get('hour'); S.live = false; }
if (q.has('weather')) { S.weather = S.desc = q.get('weather'); S.live = false; }
if (q.has('temp')) { S.tempF = +q.get('temp'); S.live = false; if (!S.desc) S.desc = S.weather; }
if (q.has('holiday')) S.holiday = q.get('holiday');
if (q.has('banner')) S.banner = +q.get('banner') || null;   // ?banner=2027, or 0 for none
if (q.has('shot')) document.body.classList.add('notrans');
if (q.has('focus')) idx.home = +q.get('focus');
document.fonts.load('10px Jersey').finally(() => {
  apply(); const v = q.get('view') || 'home'; frost.jump(v); view = v; stage.dataset.view = v; focus(); loadTape(); loadTown(); loadCal();
  scene.start(); poke();
  if (S.live) fetchWeather();
});
