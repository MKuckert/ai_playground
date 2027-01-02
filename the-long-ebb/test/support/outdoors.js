// Ways about the island. Needs bot.js.
export const helpers = p =>
  p.evaluate(async () => {
    const { camera } = await import('/js/camera.js');
    const T = ebb;
    // While walking: how far the camera moved in one tick at most (a hit throws Wren 4 pixels), and how often it left Wren off the screen.
    const seen = { jump: 0, lost: 0 };
    let last;
    const watch = () => {
      T.game.quest.hp = T.game.quest.max;
      const [cx, cy] = camera();
      const [x, y] = [T.player.x - cx, T.player.y - cy];
      if (last && !T.game.slide && !T.game.fade) {
        seen.jump = Math.max(seen.jump, Math.abs(cx - last[0]), Math.abs(cy - last[1]));
        if (x < -8 || y < -8 || x > 184 || y > 152) seen.lost++;
      }
      last = T.game.slide || T.game.fade ? null : [cx, cy];
      return false;
    };
    const where = () => `${T.game.quest.map} ${T.game.quest.rx},${T.game.quest.ry}`;
    const walk = (x, y) => {
      // Ticks of other moves lie in between.
      last = null;
      // A crab's spit or a bite may stop a walk short.
      for (let tries = 0; tries < 3; tries++) {
        bot.walk(x, y, watch);
        if (`${bot.here()}` === `${x},${y}` || T.game.dialog) return;
      }
    };
    // Pushes on past the edge or through the door until somewhere else, or something is said.
    const push = button => {
      const from = where();
      bot.hold(button, true);
      for (let i = 0; i < 90 && where() === from && !T.game.dialog; i++) bot.tick();
      bot.hold(button, false);
      for (let i = 0; i < 100 && (T.game.slide || T.game.fade); i++) bot.tick();
    };
    const ring = () => {
      bot.tap('bell');
      for (let i = 0; i < 200 && T.game.wave; i++) bot.tick();
    };
    const open = side => {
      bot.face(side);
      bot.tap('A', 2);
      bot.read();
    };
    window.outdoors = { seen, where, walk, push, ring, open };
  });

// From the smithy's doorstep in the town to the door of the wreck, by pressing buttons.
export const toTheWreck = () => {
  outdoors.walk(5, 8);
  bot.face('down');
  bot.tap('A', 20);
  outdoors.walk(5, 9);
  outdoors.push('down');
  outdoors.walk(11, 17);
  outdoors.push('up');
  return { said: bot.read(), ...outdoors.seen };
};
