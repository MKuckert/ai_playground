// Installs a bot in the page that only presses buttons.
export const bot = p =>
  p.evaluate(async () => {
    const { isSolid, roomSize, roomTile, isObstacle } = await import('/js/tiles.js');
    const { objective } = await import('/js/story.js');
    window.requestAnimationFrame = () => 0;
    const T = ebb;
    const tick = (n = 1) => {
      for (let i = 0; i < n; i++) {
        T.update();
        T.input.hit = {};
      }
      T.draw();
    };
    const hold = (button, on) => T.press(button, on, 'bot');
    const tap = (button, wait = 1) => {
      hold(button, true);
      tick(1);
      hold(button, false);
      tick(wait);
    };
    const release = () => {
      for (const b of ['up', 'down', 'left', 'right']) hold(b, false);
    };
    const steer = (x, y) => {
      hold('left', T.player.x - x > 0.7);
      hold('right', x - T.player.x > 0.7);
      hold('up', T.player.y - y > 0.7);
      hold('down', y - T.player.y > 0.7);
    };
    const free = (tx, ty) =>
      !isSolid(roomTile(tx, ty)) &&
      roomTile(tx, ty) !== 'O' &&
      !T.game.entities.some(e => isObstacle(e) && e.x === tx * 16 && e.y === ty * 16);
    const here = () => [Math.floor((T.player.x + 8) / 16), Math.floor((T.player.y + 12) / 16)];
    // The shortest way over free tiles, without the tile Wren stands on.
    const path = (gx, gy) => {
      const { cols, rows } = roomSize();
      const start = here();
      const from = new Map([[`${start}`, null]]);
      const queue = [start];
      for (const [x, y] of queue) {
        if (x === gx && y === gy) {
          const way = [];
          for (let at = [x, y]; from.get(`${at}`); at = from.get(`${at}`)) way.unshift(at);
          return way;
        }
        for (const [nx, ny] of [
          [x, y + 1],
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
        ])
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !from.has(`${nx},${ny}`) && free(nx, ny)) {
            from.set(`${nx},${ny}`, [x, y]);
            queue.push([nx, ny]);
          }
      }
      return null;
    };
    // Walks to a tile; stops early when `stop` says so, or when the room or a dialog takes over.
    const walk = (gx, gy, stop = () => false) => {
      const map = T.game.quest.map;
      for (let i = 0; i < 4000; i++) {
        if (
          stop() ||
          T.game.dialog ||
          T.game.quest.map !== map ||
          T.game.fade ||
          T.game.slide ||
          T.game.mode !== 'play'
        )
          break;
        if (T.game.theft) {
          release();
          tick();
          continue;
        }
        const way = path(gx, gy);
        if (!way) break;
        const [tx, ty] = way[0] ?? [gx, gy];
        const [x, y] = [tx * 16, ty * 16 - 3];
        if (!way.length && Math.abs(T.player.x - x) < 1.3 && Math.abs(T.player.y - y) < 1.3) break;
        steer(x, y);
        tick();
      }
      release();
      tick();
    };
    const face = button => {
      hold(button, true);
      tick(6);
      hold(button, false);
      tick();
    };
    // Reads the open dialog to its end and gives back what it said.
    const read = () => {
      const said = [];
      for (let i = 0; i < 60 && T.game.dialog; i++) {
        const d = T.game.dialog;
        const text = [d.text].flat().join(' ');
        if (!said.includes(text)) said.push(text);
        tap('A', 2);
      }
      return said.join(' ');
    };
    const wait = () => {
      for (let i = 0; i < 300 && (T.game.fade || T.game.theft || T.game.slide); i++) tick();
    };
    const belongings = () => {
      const { items, max, hp, shells, bombs, sword, flood, flags, tide } = T.game.quest;
      return { items: [...items], max, hp, shells, bombs, sword, flood, tide, flags: { ...flags } };
    };
    window.bot = { tick, tap, hold, walk, face, read, wait, here, free, path, belongings, objective };
  });
