// Installs the bot for the belt rooms in the page, as window.works. It needs bot.js.
// It reads where things are and follows the solver's plan with button presses.
export const solverBot = p =>
  p.evaluate(async () => {
    const { solve } = await import('/test/support/solver.js');
    const { PUZZLES, ROOM_ORDER, cellsOf, turned, PUZZLE_LEFT, PUZZLE_TOP } = await import('/js/puzzles.js');
    const T = ebb;
    const ARM = ['left', 'up', 'right', 'down'];
    const STEP = { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] };
    const count = { replans: 0, stuck: 0 };
    const quest = () => T.game.quest;
    const q = () => quest().missing;
    const hermits = () => T.game.entities.filter(e => e.type === 'hermit');
    const tick = () => {
      quest().hp = quest().max;
      bot.tick();
    };
    const feet = () => [T.player.x + 8, T.player.y + 11.5];
    const here = () => feet().map(v => Math.floor(v / 16));
    const toTable = ([x, y]) => turned([x - PUZZLE_LEFT, y - PUZZLE_TOP], (4 - q()) % 4);
    const tile = e => [Math.round((e.x + e.dx * e.moving) / 16), Math.round((e.y + e.dy * e.moving) / 16)];
    const busy = () => T.game.fade || T.player.fall || T.game.wave || hermits().some(e => e.moving || e.gone);
    const settle = () => {
      bot.tap('A', 0);
      // A kettle on a belt rests for a tick on every tile, so calm has to last a moment.
      for (let i = 0, calm = 0; i < 900 && calm < 3; i++) {
        calm = busy() || T.game.dialog ? 0 : calm + 1;
        if (T.game.dialog) bot.tap('A', 1);
        else tick();
      }
    };
    const state = () => {
      const [x, y] = toTable(here());
      // A Hermit that is out for a stroll will be hidden by the time it matters.
      const shells = hermits().map(e =>
        toTable(e.hidden || e.pushed ? tile(e) : [e.home[0] / 16, e.home[1] / 16]),
      );
      const { flipped, pressed } = T.game.works;
      return { x, y, flip: flipped ? 1 : 0, open: pressed ? 1 : 0, shells };
    };
    const start = n => cellsOf(n, q(), 'S')[0];
    const load = (n, quarter) => {
      T.resume({
        ...T.newQuest(),
        items: ['bell'],
        sword: 0,
        shells: 0,
        missing: quarter,
        arms: 'bitten',
        flags: { taken: 5 },
        cp: { map: 'sluice', rx: n, ry: 0, x: 0, y: 0, tide: 0 },
      });
      const [tx, ty] = start(n);
      T.resume({ ...quest(), cp: { ...quest().cp, x: tx * 16, y: ty * 16 - 3 } });
      tick();
    };

    // One step of the plan: the arm of the drawn table, turned with the room.
    const press = name => {
      const arm = ARM[(ARM.indexOf(name) + q()) % 4];
      const [dx, dy] = STEP[arm];
      const [fx, fy] = here();
      const [gx, gy] = [fx + dx, fy + dy];
      const pushes = hermits().some(e => {
        const [x, y] = tile(e);
        return x === gx && y === gy;
      });
      const axis = dx ? 0 : 1;
      const center = [gx, gy][axis] * 16 + 8;
      bot.hold(arm, true);
      for (let i = 0; i < 100; i++) {
        tick();
        if (T.game.fade || T.player.fall || T.game.dialog) break;
        if (pushes) {
          if (hermits().some(e => e.moving)) break;
          continue;
        }
        const arrived = here()[axis] === [gx, gy][axis];
        const past = (feet()[axis] - center) * (dx + dy) >= -0.5;
        // As far as the middle of the tile: a belt against Wren would take a bare step straight back.
        if (arrived && (past || T.tileAt(quest().rx * 12 + gx, gy) === 'G')) break;
        if ((feet()[axis] - center) * (dx + dy) > 8) break;
      }
      bot.hold(arm, false);
    };
    const wait = () => {
      const from = `${here()}`;
      for (let i = 0; i < 80 && `${here()}` === from && !T.game.fade && !T.player.fall; i++) tick();
    };

    // Follows the plan until the room is left or the chest is open.
    const follow = goal => {
      const n = quest().rx;
      const rows = PUZZLES[ROOM_ORDER[n]];
      const chest = () => T.game.entities.find(e => e.type === 'chest');
      let solved = solve(rows, goal);
      for (let moves = 0; moves < 300; moves++) {
        settle();
        if (goal === 'G' ? quest().rx > n : chest().open) return true;
        // A Listener is lured from the start, where every fall brings Wren back to.
        if (listeners().length && `${here()}` === `${start(n)}`) lure();
        const key = JSON.stringify(Object.values(state()));
        if (!solved.plan.has(key)) {
          count.replans++;
          solved = solve(rows, goal, state());
        }
        const next = solved.plan.get(key)?.[0];
        if (!next) {
          count.stuck++;
          for (let i = 0; i < 30; i++) tick();
        } else if (next === 'wait') wait();
        else press(next);
      }
      return `${ROOM_ORDER[n]} ${goal}: at ${JSON.stringify(state())}, plan ${solved.path}`;
    };

    const listeners = () => T.game.entities.filter(e => e.type === 'listener' && !e.dead);
    // Rings from the start: the belts must take the Listener into the pit.
    const lure = () => {
      for (let i = 0; i < 20; i++) tick();
      bot.tap('bell');
      let fell = false;
      for (let i = 0; i < 600 && listeners().length; i++) {
        tick();
        fell ||= listeners()[0]?.phase === 'fall';
      }
      return fell && !listeners().length;
    };

    // Lets the Hermits stroll with Wren out of sight, and gives back where they got to.
    const stroll = () => {
      const seen = new Set();
      const { x, y } = T.player;
      for (let i = 0; i < 1500; i++) {
        Object.assign(T.player, { x: -500, y: -500 });
        for (const e of hermits()) {
          e.bell = 0;
          if (!e.hidden)
            seen.add(`${hermits().indexOf(e)}:${toTable([Math.round(e.x / 16), Math.round(e.y / 16)])}`);
        }
        tick();
      }
      Object.assign(T.player, { x, y });
      return [...seen].map(s => s.split(/[:,]/).map(Number));
    };

    // Random buttons, never the lost arm.
    const haunt = ticks => {
      let seed = 97 + quest().rx * 13 + q();
      Math.random = () => {
        seed = (seed * 48271) % 2147483647;
        return seed / 2147483647;
      };
      const buttons = [...ARM.filter((_, i) => i !== q()), 'A', 'bell'];
      const cp = { ...quest().cp };
      for (let i = 0; i < ticks; i++) {
        if (i % 14 === 0)
          for (const button of buttons)
            T.press(button, Math.random() < (button === 'bell' ? 0.04 : 0.34), 'random');
        quest().hp = quest().max;
        T.update();
        T.input.hit = {};
        // The stair would take the walker away: back to the start of this room instead.
        if (T.game.fade) {
          T.game.fade = null;
          T.resume({ ...quest(), cp });
        }
      }
      for (const button of buttons) T.press(button, false, 'random');
    };

    window.works = { load, follow, lure, stroll, haunt, count, state, tick, listeners, hermits };
  });
