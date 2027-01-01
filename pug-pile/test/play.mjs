// Plays in a browser from the published subpath: buttons, touch area, saving, offline reload.
// Run: node test/play.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = join(import.meta.dirname, '..'), base = '/ai_playground/pug-pile/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname;
  try {
    if (!path.startsWith(base)) throw 0;
    const file = path.slice(base.length) || 'index.html';
    const body = await readFile(join(root, file));
    r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain' }).end(body);
  } catch { r.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`, url = origin + base;

const b = await chromium.launch();
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(), errs = [];
  p.on('console', m => { if (/warning|error/.test(m.type())) errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  p.on('request', r => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) errs.push('outside request: ' + r.url()); });
  const saved = () => p.evaluate(() => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('pug-pile.save')); });

  await p.goto(url);
  await p.tap('#play');
  await p.tap('#help-ok');
  const start = (await saved()).active.x;
  await p.tap('#left');
  assert.equal((await saved()).active.x, start - 1, 'the left button moves the pug');
  await p.tap('#stage');
  assert.equal((await saved()).active.rot, 1, 'a tap turns the pug');
  await p.tap('#drop');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('pug-pile.save'))?.pugs.length === 1);
  await p.tap('#pause');
  assert(await p.isVisible('#paused'));
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
  await p.evaluate(() => document.fonts.ready);
  assert.equal(await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length), 2, 'both fonts load');
  assert(await p.evaluate(() => Object.keys(localStorage).every(k => k.startsWith('pug-pile.'))), 'storage keys carry the project name');

  const scope = await p.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  assert.equal(scope, url, 'the service worker only covers this project');
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  server.closeAllConnections();
  await new Promise(ok => server.close(ok));
  await p.reload();
  await p.tap('#resume');
  assert((await saved()).pugs.length >= 1, 'the saved game resumes offline');
  assert.deepEqual(errs, []);
  console.log('buttons, tap, saving and offline play work');
} finally { await b.close(); server.close(); }
