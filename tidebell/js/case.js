// The housing around the display: its colours, and the insides that show through the clear one.
// y, y2, y3: case, recess, edge. ab: A and B. bt: letters on dark buttons. st: letters on the case.
const CASES = {
  yellow: { name: 'Yellow', y: '#ffd02e', y2: '#f2b40f', y3: '#c98508' },
  berry: { name: 'Berry', y: '#e8486f', y2: '#c92c56', y3: '#8f1b40', bt: '#ffa3b8', st: '#fff', ab: ['#ffd02e', '#c98508', '#fff0b0', '#1b1233'] },
  teal: { name: 'Teal', y: '#35b8b0', y2: '#23a09b', y3: '#0f6d72', bt: '#7ce0d8' },
  grape: { name: 'Grape', y: '#8a63d2', y2: '#6c45b4', y3: '#472a82', bt: '#c9b2ff', st: '#fff', ab: ['#ffd02e', '#c98508', '#fff0b0', '#1b1233'] },
  kiwi: { name: 'Kiwi', y: '#a4d83c', y2: '#8bc42a', y3: '#5a8a10' },
  clear: { name: 'Clear', y: '#cbd6e6', y2: '#e2e9f4', y3: '#8796b4', clear: 1 }
};
function paintCase(id) {
  const c = CASES[id], st = document.documentElement.style, ab = c.ab || ['#ea4b35', '#a8283a', '#ff947c', '#fff'];
  const v = { y: c.y, y2: c.y2, y3: c.y3, bt: c.bt || c.y, st: c.st || '#1b1233', red: ab[0], red2: ab[1], red3: ab[2], abt: ab[3] };
  for (const k in v) st.setProperty('--' + k, v[k]);
  document.documentElement.dataset.case = id;
  const cv = document.getElementById('guts'); cv.hidden = !c.clear; if (c.clear) paintGuts(cv);
}
function paintGuts(cv) {
  const U = 3, W = cv.width = Math.ceil(innerWidth / U), H = cv.height = Math.ceil(innerHeight / U), g = cv.getContext('2d');
  cv.style.width = W * U + 'px'; cv.style.height = H * U + 'px';
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r + r * .8 - y * y)); R(cx - w, cy + y, w * 2 + 1, 1, c); } };
  const box = s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: Math.round(r.left / U), t: Math.round(r.top / U), r: Math.round(r.right / U), b: Math.round(r.bottom / U), x: Math.round((r.left + r.right) / 2 / U), y: Math.round((r.top + r.bottom) / 2 / U) }; };
  const glass = box('.glass'), pad = box('#pad'), ab = box('.ab'), bar = box('.bar'), wide = innerWidth > innerHeight;
  const GREEN = '#1c8a64', LINE = '#45bd8c', GOLD = '#f0c860', DARK = '#0e5c48';
  const line = (pts, c = LINE) => { for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1].map(Math.round); const [a, b] = pts[i].map(Math.round); for (let n = 0; n < 999; n++) { R(x, y, 1, 1, c); if (x === a && y === b) break; x += Math.sign(a - x); y += Math.sign(b - y); } } }; // straight and 45 degree runs
  const via = (x, y) => { R(x - 1, y - 1, 3, 3, GOLD); R(x, y, 1, 1, DARK); };
  const screw = (x, y) => { disc(x, y, 4, '#7c88a4'); disc(x, y, 3, '#d4dcea'); R(x - 2, y, 5, 1, '#5c6784'); R(x, y - 2, 1, 5, '#5c6784'); };
  const chip = (x, y, w, h, label, side) => {
    x = Math.round(x); y = Math.round(y);
    if (side) for (let i = 2; i < h - 2; i += 3) { R(x - 2, y + i, w + 4, 1, '#dbe3ee'); } else for (let i = 2; i < w - 2; i += 3) R(x + i, y - 2, 1, h + 4, '#dbe3ee');
    R(x, y, w, h, '#1d1b2c'); R(x, y, w, 1, '#4b4866'); R(x, y, 1, h, '#4b4866'); R(x + 2, y + h - 4, 2, 2, '#67638a');
    if (label) text(g, label, x + (w - textW(label)) / 2 | 0, y + (h - 7) / 2 | 0, '#b9b6d6');
  };
  const cap = (x, y, c = '#d9a25c') => { R(x, y, 6, 3, '#e6ecf5'); R(x + 1, y, 4, 3, c); };
  const can = (x, y, r = 4) => { disc(x, y, r, '#27336b'); disc(x, y, r - 1, '#c3cde0'); R(x - r + 1, y - 1, 2, 3, '#27336b'); R(x, y - 2, 1, 5, '#8b97b3'); };
  const quartz = (x, y) => { R(x + 1, y, 12, 6, '#8290ac'); R(x, y + 1, 14, 4, '#8290ac'); R(x + 1, y + 1, 12, 4, '#dfe6f1'); R(x + 2, y + 1, 9, 1, '#fff'); };
  const speaker = (x, y, r) => { disc(x, y, r, '#4b5470'); disc(x, y, r - 1, '#a7b2c8'); disc(x, y, r - 3, '#2b2a3d'); disc(x, y, Math.max(2, r * .55 | 0), '#3f3d57'); disc(x, y, Math.max(1, r * .3 | 0), '#7b7896'); };
  const cell = (x, y, w, h) => { R(x + w, y + h / 2 - 2, 2, 4, '#dbe3ee'); R(x, y, w, h, '#1d1b2c'); R(x, y, w, 2, '#4b4866'); R(x + w * .68, y, w * .32, h, '#e08a2c'); R(x + w * .68, y, w * .32, 2, '#ffc27a'); text(g, '-', x + 4, y + (h - 7) / 2 | 0, '#b9b6d6'); text(g, '+', x + w - 9 | 0, y + (h - 7) / 2 | 0, '#1d1b2c'); };
  const comb = (x, y) => { disc(x, y, 7, GOLD); for (let i = -5; i <= 5; i += 2) R(x - 6, y + i, 13, 1, DARK); R(x, y - 7, 1, 15, DARK); }; // contact under a button

  R(0, 0, W, H, '#9fadc6');
  // the board, with cut corners and a solder edge
  const m = 4; R(m, 0, W - m * 2, H - m, DARK); R(m + 1, 0, W - m * 2 - 2, H - m - 1, GREEN);
  for (let x = m + 5; x < W - m - 3; x += 9) for (let y = 5; y < H - m - 3; y += 9) R(x, y, 1, 1, '#239a70');
  // wiring from the processor to everything else
  const top = wide ? { l: 0, r: glass.l, t: 4, b: pad.t } : { l: 0, r: W, t: glass.b + 2, b: Math.min(pad.t, ab.t) };
  const low = wide ? { l: glass.r, r: W, t: 4, b: ab.t } : { l: 0, r: W, t: Math.max(pad.b, ab.b), b: bar.t };
  const cw = Math.min(44, top.r - top.l - 22), ch = Math.max(14, Math.min(22, top.b - top.t - 10)), cx = wide ? (top.l + top.r - cw) / 2 | 0 : W / 2 - cw / 2 - 8 | 0, cy = wide ? Math.max(8, (top.t + top.b) / 2 - ch | 0) : top.t + Math.max(3, (top.b - top.t - ch) / 2 | 0);
  const run = (sx, sy, ex, ey, n, gap = 2) => { for (let i = 0; i < n; i++) { const a = sx + i * gap, b = ex + i * gap, d = Math.min(Math.abs(b - a), Math.abs(ey - sy) - 1), my = sy + (ey - sy - d * Math.sign(ey - sy)) / 2 | 0; line([[a, sy], [a, my], [a + Math.sign(b - a) * d, my + d * Math.sign(ey - sy)], [b, my + d * Math.sign(ey - sy)], [b, ey]]); via(b, ey); } };
  run(cx + 4, cy + ch, pad.x - 8, pad.b + 3, 7, 3);
  if (wide) { run(low.l + 8, 6, low.l + 8, H - 12, 5, 3); run(6, 8, 6, H - 12, 3, 3); run(W - 18, 6, W - 18, H - 10, 4, 3); }
  else { run(cx + cw - 20, cy + ch, ab.x - 10, ab.b + 3, 7, 3); run(pad.r - 2, pad.y - 12, W / 2, H - 14, 3, 3); run(8, pad.t - 6, 8, H - 12, 2, 3); run(W - 12, ab.t - 10, W - 12, H - 12, 2, 3); for (let i = 0; i < 4; i++) line([[cx - 3, cy + 4 + i * 3], [16 - i, cy + 4 + i * 3]]); for (let i = 0; i < 4; i++) line([[cx + cw + 3, cy + 4 + i * 3], [W - 12, cy + 4 + i * 3]]); }
  // ribbon cable up to the display
  if (!wide) { R(cx + 6, glass.b - 4, cw - 12, cy - glass.b + 3, '#d98a34'); for (let x = cx + 8; x < cx + cw - 7; x += 3) R(x, glass.b - 4, 1, cy - glass.b + 3, '#8f5518'); R(cx + 4, cy - 4, cw - 8, 2, '#efe6d2'); }
  chip(cx, cy, cw, ch, cw > 36 ? 'TIDE-8' : 'T-8');
  for (const [x, y] of [[pad.x, pad.t + 6], [pad.x, pad.b - 6], [pad.l + 6, pad.y], [pad.r - 6, pad.y]]) comb(x, y);
  if (wide) {
    quartz(top.l + 8, cy + ch + 8); cap(cx + cw - 6, cy + ch + 9); cap(cx + cw - 6, cy + ch + 15, '#8a6fd0');
    const r = Math.max(8, Math.min(20, (low.r - low.l) / 2 - 8, (low.b - low.t) / 3 | 0) | 0), sx = (low.l + low.r) / 2 | 0; speaker(sx, low.t + r + 5, r);
    if (low.b - low.t > r * 2 + 30) chip(sx - 17, low.t + r * 2 + 14, 34, 12, 'RAM'); can(W - 11, ab.b + 7); can(W - 21, ab.b + 7, 3); cap(low.l + 9, ab.b + 5); cap(low.l + 9, ab.b + 11, '#8a6fd0');
  } else {
    quartz(9, cy + 1); cap(10, cy + 12); cap(18, cy + 12, '#8a6fd0'); cap(10, cy + 18, '#c95f5f');
    if (W - cx - cw > 34) chip(cx + cw + 10, cy + 2, 20, ch - 4, 'RAM', 1); can(W - 11, cy - 1); can(W - 11, cy + ch);
    chip(W / 2 - 6, ab.b - 13, 12, 9); cap(W / 2 - 3, pad.t + 4); cap(W / 2 - 3, pad.t + 10, '#8a6fd0');
    const h = low.b - low.t, r = Math.max(7, Math.min(15, h / 2 - 2) | 0), y = low.t + h / 2 | 0; speaker(W - r - 9, y, r); if (h > 15) cell(12, y - Math.min(16, h - 8) / 2 | 0, W * .46 | 0, Math.min(16, h - 8));
  }
  screw(8, H - 9); screw(W - 9, H - 9); if (wide) { screw(8, 7); screw(W - 9, 7); } else { screw(8, pad.t - 1); screw(W - 9, ab.b + 1); }
  // the clear plastic on top: a milky veil and two reflections
  R(0, 0, W, H, 'rgba(214,226,244,.2)');
  for (let y = 0; y < H; y++) { const x = W * .9 - y * .6; R(x, y, 9, 1, 'rgba(255,255,255,.2)'); R(x + 13, y, 3, 1, 'rgba(255,255,255,.2)'); }
  R(0, 0, 2, H, 'rgba(255,255,255,.6)'); R(W - 2, 0, 2, H, 'rgba(80,96,130,.45)'); R(0, H - 2, W, 2, 'rgba(80,96,130,.45)');
}
