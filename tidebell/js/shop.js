import { Sound } from './audio.js';
import { say } from './dialog.js';
import { give } from './finds.js';
import { addPuffers, MAX_PUFFERS } from './items.js';
import { saveQuest } from './save.js';
import { game } from './state.js';

export const GOODS = {
  heart: {
    price: 10,
    offer: 'A hot fish pie. Fills all your hearts. 10 shells. Buy it?',
    refusal: () => game.quest.hp >= game.quest.max && 'You are full already! Come back when you are hungry.',
    take() {
      game.quest.hp = game.quest.max;
      Sound.fx('secret');
    },
  },
  bomb: {
    price: 15,
    offer: 'Five fresh puffers. 15 shells. Buy them?',
    refusal: () => game.quest.bombs >= MAX_PUFFERS && 'Your bag is full of puffers.',
    take: () => addPuffers(5),
  },
  vessel: {
    price: 60,
    offer: 'A heart vessel, for good. 60 shells. Buy it?',
    refusal: () => false,
    take(ware) {
      game.quest.flags.lightHeart = 1;
      game.entities = game.entities.filter(e => e !== ware);
      give('vessel');
    },
  },
};

export function buy(ware) {
  if (ware.kind === 'bomb' && !game.quest.items.includes('bombs'))
    return say(
      'Live puffers! You need a proper puffer bag to carry these. There is an old one in the Ebb Grotto, out on the flats.',
    );
  say(GOODS[ware.kind].offer, { isQuestion: true, onClose: yes => yes && pay(ware) });
}

function pay(ware) {
  const { quest } = game;
  const good = GOODS[ware.kind];
  if (quest.shells < good.price) {
    Sound.fx('no');
    return say('You have {n} shells. Bushes and beasts drop more.', { vars: { n: quest.shells } });
  }
  const refusal = good.refusal();
  if (refusal) return say(refusal);
  quest.shells -= good.price;
  Sound.fx('ok');
  good.take(ware);
  saveQuest();
}
