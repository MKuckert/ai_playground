import { Sound } from './audio.ts';
import { ask, say } from './dialog.ts';
import { give } from './finds.ts';
import { addPuffers, MAX_PUFFERS } from './items.ts';
import { saveQuest } from './save.ts';
import { game } from './state.ts';
import type { Good } from './types.ts';

export type Ware = 'heart' | 'bomb' | 'vessel';

interface Offer {
  price: number;
  offer: string;
  refusal: () => string | false;
  take: (ware: Good) => void;
}

export const GOODS: Record<Ware, Offer> = {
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

export function buy(ware: Good) {
  if (ware.kind === 'bomb' && !game.quest.items.includes('bombs'))
    return say(
      'Live puffers! You need a proper puffer bag to carry these. There is an old one in the Ebb Grotto, out on the flats.',
    );
  ask(GOODS[ware.kind].offer, () => pay(ware));
}

function pay(ware: Good) {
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
