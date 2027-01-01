import { check, run, screenshot } from './support/harness.js';

run(async openPage => {
  const page = await openPage();
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const T = tidebell;
    const quest = { ...T.newQuest(), sword: 2, items: ['bell', 'bombs', 'feather'], bombs: 10 };
    T.resume({ ...quest, cp: { map: 'belfry', rx: 1, ry: 0, x: 72, y: 90, tide: 1 } });
    const B = {};
    window.B = B;
    B.boss = () => T.game.entities.find(e => e.type === 'boss');
    B.tick = n => {
      for (let i = 0; i < n; i++) {
        T.game.quest.hp = T.game.quest.max;
        T.update();
        T.input.hit = {};
      }
      T.draw();
    };
    B.ring = () => {
      const { tide } = T.game.quest;
      T.press('bell', true, 'test');
      B.tick(1);
      T.press('bell', false, 'test');
      for (let i = 0; i < 100 && T.game.wave; i++) B.tick(1);
      return T.game.quest.tide !== tide;
    };
    B.bellDimmed = () => document.querySelector('[data-b=bell]').classList.contains('empty');
  });

  const shot = await page.evaluate(() => {
    for (let waited = 0; waited < 400; waited++) {
      const { x, y } = B.boss();
      B.tick(1);
      if (tidebell.game.shots.length) return { waited, stoodStill: B.boss().x === x && B.boss().y === y };
    }
    return null;
  });
  check(shot?.stoodStill, `no announced shot: ${JSON.stringify(shot)}`);

  const first = await page.evaluate(() => ({
    rang: B.ring(),
    phase: B.boss().phase,
    dimmed: B.bellDimmed(),
  }));
  check(first.rang && first.phase === 'stun' && first.dimmed, `first ring: ${JSON.stringify(first)}`);
  await screenshot(page, 'boss-stunned');

  const early = await page.evaluate(() => {
    while (B.boss().phase === 'stun') B.tick(1);
    B.tick(60);
    return { rang: B.ring(), phase: B.boss().phase, dimmed: B.bellDimmed() };
  });
  check(!early.rang && early.phase !== 'stun' && early.dimmed, `too early: ${JSON.stringify(early)}`);

  const later = await page.evaluate(() => {
    B.tick(200);
    const dimmed = B.bellDimmed();
    return { dimmed, rang: B.ring(), phase: B.boss().phase };
  });
  check(!later.dimmed && later.rang && later.phase === 'stun', `after the rest: ${JSON.stringify(later)}`);

  await page.evaluate(() => {
    while (B.boss().phase !== 'walk' || tidebell.game.shots.length) B.tick(1);
    while (!tidebell.game.shots.length) {
      B.tick(1);
      if (B.boss().phase === 'walk' && B.boss().timer % 80 === 8) break;
    }
  });
  await screenshot(page, 'boss-loading');
});
