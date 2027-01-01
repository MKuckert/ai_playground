// Checks the rules, and that the offline cache lists every file. Run: node test/rules.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

// The repository root says .js files are CommonJS, so the engine, a browser module, is loaded from its text.
const source = readFileSync(new URL('../js/engine.js', import.meta.url));
const { Game, W, H, ZOOM_NEED, PUGS, cellsOf, shapeCells } = await import('data:text/javascript;base64,' + source.toString('base64'));

const seeded = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const run = g => { for (let i = 0; i < 500 && !g.playing && g.phase !== 'over'; i++) g.tick(100); };
const setup = (pugs, active) => {
  const g = new Game({ random: seeded(1) });
  g.pugs = pugs.map((p, i) => ({ id: 100 + i, rot: 0, ...p }));
  if (active) g.active = { id: 99, rot: 0, ...active };
  g.drain();
  return g;
};
const assertSound = g => {
  const seen = new Set();
  for (const p of g.pugs) for (const [x, y] of cellsOf(p)) {
    assert.ok(x >= 0 && x < W && y < H, 'inside the bed');
    assert.ok(!seen.has(y * W + x), 'no overlap');
    seen.add(y * W + x);
  }
};

test('four turns bring every pug back to its start', () => {
  for (const k in PUGS) assert.deepEqual(shapeCells(k, 4), shapeCells(k, 0));
});

test('a full row sends whole pugs home, including parts outside the row', () => {
  const g = setup([{ kind: 'chonk', x: 0, y: H - 2 }, { kind: 'loaf', x: 2, y: H - 1 }, { kind: 'loaf', x: 4, y: H - 1 }],
    { kind: 'pup', x: 6, y: 0 });
  g.drop();
  assert.equal(g.phase, 'nap');
  run(g);
  assert.equal(g.pugs.length, 0);
  assert.equal(g.home, 4);
});

test('pugs left behind fall as one body and can start a chain', () => {
  // The top pugs complete a second row only after the first one leaves.
  const g = setup([
    { kind: 'loaf', x: 0, y: H - 1 }, { kind: 'loaf', x: 2, y: H - 1 }, { kind: 'loaf', x: 4, y: H - 1 },
    { kind: 'limo', x: 0, y: H - 3 }, { kind: 'loaf', x: 4, y: H - 2 },
    { kind: 'pup', x: 6, y: H - 4 },
  ], { kind: 'pup', x: 6, y: H - 1 });
  g.drop();
  run(g);
  assert.equal(g.bestChain, 2);
  assert.equal(g.pugs.length, 0);
});

test('hooked pugs that only rest on each other do not hover', () => {
  const g = setup([{ kind: 'bend', rot: 0, x: 0, y: 4 }, { kind: 'bend', rot: 2, x: 0, y: 5 }]);
  g.settle();
  assertSound(g);
  assert.ok(g.pugs.some(p => cellsOf(p).some(([, y]) => y === H - 1)));
});

test('zoomies need a full meter and clear the bottom two rows', () => {
  const g = setup([{ kind: 'loaf', x: 0, y: H - 1 }, { kind: 'loaf', x: 0, y: H - 2 }, { kind: 'pup', x: 0, y: H - 3 }],
    { kind: 'pup', x: 6, y: 0 });
  assert.equal(g.zoomies(), false);
  g.zoom = ZOOM_NEED;
  assert.equal(g.zoomies(), true);
  run(g);
  assert.equal(g.pugs.length, 1);
  assert.equal(g.pugs[0].y, H - 1);
  assert.equal(g.active.id, 99, 'the pug in play stays in play');
});

test('a saved game resumes identically', () => {
  const a = new Game({ random: seeded(5) });
  for (let i = 0; i < 6; i++) { a.move(i % 2 ? 1 : -1); a.drop(); run(a); }
  const b = new Game({ state: JSON.parse(JSON.stringify(a)) });
  assert.deepEqual(b.toJSON(), a.toJSON());
});

test('random play never overlaps, floats or hangs', () => {
  for (let s = 1; s <= 150; s++) {
    const rnd = seeded(s), g = new Game({ random: rnd });
    for (let i = 0; i < 4000 && g.phase !== 'over'; i++) {
      const r = rnd();
      if (r < .3) g.move(-1); else if (r < .6) g.move(1); else if (r < .75) g.rotate(rnd() < .5 ? 1 : -1);
      else if (r < .8) g.zoomies(); else if (r < .9) g.soft(); else if (r < .95) g.drop();
      g.tick(60);
      g.drain();
      assertSound(g);
      if (g.active) assert.ok(g.fits(g.active) || g.phase === 'over');
      if (g.playing) assert.deepEqual(new Game({ state: g.toJSON() }).settle(), {}, 'nothing floats');
    }
    assert.equal(g.phase, 'over');
  }
});

test('the service worker caches every file the game loads', () => {
  const root = new URL('../', import.meta.url);
  const list = [...readFileSync(new URL('sw.js', root), 'utf8').matchAll(/'\.\/([^']*)'/g)].map(m => m[1]).filter(Boolean);
  for (const f of list) assert.ok(existsSync(new URL(f, root)), f + ' exists');
  for (const dir of ['js', 'css', 'fonts', 'icons'])
    for (const f of readdirSync(new URL(dir + '/', root)).filter(f => !f.endsWith('.txt'))) assert.ok(list.includes(`${dir}/${f}`), `${dir}/${f} is cached`);
});
