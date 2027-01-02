import { say } from './dialog.ts';
import { game } from './state.ts';
import type { Npc, Person } from './types.ts';

const PEOPLE: Record<Person, () => void> = {
  note: () => {
    game.quest.flags.note = 1;
    say([
      'A note from Ma: "Gone to see about that road. Back by supper. Eat something green."',
      'It is dated the day before yesterday.',
    ]);
  },
  scarf: () => {
    game.quest.flags.scarf = 1;
    say(["A red scarf on a post, fluttering. It is Ma's.", 'She went this way.']);
  },
  elder: () => {
    game.quest.flags.elder = 1;
    say([
      'That road goes south to Hush, Wren. Where the bells were cast.',
      'Your ma went to help at their sea wall. She said a day. Ma-days are long.',
    ]);
  },
  kid: () => say('I walked out to the third post. Do not tell anyone. Especially nobody tall.'),
  fisher: () =>
    say([
      'Forty years I have fished here. This morning my boat was parked in a field.',
      'The field is the sea floor.',
    ]),
  warden: greet,
  shop: () => say('Welcome! Step up to the counter and use the hand on the thing you want.'),
};

export function greet() {
  const pages = [
    'Psst! Not a sound in here, child. I am Hark. I mind the gate.',
    'Nobody in Hush makes a noise, on account of the Listeners.',
    'They cannot see a thing. They hear all of it.',
  ];
  if (game.quest.flags.blamed) pages.push('And I know who hung that bell back. Oh, I do. Thank you SO much.');
  say(pages);
}

export const talk = (person: Npc) => PEOPLE[person.kind]();

function northObjective() {
  const { note, elder, scarf } = game.quest.flags;
  if (scarf) return "Follow Ma's road south, off the beach.";
  if (elder) return 'Ma took the road south. It starts at the beach.';
  if (note) return 'Ask Elder Odd next door about that road.';
  return 'Ma is not back. Look around at home.';
}

export function objective() {
  if (game.quest.map === 'causeway') return 'Follow the posts south.';
  if (game.quest.map === 'south') return 'Find Ma. She came to help at the sea wall.';
  return northObjective();
}
