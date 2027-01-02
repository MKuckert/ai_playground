# The Long Ebb

The successor of [Tidebell](../tidebell/), unfinished and therefore left off the landing page. It started as a copy of Tidebell and shares no code with it. Run `npm start` in the repository root and open `http://localhost:8080/the-long-ebb/`. Run it again after a change: it compiles `src/` into the `js/` that `index.html` loads.

So far the first two parts of the story can be played. The intro, Murrow Isle, and the causeway, on which the sea takes nearly everything. Behind the sea gate of Hush, the town with its houses and with the blind Listeners, who run to every noise and have to be lured into pits or onto flats. Behind the sluice door the first dungeon, ten rooms of conveyor belts, which Wren has to solve with one arm of the direction pad bitten off, and its boss on the two floors below. Ma, found there, reforges the sword and tells what is going on. With it the bushes fall, and all 25 fields outside the town open: the sea wall, the moor, and in the east the sea floor, one large room that the bell turns from mud into open sea. The shop sells a fish pie, a heart and a cushion that catches Wren once. The story stops at the door of the wreck out there. A new game can carry a Tidebell save over; Tidebell's files are only read.

## Source

`index.html` and `style.css` are the handheld. In `src/`:

| Area            | Files                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start and clock | `main` starts the game, `update` is one tick (60 each second), `state` holds what the game currently is, `fade`, `version`                                                                                                                                                                                                                                                                                                         |
| The world       | `world` (maps, doors, exits, creatures, chests, signs, texts of finds), `tiles` (what can be walked on), `grid`, `rooms` (entering rooms), `camera`, `places`, `puzzles` (the rooms of the Sluiceworks), `sluice` (what is in them)                                                                                                                                                                                                |
| Rules           | `player`, `causeway`, `listener` (what is heard, and the foe that hears it), `arms` (which arm of the pad is gone), `belts`, `hermit`, `works` (the bite, switch, spitters and stairs), `gnawer` (the boss), `arm-return` (how it gives the arms back), `sword`, `items`, `interact`, `finds`, `shop`, `story`, `entities`, `creatures`, `foe-moves`, `dispatch` (picks the code for a kind of thing), `loot`, `combat`, `effects` |
| Screens         | `title`, `intro`, `menu` (the map), `settings`, `dialog`, `game-over`                                                                                                                                                                                                                                                                                                                                                              |
| Drawing         | `draw` picks the screen; `draw-world`, `draw-player`, `draw-entity`, `draw-gnawer`, `wreck`, `draw-settings`, `hud`, `sea`; `canvas` has the basics, `font` the letters, `sprites` the pixel art                                                                                                                                                                                                                                   |
| Tiles           | `paint-tiles`, `island-tiles`, `town-tiles`, `indoor-tiles`, `sluice-tiles`, `tile-kit`                                                                                                                                                                                                                                                                                                                                            |
| The handheld    | `input`, `buttons`, `pad` (the bitten direction pad), `case` (housing colours), `board` (the insides of the clear case), `fullscreen`                                                                                                                                                                                                                                                                                              |
| Sound           | `audio` plays, `songs` holds the tunes                                                                                                                                                                                                                                                                                                                                                                                             |
| Saving          | `quest` (what a save file holds, and how old ones are upgraded), `save` (save files and settings in the browser), `tidebell-saves` (reads Tidebell's)                                                                                                                                                                                                                                                                              |
| Shared types    | `types` (what the parts hand to each other)                                                                                                                                                                                                                                                                                                                                                                                        |
| Languages       | `lang`: the English text in the code is the key, every other language is one dictionary. To add one, put its name in `LANGS` and its dictionary in `TEXT`                                                                                                                                                                                                                                                                          |

To change what saved data means, append a step to `UPGRADES` in `quest`. It raises the version of the save files. A new field only needs its starting value in `newQuest`.

`test-handle` is what the tests use to look into the game, as `window.ebb`.

The version is `VERSION` in `src/version.ts` and is shown in the settings.

## Rooms

The screen is 192 x 176: a field of 12 x 10 tiles of 16 pixels, and the bar with the hearts below. A map is a grid of fields, and each field is a room, unless `joined` in `world` makes one scrolling room out of several. In such a room, positions count from its top left field. `EXITS` leads from the edge of one map into another.

## The Sluiceworks

Each room is a record in `ROOMS` in `puzzles`, in the order they are played: its name, a table of 8 x 8 letters drawn for a missing left, the notice on entering and whether a pie lies there. At the sluice door one arm is drawn at random and kept in the save file, and every table is turned to match, belts included. `test/support/solver.js` knows every state Wren can reach in a table and the way on from each, so the tests can tell whether a room has a trap. It takes Hermits to stand still: after changing a table, run `test/sluice.js`.

The rooms `arena` and `arenaBelow` are the Gnawer's floor with one table: the second is turned for the next arm round. Its stair is wall until the Gnawer is beaten, so that Wren, who lacks an arm, cannot walk into a corner with no way out.

The letters of the tables. A letter that stands for a tile turns with the table, belts included.

| Letter    |                                 | Letter |                                                              |
| --------- | ------------------------------- | ------ | ------------------------------------------------------------ |
| `.` `#`   | floor, wall                     | `S`    | where Wren starts                                            |
| `< ^ > v` | belts                           | `H`    | Hermit                                                       |
| `O`       | pit                             | `L`    | Listener                                                     |
| `_` `C`   | plate, shutter                  | `V`    | chest with the heart vessel                                  |
| `%`       | switch in the floor             | `T`    | spitting statue                                              |
| `G`       | stair                           | `n`    | post                                                         |
| `l`       | lever in the wall, springs back | `g`    | stair that appears when the Gnawer is beaten, wall till then |

## Tests

Run `npm test` in the repository root. To look at what a test saw, run it alone with a folder for pictures: `node the-long-ebb/test/camera.js /tmp/pictures`.

- `test/edges.js`: crosses every screen edge both ways, at both tides, and after a reload; takes every exit to another map
- `test/crossing.js`: a bot plays from the title to Hush by pressing buttons, with and without a Tidebell save
- `test/hush.js`: a bot gets from the sea gate to the sluice door past the Listeners and visits the houses; a random walker cannot lock itself in or push a Listener into a wall
- `test/sluice.js`: every table is free of traps; a bot finishes every room with each of the four arms gone, also after a long random walk; the bite and its notice, the pad and the menus without one arm
- `test/gnawer.js`: a bot beats the Gnawer with each of the four arms gone, also after a long random walk; dying, reloading, the pad at every stage, Ma's talk (reloaded at every page), the heart vessel Ma kept, and the spin
- `test/playthrough.js`: one bot run from the title to the door of the wreck; `MISSING=0..3` picks the first arm
- `test/outdoors.js`: searches the whole island at both tides, so that every field and chest can be reached and no way is one-way; a bot walks from the smithy to the wreck, crosses the sea floor, buys every ware and finds the hidden heart
- `test/camera.js`: the camera follows and stays in a joined room, and rooms of any size slide into each other
- `test/lang.js`: every text is translated, drawable and fits; settings menu
- `test/buttons.js`: the sword's button appears on the display and moves into the housing; the item buttons work; the puffer dial
- `test/site.js`: the built site starts, the landing page does not list the game, and the build deletes nothing in a folder it is given
- `test/files.js`: save files and housing colours
- `test/saves.js`: broken saves and saves of newer versions are backed up, and Tidebell saves are read within bounds and only add to a new game
- `test/old-saves.js`: games saved by an earlier version, with fields that are gone by now, go on

`fonts/` holds Pixelify Sans, under the SIL Open Font License (`fonts/OFL.txt`).

## Tiles

Fields are 10 rows of 12 characters.

| Outdoors  |                              | Indoors     |                        |
| --------- | ---------------------------- | ----------- | ---------------------- |
| `. , *`   | grass, tuft, flowers         | `#` `.` `n` | wall, floor, statue    |
| `: s`     | path, sand                   | `e t u q`   | bed, table, rug, shelf |
| `T P R Q` | tree, palm, cliff, stonework | `a F`       | anvil, forge           |
| `b`       | bush                         | `E`         | way out                |
| `D d`     | cave door, house door        |             |                        |
| `S f`     | sign, lamp                   |             |                        |
| `i g`     | post in the water, sea gate  |             |                        |
| `r h w`   | roof, house wall, window     |             |                        |
| `k`       | hull of the wreck            |             |                        |

A map can give single fields another look with `themes`, such as `town`, `wall`, `moor` and `seabed` in Hush.

The texts of signs, and of doors that are shut or lead nowhere yet, are in `SIGNS` in `world`.

Outdoors also `o`, a low hole in a wall that only Wren fits through, `W`, deep water, `~`, dry only at low tide, and `O`, a pit. The tiles of the Sluiceworks are the letters of its tables above.
