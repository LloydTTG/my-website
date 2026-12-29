# Nexus

The game on `nexus.html`. There is no build step.

| What | Where |
| --- | --- |
| Every word that anybody says, every book and every trial line | `script.txt` |
| Prices, speeds, and when each trial opens | `game.js` |
| The order that things happen in | `main.js` |
| The room, the street, the Archive, the hall of doors | `home.js`, `outside.js`, `archive.js`, `seat.js` |
| The seven rooms of the Syntis, and their trials | `rooms.js`, `trials.js` |
| The Syntis themselves: clothes, poses, emblems | `syntis.js`, `emblems.js`, `models/` |
| A first look at the next nation | `sentiment.js` |
| Colours and layout | `style.css` |

`script.txt` is the one to open first. It explains itself at the top, and
nothing else has to change when the words do.

Saves are kept in the browser under `nexus-next`. A new part of the game
needs a starting value in `game.js`, so that games already under way
carry on.

The figures began as pixiv's free VRoid and VRM sample models, which may be
changed and shared, and were redressed for this. `three-vrm` is by pixiv
(MIT, see `three-vrm-LICENSE.txt`). three.js comes from jsDelivr.
