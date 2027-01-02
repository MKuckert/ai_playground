import { arenaBot } from './support/arena.js';
import { bot } from './support/bot.js';
import { check, run } from './support/harness.js';
import { helpers, toTheWreck } from './support/outdoors.js';
import { talkToMa } from './support/story.js';
import { solverBot } from './support/works.js';

const ARM = ['left', 'up', 'right', 'down'];
// Set MISSING to repeat a run.
const missing = Number(process.env.MISSING ?? Math.floor(Math.random() * ARM.length));
console.log(`MISSING=${missing}: the Gnawer takes ${ARM[missing]} first`);

// One game from the title to the door of the wreck, by pressing buttons.
run(async openPage => {
  const p = await openPage();
  await bot(p);
  await solverBot(p);
  await arenaBot(p);
  const at = () => p.evaluate(() => `${ebb.game.quest.map} ${ebb.game.quest.rx},${ebb.game.quest.ry}`);
  const reached = async (where, what) => check((await at()) === where, `${what}: Wren is at ${await at()}`);

  // Walks to a tile and out of the room from there.
  const leave = (tx, ty, button) =>
    p.evaluate(
      ([tx, ty, button]) => {
        bot.walk(tx, ty);
        const { map, rx, ry } = ebb.game.quest;
        const still = () =>
          ebb.game.quest.map === map && ebb.game.quest.rx === rx && ebb.game.quest.ry === ry;
        bot.hold(button, true);
        for (let i = 0; i < 60 && still() && !ebb.game.dialog; i++) bot.tick();
        bot.hold(button, false);
        for (let i = 0; i < 100 && (ebb.game.slide || ebb.game.fade); i++) bot.tick();
        bot.read();
      },
      [tx, ty, button],
    );

  await p.evaluate(missing => {
    bot.tap('A', 40);
    while (ebb.game.mode === 'intro') bot.tick(100);
    bot.wait();
    bot.read();
    ebb.game.quest.missing = missing;
  }, missing);
  await reached('home 0,0', 'after the intro');
  await leave(5, 9, 'down');
  await leave(5, 9, 'down');
  await leave(5, 9, 'down');
  await reached('causeway 0,0', 'off the beach');
  await p.evaluate(() => {
    const goal = [...Array(12).keys()].find(x => bot.path(x, 39));
    bot.walk(goal, 39);
  });
  await leave(5, 39, 'down');
  await reached('south 2,0', 'over the causeway');
  await leave(5, 9, 'down');
  await leave(0, 4, 'left');
  await reached('south 1,1', 'in Hush');
  // The Listener sits in the only gap: the bell calls it over the pit.
  await p.evaluate(() => {
    bot.walk(8, 7);
    bot.tap('bell');
    const listens = () => ebb.game.entities.some(e => e.type === 'listener');
    for (let i = 0; i < 900 && listens(); i++) bot.tick();
    // Rings again: the flats next door have to be dry.
    bot.tap('bell');
    for (let i = 0; i < 300 && ebb.game.wave; i++) bot.tick();
  });
  await leave(0, 4, 'left');
  await leave(2, 2, 'up');
  await reached('sluice 0,0', 'at the sluice door');

  for (let room = 0; room < 10; room++) {
    const done = await p.evaluate(() => works.follow('G'));
    check(done === true, `room ${room}: ${done}`);
  }
  await reached('sluice 10,0', 'down the stairs');
  for (const room of [10, 11]) {
    const fight = await p.evaluate(room => {
      bot.tick(20);
      bot.read();
      const done =
        room === 10
          ? () => ebb.game.quest.rx === 11 && !ebb.game.fade && !ebb.game.spit
          : () => !!ebb.game.quest.flags.gnawer && !ebb.game.spit;
      return arena.fight(done);
    }, room);
    check(fight.won, `room ${room}: ${JSON.stringify(fight)}`);
  }
  await p.evaluate(async () => {
    const { turned } = await import('/js/puzzles.js');
    const { quarters } = await import('/js/arms.js');
    const [tx, ty] = turned([7, 4], quarters(11));
    bot.read();
    bot.walk(tx + 2, ty + 1, () => ebb.game.fade);
    for (let i = 0; i < 100 && (ebb.game.fade || ebb.game.quest.map === 'sluice'); i++) bot.tick();
  });
  await reached('south 0,1', 'up into daylight');
  const said = await talkToMa(p);
  check(said.includes('tide is breath'), `Ma says: ${said}`);
  const end = await p.evaluate(() => {
    const { arms, sword, flags } = ebb.game.quest;
    return { arms, sword, ma: flags.ma };
  });
  check(end.arms === 'taped' && end.sword === 1 && end.ma === 1, `after Ma: ${JSON.stringify(end)}`);

  await helpers(p);
  await p.evaluate(() => {
    // The flats have to be dry again. The Listener is back in its gap, and now there is a sword for it.
    if (ebb.game.quest.tide) outdoors.ring();
    outdoors.walk(11, 4);
    outdoors.push('right');
    const listens = () => ebb.game.entities.some(e => e.type === 'listener');
    for (let i = 0; i < 20 && listens(); i++) {
      outdoors.walk(3, 4);
      bot.face('right');
      bot.tap('A', 60);
      ebb.game.quest.hp = ebb.game.quest.max;
    }
    // The pit lies in the straight way: round by the north.
    for (const [x, y] of [
      [5, 3],
      [9, 3],
      [11, 4],
    ])
      outdoors.walk(x, y);
    outdoors.push('right');
    outdoors.walk(11, 4);
    outdoors.push('right');
  });
  await reached('south 3,1', 'on the east lane');
  const { said: wreck } = await p.evaluate(toTheWreck);
  await reached('south 3,2', 'on the sea floor');
  check(wreck.includes('the wreck comes next'), `at the wreck: ${wreck}`);
});
