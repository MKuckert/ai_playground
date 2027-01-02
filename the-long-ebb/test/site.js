import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, run } from './support/harness.js';

const ROOT = join(import.meta.dirname, '../..');
const site = mkdtempSync(join(tmpdir(), 'the-long-ebb-site-'));

execFileSync(process.execPath, [join(ROOT, 'tools/build.mjs'), site]);
const landing = readFileSync(join(site, 'index.html'), 'utf8');
check(!landing.includes('the-long-ebb'), 'the hidden game is on the landing page');
check(landing.includes('href="tidebell/"'), 'the landing page lost its other games');

const occupied = mkdtempSync(join(tmpdir(), 'the-long-ebb-occupied-'));
const precious = join(occupied, 'precious.txt');
writeFileSync(precious, 'keep');
for (const argument of [occupied, precious, '']) {
  const options = { cwd: occupied, stdio: 'ignore' };
  const { status } = spawnSync(process.execPath, [join(ROOT, 'tools/build.mjs'), argument], options);
  check(status !== 0, `build accepts the output folder "${argument}"`);
  check(existsSync(precious), `build deleted files for the output folder "${argument}"`);
}
rmSync(occupied, { recursive: true, force: true });

await run(
  async openPage => {
    const page = await openPage();
    const script = await page.locator('script[type=module]').getAttribute('src');
    check(/^js-[0-9a-f]{10}\/main\.js$/.test(script), `script is not versioned: ${script}`);
    const face = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    check(face === 'rgb(255, 208, 46)', `style sheet is missing: ${face}`);
  },
  join(site, 'the-long-ebb'),
);
rmSync(site, { recursive: true });
