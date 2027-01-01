// Everything drawn: the pugs, their bed and the living room. Light comes from top left.
import { PUGS, shapeCells, W, H } from './engine.js';

const COATS = {
  pup:     { fur: '#f8dfb4', shade: '#dcb47e', line: '#8a5b34', mask: '#54403a', muzzle: '#8b7065', wear: '#ffd23f', trim: '#e0a400' },
  loaf:    { fur: '#edbd80', shade: '#cf9455', line: '#7d4a22', mask: '#46332d', muzzle: '#7d6156', wear: '#f0503c', trim: '#ffffff' },
  sausage: { fur: '#d6d0d8', shade: '#a59ca9', line: '#5d5463', mask: '#3f3947', muzzle: '#776d80', wear: '#2f6fe0', trim: '#ffd84a' },
  bend:    { fur: '#514a5c', shade: '#37313f', line: '#1c1822', mask: '#28232e', muzzle: '#756b82', wear: '#ff7fa5', trim: '#ffffff' },
  chonk:   { fur: '#f09a59', shade: '#cb7436', line: '#7a3d15', mask: '#4a2c1f', muzzle: '#8a5c45', wear: '#7a4fd0', trim: '#ffffff' },
  limo:    { fur: '#f3cf98', shade: '#d3a262', line: '#80552a', mask: '#4b3830', muzzle: '#84695c', wear: '#46a83c', trim: '#d9f7a0' },
};
const TAU = Math.PI * 2;

function oval(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function line(c, pts, width, color) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (pts.length === 1) c.lineTo(pts[0][0] + .01, pts[0][1]);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}

function head(c, x, y, r, k, mood) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.lineCap = c.lineJoin = 'round';
  // skull, with the shade side peeking out bottom right
  c.beginPath(); c.ellipse(0, .02, 1.04, .96, 0, 0, TAU);
  c.fillStyle = k.shade; c.fill();
  c.save(); c.clip();
  oval(c, -.1, -.1, 1.02, .94, k.fur);
  c.restore();
  c.lineWidth = .1; c.strokeStyle = k.line; c.stroke();
  // forehead wrinkles
  c.lineWidth = .08; c.strokeStyle = k.shade;
  for (const [wy, ww] of [[-.66, .22], [-.48, .32]]) {
    c.beginPath(); c.moveTo(-ww, wy); c.quadraticCurveTo(0, wy + .16, ww, wy); c.stroke();
  }
  // folded velvet ears
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * .42, -.9);
    c.quadraticCurveTo(s * 1.02, -1.02, s * 1.1, -.42);
    c.quadraticCurveTo(s * 1.1, -.12, s * .9, -.1);
    c.quadraticCurveTo(s * .74, -.42, s * .42, -.9);
    c.fillStyle = k.mask; c.fill();
    c.lineWidth = .07; c.strokeStyle = k.line; c.stroke();
  }
  // mask and jowls
  for (const s of [-1, 1]) oval(c, s * .46, .02, .36, .38, k.mask);
  oval(c, 0, .42, .62, .48, k.mask);
  for (const s of [-1, 1]) oval(c, s * .23, .5, .28, .25, k.muzzle);
  if (mood === 'happy' || mood === 'zoom') {
    c.beginPath(); c.ellipse(0, .72, .17, mood === 'zoom' ? .32 : .24, 0, 0, TAU);
    c.fillStyle = '#ff6f8b'; c.fill();
    line(c, [[0, .62], [0, .84]], .04, '#d9475f');
  } else if (mood === 'worried') {
    oval(c, 0, .72, .15, .12, '#2a1512');
  }
  c.lineWidth = .07; c.strokeStyle = k.mask;
  c.beginPath(); c.moveTo(-.3, .6); c.quadraticCurveTo(-.12, .74, 0, .56); c.quadraticCurveTo(.12, .74, .3, .6); c.stroke();
  oval(c, 0, .27, .19, .13, '#17110f');
  oval(c, -.06, .23, .06, .035, '#a89c9c');
  // eyes
  for (const s of [-1, 1]) {
    const ex = s * .48, ey = -.02;
    if (mood === 'sleep' || mood === 'blink') {
      c.beginPath(); c.arc(ex, ey - .04, .22, .15 * Math.PI, .85 * Math.PI);
      c.lineWidth = .1; c.strokeStyle = k.fur; c.stroke();
      continue;
    }
    oval(c, ex, ey, .29, .29, '#fffaf2');
    oval(c, ex - s * .03, ey + .01, mood === 'worried' ? .15 : .23, mood === 'worried' ? .15 : .24, '#2b1610');
    oval(c, ex - .09, ey - .1, .085, .085, '#fff');
    if (mood === 'worried') line(c, [[ex - s * .22, ey - .42], [ex + s * .2, ey - .32]], .09, k.mask);
  }
  c.restore();
}

function paws(c, x, y, s, k, gap = .2) {
  for (const d of [-1, 1]) {
    oval(c, x + d * gap * s, y, .13 * s, .1 * s, k.line);
    oval(c, x + d * gap * s, y - .01 * s, .1 * s, .07 * s, k.fur);
  }
}

function tail(c, x, y, s, k) {
  const spiral = (w, color) => {
    c.beginPath();
    for (let a = 0; a <= 1; a += .05) {
      const t = a * 1.55 * TAU, r = (.03 + a * .14) * s;
      c[a ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r);
    }
    c.lineWidth = w * s; c.strokeStyle = color; c.stroke();
  };
  spiral(.15, k.line);
  spiral(.075, k.fur);
}

// Draws one pug. (ox, oy) is the top left of its shape box, s one cell.
export function drawPug(c, kind, rot, ox, oy, s, mood = 'idle') {
  const k = COATS[kind];
  c.save();
  c.translate(ox, oy);
  c.lineCap = c.lineJoin = 'round';
  if (kind === 'chonk') {
    const m = s;
    const body = (dx, dy, g) => {
      c.beginPath();
      c.moveTo(m + dx, .1 * s + dy + g);
      c.bezierCurveTo(1.72 * s + dx - g, .08 * s + dy + g, 1.94 * s + dx - g, .8 * s + dy, 1.94 * s + dx - g, 1.34 * s + dy);
      c.bezierCurveTo(1.94 * s + dx - g, 1.86 * s + dy - g, 1.6 * s + dx, 1.94 * s + dy - g, m + dx, 1.94 * s + dy - g);
      c.bezierCurveTo(.4 * s + dx, 1.94 * s + dy - g, .06 * s + dx + g, 1.86 * s + dy - g, .06 * s + dx + g, 1.34 * s + dy);
      c.bezierCurveTo(.06 * s + dx + g, .8 * s + dy, .28 * s + dx + g, .08 * s + dy + g, m + dx, .1 * s + dy + g);
      c.closePath();
    };
    body(0, 0, 0); c.fillStyle = k.line; c.fill();
    body(0, 0, .06 * s); c.fillStyle = k.shade; c.fill();
    c.save(); c.clip();
    body(-.08 * s, -.08 * s, .06 * s); c.fillStyle = k.fur; c.fill();
    oval(c, m, 1.62 * s, .5 * s, .42 * s, '#fbd2a4');
    // bandana
    c.beginPath(); c.moveTo(.2 * s, 1.12 * s); c.quadraticCurveTo(m, 1.5 * s, 1.8 * s, 1.12 * s);
    c.lineTo(m, 1.78 * s); c.closePath(); c.fillStyle = k.wear; c.fill();
    for (const [x, y] of [[.72, 1.42], [1, 1.52], [1.28, 1.42], [1, 1.66]]) oval(c, x * s, y * s, .045 * s, .045 * s, k.trim);
    c.restore();
    paws(c, m, 1.86 * s, 1.35 * s, k, .36);
    head(c, m, .74 * s, .62 * s, k, mood);
    c.restore();
    return;
  }
  const pts = shapeCells(kind, rot).map(([x, y]) => [(x + .5) * s, (y + .5) * s]);
  const [hx, hy] = pts[0];
  if (pts.length === 1) {
    oval(c, hx, hy + .18 * s, .37 * s, .3 * s, k.line);
    oval(c, hx, hy + .17 * s, .32 * s, .25 * s, k.shade);
    line(c, [[hx - .2 * s, hy + .28 * s], [hx + .2 * s, hy + .28 * s]], .1 * s, k.wear);
    paws(c, hx, hy + .4 * s, s, k, .17);
    head(c, hx, hy - .06 * s, .4 * s, k, mood);
    c.restore();
    return;
  }
  const last = pts.at(-1), prev = pts.at(-2);
  const dir = [(last[0] - prev[0]) / s, (last[1] - prev[1]) / s];
  for (const [x, y] of [pts[0], last]) paws(c, x, y + .41 * s, s, k);
  line(c, pts, .86 * s, k.line);
  line(c, pts, .76 * s, k.shade);
  line(c, pts.map(([x, y]) => [x - .035 * s, y - .05 * s]), .66 * s, k.fur);
  // knitted jumper between the shoulders and the rump
  const d0 = [(pts[1][0] - hx) / s, (pts[1][1] - hy) / s];
  const knit = [[hx + d0[0] * .3 * s, hy + d0[1] * .3 * s], ...pts.slice(1, -1),
    [last[0] - dir[0] * .12 * s, last[1] - dir[1] * .12 * s]];
  c.lineCap = 'butt';
  line(c, knit, .86 * s, k.line);
  line(c, knit, .78 * s, k.wear);
  if (kind === 'bend') {
    // stripes would clash at the elbow, so this one gets polka dots
    const [ex, ey] = pts[1], out = [d0[0] - dir[0], d0[1] - dir[1]];
    for (const [a, b] of [[-.44, .18], [-.4, -.2], [-.12, 0], [.1, .24], [.2, -.14], [-.14, .32]]) {
      // a runs back towards the head, b back along the rump, mirrored about the elbow
      oval(c, ex + (d0[0] * a - dir[0] * b) * s, ey + (d0[1] * a - dir[1] * b) * s, .065 * s, .065 * s, k.trim);
    }
    oval(c, ex + dir[0] * .3 * s - out[0] * .02 * s, ey + dir[1] * .3 * s - out[1] * .02 * s, .065 * s, .065 * s, k.trim);
  } else {
    c.setLineDash([.1 * s, .17 * s]);
    c.lineDashOffset = -.1 * s;
    line(c, knit, .78 * s, k.trim);
    c.setLineDash([]);
    // shade along the lower or right-hand edge
    const [nx, ny] = d0[0] ? [0, .32] : [.32, 0];
    c.globalAlpha = .15;
    line(c, knit.map(([x, y]) => [x + nx * s, y + ny * s]), .14 * s, '#000');
    c.globalAlpha = 1;
  }
  c.lineCap = 'round';
  tail(c, last[0] + dir[0] * .14 * s, last[1] + dir[1] * .14 * s - .04 * s, s, k);
  head(c, hx, hy, .43 * s, k, mood);
  c.restore();
}

// Pugs are drawn once per look and size, then stamped.
const cache = new Map();
let cacheSize = 0;
export function stamp(c, kind, rot, x, y, s, mood) {
  const px = Math.max(1, Math.round(s * (window.devicePixelRatio || 1)));
  if (px !== cacheSize) { cache.clear(); cacheSize = px; }
  const key = kind + rot + mood, n = PUGS[kind].size + .5;
  let img = cache.get(key);
  if (!img) {
    img = document.createElement('canvas');
    img.width = img.height = Math.ceil(n * px);
    drawPug(img.getContext('2d'), kind, rot, px * .25, px * .25, px, mood);
    cache.set(key, img);
  }
  c.drawImage(img, x - s * .25, y - s * .25, img.width * s / px, img.height * s / px);
}

export function pawPrint(c, x, y, r, color) {
  oval(c, x, y + r * .3, r * .52, r * .42, color);
  for (const [dx, dy] of [[-.62, -.12], [-.24, -.52], [.24, -.52], [.62, -.12]]) oval(c, x + dx * r, y + dy * r, r * .19, r * .25, color);
}

export function drawBlanket(c, s) {
  c.fillStyle = '#c4ece1';
  c.fillRect(0, 0, W * s, H * s);
  c.fillStyle = '#b4e2d6';
  for (let x = 1; x < W; x += 2) c.fillRect(x * s, 0, s, H * s);
  for (let y = 1; y < H; y += 3) for (let x = 0; x < W; x += 2) pawPrint(c, (x + .5) * s, (y + (x % 4 ? 2 : .5)) * s, s * .2, '#a3d6c9');
}

export function drawTennisBall(c, x, y, r) {
  oval(c, x, y, r, r, '#b7cf24');
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  oval(c, x - r * .12, y - r * .14, r, r, '#dcf04b');
  for (const d of [-1, 1]) { c.beginPath(); c.arc(x + d * r * 1.35, y, r * .95, 0, TAU); c.lineWidth = r * .13; c.strokeStyle = '#fdffe8'; c.stroke(); }
  c.restore();
}

// The living room behind the bed. Wide screens see lamp, window, portrait and friends.
export function drawRoom(c, w, h) {
  const floor = h * .76, u = Math.min(h / 9, w / 9);
  const wall = c.createLinearGradient(0, 0, 0, floor);
  wall.addColorStop(0, '#0f6a70'); wall.addColorStop(1, '#178a86');
  c.fillStyle = wall; c.fillRect(0, 0, w, floor);
  for (let y = 0, r = 0; y * 78 < floor; y++) for (let x = (y % 2) * 39; x < w; x += 78, r++) pawPrint(c, x + 20, y * 78 + 30, 11, 'rgba(255,255,255,.05)');
  c.fillStyle = '#f7a8b4'; c.fillRect(0, floor - 14, w, 14);
  c.fillStyle = '#0a4146'; c.fillRect(0, floor, w, h - floor);
  c.fillStyle = '#0d4d52';
  for (let x = -h; x < w; x += 120) { c.beginPath(); c.moveTo(x + 60, floor); c.lineTo(x + 116, floor); c.lineTo(x + 96, h); c.lineTo(x + 20, h); c.fill(); }
  oval(c, w / 2, h * .97, Math.max(w * .42, 300), h * .16, '#e8607c');
  oval(c, w / 2, h * .97, Math.max(w * .38, 270), h * .135, '#f58aa0');
  const side = (w - Math.min(w, h * .62)) / 2;
  if (side < 150 || h < 520) return;
  const L = side / 2, R = w - side / 2, q = Math.min(side / 3.2, h / 7);
  // window with an evening sky
  const ww = q * 1.9, wh = q * 2.3, wy = h * .1;
  c.fillStyle = '#fbe3d0'; c.fillRect(L - ww / 2 - 10, wy - 10, ww + 20, wh + 20);
  const sky = c.createLinearGradient(0, wy, 0, wy + wh);
  sky.addColorStop(0, '#ff9aa2'); sky.addColorStop(1, '#ffd9a0');
  c.fillStyle = sky; c.fillRect(L - ww / 2, wy, ww, wh);
  c.save(); c.beginPath(); c.rect(L - ww / 2, wy, ww, wh); c.clip();
  oval(c, L + ww * .22, wy + wh * .56, q * .32, q * .32, '#fff3c9');
  oval(c, L - ww * .3, wy + wh * 1.05, ww * .5, wh * .28, '#d8788c');
  oval(c, L + ww * .35, wy + wh * 1.1, ww * .5, wh * .28, '#b95f7d');
  c.restore();
  c.fillStyle = '#fbe3d0'; c.fillRect(L - 4, wy, 8, wh); c.fillRect(L - ww / 2, wy + wh * .45, ww, 8);
  // a portrait of the boss
  const pw = q * 1.8, py = h * .12;
  c.fillStyle = '#0a4146'; c.fillRect(R - pw / 2 - 6, py - 2, pw + 24, pw * 1.15 + 24);
  c.fillStyle = '#ffd23f'; c.fillRect(R - pw / 2 - 12, py - 12, pw + 24, pw * 1.15 + 24);
  c.fillStyle = '#e8607c'; c.fillRect(R - pw / 2, py, pw, pw * 1.15);
  c.save(); c.beginPath(); c.rect(R - pw / 2, py, pw, pw * 1.15); c.clip();
  drawPug(c, 'chonk', 0, R - pw * .46, py + pw * .22, pw * .46, 'idle');
  c.restore();
  // friends on cushions
  oval(c, L, floor + q * .95, q * 1.35, q * .34, '#08363a');
  oval(c, L, floor + q * .8, q * 1.25, q * .36, '#ffd23f');
  oval(c, L, floor + q * .7, q * 1.05, q * .24, '#ffe27a');
  drawPug(c, 'chonk', 0, L - q * .85, floor - q * .95, q * .85, 'sleep');
  oval(c, R, floor + q * .72, q * 1.4, q * .2, '#08363a');
  drawPug(c, 'sausage', 0, R - q * 1.2, floor - q * .72, q * .8, 'happy');
  drawTennisBall(c, R + q * .85, floor + q * 1.15, q * .24);
}

export function drawHero(c, w, h) {
  const s = Math.min(w / 5.2, h / 2.25), x = (w - s * 5) / 2, y = h - s * 2.12;
  oval(c, w / 2, h - s * .12, s * 2.5, s * .12, 'rgba(10,65,70,.22)');
  drawPug(c, 'bend', 3, x - s * .02, y + s * .02, s, 'happy');
  drawPug(c, 'chonk', 0, x + s * 1.6, y - s * .02, s, 'idle');
  drawPug(c, 'pup', 0, x + s * 3.62, y + s * 1.02, s, 'worried');
  drawPug(c, 'pup', 0, x + s * 3.62, y + s * .12, s, 'sleep');
}
