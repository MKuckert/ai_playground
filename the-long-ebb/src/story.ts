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
  warden: () => (game.quest.map === 'warden' ? warden() : greet()),
  shop: () => say('Welcome! Step up to the counter and use the hand on the thing you want.'),
  pim: () =>
    whisper('You rang it. Mama says. I am not to look at you.', [
      'Shh. I am at five. You can hop too, if you land like snow.',
      'If you land like a person, they come.',
    ]),
  dumpling: () =>
    whisper('So you are the bell one. I have no bread for you. Well. Half.', [
      'I knead. I never knock. One good knock on a loaf and we have company.',
      'Your ma ate standing up. Quietly. I liked her.',
    ]),
  keeper: () =>
    whisper('I had a quiet house until somebody rang. I will whisper this once.', [
      'Welcome to the Hushed Kettle. The kettle has not sung in years.',
      'We take it off before it gets ideas.',
    ]),
  caster: () =>
    whisper('Bell child. I can hear what you did. So can they.', [
      'I cast bells, once. Listen. A Listener runs to a bell. Straight to it, whatever lies between.',
      'And a pit does not care who falls in.',
    ]),
};

// Those who know who rang open with that.
function whisper(blame: string, pages: string[]) {
  say(game.quest.flags.blamed ? [blame, ...pages] : pages);
}

function warden() {
  say([
    'Home. Here I can whisper at full volume.',
    'Your ma walked to the Sluiceworks, west of town. To mend the belts that hold the sea back.',
    'She did not come back.',
  ]);
}

// The warden minds the gate for the first talk, and is at home ever after.
export const isAway = (person: Person) =>
  person === 'warden' && (game.quest.map === 'warden') !== !!game.quest.flags.warden;

export function greet() {
  const pages = [
    'Psst! Not a sound in here, child. I am Hark. I mind the gate.',
    'Nobody in Hush makes a noise, on account of the Listeners.',
    'They cannot see a thing. They hear all of it.',
    'Your ma? She walked to the Sluiceworks, west of town, to mend the belts that hold the sea back.',
    'She did not come back.',
  ];
  if (game.quest.flags.blamed) pages.push('And I know who hung that bell back. Oh, I do. Thank you SO much.');
  game.quest.flags.warden = 1;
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
  if (game.quest.map === 'sluice') return 'Take the stairs down, after Ma.';
  if (['home', 'elder', 'north'].includes(game.quest.map)) return northObjective();
  if (game.quest.flags.warden) return 'Find Ma at the Sluiceworks, west of the town.';
  return 'Find Ma. She came to help at the sea wall.';
}
