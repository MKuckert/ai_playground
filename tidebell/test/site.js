import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { check, run } from './support/harness.js';

const ROOT = join(import.meta.dirname, '../..');

execFileSync(process.execPath, [join(ROOT, 'tools/build.mjs')]);

await run(
  async openPage => {
    const page = await openPage();
    const script = await page.locator('script[type=module]').getAttribute('src');
    check(/^js-[0-9a-f]{10}\/main\.js$/.test(script), `script is not versioned: ${script}`);
    const face = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    check(face === 'rgb(255, 208, 46)', `style sheet is missing: ${face}`);
  },
  join(ROOT, '_site/tidebell'),
);
