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
