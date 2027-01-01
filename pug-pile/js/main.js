import { Game, W, H, ZOOM_NEED, NAP_MS, SETTLE_MS, ZOOM_MS, PUGS, cellsOf, shapeCells } from './engine.js';
import { stamp, drawPug, drawBlanket, drawRoom, drawHero, drawTennisBall, pawPrint } from './art.js';
import { sound, wake, sleep, play, syncMusic } from './audio.js';

const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('pug-pile.' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('pug-pile.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let game = null, running = false, best = store.get('best') || 0, startBest = best;
Object.assign(sound, store.get('sound') || {});

/* ---------- sizing ---------- */

let cell = 30, dpr = 1, blanket;
const board = $('board'), ctx = board.getContext('2d');

function fitCanvas(cv, w, h) {
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return c;
}
function layout() {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  const { clientWidth: w, clientHeight: h } = $('stage');
  cell = Math.max(12, Math.floor(Math.min((w - 22) / W, (h - 30) / H)));
  board.style.width = cell * W + 'px';
  board.style.height = cell * H + 'px';
  fitCanvas(board, cell * W, cell * H);
  blanket = document.createElement('canvas');
  drawBlanket(fitCanvas(blanket, cell * W, cell * H), cell);
  drawRoom(fitCanvas($('room'), innerWidth, innerHeight), innerWidth, innerHeight);
  heroes();
  drawNext();
  drawBall();
  render();
}
function heroes() {
  for (const cv of document.querySelectorAll('.hero')) {
    if (cv.clientWidth) drawHero(fitCanvas(cv, cv.clientWidth, cv.clientHeight), cv.clientWidth, cv.clientHeight);
  }
}

/* ---------- drawing ---------- */

let clock = 0, falls = new Map(), squash = new Map(), floaters = [], texts = [], slideX = null, slideId = 0, shake = 0;

function mood(p) {
  if (game.phase === 'over') return 'sleep';
  if (game.leaving.includes(p.id)) return game.phase === 'zoom' ? 'worried' : 'sleep';
  // everyone blinks on their own rhythm
  if ((clock / 1000 + p.id * 1.37) % 4.6 < .13) return 'blink';
  if (p === game.active) return 'happy';
  return danger ? 'worried' : 'idle';
}
let danger = false;

function drawPugAt(p, x, y) {
  const s = cell, t = squash.get(p.id);
  if (t === undefined) return stamp(ctx, p.kind, p.rot, x * s, y * s, s, mood(p));
  const k = Math.sin((1 - t) * Math.PI) * .13 * t;
  const cells = shapeCells(p.kind, p.rot);
  const bottom = Math.max(...cells.map(c => c[1])) + 1, mid = PUGS[p.kind].size / 2;
  ctx.save();
  ctx.translate((x + mid) * s, (y + bottom) * s);
  ctx.scale(1 + k, 1 - k);
  stamp(ctx, p.kind, p.rot, -mid * s, -bottom * s, s, mood(p));
  ctx.restore();
}

function render() {
  const s = cell;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(blanket, 0, 0, W * s, H * s);
  if (!game) return;
  if (shake > 0) ctx.translate(0, Math.sin(shake * 40) * shake * 14);
  danger = game.pugs.some(p => !game.leaving.includes(p.id) && cellsOf(p).some(([, y]) => y < 4));

  if (game.playing) {
    const land = game.landing();
    for (const [x, y] of cellsOf(land)) {
      if (y < 0) continue;
      ctx.fillStyle = 'rgba(15,106,112,.16)';
      ctx.beginPath(); ctx.roundRect((x + .05) * s, (y + .05) * s, s * .9, s * .9, s * .28); ctx.fill();
      pawPrint(ctx, (x + .5) * s, (y + .5) * s, s * .25, 'rgba(15,106,112,.5)');
    }
  }
  if (game.phase === 'nap') {
    const t = 1 - game.timer / NAP_MS;
    ctx.fillStyle = `rgba(255,255,255,${.75 * Math.sin(t * Math.PI)})`;
    for (const y of game.rows) ctx.fillRect(0, y * s, W * s, s);
  }
  for (const p of [...game.pugs].sort((a, b) => a.y - b.y)) {
    const f = falls.get(p.id);
    // ease in, so pugs speed up as they fall
    const lift = f ? f.rows * (1 - (1 - f.t) ** 2) : 0;
    let wob = 0;
    if (game.leaving.includes(p.id) && game.phase === 'nap') wob = Math.sin(clock / 45 + p.id) * .035;
    drawPugAt(p, p.x + wob, p.y - lift);
  }
  if (game.active) drawPugAt(game.active, slideX ?? game.active.x, game.active.y);

  if (game.phase === 'zoom') {
    const t = 1 - game.timer / ZOOM_MS, dir = Math.floor(t * 2) % 2 ? -1 : 1, leg = (t * 2) % 1;
    const x = dir > 0 ? -2.5 + leg * (W + 3) : W + .5 - leg * (W + 3);
    const y = H - 2 - Math.abs(Math.sin(t * 22)) * .3;
    ctx.save();
    ctx.globalAlpha = .7; ctx.lineCap = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = s * .12;
    for (let i = 0; i < 4; i++) {
      const bx = (x + 1 - dir * (1.3 + (i % 2) * .4)) * s, by = (H - 1.75 + i * .45) * s;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - dir * s * 1.4, by); ctx.stroke();
    }
    ctx.restore();
    stamp(ctx, 'chonk', 0, x * s, y * s, s, 'zoom');
  }
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.save();
    ctx.translate((f.x + f.vx * f.t) * s, (f.y - f.t * f.t * 3.2) * s);
    ctx.scale(1 - f.t * .4, 1 - f.t * .4);
    stamp(ctx, f.kind, f.rot, 0, 0, s, 'happy');
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const t of texts) {
    ctx.globalAlpha = Math.min(1, (1 - t.t) * 3);
    ctx.font = `${s * t.size}px Lilita, sans-serif`;
    ctx.lineWidth = s * .22; ctx.strokeStyle = '#fff6ee'; ctx.fillStyle = '#c93a5c';
    const y = (t.y - t.t * .8) * s;
    ctx.strokeText(t.text, W * s / 2, y, W * s * .96);
    ctx.fillText(t.text, W * s / 2, y, W * s * .96);
  }
  ctx.globalAlpha = 1;
}

function drawNext() {
  const cv = $('next'), w = cv.clientWidth, h = cv.clientHeight;
  if (!w) return;
  const c = fitCanvas(cv, w, h);
  game?.queue.slice(0, 2).forEach((kind, i) => {
    const cells = shapeCells(kind, 0), xs = cells.map(q => q[0]), ys = cells.map(q => q[1]);
    const cw = Math.max(...xs) - Math.min(...xs) + 1, ch = Math.max(...ys) - Math.min(...ys) + 1;
    const room = i ? w * .32 : w * .56, s = Math.min(room / cw, (i ? h * .52 : h * .84) / ch, i ? 19 : 33);
    const cx = i ? w * .81 : w * .34;
    drawPug(c, kind, 0, cx - (Math.min(...xs) + cw / 2) * s, h / 2 - (Math.min(...ys) + ch / 2) * s, s);
  });
}

function drawBall() {
  const cv = $('ball'), n = cv.clientWidth;
  if (!n) return;
  const c = fitCanvas(cv, n, n), r = n / 2, part = (game?.zoom || 0) / ZOOM_NEED;
  c.lineWidth = 5;
  c.strokeStyle = '#0a4146'; c.beginPath(); c.arc(r, r, r - 4, 0, 7); c.stroke();
  c.strokeStyle = '#dcf04b'; c.lineCap = 'round';
  if (part) { c.beginPath(); c.arc(r, r, r - 4, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2); c.stroke(); }
  c.globalAlpha = part >= 1 ? 1 : .55;
  drawTennisBall(c, r, r, r - 11);
}

const shown = {};
function show(id, v) { if (shown[id] !== v) $(id).textContent = shown[id] = v; }
function hud() {
  show('score', game.score.toLocaleString('en'));
  show('best', Math.max(best, game.score).toLocaleString('en'));
  show('level', game.level);
  show('visit', Math.max(0, game.visitIn));
  $('bell').classList.toggle('soon', game.visitIn <= 2);
  if (shown.zoom !== game.zoom) {
    shown.zoom = game.zoom;
    const ready = game.zoom >= ZOOM_NEED, b = $('zoom');
    b.classList.toggle('ready', ready);
    b.setAttribute('aria-disabled', !ready);
    b.setAttribute('aria-label', ready ? 'Zoomies, ready' : 'Zoomies, not ready yet');
    drawBall();
  }
}

/* ---------- what the engine reports ---------- */

const buzz = p => { if (sound.sfx) navigator.vibrate?.(p); };
const say = (text, y = 5, size = 1) => texts.push({ text, y, size, t: 0 });
const PRAISE = ['', '', 'Double woof!', 'Triple woof!', 'Pugpocalypse!'];

const on = {
  spawn() { drawNext(); slideX = null; },
  move() { play('move'); },
  rotate() { play('rotate'); },
  drop({ rows }) { play('drop'); if (rows > 3 && !calm.matches) shake = .12; },
  lock({ id }) { play('lock'); buzz(12); squash.set(id, 1); save(); },
  nap(e) {
    play('nap', e); buzz(e.chain > 1 ? [30, 40, 60] : 30);
    if (e.chain > 1) say(PRAISE[Math.min(e.chain, 4)], Math.max(2.5, e.rows[0] - .6), .92);
    say('+' + e.points, Math.max(3.5, e.rows[0] + .6), .8);
  },
  home({ pugs }) {
    if (!calm.matches) for (const p of pugs) floaters.push({ ...p, t: 0, vx: (Math.random() - .5) * 2 });
  },
  settle({ drops }) { for (const id in drops) falls.set(+id, { rows: drops[id], t: 0 }); },
  zoomReady() { play('zoomReady'); say('Zoomies ready!', 7, .72); },
  zoom() { play('zoom'); buzz([20, 30, 20, 30, 20, 30]); say('Zoomies!', 7, 1.2); },
  visit() { play('visit'); buzz(60); say('Ding dong!', 6, 1); },
  level({ level }) { play('level'); say('Level ' + level, 4, 1.1); },
  over() { play('over'); buzz(200); finish(); },
};

/* ---------- loop ---------- */

let last = 0, raf = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(50, now - last);
  last = now;
  clock += dt;
  if (running) { repeat(dt); game.tick(dt); flush(); }
  for (const [id, f] of falls) if ((f.t += dt / (SETTLE_MS * .9)) >= 1) { falls.delete(id); squash.set(id, 1); }
  for (const [id, t] of squash) t - dt / 200 <= 0 ? squash.delete(id) : squash.set(id, t - dt / 200);
  floaters = floaters.filter(f => (f.t += dt / 900) < 1);
  texts = texts.filter(t => (t.t += dt / 1100) < 1);
  shake = Math.max(0, shake - dt / 1000);
  if (game?.active) {
    const a = game.active;
    if (slideX === null || slideId !== a.id || calm.matches) slideX = a.x;
    slideId = a.id;
    slideX += (a.x - slideX) * Math.min(1, dt / 28);
  }
  render();
}
function flush() {
  for (const e of game.drain()) on[e.type]?.(e);
  if (game) hud();
}
function setRunning(v) {
  running = v;
  sound.playing = v;
  held = null;
  cancelAnimationFrame(raf);
  if (v) { last = performance.now(); raf = requestAnimationFrame(frame); }
  syncMusic();
}

/* ---------- screens ---------- */

let screen = 'menu', helpFrom = 'menu';
function open(name) {
  screen = name;
  for (const s of document.querySelectorAll('.card')) s.hidden = s.id !== name;
  $('veil').hidden = !name;
  $('game').inert = !!name;
  if (name) { heroes(); $(name).querySelector('.main:not([hidden])').focus({ preventScroll: true }); }
  else document.activeElement?.blur();
}
function begin(state) {
  wake();
  game = new Game({ state });
  startBest = best;
  falls.clear(); squash.clear(); floaters = []; texts = [];
  delete shown.zoom;
  open(null);
  setRunning(true);
  drawNext();
  flush();
  if (!store.get('seen')) { store.set('seen', true); if (!state) { setRunning(false); helpFrom = null; open('help'); } }
}
function pause() {
  if (!running) return;
  setRunning(false);
  save();
  open('paused');
}
function unpause() { wake(); open(null); setRunning(true); }
function finish() {
  setRunning(false);
  // let the last pugs drop off to sleep before the score comes up
  render();
  best = Math.max(best, game.score);
  store.set('best', best);
  store.set('save', null);
  $('final').textContent = game.score.toLocaleString('en');
  $('final-note').textContent = game.score > startBest ? 'New best score!' : `Best so far: ${best.toLocaleString('en')}`;
  $('o-home').textContent = game.home;
  $('o-level').textContent = game.level;
  $('o-chain').textContent = game.bestChain;
  screen = 'ending';
  setTimeout(() => open('over'), 900);
}
function save() {
  if (!game || game.phase === 'over') return;
  store.set('save', game.toJSON());
  if (game.score > best) store.set('best', best = game.score);
}
function toggles() {
  for (const k of ['sfx', 'music']) for (const b of document.querySelectorAll('.t-' + k)) b.setAttribute('aria-pressed', sound[k]);
}

/* ---------- input ---------- */

const act = {
  left: () => game.move(-1), right: () => game.move(1), soft: () => game.soft(),
  turn: () => game.rotate(1), back: () => game.rotate(-1), drop: () => game.drop(),
  zoom: () => game.zoomies(),
};
function doIt(name) { if (running) { act[name](); flush(); } }

// Holding a direction repeats it, first after a short wait.
let held = null;
function hold(name) { doIt(name); held = { name, wait: 175 }; }
function release(name) { if (held?.name === name) held = null; }
function repeat(dt) {
  if (!held || (held.wait -= dt) > 0) return;
  held.wait += held.name === 'soft' ? 42 : 55;
  act[held.name]();
}

for (const id of ['left', 'right', 'turn', 'drop', 'zoom']) {
  const b = $(id), repeats = id === 'left' || id === 'right';
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    wake();
    b.setPointerCapture?.(e.pointerId);
    b.classList.add('on');
    repeats ? hold(id) : doIt(id);
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); release(id); });
  // Screen readers and switch controls send a click without a pointer
  b.addEventListener('click', e => { if (e.detail === 0) doIt(id); });
}

let touch = null;
const stage = $('stage');
stage.addEventListener('pointerdown', e => {
  if (touch || !running) return;
  wake();
  stage.setPointerCapture?.(e.pointerId);
  touch = { id: e.pointerId, piece: game.active?.id, x: e.clientX, y: e.clientY, t: e.timeStamp, ax: 0, ay: 0, moved: false, trail: [[e.timeStamp, e.clientY]] };
});
stage.addEventListener('pointermove', e => {
  if (!touch || e.pointerId !== touch.id || !running) return;
  touch.trail.push([e.timeStamp, e.clientY]);
  if (touch.trail.length > 6) touch.trail.shift();
  const stepX = Math.max(20, cell * .8), stepY = Math.max(18, cell * .75);
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  // Once a swipe picks a direction the other axis has to work harder to join in.
  if (!touch.axis && Math.hypot(dx, dy) > 10) { touch.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; touch.moved = true; }
  if (!touch.axis || touch.piece !== game.active?.id) return;
  const nx = Math.trunc(dx / (touch.axis === 'x' ? stepX : stepX * 1.6));
  while (touch.ax !== nx) { const d = Math.sign(nx - touch.ax); touch.ax += d; doIt(d > 0 ? 'right' : 'left'); }
  const ny = Math.trunc(dy / (touch.axis === 'y' ? stepY : stepY * 2));
  while (touch.ay < ny) { touch.ay++; doIt('soft'); }
});
function endTouch(e) {
  if (!touch || e.pointerId !== touch.id) return;
  const t = touch;
  touch = null;
  if (e.type !== 'pointerup' || !running || t.piece !== game.active?.id) return;
  const [t0, y0] = t.trail[0], speed = (e.clientY - y0) / Math.max(1, e.timeStamp - t0);
  if (!t.moved) { if (e.timeStamp - t.t < 400) doIt('turn'); }
  else if (t.axis === 'y' && speed > .5 && e.clientY - t.y > 34) doIt('drop');
}
stage.addEventListener('pointerup', endTouch);
stage.addEventListener('pointercancel', endTouch);

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'soft', ArrowUp: 'turn', KeyX: 'turn', KeyZ: 'back', Space: 'drop', KeyC: 'zoom' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (running) pause(); else if (screen === 'paused') unpause();
    return;
  }
  const name = KEYS[e.code];
  if (!name || !running) return;
  e.preventDefault();
  if (e.repeat) return;
  ['left', 'right', 'soft'].includes(name) ? hold(name) : doIt(name);
});
addEventListener('keyup', e => release(KEYS[e.code]));
addEventListener('contextmenu', e => e.preventDefault());

$('play').onclick = $('again').onclick = $('restart').onclick = () => begin();
$('resume').onclick = () => begin(store.get('save'));
$('pause').onclick = pause;
$('go').onclick = unpause;
$('how').onclick = () => { helpFrom = 'menu'; open('help'); };
$('how2').onclick = () => { helpFrom = 'paused'; open('help'); };
$('help-ok').onclick = () => (helpFrom ? open(helpFrom) : unpause());
for (const k of ['sfx', 'music']) for (const b of document.querySelectorAll('.t-' + k)) b.onclick = () => {
  sound[k] = !sound[k];
  store.set('sound', { sfx: sound.sfx, music: sound.music });
  wake(); toggles(); syncMusic();
};

document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sleep(); } });
addEventListener('blur', () => { held = null; });
addEventListener('pagehide', save);

/* ---------- install and offline ---------- */

let prompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').onclick = async () => { const p = prompt; prompt = null; $('install').hidden = true; await p?.prompt(); };
const framed = window.top !== window;
const apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
$('ios').hidden = !apple || framed || navigator.standalone === true;
if (!framed && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- start ---------- */

function boot() {
  const saved = store.get('save');
  if (saved?.pugs && saved.phase !== 'over') {
    $('resume').hidden = false;
    $('play').textContent = 'New game';
    $('play').className = '';
    game = new Game({ state: saved });
    hud();
  }
  show('best', best.toLocaleString('en'));
  toggles();
  layout();
  open('menu');
  const watch = new ResizeObserver(() => layout());
  watch.observe(stage);
  addEventListener('resize', layout);
  document.fonts?.ready.then(render);
}
boot();
