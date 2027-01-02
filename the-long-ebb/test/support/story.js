// Ma's talk before the sluice door, read with button presses. Needs bot.js; gives back what was said.
export const talkToMa = p =>
  p.evaluate(() => {
    const T = ebb;
    for (let i = 0; i < 120 && (T.game.fade || T.game.dialog); i++) bot.tap('A', 2);
    bot.face('down');
    bot.tap('A', 2);
    const said = bot.read();
    while (T.game.fade) bot.tick();
    return said;
  });
