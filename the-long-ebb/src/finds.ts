import { Sound } from './audio.ts';
import { type ButtonOnCase, landButton, showButton } from './buttons.ts';
import { say } from './dialog.ts';
import { addShells, isItem, MAX_PUFFERS } from './items.ts';
import type { Quest } from './quest.ts';
import { saveQuest } from './save.ts';
import { game, player } from './state.ts';
import type { Chest } from './types.ts';
import { type Find, isDungeon, LOOT } from './world.ts';

const TAKE: Record<Find, (quest: Quest) => void> = {
  sword: quest => {
    quest.sword = 1;
  },
  key: quest => {
    if (isDungeon(quest.map)) quest.keys[quest.map]++;
  },
  bosskey: quest => {
    quest.boss = 1;
  },
  vessel: quest => {
    quest.max += 2;
    quest.hp = quest.max;
  },
  bell: quest => {
    quest.items.push('bell');
  },
  bombs: quest => {
    quest.items.push('bombs');
    quest.bombs = MAX_PUFFERS;
  },
  feather: quest => {
    quest.items.push('feather');
  },
  shells20: () => addShells(20),
  shells30: () => addShells(30),
  shells50: () => addShells(50),
};

const buttonFor = (find: Find) => {
  if (find === 'sword') return 'A';
  return isItem(find) ? find : null;
};

// then: what happens once all has been said.
export function give(find: Find, chest?: Chest, then?: () => void) {
  const [sprite, message, howToUse] = LOOT[find];
  TAKE[find](game.quest);
  if (chest) game.quest.flags[chest.id] = 1;
  game.pendingButton = buttonFor(find);
  game.heldUp = sprite;
  Sound.fx('get');
  player.dir = 'D';
  player.swing = 0;
  say(message, {
    onClose() {
      game.heldUp = null;
      saveQuest();
      if (game.pendingButton && howToUse) explainButton(game.pendingButton, howToUse, then);
      else then?.();
    },
  });
}

function explainButton(button: ButtonOnCase, howToUse: string, then?: () => void) {
  const onClose = () => {
    landButton();
    then?.();
  };
  say(howToUse, { onClose });
  if (game.dialog) Object.assign(game.dialog, { atTop: false, showsButton: true });
  showButton(button);
}
