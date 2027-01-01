import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const GAME_FOLDER = join(import.meta.dirname, '../..');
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

async function serveGame() {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const file = normalize(join(GAME_FOLDER, pathname === '/' ? 'index.html' : pathname));
    try {
      if (!file.startsWith(dirname(join(GAME_FOLDER, 'index.html')))) throw new Error('outside the game');
      const body = await readFile(file);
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

// Runs `test(openPage)` and sets the exit code. Errors on any page opened with openPage fail the test.
export async function run(test) {
  const server = await serveGame();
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
  }
  finish();
}

export function finish() {
  console.log(failures.length ? `${failures.length} FAILED` : 'ALL PASSED');
  process.exitCode = failures.length ? 1 : 0;
}
