/* ============================================================
   The rules of the opening, with nothing about how it looks.

   It starts in `room`, the night before an exam, with seven books and
   then one more. `arrive` is the way out of there. In `read` you are in
   Sagacity, reading your way towards the sealed book. `ink` is what comes
   out of it. In `mend` you type back what the Ink has taken.

   What things are called, and what is said, is in script.txt.
   ============================================================ */

/* What keeps the Archive running. `price` grows by a fifth with each one. */
export const WORKS = [
    { key: 'quills',     price: 15,     rate: 0.3 },
    { key: 'desks',      price: 100,    rate: 2 },
    { key: 'halls',      price: 750,    rate: 11 },
    { key: 'catalogues', price: 5000,   rate: 55 },
    { key: 'orreries',   price: 30000,  rate: 260 },
];

/* What there is to read at home. Every line pays a little, and the end of
   a book pays the rest, always the same. */
export const SHELF = [10, 15, 15, 20, 20, 25, 30], HOME_LINE = 2;

/* How fast you read, in words a minute, and what each step costs. The
   first four belong to the night before the exam. */
export const SPEEDS = [
    { wpm: 340 },
    { wpm: 420,  price: 40 },
    { wpm: 520,  price: 80 },
    { wpm: 640,  price: 110 },
    { wpm: 780,  price: 140 },
    { wpm: 950,  price: 900 },
    { wpm: 1150, price: 4500 },
    { wpm: 1400, price: 20000 },
    { wpm: 1700, price: 90000 },
];

export const HOME = 4;                            // the last speed that can be had in the room

const WORDS = 5.3;                                // in a line, more or less

/* Lines you read without stopping. Each one makes the next a little
   quicker, until you are reading nearly twice as fast. */
export const FLOW_MOST = 12, FLOWING = 0.8;

/* What the Archive holds out to you, always one of each. `each` is how
   much a line is worth beside a line of the others, and `end` how much
   finishing adds, as a share of all the lines. */
export const KINDS = [
    { key: 'slim',  each: 1,    end: 0.6, note: 'A quick one' },
    { key: 'grand', each: 1.2,  end: 1,   note: 'Pays more at the end' },
    { key: 'loose', each: 0.6,  end: 0.4, note: 'Wakes the Archive for 20 seconds' },
];

export const AWAKE = 20, WAKING = 2;              // how long, and how much faster

/* The goal: one book nobody has read, held shut by five clasps. Each one
   costs Knowledge and makes everything a little better. The last lets you
   open it. */
export const CLASPS = [
    { price: 1000 },
    { price: 3500 },
    { price: 11000 },
    { price: 32000 },
    { price: 75000 },
];

export const CLASP_GAIN = 1.4, NOTICED = 4;       // and how many volumes it takes before you are shown it

/* How many lines bring each work back, and how much better it is after. */
export const NEEDS = [1, 1, 2, 2, 3], MENDED = 3;

/* Typing. Finishing a line always pays in full, however long it takes:
   so many seconds of Knowledge. Speed only ever adds to it. Speeds are in
   words a minute, five letters to a word. */
export const WORTH = 60;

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

/* The First Quill is in eight pieces, and this is what it takes to shake
   each of them loose. A torn line is
   worth 1, and more if it was typed quickly. A volume is worth VOLUME, and
   a long one twice that. Typing should stay a little ahead of reading. */
export const GOLD = [2, 3, 3, 3, 4, 4, 5, 5], VOLUME = 0.35;

/* The seven trials, in the order they are met in. Each of the Syntis hears
   you once you have learnt so much since the last one. They take nothing,
   so there is never a reason to stop spending. */
export const TRIALS = ['medic', 'resource', 'priestess', 'law', 'guardian', 'warrior', 'leader'];
export const HEARINGS = [1e6, 60e6, 180e6, 280e6, 450e6, 900e6, 2.6e9];

const BLOT_EVERY = 45, STITCH_EVERY = 30;         // blots landing, and your friend burning them off
export const BLOT = 6;                            // presses to lift one by hand


export const fresh = (now = Date.now()) => ({
    version: 5,
    act: 'room',
    seen: {}, told: [],                           // the scenes you have sat through, and what has been said
    shelf: SHELF.map(() => false),                // read at home
    open: null,                                   // the book in your hands, and how far in you are
    speed: 0, volumes: 0, awake: 0, start: 0,
    knowledge: 0, total: 0,
    byHand: 0, byArchive: 0,                      // where it has come from
    works: WORKS.map(() => 0),
    read: 0, clasps: 0,
    lines: 0, onWork: 0,                          // lines restored, and lines given to the work in hand
    mended: WORKS.map(() => false),
    blots: WORKS.map(() => 0),
    blotIn: BLOT_EVERY, stitchIn: STITCH_EVERY,
    shine: 0, gold: 0,                            // on the way to a piece of the quill, and how many there are
    place: 'archive', desk: 'type',               // where you are, once you can choose
    since: 0,                                     // what you had learnt in all at the last trial
    offered: 0, passed: 0,                        // trials you may take, and trials behind you
    door: false,
    friend: false, best: 0, done: false, last: now,
});


/* ---------------- how fast everything is ---------------- */

/* Whether a trial has been passed, by name. */
export const has = (state, name) => state.passed > TRIALS.indexOf(name);

const boost = (state) => CLASP_GAIN ** state.clasps * (has(state, 'resource') ? 2 : 1) * (has(state, 'warrior') ? 3 : 1) * (has(state, 'leader') ? 2 : 1);

export function workRate(state, i) {
    const plain = state.works[i] * WORKS[i].rate * boost(state);
    if (state.act !== 'mend') return plain;

    return state.mended[i] && !state.blots[i] ? plain * MENDED : 0;
}

export const rate = (state) => WORKS.reduce((sum, _, i) => sum + workRate(state, i), 0) * (state.awake > 0 ? WAKING : 1);

/* What a line is measured against: the Archive as it would run without
   any blots, so that a bad moment never spoils a good line. */
const fullRate = (state) => WORKS.reduce((sum, one, i) => sum + state.works[i] * one.rate * boost(state) * (state.mended[i] ? MENDED : 1), 0);

export const readWorth = (state) => (3 * CLASP_GAIN ** state.clasps + fullRate(state) * (state.act === 'mend' ? 0.9 : 0.16)) * (has(state, 'priestess') ? 3 : 1);

export const lineTime = (state, flow = 0) => 60 * WORDS / SPEEDS[state.speed].wpm / (1 + FLOWING * flow / FLOW_MOST);

export const linePay = (state, { from, i }) => from === 'shelf' ? HOME_LINE : from === 'volume' ? readWorth(state) * KINDS[i].each : 0;

/* What you get on top for reading to the end. */
export const endPay = (state, { from, i }, lines) => from === 'shelf' ? SHELF[i] : from === 'volume' ? linePay(state, { from, i }) * lines * KINDS[i].end : 0;

export const priceOf = (state, i) => Math.ceil(WORKS[i].price * 1.2 ** state.works[i] * (has(state, 'law') ? 2 / 3 : 1));

/* The next way to read faster, if there is one here. */
export function faster(state) {
    if (state.act === 'room' && state.speed >= HOME) return null;

    return SPEEDS[state.speed + 1] ?? null;
}

function learn(state, amount, by) {
    state.knowledge += amount;
    state.total += amount;
    state[by] += amount;
}


/* ---------------- things you do ---------------- */

/* One line, read to the end. */
export function readLine(state) {
    const worth = linePay(state, state.open);
    learn(state, worth, 'byHand');
    state.read += 1;
    state.open.line += 1;
    return worth;
}

/* And one book. */
export function finishBook(state, lines) {
    const { from, i } = state.open, worth = endPay(state, state.open, lines);

    if (from === 'shelf') state.shelf[i] = true;
    if (from === 'volume') {
        state.volumes += 1;
        if (KINDS[i].key === 'loose') state.awake = AWAKE;
        if (state.act === 'mend') shine(state, VOLUME * (KINDS[i].key === 'grand' ? 2 : 1));
    }

    state.open = null;
    learn(state, worth, 'byHand');
    return worth;
}

/* What you have learnt is still yours, even what you spent. */
export function leaveHome(state) {
    state.open = null;
    state.start = state.knowledge = state.total;
    state.act = 'arrive';
}

export function undoClasp(state) {
    const next = CLASPS[state.clasps];
    if (!next || state.act !== 'read' || state.knowledge < next.price) return false;

    state.knowledge -= next.price;
    state.clasps += 1;
    return true;
}

export const known = (state, i) => i === 0 || state.works[i] > 0 || state.works[i - 1] > 0;

export const open = (state, i) => state.act !== 'mend' || state.mended[i];

export function buy(state, i) {
    const price = priceOf(state, i);
    if (!known(state, i) || !open(state, i) || state.knowledge < price) return false;

    state.knowledge -= price;
    state.works[i] += 1;
    if (state.act === 'mend') state.mended[i] = true;
    return true;
}

export function readFaster(state) {
    const next = faster(state);
    if (!next || state.knowledge < next.price) return false;

    state.knowledge -= next.price;
    state.speed += 1;
    return true;
}

export function lift(state, i) {
    if (state.blots[i] > 0) state.blots[i] -= 1;
}


/* ---------------- the First Quill, and the trials ---------------- */

/* Moves you towards the next piece of the quill. */
function shine(state, amount) {
    if (state.gold >= GOLD.length || mending(state) >= 0) return;

    state.shine += amount;

    if (state.shine >= GOLD[state.gold]) {
        state.shine = 0;
        state.gold += 1;
        state.since = state.total;
    }
}

/* How far you are from being heard, from 0 to 1, and how much is left. */
export const heard = (state) => state.offered > state.passed || !HEARINGS[state.passed] ? 1 : Math.min(1, (state.total - state.since) / HEARINGS[state.passed]);

export const unheard = (state) => heard(state) >= 1 ? 0 : HEARINGS[state.passed] - (state.total - state.since);

/* Only once for each. You can fail as often as you like after that. */
export function offerFor(state) {
    if (state.offered > state.passed || !HEARINGS[state.passed] || heard(state) < 1) return false;

    state.offered = state.passed + 1;
    return true;
}

export function pass(state) {
    if (state.offered <= state.passed) return;

    state.passed += 1;
    state.since = state.total;
    if (has(state, 'medic')) state.blots = state.blots.map(() => 0);
}


/* ---------------- typing ---------------- */

/* The work the next line goes towards: the first that is still under
   the Ink. Anything you never had needs no mending. */
export const mending = (state) => state.works.findIndex((count, i) => count > 0 && !state.mended[i]);

export const speedOf = (letters, seconds) => seconds > 0 ? (letters - 1) / 5 / (seconds / 60) : 0;

/* On a phone the same bonuses come at half the speed. */
export const bonusFor = (speed, ease = 1) => BONUSES.findLast((one) => speed >= one.speed * (one.speed === RECORD ? 1 : ease)) ?? null;

/* What you write with the First Quill is worth half as much again. */
export const quilled = (state) => state.gold >= GOLD.length;

export const lineWorth = (state) => Math.max(50, fullRate(state) * WORTH) * (has(state, 'medic') ? 1.5 : 1) * (quilled(state) ? 1.5 : 1);

/* A line has been typed to the end. */
export function restore(state, speed, ease) {
    const i = mending(state), worth = lineWorth(state), bonus = bonusFor(speed, ease), extra = bonus ? worth * bonus.more * (has(state, 'guardian') ? 2 : 1) : 0;

    learn(state, worth + extra, 'byHand');
    state.lines += 1;
    state.best = Math.max(state.best, Math.round(speed));

    let back = null;

    if (i >= 0) {
        state.onWork += 1;

        if (state.onWork >= NEEDS[i]) {
            state.mended[i] = true;
            state.onWork = 0;
            back = i;
        }

        // The rest of the works open up along with the last of yours.
        if (mending(state) < 0) state.mended = state.mended.map(() => true);
    } else shine(state, 1 + (bonus?.more ?? 0) * 0.5);

    return { worth, bonus, extra, back, on: i };
}


/* ---------------- time passing ---------------- */

export function advance(state, seconds, away = false) {
    // A loose page only keeps the Archive awake for so long.
    const woken = Math.min(state.awake, seconds);
    learn(state, rate(state) * woken, 'byArchive');
    state.awake -= woken;
    learn(state, rate(state) * (seconds - woken), 'byArchive');

    if (state.act !== 'mend') return;

    // The Ink never lands while you are away.
    if (!away && !has(state, 'medic')) {
        state.blotIn -= seconds;

        if (state.blotIn <= 0) {
            state.blotIn = BLOT_EVERY;
            const clean = state.works.map((_, i) => i).filter((i) => state.works[i] && state.mended[i] && !state.blots[i]);
            if (clean.length > 1) state.blots[clean[Math.floor(Math.random() * clean.length)]] = BLOT;
        }
    }

    if (state.friend && state.blots.some(Boolean)) {
        state.stitchIn -= seconds;

        if (state.stitchIn <= 0) {
            state.stitchIn = STITCH_EVERY;
            state.blots[state.blots.findIndex(Boolean)] = 0;
        }
    } else state.stitchIn = STITCH_EVERY;
}


/* ---------------- saving ---------------- */

export function unpack(text, now = Date.now()) {
    let raw;

    try {
        raw = JSON.parse(text);
    } catch {
        return null;
    }

    if (raw?.version !== 5) return null;

    const state = fresh(now), number = (value, spare = 0) => Number.isFinite(value) && value >= 0 ? value : spare;

    for (const key of ['knowledge', 'total', 'byHand', 'byArchive', 'read', 'volumes', 'awake', 'start', 'lines', 'onWork', 'blotIn', 'stitchIn', 'best', 'shine', 'since']) state[key] = number(raw[key], state[key]);

    state.works = WORKS.map((_, i) => Math.floor(number(raw.works?.[i])));
    state.mended = WORKS.map((_, i) => raw.mended?.[i] === true);
    state.blots = WORKS.map((_, i) => Math.min(BLOT, Math.floor(number(raw.blots?.[i]))));
    state.clasps = Math.min(CLASPS.length, Math.floor(number(raw.clasps)));
    state.shelf = SHELF.map((_, i) => raw.shelf?.[i] === true);
    state.speed = Math.min(SPEEDS.length - 1, Math.floor(number(raw.speed)));
    state.awake = Math.min(AWAKE, state.awake);
    state.act = ['room', 'arrive', 'read', 'ink', 'mend'].includes(raw.act) ? raw.act : 'room';

    // The book you had open, as long as it still belongs where you are.
    const { from, i, line } = raw.open ?? {}, held = { from, i: Math.floor(number(i)), line: Math.floor(number(line)) };
    const fits = (state.act === 'room' && ((from === 'shelf' && held.i < SHELF.length && !state.shelf[held.i]) || (from === 'strange' && state.shelf.every(Boolean)))) || ((state.act === 'read' || state.act === 'mend') && from === 'volume' && held.i < KINDS.length);
    if (fits) state.open = held;
    state.friend = raw.friend === true;
    state.told = Array.isArray(raw.told) ? raw.told.filter((one) => typeof one === 'string').slice(0, 200) : [];
    state.seen = Object.fromEntries(['waking', 'arriving', 'outlander', 'gold', 'eight', 'seat', 'door'].map((name) => [name, raw.seen?.[name] === true]));
    state.done = raw.done === true;
    state.gold = Math.min(GOLD.length, Math.floor(number(raw.gold)));
    state.passed = Math.min(TRIALS.length, Math.floor(number(raw.passed)));
    state.offered = Math.min(TRIALS.length, Math.max(state.passed, Math.floor(number(raw.offered))));
    state.since = Math.min(state.since, state.total);
    state.place = raw.place === 'seat' && state.gold >= GOLD.length ? 'seat' : 'archive';
    state.desk = raw.desk === 'read' ? 'read' : 'type';
    state.last = Math.min(number(raw.last, now), now);
    return state;
}
