import { Sound } from './audio.ts';
import { ask, say } from './dialog.ts';
import { give } from './finds.ts';
import { saveQuest } from './save.ts';
import { game } from './state.ts';
import type { Good } from './types.ts';

export type Ware = 'pie' | 'vessel' | 'cushion';

interface Offer {
  price: number;
  offer: string;
  refusal: () => string | false;
  take: (ware: Good) => void;
}

export const GOODS: Record<Ware, Offer> = {
  pie: {
    price: 10,
    offer: 'Psst. A hot fish pie. Fills all your hearts. 10 shells. Buy it?',
    refusal: () => game.quest.hp >= game.quest.max && 'Psst. You are full already. Come back hungry.',
    take() {
      game.quest.hp = game.quest.max;
      Sound.fx('secret');
    },
  },
  vessel: {
    price: 80,
    offer: 'Psst. A heart vessel, for good. 80 shells. Buy it?',
    refusal: () => false,
    take(ware) {
      game.quest.flags.shopVessel = 1;
      game.entities = game.entities.filter(e => e !== ware);
      give('vessel');
    },
  },
  cushion: {
    price: 25,
    offer: 'Psst. A cushion. It catches you, once. 25 shells. Buy it?',
    refusal: () => !!game.quest.cushion && 'Psst. One cushion is enough. Two is a bed.',
    take() {
      game.quest.cushion = 1;
      Sound.fx('secret');
      say('You tuck the cushion under your arm. It will catch you when your hearts run out.');
    },
  },
};

export const buy = (ware: Good) => ask(GOODS[ware.kind].offer, () => pay(ware));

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
