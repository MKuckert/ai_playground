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
    'Tidebell game screen': 'Tidebell-Spielbild',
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
    Shop: 'Laden',
    Lighthouse: 'Leuchtturm',
    'Ebb Grotto': 'Ebbgrotte',
    'Gull Roost': 'Möwenhorst',
    'Mossy Hollow': 'Moosgrund',
    'Drowned Belfry': 'Glockenturm',
    'Murrow village. South: the beach. West: Deepwood. North: Ridge road. East: the meadow.':
      'Dorf Murrow. Süden: der Strand. Westen: Tiefwald. Norden: Kammweg. Osten: die Wiese.',
    'Bathers beware! The tide has not turned in nine days. West: Heron cove. East: the flats.':
      'Achtung, Badegäste! Seit neun Tagen keine Ebbe. Westen: Reiherbucht. Osten: das Watt.',
    'Mossy Hollow. Mind the slimes. They bite, in their way.':
      'Moosgrund. Vorsicht, Schleime. Sie beißen, auf ihre Art.',
    'Gull Roost. The door fell in. Anyone with a good loud puffer is welcome to knock.':
      'Möwenhorst. Die Tür ist verschüttet. Wer einen schön lauten Knallfisch hat, darf gern anklopfen.',
    'Ford. Cross at LOW tide only.': 'Furt. Nur bei EBBE begehbar.',
    'Log bridge. Floats at HIGH tide only.': 'Baumstammbrücke. Schwimmt nur bei FLUT.',
    'The Belfry. The ground has given way! Turn back unless you can hop like a gull.':
      'Der Glockenturm. Der Boden ist eingebrochen! Umkehren, wer nicht hüpfen kann wie eine Möwe.',
    'Something glints out on the sandbar when the water is low...':
      'Bei Ebbe glitzert draußen auf der Sandbank etwas...',
    'Murrow Light. Visitors welcome. Wipe your boots.':
      'Leuchtturm Murrow. Besuch willkommen. Stiefel abputzen.',
    'The paint has washed off.': 'Die Farbe ist abgewaschen.',
    "You got your mother's sea sword!": 'Du hast Mutters Seeschwert!',
    'The hand can swing it now. Hold the button, then let go, to spin.':
      'Die Hand schwingt es. Halten und loslassen: Wirbel!',
    'You got the Coral Edge! It cuts twice as deep.':
      'Du hast die Korallenklinge! Sie schneidet doppelt so tief.',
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
    'You got the Belfry key! It opens the great red door.':
      'Du hast den Turmschlüssel! Er öffnet die große rote Tür.',
    'You got a heart vessel! Your life grows by one heart.':
      'Du hast ein Herzgefäß! Dein Leben wächst um ein Herz.',
    'You found 20 shells!': 'Du hast 20 Muscheln gefunden!',
    'You found 30 shells!': 'Du hast 30 Muscheln gefunden!',
    'You found 50 shells!': 'Du hast 50 Muscheln gefunden!',

    'Murrow Isle. Morning. Ninth day of high water.': 'Insel Murrow. Morgen. Der neunte Tag mit Hochwasser.',
    'Move with the pad. The hand talks, opens things and turns the page.':
      'Lauf mit dem Steuerkreuz. Die Hand redet, öffnet Dinge und blättert um.',
    'A note from Mother: "Wren, dear. Gone to help at the sea wall. The water still will not go down."':
      'Ein Zettel von Mutter: "Wren, Schatz. Bin am Deich und helfe. Das Wasser will einfach nicht sinken."',
    '"Elder Odd wants you. Red roof, north-west. Wear your raincoat. Love, Ma."':
      '"Der Älteste Odd sucht dich. Rotes Dach, im Nordwesten. Zieh die Regenjacke an. Kuss, Ma."',
    'I heard it! BONG! All the way from the hill!': 'Ich hab sie gehört! BONG! Bis vom Hügel runter!',
    'I saw a big chest on the beach! Go south! I bet it has a sword. Or a sandwich.':
      'Am Strand steht eine große Truhe! Geh nach Süden! Bestimmt ist ein Schwert drin. Oder ein Butterbrot.',
    'You can chop bushes now? Deepwood is behind the ones to the WEST. Wicked.':
      'Du kannst jetzt Büsche zerhauen? Hinter denen im WESTEN liegt der Tiefwald. Krass.',
    'Ring it again! Ring it again! The fish all go sideways!':
      'Noch mal läuten! Noch mal! Die Fische schwimmen dann alle seitwärts!',
    'Tide in, tide out. Never thought I would weep at mud.':
      'Flut rein, Flut raus. Dass ich mal wegen Schlick weine, hätte ich nie gedacht.',
    'Low water? Then the flats are open, south-east past the beach. An old grotto sits in the middle.':
      'Ebbe? Dann ist das Watt frei, im Südosten hinter dem Strand. Mittendrin liegt eine alte Grotte.',
    'Nine days of high water. My boat is up a tree. Do not ask which tree.':
      'Neun Tage Hochwasser. Mein Boot hängt in einem Baum. Frag nicht, in welchem.',
    'You have given the sea its breath back, Wren. Sit. Eat something. Then tell me ALL of it.':
      'Du hast dem Meer den Atem zurückgegeben, Wren. Setz dich. Iss etwas. Und dann erzähl mir ALLES.',
    'Wren! At last. You have seen the water. The tide has stood still for nine days.':
      'Wren! Endlich. Du hast das Wasser gesehen. Seit neun Tagen stehen die Gezeiten still.',
    'The great bell of the Belfry calls the sea in and out. Something has taken it.':
      'Die große Glocke im Glockenturm ruft das Meer herein und hinaus. Etwas hat sie gestohlen.',
    'It has a little sister: the TIDEBELL. My gran hid it in Mossy Hollow, north of Deepwood.':
      'Sie hat eine kleine Schwester: die GEZEITENGLOCKE. Meine Oma hat sie im Moosgrund versteckt, nördlich vom Tiefwald.',
    "Fetch your mother's sword from the beach first. The slimes have grown bold.":
      'Hol zuerst das Schwert deiner Mutter vom Strand. Die Schleime sind frech geworden.',
    'Forty years I have kept this light. Never seen the sea so pleased with itself.':
      'Vierzig Jahre hüte ich dieses Licht. So zufrieden habe ich das Meer noch nie gesehen.',
    'From up here I saw it: a crab the size of a cottage, climbing to the Belfry.':
      'Von hier oben habe ich es gesehen: eine Krabbe, groß wie ein Haus, auf dem Weg zum Glockenturm.',
    'It was wearing the great bell. As a HAT. A bell can be hurt by a bell, I should think.':
      'Sie trug die große Glocke. Als HUT. Gegen eine Glocke hilft wohl am besten eine Glocke.',
    'I keep a heart vessel on the table, if you have shells to spare.':
      'Auf dem Tisch steht ein Herzgefäß, falls du Muscheln übrig hast.',
    'Heroes pay full price. Sorry! Policy.': 'Auch Helden zahlen voll. Tut mir leid! Hausregel.',
    'Welcome! Step up to the counter and use the hand on the thing you want.':
      'Willkommen! Tritt an die Theke und benutz die Hand bei dem, was du haben möchtest.',
    'Oh! Hands that carry a puffer AND knock politely. How rare.':
      'Oh! Hände, die einen Knallfisch tragen UND höflich anklopfen. Wie selten.',
    'I am the moth of this spring. Take this. It beats quite loudly at night.':
      'Ich bin die Motte dieser Quelle. Nimm das hier. Nachts schlägt es ziemlich laut.',
    'Drink, and be mended. The spring has no bottom, and neither do I.':
      'Trink und werde heil. Die Quelle hat keinen Grund, und ich brauche auch keinen.',
    'A hot fish pie. Fills all your hearts. 10 shells. Buy it?':
      'Eine heiße Fischpastete. Füllt alle Herzen. 10 Muscheln. Kaufen?',
    'Five fresh puffers. 15 shells. Buy them?': 'Fünf frische Knallfische. 15 Muscheln. Kaufen?',
    'A heart vessel, for good. 60 shells. Buy it?': 'Ein Herzgefäß, für immer. 60 Muscheln. Kaufen?',
    'Live puffers! You need a proper puffer bag to carry these. There is an old one in the Ebb Grotto, out on the flats.':
      'Lebende Knallfische! Dafür brauchst du einen richtigen Fischbeutel. In der Ebbgrotte draußen im Watt liegt noch ein alter.',
    'You have {n} shells. Bushes and beasts drop more.':
      'Du hast {n} Muscheln. Büsche und Biester lassen mehr fallen.',
    'You are full already! Come back when you are hungry.':
      'Du bist doch satt! Komm wieder, wenn du Hunger hast.',
    'Your bag is full of puffers.': 'Dein Beutel ist voller Knallfische.',
    'The tide turns again. Walk the island as you please.':
      'Ebbe und Flut sind zurück. Lauf über die Insel, wie du magst.',
    'Elder Odd is waiting. Red roof, north-west corner of the village.':
      'Der Älteste Odd wartet. Rotes Dach, im Nordwesten des Dorfes.',
    "Mother's sword lies in a chest on the beach, south of the village.":
      'Mutters Schwert liegt in einer Truhe am Strand, südlich vom Dorf.',
    'Cut the bushes WEST of the village. Go through Deepwood, then north to Mossy Hollow.':
      'Zerhau die Büsche WESTLICH vom Dorf. Durch den Tiefwald, dann nach Norden zum Moosgrund.',
    'Ring the bell for low water, then find the grotto on the flats, east of the beach.':
      'Läute die Glocke für Ebbe und such die Grotte im Watt, östlich vom Strand.',
    'Take the ridge road north of the village. A cracked cliff there hides the Gull Roost.':
      'Nimm den Kammweg nördlich vom Dorf. Hinter einer rissigen Felswand liegt der Möwenhorst.',
    'East of the ridge, cross the ford at low tide and the log bridge at high tide. Then go north.':
      'Östlich vom Kamm: bei Ebbe durch die Furt, bei Flut über die Baumstämme. Dann nach Norden.',
    'The Belfry key opens the great red door. Your bell may stun what waits behind it.':
      'Der Turmschlüssel öffnet die große rote Tür. Deine Glocke betäubt vielleicht, was dahinter wartet.',
    'The log would sink with you on it! Step onto dry ground first.':
      'Der Stamm würde mit dir versinken! Geh erst auf trockenen Boden.',
    'The water would close over your head! Step onto dry ground first.':
      'Das Wasser würde über dir zusammenschlagen! Geh erst auf trockenen Boden.',
    'Locked. A small key from somewhere in here should fit.':
      'Verschlossen. Ein kleiner Schlüssel von hier drinnen sollte passen.',
    'A great red door. It wants an equally great key.':
      'Eine große rote Tür. Sie will einen ebenso großen Schlüssel.',
    'The old crab drops its stolen shell, says something rude in Crab, and scuttles off sideways.':
      'Die alte Krabbe lässt ihre gestohlene Schale fallen, sagt etwas Unhöfliches auf Krabbisch und huscht seitwärts davon.',
    'The great bell is free. Wren sets a shoulder to it, and pushes...':
      'Die große Glocke ist frei. Wren stemmt die Schulter dagegen und drückt...',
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
