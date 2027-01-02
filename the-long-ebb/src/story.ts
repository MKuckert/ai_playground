import { say } from './dialog.ts';
import { game } from './state.ts';
import type { Npc, Person } from './types.ts';
import type { MapId } from './world.ts';

const PEOPLE: Record<Person, () => void> = {
  note: () => say('A note from Ma: "Gone down to the beach. Love, Ma."'),
  scarf: () => say("Ma's red scarf, tied to a post. The knot is still tight."),
  elder: () => say('The ebb goes out further every time, Wren. I do not like it.'),
  shop: () => say('Welcome! Step up to the counter and use the hand on the thing you want.'),
};

export const talk = (person: Npc) => PEOPLE[person.kind]();

const OBJECTIVES: Partial<Record<MapId, string>> = {
  causeway: 'Follow the posts south.',
  south: 'Find a way through the sea wall.',
};

export const objective = () => OBJECTIVES[game.quest.map] ?? 'Something red flutters down on the beach.';
