/* ============================================================
   The rules of the game, with nothing about how it looks.

   Everything here works on one plain object, the state. That keeps
   saving simple, and lets the same code be played by a test at a
   thousand times the speed.
   ============================================================ */

import Big from './big.js';


/* ---------------- Sagacity: the seven guardians ---------------- */

/* Lowest first. Resource gathers Knowledge, and each of the others
   recruits the one before. `price` is for one. Every ten bought
   doubles the guardian and multiplies the price by `steep`. */
export const GUARDIANS = [
    { key: 'resource',  name: 'Resource',                  price: 10,   steep: 1e4 },
    { key: 'medic',     name: 'Medic',                     price: 100,  steep: 1e6 },
    { key: 'archivist', name: 'Guardian of the Archives',  price: 1e4,  steep: 1e8 },
    { key: 'priestess', name: 'Priestess',                 price: 1e6,  steep: 1e10 },
    { key: 'law',       name: 'Law',                       price: 1e9,  steep: 1e13 },
    { key: 'warrior',   name: 'Warrior',                   price: 1e13, steep: 1e16 },
    { key: 'leader',    name: 'Leader',                    price: 1e18, steep: 1e20 },
];

export const SHELF = 10;

/* Late nights at the desk. Each one makes every guardian faster. */
export const STUDY = { price: 500, steep: 7, gain: 1.05 };

/* What each volume read is worth, to every guardian, for good. */
export const VOLUME = 1.1;

/* The road to Sentiment. */
export const ROAD = 1e27;


/* ---------------- Sentiment: moods and keepsakes ---------------- */

export const MOOD_LENGTH = 240;

/* A mood only ever helps. `boost` is what it multiplies. */
export const MOODS = [
    { key: 'playful', name: 'Playful', boost: 4,   says: 'Resource and the Medic work four times as fast' },
    { key: 'curious', name: 'Curious', boost: 3,   says: 'The middle three guardians work three times as fast' },
    { key: 'brave',   name: 'Brave',   boost: 4,   says: 'The Warrior and the Leader work four times as fast' },
    { key: 'tender',  name: 'Tender',  boost: 1.5, says: 'Leaving Sagacity brings half as much Passion again' },
];

export const KEEPSAKES = [
    { key: 'ribbon',  name: 'A red ribbon',            price: 1,     does: 'Every guardian works 5 times as fast' },
    { key: 'whistle', name: 'A tin whistle',           price: 2,     does: 'Resource and the Medic recruit themselves', hires: [0, 1] },
    { key: 'pebbles', name: 'A pocket of pebbles',     price: 8,     does: 'A full shelf multiplies its guardian by 2.2 instead of 2' },
    { key: 'kite',    name: 'A paper kite',            price: 20,    does: 'The middle three guardians recruit themselves', hires: [2, 3, 4] },
    { key: 'song',    name: 'Half a song',             price: 50,    does: 'Every guardian is faster for each time you have left Sagacity' },
    { key: 'box',     name: 'A music box',             price: 150,   does: 'The Warrior, the Leader and late nights look after themselves', hires: [5, 6, 'study'] },
    { key: 'crayon',  name: 'A broken crayon',         price: 500,   does: 'Her moods are twice as strong' },
    { key: 'jar',     name: 'A jar of fireflies',      price: 2e3,   does: 'Every guardian is faster for the Passion you keep unspent' },
    { key: 'mirror',  name: 'A hand mirror',           price: 6e3,   does: 'You may ask her to stay in one mood' },
    { key: 'letter',  name: 'A letter with no name',   price: 2e4,   does: 'You can set out for Sentiment without being told to' },
    { key: 'drum',    name: 'A drum with a dent',      price: 8e4,   does: 'Leaving brings 3 times as much Passion' },
    { key: 'lantern', name: 'A lantern from the road', price: 4e5,   does: 'Every guardian is faster for all the Passion you have ever had' },
];

/* Can be bought again and again. */
export const DEEPER = { price: 25, steep: 6, gain: 2 };

/* Where this version ends: the road to the twins. */
export const NEXT_ROAD = 1e7;


/* ---------------- the state ---------------- */

export function fresh(now = Date.now()) {
    return {
        version: 1,
        knowledge: new Big(10),
        most: new Big(10),          // the most Knowledge held in this run
        everMost: new Big(10),      // and in any run
        guardians: GUARDIANS.map(() => ({ amount: new Big(0), bought: 0 })),
        study: 0,

        passion: new Big(0),
        everPassion: new Big(0),
        deeper: 0,
        keepsakes: [],
        ended: 0,                   // how many times you have left. Somebody is counting
        hold: null,                 // a mood she has been asked to keep
        setOut: null,               // leave by itself at this much Passion

        hired: true,                // whether keepsakes that recruit are switched on
        begun: now,
        runBegun: now,
        last: now,
        played: 0,
        fastest: null,
    };
}

export const owns = (state, key) => state.keepsakes.includes(key);


/* ---------------- how fast everything is ---------------- */

export function moodAt(state, now) {
    if (state.ended === 0) return null;

    if (state.hold !== null && owns(state, 'mirror')) return MOODS[state.hold];

    // Shuffled, but the same for everybody: each group of four spells
    // of time holds every mood once.
    const spell = Math.floor(now / 1000 / MOOD_LENGTH), round = Math.floor(spell / 4), place = spell - round * 4;
    const order = [0, 1, 2, 3];
    let seed = (round * 2654435761) >>> 0;

    for (let i = 3; i > 0; i--) {
        seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 3266489917) >>> 0;
        const j = seed % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
    }

    return MOODS[order[place]];
}

export const moodLeft = (now) => MOOD_LENGTH - (now / 1000) % MOOD_LENGTH;

const GROUP = ['playful', 'playful', 'curious', 'curious', 'curious', 'brave', 'brave'];

/* What her mood does for one guardian. Without a mood at hand, as when
   you are away, each counts for its fair share of the time. */
function moodBoost(state, tier, mood) {
    if (state.ended === 0) return 1;

    const kind = MOODS.find((one) => one.key === GROUP[tier]);
    const full = kind.boost * (owns(state, 'crayon') ? 2 : 1);

    if (mood === 'any') return (full + 3) / 4;

    return mood === kind ? full : 1;
}

export const shelfGain = (state) => owns(state, 'pebbles') ? 2.2 : 2;

/* What multiplies every guardian alike. */
export function shared(state, volumes) {
    let all = new Big(VOLUME).pow(volumes);

    if (owns(state, 'ribbon')) all = all.times(5);

    if (owns(state, 'song')) all = all.times((1 + state.ended) ** 0.25);

    if (owns(state, 'jar')) all = all.times(state.passion.plus(1).pow(0.2));

    if (owns(state, 'lantern')) all = all.times(state.everPassion.plus(1).pow(0.15));

    return all;
}

export const studySpeed = (state) => Big.pow(STUDY.gain, state.study);

/* How much one tier multiplies its guardians by, before late nights. */
export function strength(state, tier, all, mood) {
    return Big.pow(shelfGain(state), Math.floor(state.guardians[tier].bought / SHELF)).times(all).times(moodBoost(state, tier, mood));
}

/* What a whole tier makes in a second: Knowledge for the lowest, and
   guardians of the tier below for the rest. */
export function output(state, tier, all, mood) {
    return state.guardians[tier].amount.times(strength(state, tier, all, mood)).times(studySpeed(state)).times(tier ? 0.1 : 1);
}


/* ---------------- time passing ---------------- */

/* Moves everything on by `seconds`. The top tier goes last, so that a
   guardian recruited in this step starts work in the next. */
export function advance(state, seconds, volumes, mood) {
    const all = shared(state, volumes);

    for (let tier = 0; tier < GUARDIANS.length; tier++) {
        const guardian = state.guardians[tier];
        if (guardian.amount.lte(0)) continue;

        const made = output(state, tier, all, mood).times(seconds);

        if (tier === 0) state.knowledge = state.knowledge.plus(made);
        else state.guardians[tier - 1].amount = state.guardians[tier - 1].amount.plus(made);
    }

    if (state.knowledge.gt(state.most)) state.most = state.knowledge;

    if (state.most.gt(state.everMost)) state.everMost = state.most;
}


/* ---------------- buying ---------------- */

export const priceOf = (state, tier) => Big.pow(GUARDIANS[tier].steep, Math.floor(state.guardians[tier].bought / SHELF)).times(GUARDIANS[tier].price);

export const studyPrice = (state) => Big.pow(STUDY.steep, state.study).times(STUDY.price);

/* A guardian comes into view once the one before has been recruited. */
export const known = (state, tier) => tier === 0 || state.guardians[tier].bought > 0 || state.guardians[tier - 1].bought > 0;

function take(state, tier, count, cost) {
    const guardian = state.guardians[tier];
    state.knowledge = state.knowledge.minus(cost).max(0);
    guardian.amount = guardian.amount.plus(count);
    guardian.bought += count;
}

export function buyOne(state, tier) {
    const cost = priceOf(state, tier);
    if (!known(state, tier) || state.knowledge.lt(cost)) return false;

    take(state, tier, 1, cost);
    return true;
}

/* As many as will fit on the shelf, or as many as you can pay for. */
export function fillShelf(state, tier) {
    if (!known(state, tier)) return 0;

    const cost = priceOf(state, tier), room = SHELF - state.guardians[tier].bought % SHELF;
    const count = Math.min(room, Math.floor(state.knowledge.div(cost).min(room).toNumber()));
    if (count < 1) return 0;

    take(state, tier, count, cost.times(count));
    return count;
}

/* Everything one tier can afford: the open shelf, then whole shelves
   at once, then whatever is left over. */
export function buyMost(state, tier) {
    let total = fillShelf(state, tier);
    const guardian = state.guardians[tier];
    if (!known(state, tier) || guardian.bought % SHELF) return total;

    const { price, steep } = GUARDIANS[tier], shelves = guardian.bought / SHELF;
    const whole = Big.affordGeometricSeries(state.knowledge, new Big(price * SHELF), new Big(steep), shelves).max(0).toNumber();

    if (whole >= 1) {
        const cost = Big.sumGeometricSeries(whole, new Big(price * SHELF), new Big(steep), shelves);

        if (cost.lte(state.knowledge)) {
            take(state, tier, whole * SHELF, cost);
            total += whole * SHELF;
        }
    }

    return total + fillShelf(state, tier);
}

export function buyStudy(state, most = false) {
    let bought = 0;

    // More than a few hundred at once can only follow a long time away.
    while (bought < (most ? 500 : 1)) {
        const cost = studyPrice(state);
        if (state.knowledge.lt(cost)) break;

        state.knowledge = state.knowledge.minus(cost).max(0);
        state.study += 1;
        bought += 1;
    }

    return bought;
}

/* Highest first, so that the lower tiers do not spend it all. */
export function buyEverything(state) {
    let any = 0;
    for (let tier = GUARDIANS.length - 1; tier >= 0; tier--) any += buyMost(state, tier);

    return any + buyStudy(state, true);
}

/* The recruiting that keepsakes do for you. */
export function hire(state) {
    if (!state.hired) return;

    const hires = KEEPSAKES.filter((one) => one.hires && owns(state, one.key)).flatMap((one) => one.hires);

    for (const tier of hires.filter(Number.isInteger).reverse()) buyMost(state, tier);

    if (hires.includes('study')) buyStudy(state, true);
}


/* ---------------- leaving for Sentiment ---------------- */

export function passionFor(state, mood) {
    if (state.most.lt(ROAD)) return new Big(0);

    // Grows with the length of the number rather than its size, so that a
    // run of luck never skips half the game.
    let gain = new Big(1 + (state.most.log10() - Math.log10(ROAD)) / 2).pow(2);

    gain = gain.times(Big.pow(DEEPER.gain, state.deeper));

    if (owns(state, 'drum')) gain = gain.times(3);

    if (mood === 'any') gain = gain.times(owns(state, 'crayon') ? 1.5 : 1.125);
    else if (mood?.key === 'tender') gain = gain.times(owns(state, 'crayon') ? 3 : 1.5);

    return gain.floor();
}

/* Ends the run. Nothing in Sagacity comes along but what you have read. */
export function leave(state, mood, now) {
    const gain = passionFor(state, mood);
    if (gain.lt(1)) return null;

    const clean = fresh(now), took = Math.max(0, now - state.runBegun);

    state.passion = state.passion.plus(gain);
    state.everPassion = state.everPassion.plus(gain);
    state.ended += 1;
    state.fastest = state.fastest === null ? took : Math.min(state.fastest, took);

    for (const key of ['knowledge', 'most', 'guardians', 'study']) state[key] = clean[key];
    state.runBegun = now;

    return gain;
}

export function buyKeepsake(state, key) {
    const one = KEEPSAKES.find((each) => each.key === key);
    if (!one || owns(state, key) || state.passion.lt(one.price)) return false;

    state.passion = state.passion.minus(one.price);
    state.keepsakes.push(key);
    return true;
}

export const deeperPrice = (state) => Big.pow(DEEPER.steep, state.deeper).times(DEEPER.price);

export function buyDeeper(state) {
    const cost = deeperPrice(state);
    if (state.passion.lt(cost)) return false;

    state.passion = state.passion.minus(cost);
    state.deeper += 1;
    return true;
}
