# Nexus

An idle game on one page, `nexus.html`. There is no build step.

| What | Where |
| --- | --- |
| Prices, speeds, moods, keepsakes, where each road opens | `game.js` |
| Volumes in the Archive and what Senti says | `story.js` |
| Colours and layout | `style.css` |
| The map, Senti and the keepsake drawings | `art.js` |
| Saving and backup codes | `save.js` |

Changing a price or a speed changes how long the whole game takes, so
play it through at high speed before putting it live.

Saves are marked `version: 1`. When a new nation adds something to the
state, give it a starting value in `fresh()` and read it back in
`unpack()`, so that games already under way carry on.

`big.js` is break_infinity.js (MIT). The fonts are Alegreya and Alegreya
Sans (SIL Open Font License, see `fonts/LICENSE.txt`).
