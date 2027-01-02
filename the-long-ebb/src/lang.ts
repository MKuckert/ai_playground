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
    'Murrow Isle': 'Insel Murrow',
    Home: 'Zuhause',
    'Elder Odd': 'Ältester Odd',
    Lighthouse: 'Leuchtturm',
    'The paint has washed off.': 'Die Farbe ist abgewaschen.',
    "You got your mother's sea sword!": 'Du hast Mutters Seeschwert!',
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
    'You have {n} shells. Bushes and beasts drop more.':
      'Du hast {n} Muscheln. Büsche und Biester lassen mehr fallen.',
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
    'Welcome to Hush. Please keep your voice down.': 'Willkommen in Hush. Bitte leise sprechen.',
    'You got the great key! It opens the great red door.':
      'Du hast den großen Schlüssel! Er öffnet die große rote Tür.',
    'Continue a Tidebell file?': 'Tidebell-Stand mitnehmen?',
    'Start without one': 'Ohne Stand starten',
    '* finished': '* fertig',
    'The sea breathes to a bell again.': 'Das Meer atmet wieder zur Glocke.',
    'But each ebb goes out further.': 'Doch jede Ebbe geht weiter hinaus.',
    'One morning, there was a road.': 'Eines Morgens lag da ein Weg.',
    'Morning on Murrow Isle. Ma is still not back.': 'Morgen auf Murrow. Ma ist immer noch nicht zurück.',
    'A note from Ma: "Gone to see about that road. Back by supper. Eat something green."':
      'Ein Zettel von Ma: "Schau mir mal den Weg an. Bin zum Abendbrot da. Iss was Grünes."',
    'It is dated the day before yesterday.': 'Er ist von vorgestern.',
    "A red scarf on a post, fluttering. It is Ma's.":
      'Ein roter Schal flattert an einem Pfosten. Das ist Mas Schal.',
    'She went this way.': 'Hier ist sie langgegangen.',
    'That road goes south to Hush, Wren. Where the bells were cast.':
      'Der Weg führt nach Süden, Wren. Nach Hush, wo die Glocken gegossen wurden.',
    'Your ma went to help at their sea wall. She said a day. Ma-days are long.':
      'Deine Ma hilft dort an der Seemauer. Einen Tag, sagte sie. Ma-Tage sind lang.',
    'I walked out to the third post. Do not tell anyone. Especially nobody tall.':
      'Ich war bis zum dritten Pfosten. Sag es keinem. Vor allem keinem Großen.',
    'Forty years I have fished here. This morning my boat was parked in a field.':
      'Seit vierzig Jahren fische ich hier. Heute früh stand mein Boot auf einem Acker.',
    'The field is the sea floor.': 'Der Acker ist der Meeresgrund.',
    'Psst! Not a sound in here, child. I am Hark. I mind the gate.':
      'Pst! Hier drin keinen Mucks, Kind. Ich bin Hark. Ich hüte das Tor.',
    'Nobody in Hush makes a noise, on account of the Listeners.':
      'In Hush macht niemand Lärm. Wegen der Lauscher.',
    'They cannot see a thing. They hear all of it.': 'Sehen können sie nichts. Dafür hören sie alles.',
    'And I know who hung that bell back. Oh, I do. Thank you SO much.':
      'Und ich weiß, wer die Glocke wieder aufgehängt hat. Oh ja. VIELEN Dank auch.',
    'Murrow village. South: the beach. Below, in fresh chalk: "AND A ROAD!"':
      'Dorf Murrow. Süden: der Strand. Darunter frisch mit Kreide: "UND EIN WEG!"',
    'The sea took your shells.': 'Das Meer nahm die Muscheln.',
    'The sea took the puffers.': 'Das Meer nahm die Fische.',
    'The sea took the feather.': 'Das Meer nahm die Feder.',
    'The sea took the spare hearts.': 'Das Meer nahm die Extraherzen.',
    'The sea took the sword.': 'Das Meer nahm das Schwert.',
    'The sea gate slams shut behind you. The whole sea stands behind it.':
      'Das Seetor kracht hinter dir zu. Dahinter steht das ganze Meer.',
    'Find Ma. She came to help at the sea wall.': 'Finde Ma. Sie wollte an der Seemauer helfen.',
    "Follow Ma's road south, off the beach.": 'Folge Mas Weg vom Strand nach Süden.',
    'Ma took the road south. It starts at the beach.':
      'Ma hat den Weg nach Süden genommen. Er beginnt am Strand.',
    'Ask Elder Odd next door about that road.': 'Frag den Ältesten Odd nebenan nach dem Weg.',
    'Ma is not back. Look around at home.': 'Ma ist nicht zurück. Sieh dich zu Hause um.',
    'Follow the posts south.': 'Folge den Pfosten nach Süden.',
    "The Warden's House": 'Haus des Wächters',
    'The Hushed Kettle': 'Zum stillen Kessel',
    'The Ropery': 'Die Seilerei',
    'The shop is shut. A card in the window says: "Later."':
      'Der Laden ist zu. Im Fenster ein Schild: "Später."',
    'No hammering. Somebody is expected.': 'Nicht hämmern. Wir erwarten jemanden.',
    'Your ma? She walked to the Sluiceworks, west of town, to mend the belts that hold the sea back.':
      'Deine Ma? Sie ist zum Schleusenwerk, westlich der Stadt. Die Bänder flicken, die das Meer zurückhalten.',
    'She did not come back.': 'Sie ist nicht zurückgekommen.',
    'Home. Here I can whisper at full volume.': 'Daheim. Hier darf ich in voller Lautstärke flüstern.',
    'Your ma walked to the Sluiceworks, west of town. To mend the belts that hold the sea back.':
      'Deine Ma ist zum Schleusenwerk, westlich der Stadt. Die Bänder flicken, die das Meer zurückhalten.',
    'You rang it. Mama says. I am not to look at you.':
      'Du warst das mit der Glocke. Sagt Mama. Ich darf dich nicht angucken.',
    'Shh. I am at five. You can hop too, if you land like snow.':
      'Psst. Ich bin bei fünf. Du darfst mithüpfen, wenn du landest wie Schnee.',
    'If you land like a person, they come.': 'Landest du wie ein Mensch, kommen sie.',
    'So you are the bell one. I have no bread for you. Well. Half.':
      'Du bist also das Glockenkind. Für dich hab ich kein Brot. Na gut. Ein halbes.',
    'I knead. I never knock. One good knock on a loaf and we have company.':
      'Ich knete. Ich klopfe nie. Einmal aufs Brot geklopft, und wir haben Besuch.',
    'Your ma ate standing up. Quietly. I liked her.':
      'Deine Ma hat im Stehen gegessen. Leise. Ich mochte sie.',
    'I had a quiet house until somebody rang. I will whisper this once.':
      'Mein Haus war still, bis jemand geläutet hat. Ich flüstere es nur einmal.',
    'Welcome to the Hushed Kettle. The kettle has not sung in years.':
      'Willkommen im stillen Kessel. Gepfiffen hat der seit Jahren nicht.',
    'We take it off before it gets ideas.': 'Wir nehmen ihn vorher vom Herd, ehe er auf Ideen kommt.',
    'Bell child. I can hear what you did. So can they.':
      'Glockenkind. Ich höre, was du getan hast. Die auch.',
    'I cast bells, once. Listen. A Listener runs to a bell. Straight to it, whatever lies between.':
      'Ich habe mal Glocken gegossen. Hör zu. Ein Lauscher rennt zur Glocke. Schnurstracks, egal was dazwischen liegt.',
    'And a pit does not care who falls in.': 'Und einer Grube ist es gleich, wer hineinfällt.',
    'Find Ma at the Sluiceworks, west of the town.': 'Finde Ma beim Schleusenwerk, westlich der Stadt.',
    'Take the stairs down, after Ma.': 'Die Treppen hinunter, Ma hinterher.',
    'CRUNCH!': 'KNACK!',
    'Behind you, a grille has crashed down.': 'Hinter dir ist ein Gitter heruntergekracht.',
    'NOTICE: Your LEFT has been removed. The belts still run all four ways. Use them.':
      'HINWEIS: Dein LINKS wurde entfernt. Die Bänder laufen weiter in alle vier Richtungen. Bitte nutzen.',
    'NOTICE: Your UP has been removed. The belts still run all four ways. Use them.':
      'HINWEIS: Dein OBEN wurde entfernt. Die Bänder laufen weiter in alle vier Richtungen. Bitte nutzen.',
    'NOTICE: Your RIGHT has been removed. The belts still run all four ways. Use them.':
      'HINWEIS: Dein RECHTS wurde entfernt. Die Bänder laufen weiter in alle vier Richtungen. Bitte nutzen.',
    'NOTICE: Your DOWN has been removed. The belts still run all four ways. Use them.':
      'HINWEIS: Dein UNTEN wurde entfernt. Die Bänder laufen weiter in alle vier Richtungen. Bitte nutzen.',
    'NOTICE: Belts carry a little past their end. Pits cost nothing but time.':
      'HINWEIS: Bänder tragen ein Stück über ihr Ende. Gruben kosten nur Zeit.',
    'NOTICE: The plate wants weight. Kettle crabs are weight. They hide when you come close: then push.':
      'HINWEIS: Die Platte braucht Gewicht. Kesselkrebse sind Gewicht. Kommst du nah, verstecken sie sich: dann schieben.',
    'NOTICE: Something on the works hears bells. The belts carry it too.':
      'HINWEIS: Etwas in der Anlage hört Glocken. Die Bänder tragen es auch.',
    'NOTICE: One switch turns ALL the belts round.': 'HINWEIS: Ein Schalter dreht ALLE Bänder um.',
    'NOTICE: The spitting statue throws you back a step. No complaints are taken.':
      'HINWEIS: Die spuckende Statue wirft dich einen Schritt zurück. Keine Beschwerden.',
    'NOTICE: Belts carry kettles. Let them do the walking.':
      'HINWEIS: Bänder tragen auch Kessel. Lass sie laufen.',
    'NOTICE: Staff rations are stored behind the belt. Not for visitors.':
      'HINWEIS: Personalverpflegung lagert hinter dem Band. Nicht für Besucher.',
    'NOTICE: The short way is out of order. So is the other short way.':
      'HINWEIS: Der kurze Weg ist außer Betrieb. Der andere kurze Weg auch.',
    'NOTICE: Everything at once. Good luck has been removed for repairs.':
      'HINWEIS: Alles auf einmal. Das Glück ist zur Reparatur.',
    'The hand can swing it now. Hold the button, then let go, to spin. The spin sends shots back.':
      'Die Hand schwingt es. Halten und loslassen: Wirbel! Der Wirbel schickt Geschosse zurück.',
    'NOTICE: Something is chewing the works. Do not feed it any more of yourself.':
      'HINWEIS: Etwas kaut am Werk. Bitte nicht mit weiteren Körperteilen füttern.',
    'NOTICE: Stand on a belt before a post. Step aside when it grinds. Then pull the lever on the wall.':
      'HINWEIS: Aufs Band vor einen Pfosten stellen. Knirscht es: ausweichen. Dann den Hebel an der Wand ziehen.',
    'NOTICE: Repairs complete. Tape is not covered by the warranty.':
      'HINWEIS: Reparatur beendet. Klebeband fällt nicht unter die Garantie.',
    'Mended. Mostly.': 'Geflickt. Größtenteils.',
    "Ma's Smithy": 'Mas Schmiede',
    'There you are, Wren. You look chewed.': 'Da bist du ja, Wren. Du siehst angekaut aus.',
    'Me too. I hid in the pipe room. We will not speak of it.':
      'Ich auch. Ich saß im Rohrkeller. Darüber reden wir nicht.',
    'The sea washed something up here in Hush. I put it back together.':
      'Das Meer hat in Hush etwas angespült. Ich habe es wieder zusammengesetzt.',
    'The town says you did it, with that bell. They are right, and they are wrong.':
      'Die Stadt sagt, du warst das mit der Glocke. Sie haben recht, und sie haben unrecht.',
    'Wren. That bell you hung back. It did something.':
      'Wren. Die Glocke, die du aufgehängt hast. Die hat etwas getan.',
    'Listen to the sea. In. Out. The tide is breath.': 'Hör dem Meer zu. Ein. Aus. Die Gezeiten sind Atem.',
    'Something very big sleeps below the sea wall.': 'Unter der Seemauer schläft etwas sehr Großes.',
    'The crab with the bell for a hat kept it quiet. You took its hat and hung it up.':
      'Der Krebs mit der Glocke als Hut hielt es ruhig. Du hast ihm den Hut genommen und aufgehängt.',
    'Now it is waking. It has to be played back to sleep. Not fought. Played.':
      'Jetzt wacht es auf. Man muss es wieder in den Schlaf spielen. Nicht bekämpfen. Spielen.',
    'I will be at my smithy. East of here, where the ground is dry at low water, a ship lies.':
      'Ich bin in meiner Schmiede. Im Osten, wo bei Ebbe der Grund trocken ist, liegt ein Schiff.',
    'A spin sends their spit back at them. Hold the hand, then let go.':
      'Ein Wirbel schickt ihre Spucke zurück. Hand halten und loslassen.',
    'East, at low water, there is a ship. Ring first, then walk.':
      'Im Osten liegt bei Ebbe ein Schiff. Erst läuten, dann laufen.',
    'Your mama came back. She walks very quietly for a big one.':
      'Deine Mama ist wieder da. Für eine Große läuft sie sehr leise.',
    'Your ma is back. I baked for her. Silently. The other half is yours.':
      'Deine Ma ist zurück. Ich habe für sie gebacken. Lautlos. Die andere Hälfte ist deine.',
    'Your ma says the sea is breathing. I have stopped asking questions.':
      'Deine Ma sagt, das Meer atmet. Ich stelle keine Fragen mehr.',
    'Played to sleep, your ma says. I cast bells once. I may remember a tune.':
      'In den Schlaf spielen, sagt deine Ma. Ich habe mal Glocken gegossen. Vielleicht weiß ich noch ein Lied.',
    'She came back! I whispered hooray. Twice.': 'Sie ist zurück! Ich habe Hurra geflüstert. Zweimal.',
    'Ma is waiting outside the sluice door.': 'Ma wartet vor dem Schleusentor.',
    'The cushion caught you.': 'Das Kissen fing dich.',
    'Your old purse! 30 shells.': 'Dein Beutel! 30 Muscheln.',
    'Psst. A hot fish pie. Fills all your hearts. 10 shells. Buy it?':
      'Psst. Eine heiße Fischpastete. Füllt alle Herzen. 10 Muscheln. Kaufen?',
    'Psst. You are full already. Come back hungry.': 'Psst. Du bist satt. Komm hungrig wieder.',
    'Psst. A heart vessel, for good. 80 shells. Buy it?':
      'Psst. Ein Herzgefäß, für immer. 80 Muscheln. Kaufen?',
    'Psst. A cushion. It catches you, once. 25 shells. Buy it?':
      'Psst. Ein Kissen. Es fängt dich auf, einmal. 25 Muscheln. Kaufen?',
    'Psst. One cushion is enough. Two is a bed.': 'Psst. Ein Kissen reicht. Zwei sind ein Bett.',
    'You tuck the cushion under your arm. It will catch you when your hearts run out.':
      'Du klemmst dir das Kissen unter den Arm. Es fängt dich auf, wenn dir die Herzen ausgehen.',
    'Psst. I am Psst. Pie ten. Heart eighty. Cushion twenty-five.':
      'Psst. Ich bin Psst. Pastete zehn. Herz achtzig. Kissen fünfundzwanzig.',
    'Tell nobody. Then they would all want one.': 'Sag es keinem. Sonst wollen alle eins.',
    'Came in with the tide. Not for sale. It tickles.': 'Mit der Flut gekommen. Unverkäuflich. Sie kitzelt.',
    'I watch the heron. The heron watches me. We have an understanding.':
      'Ich beobachte den Reiher. Der Reiher beobachtet mich. Wir verstehen uns.',
    'It shrieks all day and no Listener ever comes. I would love to know how.':
      'Er kreischt den ganzen Tag, und nie kommt ein Lauscher. Ich wüsste zu gern, wie.',
    'I rang the bells of Hush for thirty years. Now I only ring them in my head.':
      'Dreißig Jahre habe ich die Glocken von Hush geläutet. Jetzt läute ich sie nur noch im Kopf.',
    'Loud is easy. Any child can do loud. The quiet between two strokes, that is the music.':
      'Laut ist leicht. Laut kann jedes Kind. Die Stille zwischen zwei Schlägen, das ist die Musik.',
    'East of here the sea floor falls dry when you ring. It stops being dry when you ring again.':
      'Östlich von hier fällt der Meeresgrund trocken, wenn du läutest. Läutest du wieder, ist es damit vorbei.',
    'Ring on sand, child. Never with wet feet.': 'Läute auf Sand, Kind. Nie mit nassen Füßen.',
    'East of the town the sea floor falls dry at low water. A ship lies there.':
      'Östlich der Stadt fällt bei Ebbe der Meeresgrund trocken. Dort liegt ein Schiff.',
    'A great door in the sea wall, sealed. Warm air comes from the gap. It goes. It comes. Like breath.':
      'Ein großes Tor in der Seemauer, versiegelt. Warme Luft kommt aus dem Spalt. Sie geht. Sie kommt. Wie Atem.',
    'The foundry door is cold, and shut. There is a keyhole. No key. Yet.':
      'Die Tür der Gießerei ist kalt und zu. Ein Schlüsselloch gibt es. Keinen Schlüssel. Noch nicht.',
    'The wreck has a door. It is nailed shut, for now. This is where the story stops in this version.':
      'Das Wrack hat eine Tür. Sie ist vorerst zugenagelt. Hier endet die Geschichte in dieser Version.',
    'Unfinished: the wreck comes next.': 'Unfertig: Als Nächstes kommt das Wrack.',
    "Psst's Stall": 'Psst-Laden',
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
