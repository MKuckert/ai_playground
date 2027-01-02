// Installs a bot for the Gnawer's arena in the page. It only presses buttons, and needs bot.js.
export const arenaBot = p =>
  p.evaluate(async () => {
    const { turned, cellsOf, PUZZLE_LEFT, PUZZLE_TOP } = await import('/js/puzzles.js');
    const { quarters } = await import('/js/arms.js');
    const T = ebb;
    const ARM = ['left', 'up', 'right', 'down'];
    const q = () => quarters(T.game.quest.rx);
    const boss = () => T.game.entities.find(e => e.type === 'gnawer');
    // Everything here is in cells of the table, which is drawn for a missing left.
    const toTable = (x, y) => turned([x - PUZZLE_LEFT, y - PUZZLE_TOP], (4 - q()) % 4);
    const wren = () => {
      const [x, y] = [(T.player.x + 8) / 16 - 0.5, (T.player.y + 11.5) / 16 - 0.5];
      return turned([x - PUZZLE_LEFT, y - PUZZLE_TOP], (4 - q()) % 4);
    };
    const beast = e => toTable(e.x / 16, e.y / 16);
    const DIRS = ['L', 'U', 'R', 'D'];
    const way = e => (DIRS.indexOf(e.dir) - q() + 4) % 4; // 0 against the belts, 2 with them
    let held = null;
    const hold = name => {
      const arm = name && ARM[(ARM.indexOf(name) + q()) % 4];
      if (arm === held) return;
      if (held) bot.hold(held, false);
      if (arm) bot.hold(arm, true);
      held = arm;
    };
    // Up or down to a row, then right to a column. There is no left.
    const goTo = (col, row) => {
      const [x, y] = wren();
      if (Math.abs(y - row) > 0.1) return y < row ? 'down' : 'up';
      return x < col - 0.1 ? 'right' : null;
    };
    const decide = () => {
      const e = boss();
      if (!e) return null;
      const [x, y] = wren();
      const [bx, by] = beast(e).map(Math.round);
      const flipped = T.game.works.flipped;
      const onBeltRow = Math.abs(y - 2) < 0.8 || Math.abs(y - 5) < 0.8;
      const offBelt = y < 3.5 ? 3 : 4;
      if (e.phase === 'grind' || e.phase === 'charge') {
        if (way(e) % 2 === 0) return Math.abs(y - by) < 0.9 ? goTo(0, by < 3 ? by + 1 : by - 1) : null;
        if (Math.abs(x - bx) >= 0.9) return null;
        return x < 5.9 ? 'right' : null;
      }
      const onPost = e.phase === 'bite' && bx === 6 && (by === 2 || by === 5);
      if (onPost && !flipped) {
        // To the lever, and into it.
        if (Math.abs(y - 3) > 0.1) return goTo(0, 3);
        return 'right';
      }
      if (flipped || e.phase === 'drag') return onBeltRow ? goTo(0, offBelt) : null;
      // Bait: on a belt, before a post. Column 0 of the belt rows is the pit: walk right first.
      const row = by <= 3 ? 2 : 5;
      if (x < 2.9) return Math.abs(y - 3) > 0.1 ? goTo(0, 3) : 'right';
      return goTo(0, row);
    };
    const tick = () => {
      hold(T.game.spit || T.game.fade || T.player.fall || T.game.dialog ? null : decide());
      if (T.game.dialog) bot.tap('A', 1);
      else bot.tick();
    };
    // Fights until `done`, and gives back what it cost.
    const fight = (done, limit = 60 * 180) => {
      const { deaths } = T.game.quest;
      let lowest = T.game.quest.hp;
      let i = 0;
      const lost = () => T.game.mode === 'over' || T.game.quest.deaths > deaths;
      for (; i < limit && !done() && !lost(); i++) {
        tick();
        lowest = Math.min(lowest, T.game.quest.hp);
      }
      hold(null);
      return { won: done(), ticks: i, lowest, phase: boss()?.phase, room: T.game.quest.rx };
    };
    const load = (room, missing, extra = {}) => {
      const cp = { map: 'sluice', rx: room, ry: 0, x: 0, y: 0, tide: 0 };
      const arms = room === 11 ? 'second' : 'bitten';
      T.resume({
        ...T.newQuest(),
        items: ['bell'],
        sword: 0,
        shells: 0,
        missing,
        arms,
        flags: { taken: 5 },
        cp,
        ...extra,
      });
      const [tx, ty] = cellsOf(room, q(), 'S')[0];
      T.resume({ ...T.game.quest, cp: { ...T.game.quest.cp, x: tx * 16, y: ty * 16 - 3 } });
      ebb.writeFile(ebb.prefs.slot, ebb.game.quest);
      bot.tick();
    };
    window.arena = { load, fight, tick, hold, boss, wren, beast, goTo };
  });
