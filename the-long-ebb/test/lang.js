import { readdirSync, readFileSync } from 'node:fs';
import { CASES } from '../src/case.ts';
import { hasGlyph, textWidth, wrapText } from '../src/font.ts';
import { LANGS, setLang, TEXT, tr } from '../src/lang.ts';
import { MAPS } from '../src/world.ts';
import { check, gameFile, run, screenshot } from './support/harness.js';

const NO_SENTENCES = ['lang.ts', 'sprites.ts', 'font.ts'];
const DIALOG_WIDTH = 172;
const WIDTH_LIMITS = [
  [43, ['Tidebell', 'Puffers', 'Feather']],
  [58, ['Language', 'Sound', 'Fullscreen', 'Case']],
  [46, Object.values(CASES).map(c => c.name)],
  [120, ['Copy (no free file)', 'Delete file {n}?', 'Yes, delete it', 'No, keep it', 'Save files']],
  [20, ['Yes']],
  [21, ['No']],
  [94, ['Washed out']],
  [160, ['Continue a Tidebell file?']],
  [120, ['Start without one']],
  [60, ['* finished']],
  // The banner under the top edge, with its frame.
  [
    178,
    [
      'The sea took your shells.',
      'The sea took the puffers.',
      'The sea took the feather.',
      'The sea took the spare hearts.',
      'The sea took the sword.',
      'The cushion caught you.',
      'Your old purse! 30 shells.',
    ],
  ],
  [186, ['Unfinished']],
  [
    188,
    [
      'Press a button to try again',
      'The sea breathes to a bell again.',
      'But each ebb goes out further.',
      'One morning, there was a road.',
    ],
  ],
];
const LONGEST_VALUES = { n: 6 };
const MAP_HINT =
  /^(Follow the posts|Find Ma|Follow Ma|Ma took|Ask Elder|Ma is not back|East of the town|Ma is waiting)/;

const withoutComments = code => code.replace(/(^|\s)\/\/.*$/gm, '').replace(/\/\*.*?\*\//gs, '');

const code = readdirSync(gameFile('src'))
  .filter(f => !NO_SENTENCES.includes(f))
  .map(f => withoutComments(readFileSync(gameFile(`src/${f}`), 'utf8')))
  .join('\n');

const literals = new Set(
  [...code.matchAll(/'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"/g)].map(m =>
    (m[1] ?? m[2]).replace(/\\(.)/g, '$1'),
  ),
);
const sentences = [...literals].filter(s => /[a-z] [A-Za-z]/.test(s) && /[.!?"]$/.test(s));
const placeNames = Object.values(MAPS).map(m => m.name);

function checkDictionary(lang) {
  const dictionary = TEXT[lang];
  const placeholders = s => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const s of [...sentences, ...placeNames])
    check(lang === 'en' || dictionary[s], `${lang}: not translated: ${s}`);
  for (const s of [...sentences, ...placeNames, ...Object.keys(dictionary)])
    for (const ch of tr(s)) check(hasGlyph(ch), `${lang}: no glyph for ${ch} in ${tr(s)}`);
  for (const s in dictionary)
    check(placeholders(s) === placeholders(dictionary[s]), `${lang}: placeholders differ: ${s}`);
}

function checkFit(lang) {
  for (const s of sentences)
    for (const line of wrapText(tr(s), DIALOG_WIDTH))
      check(textWidth(line) <= DIALOG_WIDTH, `${lang}: line too wide: ${line}`);
  for (const [limit, texts] of WIDTH_LIMITS)
    for (const s of texts) {
      const width = textWidth(tr(s, LONGEST_VALUES));
      check(width <= limit, `${lang}: too wide (${width} > ${limit}): ${tr(s, LONGEST_VALUES)}`);
    }
  for (const n of placeNames)
    check(textWidth(`${tr(n)} C4`) + textWidth('99:59') <= 162, `${lang}: map heading too wide: ${n}`);
  const hints = sentences.filter(s => MAP_HINT.test(s));
  check(hints.length === 9, `found ${hints.length} of 9 map hints`);
  for (const s of hints)
    check(wrapText(tr(s), DIALOG_WIDTH).length <= 4, `${lang}: map hint over 4 lines: ${s}`);
}

check(sentences.length > 30, `found only ${sentences.length} sentences`);
for (const lang in LANGS) {
  setLang(lang);
  checkDictionary(lang);
  checkFit(lang);
}
const source = (code + readFileSync(gameFile('index.html'), 'utf8')).replace(/\\'/g, "'");
for (const s in TEXT.de) check(source.includes(s), `translation of text that is gone: ${s}`);

run(async openPage => {
  const p = await openPage({ locale: 'de-DE' });
  const bar = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('.bar button')]
        .filter(b => !b.hidden)
        .map(b => b.textContent)
        .join(),
    );
  const at = async (x, y) => {
    const c = await p.locator('#screen').boundingBox();
    await p.touchscreen.tap(c.x + (x / 192) * c.width, c.y + (y / 176) * c.height);
    await p.waitForTimeout(80);
  };
  const key = async k => {
    await p.keyboard.press(k, { delay: 40 });
    await p.waitForTimeout(80);
  };
  check((await bar()) === 'Karte,Optionen', `bar at start: ${await bar()}`);
  await screenshot(p, 'title-de');
  await p.locator('#settings').tap();
  await p.waitForTimeout(80);
  await screenshot(p, 'settings-de');
  const row = async l => at(141, await p.evaluate(l => ebb.rowMiddle(l), l));
  await row('Language');
  check((await bar()) === 'Map,Settings', 'tap did not switch to English');
  await key('ArrowLeft');
  check((await bar()) === 'Karte,Optionen', 'pad did not switch to German');
  const full = () => p.evaluate(() => !!document.fullscreenElement);
  await p.waitForTimeout(5200); // long enough that no earlier tap counts
  await row('Fullscreen');
  await p.waitForTimeout(400);
  check(await full(), 'tap did not open full screen');
  await screenshot(p, 'settings-full');
  await key('KeyX');
  await p.waitForTimeout(400);
  check(!(await full()), 'A did not leave full screen');
  await row('Sound');
  check(await p.evaluate(() => !ebb.prefs.sound && !!ebb.game.settings), 'sound still on');
  await row('Back');
  check(await p.evaluate(() => !ebb.game.settings && ebb.game.mode === 'title'), 'back did not close');
  await p.reload();
  await p.waitForTimeout(300);
  check(
    await p.evaluate(() => document.documentElement.lang === 'de' && !ebb.prefs.sound),
    'settings forgotten',
  );
  await key('KeyX');
  await p.waitForTimeout(700);
  await key('KeyX');
  await p.waitForTimeout(700);
  await key('Escape');
  await key('KeyX');
  await key('Escape');
  check(
    await p.evaluate(() => ebb.game.dialog.pages[0].join(' ').startsWith('Morning on Murrow Isle')),
    'open dialogue not translated',
  );
  await p.evaluate(() => ebb.setPref('lang', 'de'));

  await p.evaluate(() => {
    ebb.game.quest.time = 3600 * 83 + 50;
  });
  check((await p.evaluate(() => ebb.playTime())) === '1:23', 'play time is off');
  await key('Enter');
  await screenshot(p, 'map-de');
});
