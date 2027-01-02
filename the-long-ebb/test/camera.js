import { check, run, screenshot } from './support/harness.js';

run(async openPage => {
  const p = await openPage();
  const res = await p.evaluate(async () => {
    const { camera } = await import('/js/camera.js');
    const { MAPS } = await import('/js/world.js');
    window.requestAnimationFrame = () => 0;
    const T = ebb,
      bad = [];
    const expect = (ok, what) => ok || bad.push(what);
    const tick = k => {
      for (let i = 0; i < k; i++) {
        T.game.quest.hp = T.game.quest.max;
        T.update();
        T.input.hit = {};
      }
    };
    const load = (map, rx, ry, x, y) => {
      T.resume({ ...T.newQuest(), cp: { map, rx, ry, x, y, tide: 0 } });
      tick(1);
    };

    // The causeway: four fields, 640 pixels high.
    for (const y of [0, 40, 72, 73, 200, 400, 552, 553, 620]) {
      load('causeway', 0, 0, 88, y);
      const [cx, cy] = camera();
      const wanted = Math.max(0, Math.min(640 - 160, T.player.y + 8 - 80));
      expect(cx === 0 && cy === wanted, `causeway at ${y}: camera ${cx},${cy}, wanted 0,${wanted}`);
    }

    // No map has a joined room with neighbors yet, so one is made up here: 2 x 2 fields between others.
    const floor = Array(10).fill('.'.repeat(12));
    const south = MAPS.south;
    for (const field of ['0,0', '1,0', '2,0', '3,0', '1,1', '2,1', '3,1', '1,2']) south.rooms[field] = floor;
    south.joined = [[1, 0, 2, 2]];

    const slide = (key, from, wanted) => {
      load('south', ...from);
      T.press(key, true, 't');
      let frames = 0,
        last = camera(),
        jump = 0;
      for (let i = 0; i < 80 && !(frames && !T.game.slide); i++) {
        tick(1);
        const now = camera();
        jump = Math.max(jump, Math.abs(now[0] - last[0]), Math.abs(now[1] - last[1]));
        // Rooms change in one tick: positions in the new room count from its own corner.
        if (T.game.slide?.ticks === 0) jump = 0;
        last = now;
        if (T.game.slide) {
          frames++;
          T.draw();
        }
      }
      T.press(key, false, 't');
      const { rx, ry } = T.game.quest;
      const got = [rx, ry, Math.round(T.player.x), Math.round(T.player.y)].join();
      expect(got === wanted.join(), `${key} from ${from}: at ${got}, wanted ${wanted}`);
      expect(frames > 20 && jump <= 10, `${key} from ${from}: slide of ${frames} frames jumps ${jump}`);
    };
    slide('right', [0, 0, 178, 64], [1, 0, 1, 64]);
    slide('right', [1, 0, 370, 200], [3, 1, 1, 40]);
    slide('left', [1, 0, -2, 40], [0, 0, 175, 40]);
    slide('left', [3, 0, -2, 40], [1, 0, 367, 40]);
    slide('down', [1, 0, 40, 306], [1, 2, 40, -5]);
    slide('up', [1, 2, 40, -4], [1, 0, 40, 304]);

    // Inside the joined room nothing slides: fields have no edges.
    load('south', 1, 0, 170, 64);
    T.press('right', true, 't');
    tick(40);
    T.press('right', false, 't');
    expect(!T.game.slide && T.game.quest.rx === 1 && T.player.x > 200, 'a field border stops or slides');

    // Pushes, shots and the bell use the size of the room.
    load('south', 1, 0, 300, 250);
    T.player.pushX = 3;
    tick(1);
    expect(T.player.x > 300, 'no push far from the first field');
    T.game.shots.push({ x: 300, y: 300, vx: 1, vy: 0, life: 100 });
    tick(2);
    expect(T.game.shots.length === 1, 'a shot dies far from the first field');
    const tide = T.game.quest.tide;
    T.press('bell', true, 't');
    tick(1);
    T.press('bell', false, 't');
    expect(T.game.wave?.x > 200, 'no wave');
    tick(90);
    expect(!T.game.wave && T.game.quest.tide !== tide, 'the wave does not turn the room');

    return bad;
  });
  for (const l of res) check(false, l);
  await p.evaluate(() => {
    ebb.resume({ ...ebb.newQuest(), cp: { map: 'causeway', rx: 0, ry: 0, x: 88, y: 300, tide: 0 } });
    ebb.draw();
  });
  await screenshot(p, 'causeway');
});
