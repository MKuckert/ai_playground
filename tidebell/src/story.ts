import { Sound } from './audio.ts';
import { say } from './dialog.ts';
import { burst } from './effects.ts';
import { give } from './finds.ts';
import type { Item } from './items.ts';
import { saveQuest } from './save.ts';
import { game, player } from './state.ts';
import type { Npc, Person } from './types.ts';

const BELFRY_KEY_CHEST = 'ch:belfry:0,1:1,3';

const owns = (item: Item) => game.quest.items.includes(item);

const PEOPLE: Record<Person, () => void> = {
  note: () =>
    say([
      'A note from Mother: "Wren, dear. Gone to help at the sea wall. The water still will not go down."',
      '"Elder Odd wants you. Red roof, north-west. Wear your raincoat. Love, Ma."',
    ]),
  kid() {
    if (game.quest.won) say('I heard it! BONG! All the way from the hill!');
    else if (!game.quest.sword)
      say('I saw a big chest on the beach! Go south! I bet it has a sword. Or a sandwich.');
    else if (!owns('bell')) say('You can chop bushes now? Deepwood is behind the ones to the WEST. Wicked.');
    else say('Ring it again! Ring it again! The fish all go sideways!');
  },
  fisher() {
    if (game.quest.won) say('Tide in, tide out. Never thought I would weep at mud.');
    else if (owns('bell'))
      say('Low water? Then the flats are open, south-east past the beach. An old grotto sits in the middle.');
    else say('Nine days of high water. My boat is up a tree. Do not ask which tree.');
  },
  elder() {
    const { won, flags } = game.quest;
    if (won)
      return say('You have given the sea its breath back, Wren. Sit. Eat something. Then tell me ALL of it.');
    if (flags.elder) return say(objective());
    flags.elder = 1;
    saveQuest();
    say([
      'Wren! At last. You have seen the water. The tide has stood still for nine days.',
      'The great bell of the Belfry calls the sea in and out. Something has taken it.',
      'It has a little sister: the TIDEBELL. My gran hid it in Mossy Hollow, north of Deepwood.',
      "Fetch your mother's sword from the beach first. The slimes have grown bold.",
    ]);
  },
  keeper() {
    if (game.quest.won)
      return say('Forty years I have kept this light. Never seen the sea so pleased with itself.');
    say([
      'From up here I saw it: a crab the size of a cottage, climbing to the Belfry.',
      'It was wearing the great bell. As a HAT. A bell can be hurt by a bell, I should think.',
      'I keep a heart vessel on the table, if you have shells to spare.',
    ]);
  },
  shop: () =>
    say(
      game.quest.won
        ? 'Heroes pay full price. Sorry! Policy.'
        : 'Welcome! Step up to the counter and use the hand on the thing you want.',
    ),
  moth() {
    const { quest } = game;
    if (quest.flags.moth) {
      quest.hp = quest.max;
      Sound.fx('secret');
      burst(player.x + 8, player.y + 8, '#fff', 16);
      return say('Drink, and be mended. The spring has no bottom, and neither do I.');
    }
    say(
      [
        'Oh! Hands that carry a puffer AND knock politely. How rare.',
        'I am the moth of this spring. Take this. It beats quite loudly at night.',
      ],
      {
        onClose() {
          quest.flags.moth = 1;
          give('vessel');
        },
      },
    );
  },
};

export const talk = (person: Npc) => PEOPLE[person.kind]();

export function objective() {
  const { won, sword, flags } = game.quest;
  if (won) return 'The tide turns again. Walk the island as you please.';
  if (!flags.elder) return 'Elder Odd is waiting. Red roof, north-west corner of the village.';
  if (!sword) return "Mother's sword lies in a chest on the beach, south of the village.";
  if (!owns('bell'))
    return 'Cut the bushes WEST of the village. Go through Deepwood, then north to Mossy Hollow.';
  if (!owns('bombs'))
    return 'Ring the bell for low water, then find the grotto on the flats, east of the beach.';
  if (!owns('feather'))
    return 'Take the ridge road north of the village. A cracked cliff there hides the Gull Roost.';
  if (!flags[BELFRY_KEY_CHEST])
    return 'East of the ridge, cross the ford at low tide and the log bridge at high tide. Then go north.';
  return 'The Belfry key opens the great red door. Your bell may stun what waits behind it.';
}
