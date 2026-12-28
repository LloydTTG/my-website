/* ============================================================
   The rules of the game, with nothing about how it looks.

   Everything here works on one plain object, the state. That keeps
   saving simple, and lets the same code be played by a test at a
   thousand times the speed.
   ============================================================ */

import Big from './big.js';


/* ---------------- Sagacity: the Archive ---------------- */

/* Lowest first. Stray Pages give Knowledge, and each of the others makes
   the one before. `price` is for one. Every ten added doubles that shelf
   and multiplies the price by `steep`. */
export const WORKS = [
    { key: 'pages',      name: 'Stray Pages',       does: 'Give Knowledge',             price: 10,   steep: 1e4 },
    { key: 'quills',     name: 'Restless Quills',   does: 'Write Stray Pages',          price: 100,  steep: 1e6 },
    { key: 'desks',      name: 'Lantern Desks',     does: 'Set out Restless Quills',    price: 1e4,  steep: 1e8 },
    { key: 'halls',      name: 'Echoing Halls',     does: 'Make room for Lantern Desks', price: 1e6, steep: 1e10 },
    { key: 'catalogues', name: 'Living Catalogues', does: 'Find new Echoing Halls',     price: 1e9,  steep: 1e13 },
    { key: 'orreries',   name: 'Silver Orreries',   does: 'Wake Living Catalogues',     price: 1e13, steep: 1e16 },
    { key: 'wings',      name: 'Unwritten Wings',   does: 'Dream up Silver Orreries',   price: 1e18, steep: 1e20 },
];

export const SHELF = 10;

/* Late nights at the desk. Each one makes every shelf faster. */
export const STUDY = { price: 500, steep: 7, gain: 1.05 };

/* What each volume read is worth, to every shelf, for good. */
export const VOLUME = 1.1;

/* The road to Sentiment. */
export const ROAD = 1e27;


/* ---------------- Sentiment: moods and keepsakes ---------------- */

export const MOOD_LENGTH = 240;

/* A mood only ever helps. `boost` is what it multiplies. */
export const MOODS = [
    { key: 'playful', name: 'Playful', boost: 4,   says: 'The lowest two shelves work four times as fast' },
    { key: 'curious', name: 'Curious', boost: 3,   says: 'The middle three shelves work three times as fast' },
    { key: 'brave',   name: 'Brave',   boost: 4,   says: 'The highest two shelves work four times as fast' },
    { key: 'tender',  name: 'Tender',  boost: 1.5, says: 'Leaving Sagacity brings half as much Passion again' },
];

export const KEEPSAKES = [
    { key: 'ribbon',  name: 'A red ribbon',            price: 1,     does: 'The whole Archive works 5 times as fast' },
    { key: 'whistle', name: 'A tin whistle',           price: 2,     does: 'The lowest two shelves fill themselves', hires: [0, 1] },
    { key: 'pebbles', name: 'A pocket of pebbles',     price: 8,     does: 'Filling a shelf makes it 2.2 times as fast instead of 2' },
    { key: 'kite',    name: 'A paper kite',            price: 20,    does: 'The middle three shelves fill themselves', hires: [2, 3, 4] },
    { key: 'song',    name: 'Half a song',             price: 50,    does: 'The Archive is faster for each time you have left Sagacity' },
    { key: 'box',     name: 'A music box',             price: 150,   does: 'The highest two shelves and late nights look after themselves', hires: [5, 6, 'study'] },
    { key: 'crayon',  name: 'A broken crayon',         price: 500,   does: 'Her moods are twice as strong' },
    { key: 'drawing', name: 'A drawing of all of you', price: 1e3,   does: 'One more of the Gnophian Syntis can stand with you' },
    { key: 'jar',     name: 'A jar of fireflies',      price: 2e3,   does: 'The Archive is faster for the Passion you keep unspent' },
    { key: 'mirror',  name: 'A hand mirror',           price: 6e3,   does: 'You may ask her to stay in one mood' },
    { key: 'letter',  name: 'A letter with no name',   price: 2e4,   does: 'You can set out for Sentiment without being told to' },
    { key: 'drum',    name: 'A drum with a dent',      price: 8e4,   does: 'Leaving brings 3 times as much Passion' },
    { key: 'lantern', name: 'A lantern from the road', price: 4e5,   does: 'The Archive is faster for all the Passion you have ever had' },
];

/* Can be bought again and again. */
export const DEEPER = { price: 25, steep: 6, gain: 2 };

/* Where this version ends: the road to the twins. */
export const NEXT_ROAD = 2e7;


/* ---------------- the seven Gnophian Syntis ---------------- */

/* They join for good once you have held this much Knowledge. Only a few
   can stand with you at a time, and each helps in a way of their own. */
export const SYNTIS = [
    { key: 'resource',  name: 'Resource',                 at: 1e4 },
    { key: 'medic',     name: 'The Medic',                at: 1e7 },
    { key: 'archivist', name: 'Guardian of the Archives', at: 1e10 },
    { key: 'priestess', name: 'The Priestess',            at: 1e14 },
    { key: 'law',       name: 'Syntinomos, the Law',      at: 1e18 },
    { key: 'warrior',   name: 'The Warrior',              at: 1e21 },
    { key: 'leader',    name: 'The Leader',               at: 1e24 },
];

export const HELP = {
    parcelEvery: 60, parcelMost: 5, parcelWorth: 90,   // seconds, parcels, seconds of Knowledge
    restFor: 180, restGain: 1.5,                        // seconds left alone, and what that is worth
    hideFor: 75, foundFor: 30, foundGain: 2.5,          // seconds between hidden books, and what one is worth
    favour: 5,
    doorFor: 60, doorGain: 1.12, doorMost: 5,
};

export const met = (state, key) => state.everMost.gte(SYNTIS.find((one) => one.key === key).at);

/* The Leader takes up no room himself. He makes room for another. */
export const places = (state) => 1 + (met(state, 'leader') ? 1 : 0) + (state.keepsakes.includes('drawing') ? 1 : 0);

export const stands = (state, key) => key === 'leader' ? met(state, key) : state.help.beside.includes(key);

/* Calls somebody over. With no room left, the one who has stood there
   longest steps back. */
export function call(state, key) {
    if (key === 'leader' || !met(state, key)) return;

    const { beside } = state.help;

    if (beside.includes(key)) beside.splice(beside.indexOf(key), 1);
    else beside.push(key);

    while (beside.length > places(state)) beside.shift();
}

const freshHelp = () => ({
    beside: [],
    parcels: 0, walked: 0,      // Resource: parcels waiting, seconds towards the next
    rest: 0,                    // the Medic: seconds since you last touched a shelf
    hidden: null, wait: 20,     // the Guardian: where the book is, or seconds until she hides one
    found: 0,                   // and how long the last one still helps
    offered: 0,                 // the Priestess: how long a number you have offered
    favour: 0,                  // the Law: the shelf he favours
    door: 0, held: 0,           // the Warrior: seconds left at the door, and times you held it
});

export const doorShut = (state) => state.help.door > 0;

/* Their time passing. Books are only hidden while somebody is looking. */
function attend(state, seconds, away) {
    const { help } = state;

    help.rest += seconds;
    help.found = Math.max(0, help.found - seconds);

    if (stands(state, 'resource') && help.parcels < HELP.parcelMost) {
        help.walked += seconds;
        const brought = Math.floor(help.walked / HELP.parcelEvery);
        help.parcels = Math.min(HELP.parcelMost, help.parcels + brought);
        help.walked = help.parcels === HELP.parcelMost ? 0 : help.walked - brought * HELP.parcelEvery;
    }

    if (stands(state, 'archivist') && !away && help.hidden === null && help.found === 0) {
        help.wait -= seconds;

        if (help.wait <= 0) {
            const shelves = WORKS.map((_, tier) => tier).filter((tier) => state.works[tier].bought > 0);
            const tier = shelves[Math.floor(Math.random() * shelves.length)] ?? 0;
            help.hidden = { tier, place: Math.floor(Math.random() * SHELF) };
        }
    }

    if (help.door > 0) {
        help.door = Math.max(0, help.door - seconds);
        if (help.door === 0) help.held = Math.min(HELP.doorMost, help.held + 1);
    }
}

export const parcelWorth = (state, volumes, mood) => output(state, 0, shared(state, volumes), mood).times(HELP.parcelWorth);

export function openParcel(state, volumes, mood) {
    if (!stands(state, 'resource') || state.help.parcels < 1) return null;

    const worth = parcelWorth(state, volumes, mood);
    state.help.parcels -= 1;
    learn(state, worth);
    return worth;
}

export function findBook(state) {
    if (state.help.hidden === null) return false;

    Object.assign(state.help, { hidden: null, found: HELP.foundFor, wait: HELP.hideFor });
    return true;
}

export const resting = (state) => 1 + (HELP.restGain - 1) * Math.min(1, state.help.rest / HELP.restFor);

/* Gives up every Stray Page and Restless Quill. The more there were, the
   faster the highest shelf you have. Only a bigger offering counts. */
export const offerNow = (state) => Math.max(0, state.works[0].amount.plus(1).log10() + state.works[1].amount.plus(1).log10());

export const offerGain = (offered) => 1 + (offered / 9) ** 1.6;

export const topShelf = (state) => Math.max(0, state.works.findLastIndex((work) => work.bought > 0));

export function offer(state) {
    const now = offerNow(state);
    if (!stands(state, 'priestess') || topShelf(state) < 2 || now <= state.help.offered) return false;

    state.help.offered = now;
    state.works[0].amount = new Big(state.works[0].bought ? 1 : 0);
    state.works[1].amount = new Big(state.works[1].bought ? 1 : 0);
    return true;
}

/* A minute at the cold door, during which nothing can be added. */
export function holdDoor(state) {
    if (!stands(state, 'warrior') || doorShut(state) || state.help.held >= HELP.doorMost) return false;

    state.help.door = HELP.doorFor;
    return true;
}

/* What they do for every shelf. */
function helpAll(state) {
    let all = 1;

    if (stands(state, 'medic')) all *= resting(state);

    if (stands(state, 'archivist') && state.help.found > 0) all *= HELP.foundGain;

    if (stands(state, 'warrior')) all *= HELP.doorGain ** state.help.held;

    return all;
}

/* And for one of them. */
function helpOne(state, tier) {
    let one = 1;

    if (stands(state, 'law') && state.help.favour === tier) one *= HELP.favour;

    if (stands(state, 'priestess') && topShelf(state) === tier) one *= offerGain(state.help.offered);

    return one;
}


/* ---------------- the state ---------------- */

export function fresh(now = Date.now()) {
    return {
        version: 1,
        knowledge: new Big(10),
        most: new Big(10),          // the most Knowledge held in this run
        everMost: new Big(10),      // and in any run
        works: WORKS.map(() => ({ amount: new Big(0), bought: 0 })),
        study: 0,
        help: freshHelp(),

        passion: new Big(0),
        everPassion: new Big(0),
        deeper: 0,
        keepsakes: [],
        ended: 0,                   // how many times you have left. Somebody is counting
        hold: null,                 // a mood she has been asked to keep
        setOut: null,               // leave by itself at this much Passion

        hired: true,                // whether keepsakes that fill shelves are switched on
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

/* What her mood does for one shelf. Without a mood at hand, as when
   you are away, each counts for its fair share of the time. */
function moodBoost(state, tier, mood) {
    if (state.ended === 0) return 1;

    const kind = MOODS.find((one) => one.key === GROUP[tier]);
    const full = kind.boost * (owns(state, 'crayon') ? 2 : 1);

    if (mood === 'any') return (full + 3) / 4;

    return mood === kind ? full : 1;
}

export const shelfGain = (state) => owns(state, 'pebbles') ? 2.2 : 2;

/* What multiplies every shelf alike. */
export function shared(state, volumes) {
    let all = new Big(VOLUME).pow(volumes).times(helpAll(state));

    if (owns(state, 'ribbon')) all = all.times(5);

    if (owns(state, 'song')) all = all.times((1 + state.ended) ** 0.25);

    if (owns(state, 'jar')) all = all.times(state.passion.plus(1).pow(0.2));

    if (owns(state, 'lantern')) all = all.times(state.everPassion.plus(1).pow(0.15));

    return all;
}

export const studySpeed = (state) => Big.pow(STUDY.gain, state.study);

/* How much one shelf is multiplied by, before late nights. */
export function strength(state, tier, all, mood) {
    return Big.pow(shelfGain(state), Math.floor(state.works[tier].bought / SHELF)).times(all).times(moodBoost(state, tier, mood)).times(helpOne(state, tier));
}

/* What a whole tier makes in a second: Knowledge for the lowest, and
   more of the shelf below for the rest. */
export function output(state, tier, all, mood) {
    return state.works[tier].amount.times(strength(state, tier, all, mood)).times(studySpeed(state)).times(tier ? 0.1 : 1);
}


/* ---------------- time passing ---------------- */

function learn(state, amount) {
    state.knowledge = state.knowledge.plus(amount);

    if (state.knowledge.gt(state.most)) state.most = state.knowledge;

    if (state.most.gt(state.everMost)) state.everMost = state.most;
}

/* Moves everything on by `seconds`. The top shelf goes last, so that
   whatever it makes in this step starts work in the next. */
export function advance(state, seconds, volumes, mood) {
    attend(state, seconds, mood === 'any');

    const all = shared(state, volumes);

    for (let tier = 0; tier < WORKS.length; tier++) {
        const work = state.works[tier];
        if (work.amount.lte(0)) continue;

        const made = output(state, tier, all, mood).times(seconds);

        if (tier === 0) learn(state, made);
        else state.works[tier - 1].amount = state.works[tier - 1].amount.plus(made);
    }
}


/* ---------------- buying ---------------- */

export const priceOf = (state, tier) => Big.pow(WORKS[tier].steep, Math.floor(state.works[tier].bought / SHELF)).times(WORKS[tier].price);

export const studyPrice = (state) => Big.pow(STUDY.steep, state.study).times(STUDY.price);

/* A shelf comes into view once the one before has been started. */
export const known = (state, tier) => tier === 0 || state.works[tier].bought > 0 || state.works[tier - 1].bought > 0;

function take(state, tier, count, cost) {
    const work = state.works[tier];
    state.knowledge = state.knowledge.minus(cost).max(0);
    work.amount = work.amount.plus(count);
    work.bought += count;
}

export function buyOne(state, tier) {
    const cost = priceOf(state, tier);
    if (!known(state, tier) || doorShut(state) || state.knowledge.lt(cost)) return false;

    take(state, tier, 1, cost);
    return true;
}

/* As many as will fit on the shelf, or as many as you can pay for. */
export function fillShelf(state, tier) {
    if (!known(state, tier) || doorShut(state)) return 0;

    const cost = priceOf(state, tier), room = SHELF - state.works[tier].bought % SHELF;
    const count = Math.min(room, Math.floor(state.knowledge.div(cost).min(room).toNumber()));
    if (count < 1) return 0;

    take(state, tier, count, cost.times(count));
    return count;
}

/* Everything one tier can afford: the open shelf, then whole shelves
   at once, then whatever is left over. */
export function buyMost(state, tier) {
    let total = fillShelf(state, tier);
    const work = state.works[tier];
    if (!known(state, tier) || doorShut(state) || work.bought % SHELF) return total;

    const { price, steep } = WORKS[tier], shelves = work.bought / SHELF;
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
    if (doorShut(state)) return 0;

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

/* Anything added by hand wakes the Medic's patience up again. */
export const touched = (state) => { state.help.rest = 0; };

/* Highest first, so that the lower shelves do not spend it all. */
export function buyEverything(state) {
    let any = 0;
    for (let tier = WORKS.length - 1; tier >= 0; tier--) any += buyMost(state, tier);

    return any + buyStudy(state, true);
}

/* The shelves that keepsakes fill for you. */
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

/* Ends the run. The shelves are gone. What you have read stays, and so do
   the Syntis, who seem to remember you. */
export function leave(state, mood, now) {
    const gain = passionFor(state, mood);
    if (gain.lt(1)) return null;

    const clean = fresh(now), took = Math.max(0, now - state.runBegun);

    state.passion = state.passion.plus(gain);
    state.everPassion = state.everPassion.plus(gain);
    state.ended += 1;
    state.fastest = state.fastest === null ? took : Math.min(state.fastest, took);

    for (const key of ['knowledge', 'most', 'works', 'study']) state[key] = clean[key];
    state.help = { ...clean.help, beside: state.help.beside, favour: state.help.favour };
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
