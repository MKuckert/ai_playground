import type { Vars } from './types.ts';

export const LANGS = { en: 'English', de: 'Deutsch' };

export type Lang = keyof typeof LANGS;

export const TEXT: Record<Lang, Record<string, string>> = {
  en: {},
  de: {
    Map: 'Karte',
    Settings: 'Optionen',
    Language: 'Sprache',
    Sound: 'Ton',
    Fullscreen: 'Vollbild',
    Case: 'Gehäuse',
    Yellow: 'Gelb',
    Berry: 'Beere',
    Teal: 'Petrol',
    Grape: 'Traube',
    Kiwi: 'Kiwi',
    Clear: 'Klar',
    'Save files': 'Spielstände',
    Play: 'Spielen',
    Copy: 'Kopieren',
    'Copy (no free file)': 'Kopieren (alles voll)',
    Delete: 'Löschen',
    'Delete file {n}?': 'Spielstand {n} löschen?',
    'No, keep it': 'Nein, behalten',
    'Yes, delete it': 'Ja, löschen',
    On: 'An',
    Off: 'Aus',
    Back: 'Zurück',
    'Arrows or WASD to move. X is the hand and sword, Z the bell, C the puffers, V the feather. Enter opens the map, Esc the settings.':
      'Pfeile oder WASD zum Laufen. X ist Hand und Schwert, Z die Glocke, C die Knallfische, V die Feder. Enter öffnet die Karte, Esc die Optionen.',
    'Direction pad': 'Steuerkreuz',
    'Talk, open or swing sword': 'Reden, öffnen oder Schwert schwingen',
    'Ring the bell': 'Glocke läuten',
    'Set down a puffer, {n} left': 'Knallfisch absetzen, noch {n}',
    Hop: 'Hüpfen',
    Continue: 'Weiterspielen',
    'New game': 'Neues Spiel',
    Unreadable: 'Nicht lesbar',
    Yes: 'Ja',
    No: 'Nein',
    Tidebell: 'Glocke',
    Puffers: 'Fische',
    Feather: 'Feder',
    'Washed out': 'Fortgespült',
    'Press a button to try again': 'Drück einen Knopf',
    'Press a button': 'Drück einen Knopf',
    'The End': 'Ende',
    'The sea breathed to a bell.': 'Das Meer atmete zur Glocke.',
    'Then, one night, no bell.': 'Eines Nachts blieb sie still.',
    'And the sea held its breath.': 'Das Meer hielt den Atem an.',
    'And the sea breathed out.': 'Und das Meer atmete aus.',
    'Low water. High water. Low.': 'Ebbe. Flut. Und wieder Ebbe.',
    '{m} min, {h} hearts, {d} falls': '{m} Min, {h} Herzen, {d} Stürze',
    'Murrow Isle': 'Insel Murrow',
    Home: 'Zuhause',
    'Elder Odd': 'Ältester Odd',
    Lighthouse: 'Leuchtturm',
    'The paint has washed off.': 'Die Farbe ist abgewaschen.',
    "You got your mother's sea sword!": 'Du hast Mutters Seeschwert!',
    'The hand can swing it now. Hold the button, then let go, to spin.':
      'Die Hand schwingt es. Halten und loslassen: Wirbel!',
    'You got the TIDEBELL!': 'Du hast die GEZEITENGLOCKE!',
    'This button rings it. The sea will fall, or rise again. Try it now!':
      'Dieser Knopf läutet sie. Das Meer sinkt oder steigt. Probier es aus!',
    'You got a bag of puffers!': 'Du hast einen Beutel Knallfische!',
    'This button sets one down. Then step well back! They open cracked walls.':
      'Setzt einen ab. Dann weit weg! Sie sprengen rissige Wände.',
    'You got the Gull Feather!': 'Du hast die Möwenfeder!',
    'This button makes you hop over pits and low trouble.':
      'Dieser Knopf lässt dich über Gruben und niedrigen Ärger hüpfen.',
    'You got a small key. It opens one locked door here.':
      'Du hast einen kleinen Schlüssel. Er öffnet hier eine verschlossene Tür.',
    'You got a heart vessel! Your life grows by one heart.':
      'Du hast ein Herzgefäß! Dein Leben wächst um ein Herz.',
    'You found 20 shells!': 'Du hast 20 Muscheln gefunden!',
    'You found 30 shells!': 'Du hast 30 Muscheln gefunden!',
    'You found 50 shells!': 'Du hast 50 Muscheln gefunden!',
    'Move with the pad. The hand talks, opens things and turns the page.':
      'Lauf mit dem Steuerkreuz. Die Hand redet, öffnet Dinge und blättert um.',
    'Welcome! Step up to the counter and use the hand on the thing you want.':
      'Willkommen! Tritt an die Theke und benutz die Hand bei dem, was du haben möchtest.',
    'A hot fish pie. Fills all your hearts. 10 shells. Buy it?':
      'Eine heiße Fischpastete. Füllt alle Herzen. 10 Muscheln. Kaufen?',
    'Five fresh puffers. 15 shells. Buy them?': 'Fünf frische Knallfische. 15 Muscheln. Kaufen?',
    'A heart vessel, for good. 60 shells. Buy it?': 'Ein Herzgefäß, für immer. 60 Muscheln. Kaufen?',
    'You have {n} shells. Bushes and beasts drop more.':
      'Du hast {n} Muscheln. Büsche und Biester lassen mehr fallen.',
    'You are full already! Come back when you are hungry.':
      'Du bist doch satt! Komm wieder, wenn du Hunger hast.',
    'Your bag is full of puffers.': 'Dein Beutel ist voller Knallfische.',
    'The log would sink with you on it! Step onto dry ground first.':
      'Der Stamm würde mit dir versinken! Geh erst auf trockenen Boden.',
    'The water would close over your head! Step onto dry ground first.':
      'Das Wasser würde über dir zusammenschlagen! Geh erst auf trockenen Boden.',
    'Locked. A small key from somewhere in here should fit.':
      'Verschlossen. Ein kleiner Schlüssel von hier drinnen sollte passen.',
    'A great red door. It wants an equally great key.':
      'Eine große rote Tür. Sie will einen ebenso großen Schlüssel.',
    'The Long Ebb game screen': 'The-Long-Ebb-Spielbild',
    Unfinished: 'Unfertig',
    'The Causeway': 'Der Damm',
    Hush: 'Hush',
    'The Sluiceworks': 'Das Schleusenwerk',
    'Murrow village. South: the beach.': 'Dorf Murrow. Süden: der Strand.',
    'Welcome to Hush. Please keep your voice down.': 'Willkommen in Hush. Bitte leise sprechen.',
    'Murrow Isle. Morning. The lowest ebb yet.': 'Insel Murrow. Morgen. So tief war die Ebbe noch nie.',
    'A note from Ma: "Gone down to the beach. Love, Ma."':
      'Ein Zettel von Ma: "Bin unten am Strand. Kuss, Ma."',
    "Ma's red scarf, tied to a post. The knot is still tight.":
      'Mas roter Schal, an einen Pfosten gebunden. Der Knoten sitzt noch fest.',
    'The ebb goes out further every time, Wren. I do not like it.':
      'Jede Ebbe geht weiter hinaus, Wren. Das gefällt mir nicht.',
    'Live puffers! You need a proper puffer bag to carry these.':
      'Lebende Knallfische! Dafür brauchst du einen richtigen Fischbeutel.',
    'You got the great key! It opens the great red door.':
      'Du hast den großen Schlüssel! Er öffnet die große rote Tür.',
    'Follow the posts south.': 'Folge den Pfosten nach Süden.',
    'Find a way through the sea wall.': 'Finde einen Weg durch die Seemauer.',
    'Something red flutters down on the beach.': 'Unten am Strand flattert etwas Rotes.',
  },
};

export let lang: Lang = 'en';

export const setLang = (code: Lang) => {
  lang = code;
};

export const tr = (text: string, vars?: Vars) => {
  const translated = TEXT[lang][text] || text;
  return vars ? translated.replace(/\{(\w+)\}/g, (_, name) => String(vars[name])) : translated;
};
