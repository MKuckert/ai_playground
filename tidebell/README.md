# Tidebell

A top-down action adventure for phones, inspired by classic handheld adventures. Plain HTML, canvas and Web Audio, written in TypeScript, with no dependencies in the published game. Run `npm start` in the repository root and open `http://localhost:8080/tidebell/`. Run it again after a change: it compiles `src/` into the `js/` that `index.html` loads.

## Source

`index.html` and `style.css` are the handheld. In `src/`:

| Area            | Files                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Start and clock | `main` starts the game, `update` is one tick (60 each second), `state` holds what the game currently is, `fade`, `version`                                               |
| The island      | `world` (maps, doors, creatures, chests, signs, texts of finds), `tiles` (what can be walked on), `grid`, `rooms` (entering and crossing rooms), `places`                |
| Rules           | `player`, `sword`, `items`, `interact`, `finds`, `shop`, `story`, `entities`, `creatures`, `foe-moves`, `boss`, `loot`, `combat`, `effects`                              |
| Screens         | `title`, `intro`, `menu` (the map), `settings`, `dialog`, `game-over`, `ending`                                                                                          |
| Drawing         | `draw` picks the screen; `draw-world`, `draw-player`, `draw-entity`, `draw-settings`, `hud`, `sea`; `canvas` has the basics, `font` the letters, `sprites` the pixel art |
| Tiles           | `paint-tiles`, `island-tiles`, `indoor-tiles`, `tile-kit`                                                                                                                |
| The handheld    | `input`, `buttons`, `case` (housing colours), `board` (the insides of the clear case), `fullscreen`                                                                      |
| Sound           | `audio` plays, `songs` holds the tunes                                                                                                                                   |
| Saving          | `quest` (what a save file holds, and how old ones are upgraded), `save` (save files and settings in the browser)                                                         |
| Languages       | `lang`: the English text in the code is the key, every other language is one dictionary. To add one, put its name in `LANGS` and its dictionary in `TEXT`                |

`types` describes what several areas share, such as entities and the game state. Types that follow from a table sit next to it: a new map in `world` or a new item in `items` extends `MapId` or `Item`, and `make check` then points at the places that do not handle it yet.

To change what saved data means, append a step to `UPGRADES` in `quest`. It raises the version of the save files. A new field only needs its starting value in `newQuest`.

`test-handle` is what the tests use to look into the game.

The version is `VERSION` in `src/version.ts` and is shown in the settings. Raise it with each release.

## Tests

Run `npm test` in the repository root. To look at what a test saw, run it alone with a folder for pictures: `node tidebell/test/playthrough.js /tmp/pictures`.

- `test/playthrough.js`: a bot that finishes the whole quest with button presses
- `test/edges.js`: crosses every screen edge both ways, at both tides, and after a reload
- `test/keys.js`: no order of opening doors may leave a dungeon door locked for good
- `test/lang.js`: every text is translated, drawable and fits; settings menu
- `test/buttons.js`: every item's button appears on the display, moves into the housing and works; the puffer dial
- `test/site.js`: the built site, with its versioned file names, starts
- `test/boss.js`: the last boss announces its shots, and the bell rests after a stun
- `test/files.js`: save files and housing colours
- `test/saves.js`: saves of earlier versions load with their progress, and saves of newer ones are backed up

`fonts/` holds Pixelify Sans, under the SIL Open Font License (`fonts/OFL.txt`).

## Tiles

Rooms are 8 rows of 10 characters.

| Outdoors  |                              | Indoors     |                                                                          |
| --------- | ---------------------------- | ----------- | ------------------------------------------------------------------------ |
| `. , *`   | grass, tuft, flowers         | `#` `.` `n` | wall, floor, statue                                                      |
| `: s`     | path, sand                   | `K` `Z`     | locked door, boss door                                                   |
| `T P R Q` | tree, palm, cliff, stonework | `C`         | shutter: opens on clearing the room, or on the plate if the room has one |
| `b X B`   | bush, boulder, cracked cliff | `m _`       | pushable block, plate                                                    |
| `D d`     | cave door, house door        | `X`         | cracked wall                                                             |
| `S f`     | sign, lamp                   | `E`         | way out                                                                  |

Everywhere: `W` deep water, `~` dry only at low tide, `=` log, walkable only at high tide, `O` pit.
