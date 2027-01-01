# Nexus

The game on `nexus.html`. There is no build step.

| What | Where |
| --- | --- |
| Every word that anybody says, every book title and every trial line | `script.txt` |
| Prices, speeds, and when each trial opens | `game.js` |
| The order that things happen in | `main.js` |
| The library, the street, the Archive, the hall of doors | `library.js`, `outside.js`, `archive.js`, `seat.js` |
| Which books are in each of the three crates | `search.js` |
| How each nation binds its books, and the one from Mortem | `bindings.js` (cloth and titles), `tomes.js` (everything sculpted) |
| The country you travel across, its town and its roads | `country.js`, `land.js` |
| The clinic, the Medic's hall, and the chapel with its blessing | `hospital.js`, `chrysalis.js`, `chapel.js`, `vigil.js` |
| What rooms are built and fitted out with | `mason.js`, `fittings.js` |
| The desk: the sealed crates, the glass, and what you see on it | `desk.js` |
| Everything that floats, glows or is thrown: the air, Tara's spell, her shield, the light she catches | `magic.js` |
| The film of Tara and the Guardian: its clock, its shots and its light | `mercy.js` |
| The page you write on, and what the Ink looks like | `typing.js`, `ink.js` |
| What it sounds like, and the note for each nation | `chime.js` |
| The square in the town, and who is in it | `square.js`, `[met 1]` and so on in `script.txt` |
| Ordinary people, close enough to talk to | `folk.js` |
| Everybody further away than that | `crowd.js`, `pictures/` |
| How much there is to draw, and on what | `quality.js` |
| The colosseum, and who sits across from you | `arena.js` |
| The rooms of the Syntis, what stands behind each of them, and their trials | `rooms.js`, `regalia.js`, `trials.js` |
| The hand with the phone in it, and who is trying to reach you | `hand.js`, `[messages]` in `script.txt` |
| The terminal, which has no top | `column.js` |
| Everybody with a face: clothes, poses, emblems | `people.js`, `syntis.js`, `emblems.js`, `models/` |
| How they are drawn: washes, hatching, ink at the edges | `pen.js` |
| How they walk, and what a gown does when they do | `gait.js`, `pen.js` |
| A first look at the next nation | `sentiment.js` |
| Colours and layout | `style.css` |

`script.txt` is the one to open first. It explains itself at the top, and
nothing else has to change when the words do. People in the
square are the parts called `[met 1]`, `[met 2]` and so on, and each of them
has a place to stand in `square.js`. The
names of the other books in the library are under `[other books]`, one to a
line, so put whoever you like in there. The books of each nation go in threes under `[books of ...]`, and each three should be easy to
mix up.

The map borrows three pictures from `../island`.

Saves are kept in the browser under `nexus-next`. A new part of the game
needs a starting value in `game.js`, so that games already under way
carry on.

The figures began as VRoid Studio's own CC0 sample characters (Sendagaya Shibu
and Shino, Darkness Shibu, Victoria Rubin, Vita, Vivi, Sakurada Fumiriya, and
the two hair samples), from github.com/madjin/vrm-samples. The Priestess
and the hand that holds the phone are from AvatarSample_A, which pixiv lets you
change and share. They were repainted
and redressed for this, and `pen.js` draws them in pen and wash. `three-vrm` is by pixiv
(MIT, see `three-vrm-LICENSE.txt`). three.js comes from jsDelivr.
