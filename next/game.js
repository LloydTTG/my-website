/* ============================================================
   The rules of the opening, with nothing about how it looks.

   It starts in `room`, which is a library, the night before an exam, with
   seven books to find and then one more. `arrive` is the way out of there.
   In `read` you are in Sagacity with Tara, looking for one book in three
   crates, and there is nothing to earn and nothing to buy. `ink` is what comes
   out of the wrong one, and writing it back out again, a line at a time. After
   that it is `mend`, and all of Sagacity. The Archive is awake, and learns
   things by itself, and learns more when you write.

   What things are called, and what is said, is in script.txt. What is in
   each crate is in search.js.
   ============================================================ */

/* What keeps the Archive running. Only the Quills write anything. Each of
   the others changes the sum in a way that nothing else does, so none of
   them is ever finished with.

     Quills      write, a little each
     Desks       make every Quill faster
     Halls       repeat what you do by hand, and echo for a while after it
     Catalogues  make every price climb more slowly
     Orreries    are worth more, the more you have ever learnt

   Every tenth of anything makes all of that kind a quarter stronger. `price` is the
   first one, and `climb` what each one after it costs beside the last. */
export const WORKS = [
    { key: 'quills',     price: 15,    climb: 1.18 },
    { key: 'desks',      price: 120,   climb: 1.28 },
    { key: 'halls',      price: 700,   climb: 1.38 },
    { key: 'catalogues', price: 4500,  climb: 1.8 },
    { key: 'orreries',   price: 26000, climb: 1.55},
];

export const TEN = 10;

const QUILL = 0.5, DESK = 0.2, HALL_HAND = 0.02, HALL_ECHO = 0.06, FILED = 0.93, FILED_MOST = 0.3, ORRERY = 0.02;

/* How many there are on the reading list. */
export const LIST = 7;

/* Each line in a row without a slip makes the next one worth more, and every
   so many of them wake the Archive up for a while. */
export const STREAK = 0.1, STREAK_MOST = 10, RUN = 5;

/* How many crates there are to look through, and how many hands it takes to
   hold that book shut. Your own is in the last crate, and so is that. */
export const BOXES = 3, HANDS = 5;

/* What makes you better at it, and what each one costs. The names are in script.txt. */
export const EYES = [
    { },
    { price: 6e4,   pays: 1.5 },
    { price: 4e5,   forgives: 1 },
    { price: 2.5e6, most: 15 },
    { price: 1.5e7, rings: 2 },
    { price: 1e8,   pays: 1.5 },
];

export const AWAKE = 20, WAKING = 2;              // how long, and how much faster

/* What the Archive has in it. All of it wakes up when the Ink has gone. */
export const STOCK = [40, 20, 10, 4, 1];

/* It was built to hold everything there is, so it learns quickly. */
const BUILT = 5.4;

/* Typing. The Ink has been at a line, and you write all of it out again.
   Finishing always pays in full, however long it takes: so many seconds of
   Knowledge. It also sets the Halls echoing, which is most of what it is
   for. Speeds are in words a minute, five letters to a word. */
export const WORTH = 9, ECHO = 24, PLAIN = 250;

/* The first steps are the big ones. Nobody needs to type like Randy. */
export const BONUSES = [
    { speed: 25,  more: 0.4,  name: 'Steady hand' },
    { speed: 40,  more: 0.7,  name: 'Quick hand' },
    { speed: 60,  more: 0.9,  name: 'Keen hand' },
    { speed: 90,  more: 1.05, name: 'Faster than the Ink' },
    { speed: 130, more: 1.15, name: 'The Quills have stopped to watch' },
    { speed: 220, more: 1.2,  name: 'Faster than Randy' },
];

export const RECORD = 220;

/* How many lines it takes to get the Ink out. Each of them gives Tara some
   light, and when there is enough of it, what is left over is the First
   Quill. That makes everything better for as long as you have it. */
export const LINES = 8, GOLD_GAIN = 1.25;

/* The seven, each in a place of their own. `AFTER` is how many of the others
   have to speak for you before the road there opens. The Medic finds you, and
   she sends you to the Priestess. Then there are three to choose from. The
   Leader is last. */
export const TRIALS = ['medic', 'resource', 'priestess', 'law', 'guardian', 'warrior', 'leader'];
export const AFTER = { medic: 0, priestess: 1, warrior: 2, resource: 2, law: 2, guardian: 5, leader: 6 };

/* What the quill has to hold before it lights the next road, counted from the
   last trial. It starts with enough for three, then for two more, and then
   one at a time. Nothing is taken, so there is never a reason to stop
   spending. These go by how many are behind you, and not by who is next. */
export const HEARINGS = [0, 0, 0, 4e13, 0, 6e14, 4e15];

/* The colosseum. Three duels, each the best of three lines, against people
   who type a little slower than you usually do. `swing` is how uneven they
   are: quick off the mark, or quick at the end. */
export const RIVALS = [
    { much: 0.74, swing: -0.5 },
    { much: 0.84, swing: 0, pause: 0.3 },
    { much: 0.92, swing: 0.45 },
];

/* And after that, the board. These never slow down for anybody. Each name
   you pass makes the Archive a little faster for good. */
export const BOARD = [30, 45, 60, 80, 100, 125, 150, 180, 220], BOARD_GAIN = 0.05;

/* Everything that somebody on the road has given you is worth a little. */
export const KEEPSAKE = 0.02;

export const BLOT_EVERY = 26;                     // seconds between one stain and the next


export const fresh = (now = Date.now()) => ({
    version: 8,
    act: 'room',
    seen: {}, told: [],                           // the scenes you have sat through, and what has been said
    list: Array.from({ length: LIST }, () => false), // found in the library
    crate: 0,                                     // which of the crates you have got to
    eye: 0, awake: 0,                             // how good you are at it, and how long the Archive is awake for
    streak: 0, longest: 0,                        // how many lines in a row
    knowledge: 0, total: 0,
    byHand: 0, byArchive: 0,                      // where it has come from
    works: WORKS.map(() => 0),
    lines: 0,                                     // how many you have written
    blots: WORKS.map(() => 0),
    blotIn: BLOT_EVERY, echo: 0,                  // until the next stain, and how long the Halls will go on
    gold: 0,                                      // how much light there is, from 0 to 8, and then a quill
    place: 'archive',                             // where you are, once you can choose
    since: 0,                                     // what you had learnt in all at the last trial
    offered: 0, won: TRIALS.map(() => false),     // trials you may take, and those behind you
    met: [], kept: [], rides: 0,                  // who has stopped the cart, and what they gave you
    duels: 0, board: 0, eased: 0,                 // the colosseum, and how often you have lost there
    pace: 0,                                      // how fast you usually type
    door: false,
    friend: false, best: 0, done: false, last: now,
});


/* ---------------- how fast everything is ---------------- */

/* Whether a trial has been passed, by name. */
export const has = (state, name) => state.won[TRIALS.indexOf(name)] === true;

export const passed = (state) => state.won.filter(Boolean).length;

/* Whether there is a road to somebody yet. */
/* Nobody is blessed by themselves. This is how many have to come with you. */
export const COMPANY = 3;

export const accompanied = (state) => has(state, 'priestess') || state.kept.length >= COMPANY;

export const reachable = (state, i) => passed(state) >= AFTER[TRIALS[i]] && (TRIALS[i] !== 'priestess' || accompanied(state));

const boost = (state) => BUILT * (has(state, 'resource') ? 2 : 1) * (has(state, 'warrior') ? 3 : 1) * (has(state, 'leader') ? 2 : 1) * (1 + BOARD_GAIN * state.board) * (1 + KEEPSAKE * state.kept.length);

/* Every tenth one helps the rest of them along. */
export const TENTH = 1.25;
export const doubled = (count) => TENTH ** Math.floor(count / TEN);

/* A work that has a stain on it does nothing at all until it is seen to. */
const strength = (state, i) => state.blots[i] ? 0 : state.works[i] * doubled(state.works[i]);

/* What each kind is doing to the sum. */
export const deskGain = (state) => 1 + DESK * strength(state, 1);
export const handGain = (state) => 1 + HALL_HAND * strength(state, 2);
export const echoGain = (state) => 1 + HALL_ECHO * strength(state, 2);
export const orreryGain = (state) => 1 + ORRERY * strength(state, 4) * Math.log10(1 + state.total);

export const quillGain = (state) => QUILL * strength(state, 0);

/* What the Archive learns by itself, before anything passing. */
export const steady = (state) => quillGain(state) * deskGain(state) * orreryGain(state) * boost(state) * GOLD_GAIN ** state.gold;

export const rate = (state) => steady(state) * (state.awake > 0 ? WAKING : 1) * (state.echo > 0 ? echoGain(state) : 1);

/* A line is measured against the Archive as it runs without any stains, so
   that a bad moment never spoils a good one. */
const clean = (state) => ({ ...state, blots: state.blots.map(() => 0) });

/* Everything that you have got better at, up to now. */
const learnt = (state, what, spare) => EYES.slice(0, state.eye + 1).findLast((one) => one[what] !== undefined)?.[what] ?? spare;

export const streakMost = (state) => learnt(state, 'most', STREAK_MOST);
export const streakGain = (state) => 1 + STREAK * Math.min(state.streak, streakMost(state));

/* The Catalogues file things where they will be found, so that every price
   climbs more slowly than it did. They cannot do it for themselves. */
export const climb = (state, i) => WORKS[i].key === 'catalogues' ? WORKS[i].climb : 1 + (WORKS[i].climb - 1) * (1 - FILED_MOST * (1 - FILED ** strength(state, 3)));

export const priceOf = (state, i) => Math.ceil(WORKS[i].price * climb(state, i) ** state.works[i] * (has(state, 'law') ? 2 / 3 : 1));

/* What a good many of them would come to. */
export function bulk(state, i, many) {
    const step = climb(state, i);
    let sum = 0, next = priceOf(state, i);
    for (let n = 0; n < many; n++) { sum += next; next = Math.ceil(next * step); }

    return sum;
}

/* And how many you can have. */
export function several(state, i, most) {
    const step = climb(state, i), first = priceOf(state, i);
    let sum = 0, many = 0, next = first;

    while (many < most && sum + next <= state.knowledge) { sum += next; many += 1; next = Math.ceil(next * step); }

    return { sum, many };
}

/* The next way to get better at it, if there is one. */
export const sharper = (state) => EYES[state.eye + 1] ?? null;

function learn(state, amount, by) {
    state.knowledge += amount;
    state.total += amount;
    state[by] += amount;
}


/* ---------------- things you do ---------------- */

/* A slip of the finger, and how many there have been in this line. Gives back
   whether it was let go. */
export function miss(state, slips = 1) {
    if (slips <= learnt(state, 'forgives', 0)) return true;

    state.streak = 0;
    return false;
}

/* What you know is yours to keep, wherever you learnt it. */
export function leaveHome(state) {
    state.list = state.list.map(() => true);
    state.act = 'arrive';
}

/* The Ink has gone, and everything that was underneath it wakes up. */
export function wake(state) {
    state.works = STOCK.map((many, i) => Math.max(many, state.works[i]));
    state.blots = WORKS.map(() => 0);
    state.gold = LINES;
}

export const known = (state, i) => i === 0 || state.works[i] > 0 || state.works[i - 1] > 0;

export function buy(state, i) {
    const price = priceOf(state, i);
    if (!known(state, i) || state.knowledge < price) return false;

    state.knowledge -= price;
    state.works[i] += 1;
    return true;
}

export function sharpen(state) {
    const next = sharper(state);
    if (!next || state.knowledge < next.price) return false;

    state.knowledge -= next.price;
    state.eye += 1;
    return true;
}

/* ---------------- the trials ---------------- */

/* How far you are from being heard, from 0 to 1, and how much is left. */
export const heard = (state) => state.offered > passed(state) || !HEARINGS[passed(state)] ? 1 : Math.min(1, (state.total - state.since) / HEARINGS[passed(state)]);

export const unheard = (state) => heard(state) >= 1 ? 0 : HEARINGS[passed(state)] - (state.total - state.since);

/* Only once for each. You can fail as often as you like after that. */
export function offerFor(state) {
    if (state.offered > passed(state) || passed(state) >= TRIALS.length || heard(state) < 1) return false;

    state.offered = passed(state) + 1;
    return true;
}

/* The Medic speaks for all of her patients. */
/* What the carriage costs, once: about five lines. */
export const fareOf = (state) => { state.fare ||= Math.ceil(lineWorth(state) * 5 / 50000) * 50000; return state.fare; };

/* The clinic takes whatever there is. */
export function settle(state) {
    state.knowledge = 0;
    state.fare = 0;
    state.seen.fare = false;
}

export function payFare(state) {
    if (state.seen.fare || state.knowledge < fareOf(state)) return false;

    state.knowledge -= state.fare;
    state.seen.fare = true;
    return true;
}

export function cured(state) {
    state.won[TRIALS.indexOf('medic')] = true;
    state.offered = Math.max(state.offered, passed(state));
    state.since = state.total;
}

export function pass(state, i) {
    if (state.won[i]) return;

    state.won[i] = true;
    state.since = state.total;
}


/* ---------------- typing ---------------- */

export const speedOf = (letters, seconds) => seconds > 0 ? (letters - 1) / 5 / (seconds / 60) : 0;

/* On a phone the same bonuses come at half the speed. */
export const bonusFor = (speed, ease = 1) => BONUSES.findLast((one) => speed >= one.speed * (one.speed === RECORD ? 1 : ease)) ?? null;

/* What you write with the First Quill is worth half as much again. */
export const quilled = (state) => state.gold >= LINES;

export const lineWorth = (state) => Math.max(PLAIN, steady(clean(state)) * WORTH) * handGain(state) * (quilled(state) ? 1.5 : 1) * EYES.slice(0, state.eye + 1).reduce((all, one) => all * (one.pays ?? 1), 1);

/* How long the Halls go on for after a repair. */
export const echoFor = (state, bonus) => ECHO * learnt(state, 'rings', 1) * (has(state, 'medic') ? 2 : 1) * (1 + (bonus?.more ?? 0) * 0.5);

/* Which work has a stain on it, if any. */
export const needy = (state) => state.blots.findIndex(Boolean);

/* How fast somebody across the sand from you types. They are quicker when
   you are, and go a little easier each time that they beat you. */
export const rivalPace = (state, i) => Math.max(9, (state.pace || state.best * 0.7 || 30) * RIVALS[i].much * 0.93 ** state.eased);

/* Remembers your usual speed, and not your best. */
export function keepPace(state, speed) {
    if (speed > 0) state.pace = state.pace ? state.pace * 0.75 + speed * 0.25 : speed;
}

/* A line has been written out. */
export function restore(state, speed, ease, slips = 0) {
    const i = needy(state), worth = lineWorth(state) * streakGain(state), bonus = bonusFor(speed, ease), extra = bonus ? worth * bonus.more * (has(state, 'guardian') ? 2 : 1) : 0;

    learn(state, worth + extra, 'byHand');
    state.lines += 1;
    state.best = Math.max(state.best, Math.round(speed));
    keepPace(state, Math.min(speed, RECORD));

    // A run of them, and the whole place sits up.
    const held = slips <= learnt(state, 'forgives', 0);
    state.streak = held ? state.streak + 1 : 0;
    state.longest = Math.max(state.longest, state.streak);
    const woke = held && state.streak % RUN === 0 && state.act === 'mend';
    if (woke) state.awake = AWAKE;

    if (i >= 0) state.blots[i] = 0;
    if (state.act === 'mend') state.echo = Math.max(state.echo, echoFor(state, bonus));

    return { worth, bonus, extra, on: i, woke };
}


/* ---------------- time passing ---------------- */

export function advance(state, seconds, away = false) {
    // A run of clean lines keeps the Archive awake for so long, and the Halls echo for so long.
    let left = seconds;

    while (left > 0) {
        const step = Math.min(left, state.awake > 0 ? state.awake : Infinity, state.echo > 0 ? state.echo : Infinity);
        learn(state, rate(state) * step, 'byArchive');
        state.awake = Math.max(0, state.awake - step);
        state.echo = Math.max(0, state.echo - step);
        left -= step;
    }

    // One stain at a time, and never while you are away or somewhere else.
    if (state.act !== 'mend' || away || state.place !== 'archive' || state.blots.some(Boolean)) return;

    state.blotIn -= seconds;
    if (state.blotIn > 0) return;

    state.blotIn = BLOT_EVERY;
    const some = state.works.map((_, i) => i).filter((i) => state.works[i]);
    if (some.length) state.blots[some[Math.floor(Math.random() * some.length)]] = 1;
}


/* ---------------- saving ---------------- */

export function unpack(text, now = Date.now()) {
    let raw;

    try {
        raw = JSON.parse(text);
    } catch {
        return null;
    }

    if (![5, 6, 7, 8].includes(raw?.version)) return null;

    const state = fresh(now), number = (value, spare = 0) => Number.isFinite(value) && value >= 0 ? value : spare;

    for (const key of ['knowledge', 'total', 'byHand', 'byArchive', 'streak', 'longest', 'awake', 'lines', 'blotIn', 'echo', 'best', 'since', 'pace']) state[key] = number(raw[key], state[key]);

    state.works = WORKS.map((_, i) => Math.floor(number(raw.works?.[i])));
    state.blots = WORKS.map((_, i) => raw.blots?.[i] ? 1 : 0);
    state.crate = Math.min(BOXES - 1, Math.floor(number(raw.crate)));
    state.list = state.list.map((_, i) => raw.list?.[i] === true);
    state.eye = Math.min(EYES.length - 1, Math.floor(number(raw.eye)));
    state.awake = Math.min(AWAKE, state.awake);
    state.act = ['room', 'arrive', 'read', 'ink', 'mend'].includes(raw.act) ? raw.act : 'room';

    state.friend = raw.friend === true;
    state.told = Array.isArray(raw.told) ? raw.told.filter((one) => typeof one === 'string').slice(0, 200) : [];
    state.seen = Object.fromEntries(['waking', 'phone', 'more', 'yours', 'nobody', 'eight', 'note', 'hospital', 'seat', 'door', 'roads', 'fare', 'colosseum', 'stands', 'square', 'together'].map((name) => [name, raw.seen?.[name] === true]));
    state.done = raw.done === true;

    // The carriage used to be free, and nobody who has been on it has to pay now.
    if (state.seen.roads && raw.seen?.fare === undefined) state.seen.fare = true;
    state.fare = number(raw.fare);

    // It used to begin in a bedroom, and books used to be read a line at a time.
    if (raw.version === 5) {
        if (state.act === 'room') state.seen.waking = false;
        else state.list = state.list.map(() => true);

        state.eye = Math.min(EYES.length - 1, Math.max(0, Math.floor(number(raw.speed)) - 4));
    }

    // There used to be a real Guardian at the door, and only one shelf. After
    // that there were crates to buy. It is told from the start of that now.
    if (raw.version < 7) state.seen.more = false;

    if (raw.version < 8 && ['read', 'ink'].includes(state.act)) {
        const { list, seen } = state, again = fresh(now);
        Object.assign(state, again, { act: 'arrive', list, seen: { waking: true, phone: seen.phone, more: true } });
    }

    state.gold = Math.min(LINES, Math.floor(number(raw.gold)));

    // Older saves only counted, because everybody was met in the same order.
    state.won = TRIALS.map((_, i) => Array.isArray(raw.won) ? raw.won[i] === true : i < number(raw.passed));
    if (state.won.at(-1) && passed(state) < TRIALS.length) state.won[TRIALS.length - 1] = false;
    if (passed(state) === TRIALS.length) state.seen.roads = true;
    state.door = state.seen.door && passed(state) === TRIALS.length;
    state.offered = Math.min(TRIALS.length, Math.max(passed(state), Math.floor(number(raw.offered))));
    state.met = Array.isArray(raw.met) ? raw.met.filter((one) => typeof one === 'string').slice(0, 40) : [];
    state.kept = Array.isArray(raw.kept) ? raw.kept.filter((one) => typeof one === 'string').slice(0, 40) : [];
    state.rides = Math.floor(number(raw.rides));

    // Nobody used to have to go to hospital, and the Leader used to come first.
    state.seen.hospital = has(state, 'medic') && quilled(state);
    state.seen.seat = has(state, 'leader');
    state.duels = has(state, 'warrior') ? RIVALS.length : Math.min(RIVALS.length, Math.floor(number(raw.duels)));
    state.board = Math.min(BOARD.length, Math.floor(number(raw.board)));
    state.eased = Math.min(8, Math.floor(number(raw.eased)));
    state.since = Math.min(state.since, state.total);
    state.place = ['seat', 'land'].includes(raw.place) && state.seen.hospital ? raw.place : 'archive';

    // There used to be a great deal more to do before you got out of there.
    if (state.act === 'mend' && !state.seen.hospital && !(quilled(state) && state.seen.eight)) {
        Object.assign(state, { act: 'ink', friend: true, gold: Math.min(LINES - 1, state.gold) });
        state.seen.eight = false;
    }

    // The hall is only for the last door.
    if (state.place === 'seat' && (state.door || passed(state) < TRIALS.length)) state.place = 'land';
    state.last = Math.min(number(raw.last, now), now);
    return state;
}
