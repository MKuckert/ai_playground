import { Sound } from './audio.ts';
import { say } from './dialog.ts';
import { startFade } from './fade.ts';
import { give } from './finds.ts';
import { saveQuest } from './save.ts';
import { game } from './state.ts';
import type { Npc, Person } from './types.ts';

const PEOPLE: Record<Person, () => void> = {
  ma: () => (game.quest.map === 'smithy' ? advise() : meetMa()),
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
  psst: () =>
    say([
      'Psst. I am Psst. Pie ten. Heart eighty. Cushion twenty-five.',
      'Tell nobody. Then they would all want one.',
    ]),
  gull: () => say('Came in with the tide. Not for sale. It tickles.'),
  heron: () =>
    say([
      'I watch the heron. The heron watches me. We have an understanding.',
      'It shrieks all day and no Listener ever comes. I would love to know how.',
    ]),
  ringer: () =>
    say([
      'I rang the bells of Hush for thirty years. Now I only ring them in my head.',
      'Loud is easy. Any child can do loud. The quiet between two strokes, that is the music.',
    ]),
  raker: () =>
    say([
      'East of here the sea floor falls dry when you ring. It stops being dry when you ring again.',
      'Ring on sand, child. Never with wet feet.',
    ]),
  pim: () =>
    after('Your mama came back. She walks very quietly for a big one.') ||
    whisper('You rang it. Mama says. I am not to look at you.', [
      'Shh. I am at five. You can hop too, if you land like snow.',
      'If you land like a person, they come.',
    ]),
  dumpling: () =>
    after('Your ma is back. I baked for her. Silently. The other half is yours.') ||
    whisper('So you are the bell one. I have no bread for you. Well. Half.', [
      'I knead. I never knock. One good knock on a loaf and we have company.',
      'Your ma ate standing up. Quietly. I liked her.',
    ]),
  keeper: () =>
    after('Your ma says the sea is breathing. I have stopped asking questions.') ||
    whisper('I had a quiet house until somebody rang. I will whisper this once.', [
      'Welcome to the Hushed Kettle. The kettle has not sung in years.',
      'We take it off before it gets ideas.',
    ]),
  caster: () =>
    after('Played to sleep, your ma says. I cast bells once. I may remember a tune.') ||
    whisper('Bell child. I can hear what you did. So can they.', [
      'I cast bells, once. Listen. A Listener runs to a bell. Straight to it, whatever lies between.',
      'And a pit does not care who falls in.',
    ]),
};

// Once Ma is back, some have something else to say. Gives back whether this was it.
function after(line: string) {
  if (!game.quest.flags.ma) return false;
  say(line);
  return true;
}

function meetMa() {
  // The sword is hers already if the file was closed in the middle of the talk.
  if (game.quest.sword) return tellTwist();
  say(
    [
      'There you are, Wren. You look chewed.',
      'Me too. I hid in the pipe room. We will not speak of it.',
      'The sea washed something up here in Hush. I put it back together.',
    ],
    { onClose: () => give('sword', undefined, tellTwist) },
  );
}

function tellTwist() {
  say(
    [
      game.quest.flags.blamed
        ? 'The town says you did it, with that bell. They are right, and they are wrong.'
        : 'Wren. That bell you hung back. It did something.',
      'Listen to the sea. In. Out. The tide is breath.',
      'Something very big sleeps below the sea wall.',
      'The crab with the bell for a hat kept it quiet. You took its hat and hung it up.',
      'Now it is waking. It has to be played back to sleep. Not fought. Played.',
      'I will be at my smithy. East of here, where the ground is dry at low water, a ship lies.',
    ],
    { onClose: maLeaves },
  );
}

function maLeaves() {
  game.quest.flags.ma = 1;
  saveQuest();
  Sound.fx('door');
  startFade(() => {
    game.entities = game.entities.filter(e => !(e.type === 'npc' && e.kind === 'ma'));
  });
}

const advise = () =>
  say([
    'A spin sends their spit back at them. Hold the hand, then let go.',
    'East, at low water, there is a ship. Ring first, then walk.',
  ]);

// Those who know who rang open with that.
function whisper(blame: string, pages: string[]) {
  say(game.quest.flags.blamed ? [blame, ...pages] : pages);
}

function warden() {
  if (after('She came back! I whispered hooray. Twice.')) return;
  say([
    'Home. Here I can whisper at full volume.',
    'Your ma walked to the Sluiceworks, west of town. To mend the belts that hold the sea back.',
    'She did not come back.',
  ]);
}

// The warden minds the gate for the first talk, and is at home ever after.
export function isAway(person: Person) {
  const { map, flags } = game.quest;
  if (person === 'warden') return (map === 'warden') !== !!flags.warden;
  // Ma waits by the sluice door until she has had her say, and is at her smithy ever after.
  if (person === 'ma') return map === 'smithy' ? !flags.ma : !flags.gnawer || !!flags.ma;
  return false;
}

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
  if (game.quest.flags.ma) return 'East of the town the sea floor falls dry at low water. A ship lies there.';
  if (game.quest.flags.gnawer) return 'Ma is waiting outside the sluice door.';
  if (game.quest.map === 'sluice') return 'Take the stairs down, after Ma.';
  if (['home', 'elder', 'north'].includes(game.quest.map)) return northObjective();
  if (game.quest.flags.warden) return 'Find Ma at the Sluiceworks, west of the town.';
  return 'Find Ma. She came to help at the sea wall.';
}
