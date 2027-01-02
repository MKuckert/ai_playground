import { Sound } from './audio.ts';
import { landButton, showSwordButton } from './buttons.ts';
import { say } from './dialog.ts';
import { addShells } from './items.ts';
import type { Quest } from './quest.ts';
import { saveQuest } from './save.ts';
import { game, player } from './state.ts';
import type { Chest } from './types.ts';
import { type Find, LOOT } from './world.ts';

const TAKE: Record<Find, (quest: Quest) => void> = {
  sword: quest => {
    quest.sword = 1;
  },
  vessel: quest => {
    quest.max += 2;
    quest.hp = quest.max;
  },
  shells20: () => addShells(20),
  shells30: () => addShells(30),
  shells50: () => addShells(50),
};

export function give(find: Find, chest?: Pick<Chest, 'id'>, afterMessage?: () => void) {
  const [sprite, message, howToUse] = LOOT[find];
  TAKE[find](game.quest);
  if (chest) game.quest.flags[chest.id] = 1;
  game.heldUp = sprite;
  Sound.fx('get');
  player.dir = 'D';
  player.swing = 0;
  say(message, {
    onClose() {
      game.heldUp = null;
      saveQuest();
      if (howToUse) explainSword(howToUse, afterMessage);
      else afterMessage?.();
    },
  });
}

function explainSword(howToUse: string, afterMessage?: () => void) {
  const onClose = () => {
    landButton();
    afterMessage?.();
  };
  say(howToUse, { onClose });
  if (game.dialog) Object.assign(game.dialog, { atTop: false, showsButton: true });
  showSwordButton();
}
