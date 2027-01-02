# The Long Ebb

The successor of [Tidebell](../tidebell/), unfinished and therefore left off the landing page. It started as a copy of Tidebell and shares no code with it. Run `npm start` in the repository root and open `http://localhost:8080/the-long-ebb/`. Run it again after a change: it compiles `src/` into the `js/` that `index.html` loads.

So far the opening can be played: the intro, Murrow Isle, and the causeway, on which the sea takes nearly everything. Behind the sea gate of Hush, the town can be walked, with its houses and with the blind Listeners, who run to every noise and have to be lured into pits or onto flats. The sluice door is still shut. A new game can carry a Tidebell save over; Tidebell's files are only read.

## Source

`index.html` and `style.css` are the handheld. In `src/`:

| Area            | Files                                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Start and clock | `main` starts the game, `update` is one tick (60 each second), `state` holds what the game currently is, `fade`, `version`                                                                             |
| The world       | `world` (maps, doors, exits, creatures, chests, signs, texts of finds), `tiles` (what can be walked on), `grid`, `rooms` (entering rooms), `camera`, `places`                                          |
| Rules           | `player`, `causeway`, `listener` (what is heard, and the foe that hears it), `sword`, `items`, `interact`, `finds`, `shop`, `story`, `entities`, `creatures`, `foe-moves`, `loot`, `combat`, `effects` |
| Screens         | `title`, `intro`, `menu` (the map), `settings`, `dialog`, `game-over`                                                                                                                                  |
| Drawing         | `draw` picks the screen; `draw-world`, `draw-player`, `draw-entity`, `draw-settings`, `hud`, `sea`; `canvas` has the basics, `font` the letters, `sprites` the pixel art                               |
| Tiles           | `paint-tiles`, `island-tiles`, `town-tiles`, `indoor-tiles`, `tile-kit`                                                                                                                                |
| The handheld    | `input`, `buttons`, `case` (housing colours), `board` (the insides of the clear case), `fullscreen`                                                                                                    |
| Sound           | `audio` plays, `songs` holds the tunes                                                                                                                                                                 |
| Saving          | `quest` (what a save file holds, and how old ones are upgraded), `save` (save files and settings in the browser), `tidebell-saves` (reads Tidebell's)                                                  |
| Languages       | `lang`: the English text in the code is the key, every other language is one dictionary. To add one, put its name in `LANGS` and its dictionary in `TEXT`                                              |

To change what saved data means, append a step to `UPGRADES` in `quest`. It raises the version of the save files. A new field only needs its starting value in `newQuest`.

`test-handle` is what the tests use to look into the game, as `window.ebb`.

The version is `VERSION` in `src/version.ts` and is shown in the settings.

## Rooms

The screen is 192 x 176: a field of 12 x 10 tiles of 16 pixels, and the bar with the hearts below. A map is a grid of fields, and each field is a room, unless `joined` in `world` makes one scrolling room out of several. In such a room, positions count from its top left field. `EXITS` leads from the edge of one map into another.

## Tests

Run `npm test` in the repository root. To look at what a test saw, run it alone with a folder for pictures: `node the-long-ebb/test/camera.js /tmp/pictures`.

- `test/edges.js`: crosses every screen edge both ways, at both tides, and after a reload; takes every exit to another map
- `test/crossing.js`: a bot plays from the title to Hush by pressing buttons, with and without a Tidebell save
- `test/hush.js`: a bot gets from the sea gate to the sluice door past the Listeners and visits the houses; a random walker cannot lock itself in or push a Listener into a wall
- `test/camera.js`: the camera follows and stays in a joined room, and rooms of any size slide into each other
- `test/lang.js`: every text is translated, drawable and fits; settings menu
- `test/buttons.js`: every item's button appears on the display, moves into the housing and works; the puffer dial
- `test/site.js`: the built site starts, and the landing page does not list the game
- `test/files.js`: save files and housing colours
- `test/saves.js`: broken saves and saves of newer versions are backed up, and Tidebell saves are read within bounds

`fonts/` holds Pixelify Sans, under the SIL Open Font License (`fonts/OFL.txt`).

## Tiles

Fields are 10 rows of 12 characters.

| Outdoors  |                              | Indoors     |                                                                          |
| --------- | ---------------------------- | ----------- | ------------------------------------------------------------------------ |
| `. , *`   | grass, tuft, flowers         | `#` `.` `n` | wall, floor, statue                                                      |
| `: s`     | path, sand                   | `K` `Z`     | locked door, boss door                                                   |
| `T P R Q` | tree, palm, cliff, stonework | `C`         | shutter: opens on clearing the room, or on the plate if the room has one |
| `b X B`   | bush, boulder, cracked cliff | `m _`       | pushable block, plate                                                    |
| `D d`     | cave door, house door        | `X`         | cracked wall                                                             |
| `S f`     | sign, lamp                   | `E`         | way out                                                                  |
| `i g`     | post in the water, sea gate  |             |                                                                          |

A map can give single fields another look with `themes`, such as `town` in Hush.

Everywhere: `o` low hole in a wall, only Wren fits through; `W` deep water, `~` dry only at low tide, `=` log, walkable only at high tide, `O` pit.
