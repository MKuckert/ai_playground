import { bot } from './support/bot.js';
import { check, run, screenshot } from './support/harness.js';
import { solverBot } from './support/works.js';

const BEFORE = {
  v: 1,
  x: 88,
  y: 96,
  tide: 0,
  hp: 5,
  max: 6,
  shells: 12,
  bombs: 0,
  cushion: 0,
  items: ['bell'],
  keys: { sluice: 0 },
  flood: 37,
  boss: 0,
  mod: {},
  seen: {},
  time: 5000,
  deaths: 1,
  ret: null,
};
const IN_WORKS = {
  ...BEFORE,
  map: 'sluice',
  rx: 5,
  ry: 0,
  sword: 0,
  missing: 2,
  arms: 'bitten',
  flags: { taken: 5, warden: 1, 'hint:0': 1, 'hint:5': 1 },
};
const IN_HUSH = {
  ...BEFORE,
  map: 'south',
  rx: 3,
  ry: 1,
  x: 144,
  y: 61,
  sword: 1,
  missing: 1,
  arms: 'taped',
  flags: { taken: 5, warden: 1, gnawer: 1, ma: 1, 'hint:0': 1, 'hint:11': 1 },
  cp: { map: 'south', rx: 3, ry: 1, x: 144, y: 61, tide: 0 },
};

run(async openPage => {
  const p = await openPage();
  await bot(p);
  await solverBot(p);
  const start = await p.evaluate(async () => {
    const { cellsOf } = await import('/js/puzzles.js');
    const [tx, ty] = cellsOf(5, 2, 'S')[0];
    return { map: 'sluice', rx: 5, ry: 0, x: tx * 16, y: ty * 16 - 3, tide: 0 };
  });
  await p.evaluate(
    saves => {
      saves.forEach((save, i) => {
        localStorage.setItem(`the-long-ebb-save-${i + 1}`, JSON.stringify(save));
      });
    },
    [{ ...IN_WORKS, cp: start }, IN_HUSH],
  );
  await p.reload();
  await p.waitForFunction(() => window.ebb);
  await bot(p);
  await solverBot(p);

  const works = await p.evaluate(() => {
    ebb.resume(structuredClone(ebb.files[0]));
    bot.tick(2);
    const { map, rx, arms, missing } = ebb.game.quest;
    return { map, rx, arms, missing, finished: window.works.follow('G'), next: ebb.game.quest.rx };
  });
  check(
    works.map === 'sluice' && works.rx === 5 && works.arms === 'bitten' && works.missing === 2,
    `the save in the works loads as ${JSON.stringify(works)}`,
  );
  check(works.finished === true && works.next === 6, `the save in the works is stuck: ${works.finished}`);

  const hush = await p.evaluate(() => {
    ebb.resume(structuredClone(ebb.files[1]));
    ebb.game.entities = ebb.game.entities.filter(e => e.type !== 'listener');
    bot.tick(2);
    const { map, rx, ry, arms, sword, max } = ebb.game.quest;
    bot.hold('up', true);
    for (let i = 0; i < 90 && ebb.game.quest.map === 'south'; i++) bot.tick();
    bot.hold('up', false);
    bot.wait();
    bot.walk(5, 4);
    bot.face('up');
    bot.tap('A', 2);
    const said = bot.read();
    const now = ebb.game.quest;
    return { at: `${map} ${rx},${ry}`, arms, sword, max, now: now.map, said, grown: now.max };
  });
  check(
    hush.at === 'south 3,1' && hush.arms === 'taped' && hush.sword === 1,
    `the save in Hush loads as ${JSON.stringify(hush)}`,
  );
  check(hush.now === 'smithy' && hush.max === 6 && hush.grown === 8, `no gift: ${JSON.stringify(hush)}`);
  await screenshot(p, '6-old-save');
});
