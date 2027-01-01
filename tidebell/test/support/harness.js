import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const GAME_FOLDER = join(import.meta.dirname, '../..');
const COMPILER = join(GAME_FOLDER, '../node_modules/typescript/bin/tsc');
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

export const gameFile = name => join(GAME_FOLDER, name);

const screenshotFolder = process.argv[2];

export const screenshot = (page, name) =>
  screenshotFolder && page.screenshot({ path: join(screenshotFolder, `${name}.png`) });

const failures = [];

export const check = (ok, what) => {
  if (ok) return;
  failures.push(what);
  console.log('FAIL', what);
};

function compileGame() {
  const folder = mkdtempSync(join(tmpdir(), 'tidebell-'));
  execFileSync(
    process.execPath,
    [COMPILER, '-p', GAME_FOLDER, '--noEmit', 'false', '--outDir', join(folder, 'js')],
    {
      stdio: 'inherit',
    },
  );
  return folder;
}

async function readFrom(folders, pathname) {
  for (const folder of folders) {
    const file = normalize(join(folder, pathname));
    if (!file.startsWith(folder)) throw new Error('outside the game');
    try {
      return await readFile(file);
    } catch {}
  }
  throw new Error(`no such file: ${pathname}`);
}

async function serve(folders) {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const file = pathname === '/' ? '/index.html' : pathname;
    try {
      const body = await readFrom(folders, file);
      response
        .writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' })
        .end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  return server;
}

export async function run(test, builtGame) {
  const compiled = builtGame ? null : compileGame();
  const server = await serve(builtGame ? [builtGame] : [compiled, GAME_FOLDER]);
  const browser = await chromium.launch();
  const openPage = async ({ width = 390, height = 780, locale = 'en-US' } = {}) => {
    const context = await browser.newContext({
      locale,
      viewport: { width, height },
      deviceScaleFactor: 2,
      hasTouch: true,
    });
    const page = await context.newPage();
    page.on('pageerror', e => check(false, `page error ${e.message}`));
    page.on('response', r => check(r.ok(), `${r.status()} for ${r.url()}`));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.tidebell);
    return page;
  };
  try {
    await test(openPage);
  } catch (e) {
    check(false, e.stack);
  } finally {
    await browser.close();
    server.close();
    if (compiled) rmSync(compiled, { recursive: true });
  }
  finish();
}

export function finish() {
  console.log(failures.length ? `${failures.length} FAILED` : 'ALL PASSED');
  process.exitCode = failures.length ? 1 : 0;
}
