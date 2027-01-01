// Pug Pile rules. No DOM in here, so the whole game can run in Node tests.
export const W = 7;
export const H = 12;
export const ZOOM_NEED = 18;      // pugs sent home to charge the zoomies
export const PUGS_PER_LEVEL = 18;
const LOCK_MS = 480, LOCK_RESETS = 12;
// The doorbell rings after this many pugs, and visitors squeeze in from below.
export const visitEvery = level => Math.max(4, 8 - Math.floor(level / 3));
export const NAP_MS = 620, SETTLE_MS = 300, ZOOM_MS = 760;

// Cells run from head to tail inside a size x size box.
export const PUGS = {
  pup:     { size: 1, cells: [[0, 0]],                         weight: 2, from: 1 },
  loaf:    { size: 2, cells: [[0, 0], [1, 0]],                 weight: 4, from: 1 },
  sausage: { size: 3, cells: [[0, 1], [1, 1], [2, 1]],         weight: 4, from: 1 },
  bend:    { size: 2, cells: [[0, 0], [1, 0], [1, 1]],         weight: 5, from: 1 },
  chonk:   { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], weight: 3, from: 1 },
  limo:    { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]], weight: 3, from: 2 },
};

export function shapeCells(kind, rot) {
  const { size, cells } = PUGS[kind];
  return cells.map(([x, y]) => {
    for (let i = 0; i < rot; i++) [x, y] = [size - 1 - y, x];
    return [x, y];
  });
}
export const cellsOf = p => shapeCells(p.kind, p.rot).map(([x, y]) => [x + p.x, y + p.y]);
export const fallMs = level => Math.max(95, 880 * 0.885 ** (level - 1));

const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]];

export class Game {
  constructor({ random = Math.random, state } = {}) {
    this.random = random;
    this.events = [];
    if (state) return void Object.assign(this, structuredClone(state));
    Object.assign(this, {
      pugs: [], active: null, queue: [], nextId: 1, phase: 'fall', timer: 0,
      leaving: [], rows: [], chain: 0, bestChain: 0,
      score: 0, home: 0, level: 1, zoom: 0, visitIn: visitEvery(1), fallAcc: 0, lockAcc: 0, resets: 0,
    });
    while (this.queue.length < 2) this.queue.push(this.pick());
    this.spawn();
  }

  toJSON() {
    const { random, events, ...state } = this;
    return structuredClone(state);
  }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drain() { return this.events.splice(0); }

  // Weighted choice that never deals the same pug three times running.
  pick() {
    const last = this.queue.at(-1);
    const pool = Object.entries(PUGS)
      .filter(([, d]) => d.from <= this.level)
      .map(([k, d]) => [k, k === last ? d.weight / 3 : d.weight])
      .filter(([k]) => !(k === last && k === this.queue.at(-2)));
    let n = this.random() * pool.reduce((s, [, w]) => s + w, 0);
    for (const [k, w] of pool) if ((n -= w) < 0) return k;
    return pool[0][0];
  }

  grid() {
    const g = new Map();
    for (const p of this.pugs) for (const [x, y] of cellsOf(p)) g.set(y * W + x, p);
    return g;
  }
  fits(p) {
    const g = this.grid();
    // Rows above the bed are open, so pugs may poke out over the top.
    return cellsOf(p).every(([x, y]) => x >= 0 && x < W && y < H && !g.has(y * W + x));
  }

  spawn() {
    const kind = this.queue.shift();
    this.queue.push(this.pick());
    const { size } = PUGS[kind];
    const top = Math.min(...shapeCells(kind, 0).map(c => c[1]));
    this.active = { id: this.nextId++, kind, rot: 0, x: Math.floor((W - size) / 2), y: 0 - top };
    this.fallAcc = this.lockAcc = this.resets = 0;
    this.chain = 0;
    this.phase = 'fall';
    if (!this.fits(this.active)) return this.end();
    this.emit('spawn', { kind });
  }
  end() {
    this.phase = 'over';
    this.emit('over');
  }

  get playing() { return this.phase === 'fall' && !!this.active; }
  grounded() { return !this.fits({ ...this.active, y: this.active.y + 1 }); }
  landing() {
    const p = { ...this.active };
    while (this.fits({ ...p, y: p.y + 1 })) p.y++;
    return p;
  }

  tryMove(next, type) {
    if (!this.fits(next)) return false;
    this.active = next;
    if (this.lockAcc && this.resets < LOCK_RESETS) { this.lockAcc = 0; this.resets++; }
    this.emit(type);
    return true;
  }
  move(dx) {
    return this.playing && this.tryMove({ ...this.active, x: this.active.x + dx }, 'move');
  }
  rotate(dir = 1) {
    if (!this.playing) return false;
    const rot = (this.active.rot + dir + 4) % 4;
    return KICKS.some(([dx, dy]) => this.tryMove(
      { ...this.active, rot, x: this.active.x + dx, y: this.active.y + dy }, 'rotate'));
  }
  soft() {
    if (!this.playing || this.grounded()) return false;
    this.active = { ...this.active, y: this.active.y + 1 };
    this.fallAcc = 0;
    this.score++;
    return true;
  }
  drop() {
    if (!this.playing) return false;
    const to = this.landing();
    const rows = to.y - this.active.y;
    this.score += rows * 2;
    this.active = to;
    this.emit('drop', { rows });
    this.lock();
    return true;
  }
  lock() {
    const p = this.active;
    this.pugs.push(p);
    this.active = null;
    this.visitIn--;
    this.emit('lock', { id: p.id });
    this.resolve();
  }

  fullRows() {
    const g = this.grid(), rows = [];
    for (let y = 0; y < H; y++) {
      let n = 0;
      for (let x = 0; x < W; x++) n += g.has(y * W + x);
      if (n === W) rows.push(y);
    }
    return rows;
  }
  touching(rows) {
    return this.pugs.filter(p => cellsOf(p).some(([, y]) => rows.includes(y)));
  }

  // A full row sends every pug that touches it home, whole.
  resolve() {
    const rows = this.fullRows();
    if (rows.length) {
      const gone = this.touching(rows);
      this.chain++;
      this.bestChain = Math.max(this.bestChain, this.chain);
      const points = gone.length * 10 * rows.length * this.chain * this.level;
      this.leaving = gone.map(p => p.id);
      this.rows = rows;
      this.phase = 'nap';
      this.timer = NAP_MS;
      this.score += points;
      const wasReady = this.zoom >= ZOOM_NEED;
      this.zoom = Math.min(ZOOM_NEED, this.zoom + gone.length);
      this.emit('nap', { rows, points, chain: this.chain, count: gone.length });
      if (!wasReady && this.zoom >= ZOOM_NEED) this.emit('zoomReady');
      return;
    }
    if (this.pugs.some(p => cellsOf(p).some(([, y]) => y < 0))) return this.end();
    if (this.active) this.phase = 'fall';
    else if (this.visitIn <= 0) this.visit();
    else this.spawn();
  }

  // Everyone shuffles up one row to make room for a gappy row of visitors.
  visit() {
    this.visitIn = visitEvery(this.level);
    for (const p of this.pugs) p.y--;
    const at = () => Math.floor(this.random() * W);
    const gaps = new Set([at()]);
    if (this.level < 5) gaps.add(at());
    for (let x = 0; x < W;) {
      if (gaps.has(x)) { x++; continue; }
      let room = 1;
      while (room < 3 && x + room < W && !gaps.has(x + room)) room++;
      const len = 1 + Math.floor(this.random() * room);
      const kind = ['pup', 'loaf', 'sausage'][len - 1];
      this.pugs.push({ id: this.nextId++, kind, rot: 0, x, y: H - 1 - PUGS[kind].cells[0][1] });
      x += len;
    }
    this.emit('visit');
    this.emit('settle', { drops: this.settle() });
    this.phase = 'settle';
    this.timer = SETTLE_MS;
  }

  zoomies() {
    if (!this.playing || this.zoom < ZOOM_NEED) return false;
    this.zoom = 0;
    this.rows = [H - 2, H - 1];
    this.leaving = this.touching(this.rows).map(p => p.id);
    this.score += this.leaving.length * 10 * this.level;
    this.phase = 'zoom';
    this.timer = ZOOM_MS;
    this.chain = 0;
    this.emit('zoom', { count: this.leaving.length });
    return true;
  }

  sendHome() {
    const gone = this.pugs.filter(p => this.leaving.includes(p.id));
    this.pugs = this.pugs.filter(p => !this.leaving.includes(p.id));
    this.leaving = [];
    this.rows = [];
    this.home += gone.length;
    this.emit('home', { pugs: gone });
    const level = 1 + Math.floor(this.home / PUGS_PER_LEVEL);
    if (level > this.level) { this.level = level; this.emit('level', { level }); }
    this.emit('settle', { drops: this.settle() });
    // A pug falling past the one in play nudges it upwards.
    while (this.active && !this.fits(this.active)) this.active = { ...this.active, y: this.active.y - 1 };
    this.phase = 'settle';
    this.timer = SETTLE_MS;
  }

  // Pugs fall as whole bodies. Anything not resting, directly or through
  // others, on the floor moves down together, so hooked pugs can't hover.
  settle() {
    const drops = {};
    for (;;) {
      const g = this.grid(), held = new Set();
      for (let grew = true; grew;) {
        grew = false;
        for (const p of this.pugs) {
          if (held.has(p)) continue;
          if (cellsOf(p).some(([x, y]) => y === H - 1 || held.has(g.get((y + 1) * W + x)))) {
            held.add(p);
            grew = true;
          }
        }
      }
      const loose = this.pugs.filter(p => !held.has(p));
      if (!loose.length) return drops;
      for (const p of loose) { p.y++; drops[p.id] = (drops[p.id] || 0) + 1; }
    }
  }

  tick(dt) {
    if (this.phase === 'over') return;
    if (this.phase !== 'fall') {
      if ((this.timer -= dt) > 0) return;
      if (this.phase === 'settle') this.resolve();
      else this.sendHome();
      return;
    }
    if (this.grounded()) {
      this.fallAcc = 0;
      if ((this.lockAcc += dt) >= LOCK_MS) this.lock();
      return;
    }
    this.fallAcc += dt;
    const step = fallMs(this.level);
    while (this.fallAcc >= step && !this.grounded()) {
      this.fallAcc -= step;
      this.active = { ...this.active, y: this.active.y + 1 };
      this.lockAcc = 0;
    }
  }
}
