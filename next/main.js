/* ============================================================
   Plays the opening and keeps the page up to date.

   script.txt everything that is said, and what things are called
   words.js   reads it
   game.js    the rules
   talk.js    the box that words come up in
   search.js  what is in each crate
   bindings.js how each nation binds its books. tomes.js makes them in 3D,
              and the one from Mortem as well
   stage.js   the 3D canvas. library.js, archive.js, hospital.js, country.js,
              chapel.js, arena.js, seat.js and rooms.js are the places,
              outside.js is the street, and sentiment.js is a first look at
              what comes next
   land.js    ground, trees and water. mason.js puts up walls, crowd.js is
              everybody without a line, and quality.js is how much of it all
   people.js  everybody with a face, from the models in models/. syntis.js
              dresses the seven and the god of wisdom, and emblems.js has
              their signs. folk.js is ordinary people, close enough to talk
              to, and beings.js is for when a model will not load
   trials.js  the trials, and the duels. vigil.js is the blessing in the
              chapel, and quill.js is the quill
   typing.js  the torn page you type on
   hand.js    your phone, and your hand
   magic.js   whatever is in the air, and whatever is thrown
   ink.js     the Ink
   art.js     the sealed book, a crate, Tara, and the stain on a page
   ============================================================ */

import { payFare, settle, accompanied, advance, AFTER, BOARD, BONUSES, bulk, buy, BOXES, climb, COMPANY, cured, deskGain, echoGain, fareOf, fresh, handGain, HANDS, heard, keepPace, known, leaveHome, LINES, lineWorth, LIST, miss, needy, offerFor, orreryGain, pass, passed, priceOf, quilled, quillGain, rate, reachable, RECORD, restore, rivalPace, RIVALS, several, sharpen, sharper, streakGain, TEN, TRIALS, unheard, unpack, wake as wakeUp, WORKS } from './game.js';
import { fetchWords } from './words.js';
import { number, price, useLetters } from '../nexus/format.js';
import { ledger, sealed, stain, tara } from './art.js';
import { emblem, EMBLEMS } from './emblems.js';
import { front } from './bindings.js';
import { contents } from './search.js';
import { Talk } from './talk.js';
import { Ink } from './ink.js';
import { Line } from './typing.js';
import { chime } from './chime.js';
import { quality } from './quality.js';
import { Trial } from './trials.js';
import { SEATS, Vigil } from './vigil.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const KEY = 'nexus-next', still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Thumbs reach the same steps a little sooner. */
const EASE = window.matchMedia('(pointer: coarse)').matches ? 0.7 : 1;

let W = null;

try {
    W = await fetchWords();
} catch (error) {
    $('talk').hidden = false;
    $('talk').classList.add('up');
    $('talk').querySelector('.words-said').textContent = 'The game could not read next/script.txt. Refresh the page to try again.';
    throw error;
}

let state = null;

try {
    state = unpack(localStorage.getItem(KEY));
} catch { /* no storage, so a new game each time */ }

state ??= fresh();

const ink = new Ink($('ink')), talk = new Talk($('talk'), still);


/* ---------------- small helpers ---------------- */

const said = new WeakMap();

function say(el, text) {
    if (said.get(el) === text) return;

    said.set(el, text);
    el.textContent = text;
}

const show = (el, on) => { if (el.hidden === on) el.hidden = !on; };

function setAct(act) {
    state.act = act;
    root.dataset.act = act;
    goTo();
}

function save() {
    if (!state) return;

    state.last = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* the game goes on */ }
}

/* Some places are only needed much later on. They are fetched soon after the
   start, since there may be nobody to ask by then, and asked for again if they
   do not come. */
const LATER = ['hospital', 'chrysalis', 'square', 'chapel', 'arena', 'sentiment'], came = {};

const fetched = (name) => soon(came[name] ??= (async () => {
    for (let go = 0; go < 4; go++) {
        try { return await import(go ? `./${name}.js?again=${Date.now()}` : `./${name}.js`); } catch (error) { console.warn(`${name}.js did not come:`, error); await new Promise((done) => { setTimeout(done, 700 * (go + 1)); }); }
    }

    delete came[name];
    return null;
})(), 30000);

async function packAhead() {
    for (const name of LATER) await fetched(name);
    for (const kind of ['folk-a', 'tara', 'folk-t', 'folk-c', 'folk-b', 'folk-e', 'medic', 'priestess', 'osk', 'mirrin', 'warrior', 'resource', 'law', 'guardian', 'leader', 'wisdom']) await people?.expect(kind).catch(() => {});
}

/* How many things are being waited for that are certain to be over soon. While
   there are any, nobody is stuck. The rest of that is at the end of the file. */
let resting = 0;

const wait = (ms) => new Promise((done) => { resting += 1; setTimeout(() => { resting -= 1; done(); }, still ? Math.min(ms, 300) : ms); });

/* Until you have seen enough of a film for the next line. On a slow machine that
   takes longer, but nobody has to wait for it for ever. */
async function watched(film, name) {
    for (let i = 0; i < 90 && film && !film.seen(name); i++) await wait(180);
}

/* Something that ought to turn up, and for how long that is worth waiting for.
   It is over when it does, or when it cannot, or when the time has gone. */
function soon(what, ms, spare = null) {
    resting += 1;

    return new Promise((done) => {
        let over = false;
        const end = (value) => { if (over) return; over = true; resting -= 1; clearTimeout(timer); done(value); }, timer = setTimeout(() => end(spare), ms);
        Promise.resolve(what).then(end, (error) => { console.warn('That did not turn up:', error); end(spare); });
    });
}


/* ---------------- where you are ---------------- */

let creeping = 0;                        // how far the Ink has got into you

let stage = null, places = null, here = null, rooms = null, people = null, inside = null, within = -1, elsewhere = '';

/* Without 3D the game still plays. The books are only plainer. */
async function build() {
    if (stumbled() > 1) { root.classList.add('flat'); return; }

    resting += 1;

    try {
        const [{ Stage }, { library }, { archive }, { seat }, { country }, rooms_, people_] = await soon(Promise.all(['stage', 'library', 'archive', 'seat', 'country', 'rooms', 'people'].map((name) => import(`./${name}.js`))), 45000) ?? [];
        [rooms, people] = [rooms_, people_];
        await soon(Promise.all(['400 20px Alegreya', '700 20px Alegreya'].map((font) => document.fonts.load(font))), 5000);
        stage = new Stage($('world'));
        places = { home: () => library(W.list.map(({ title }) => title), W.strange, W.others), archive: () => archive(W.ends), seat, land: country };
    } catch (error) {
        console.warn('Playing without 3D:', error);
        stage = null;
        root.classList.add('flat');
    }

    resting -= 1;
}

/* The pictures have stopped working, so the rest of it goes on without them. */
function plain(why) {
    if (!stage) return;

    console.warn('Carrying on without 3D:', why);
    stage = places = here = inside = rooms = bay = null;
    root.classList.remove('deep', 'lit', 'upright', 'boxed');
    root.classList.add('flat');
    $('world').hidden = true;
    for (const { el } of [...rack, ...picks, ...thrones, ...townsfolk]) el.removeAttribute('style');
    draw();
}

/* Puts one of the places up, and waits until somebody is standing in it. */
async function raised(make) {
    try {
        const place = await make();
        if (!place) throw new Error('there is nothing there');

        await soon(place.ready, 20000);
        return place;
    } catch (error) {
        plain(error);
        return null;
    }
}

function goTo() {
    if (!stage || !state) return;

    const name = state.act === 'room' ? 'home' : state.act === 'mend' ? state.place : 'archive';

    // Each place is built once, the first time you are in it. The seven
    // rooms are built as you walk in.
    if (typeof places[name] === 'function') {
        try { places[name] = places[name](); } catch (error) { plain(error); return; }
    }

    const next = inside ?? places[name];
    if (here === next) return;

    here = next;
    refresh();
    stage.show(here);
    here.begin(inside ? !state.seen.colosseum : name === 'home' ? !state.seen.waking : name === 'land' ? !state.seen.roads : state.act === 'arrive');
    label();
}

/* Tells the place what has changed in the game. */
function refresh() {
    if (!here || here === inside) return;

    if (here === places.home) here.set(state);
    else if (here === places.seat) here.set(state, { door: state.door });
    else if (here === places.land) here.set(state);
    else here.set(state, { hidden: !shelving() && !desking });

    // The colour goes out of the Archive with the words, and comes back with them.
    const taint = state.act === 'ink' ? state.friend ? 0.42 * (1 - state.gold / LINES) : 1 : 0;
    root.style.setProperty('--taint', taint.toFixed(3));
}

/* Where this is, for anybody who has lost track. */
function label() {
    const name = within >= 0 ? W.syntis[within].room : state.place === 'land' ? '' : W.map[state.place === 'seat' ? 1 : 0]?.name ?? '';
    say($('where'), ['room', 'arrive'].includes(state.act) ? '' : elsewhere ? elsewhere : name ? `Sagacity, ${name.replace(/^The /, 'the ')}` : 'Sagacity');
}

async function title(big, small) {
    $('title').innerHTML = '<b></b><span></span>';
    $('title').firstElementChild.textContent = big;
    $('title').lastElementChild.textContent = small;
    $('title').hidden = false;
    await wait(40);
    $('title').className = 'title up';
    await wait(3200);
    $('title').className = 'title';
    await wait(900);
    $('title').hidden = true;
}


/* ---------------- what is said ---------------- */

let desking = false;                     // the terminal is out, in the middle of a scene

/* A scene. The rest of the page gets out of the way until it is over. If
   there is something to write in the middle of it, that has to be written. */
async function play(lines, { art = '', times = {} } = {}) {
    root.classList.add('playing');
    $('art').innerHTML = art;

    const cue = (name, skipped) => {
        // Everything at the terminal needs to be told how much room it has.
        if (name === 'pile') { clearShelf(); desking = true; }
        here?.cue(name, state.act === 'arrive');
        if (['spell', 'off', 'her'].includes(name)) root.classList.toggle('film', name !== 'her' && Boolean(stage) && !still);
        if (name === 'look up' || name === 'desk') $('lids').className = 'lids';
        if (name === 'faint') $('lids').className = 'lids nearly';
        if (name === 'light') { state.friend = true; refresh(); ink.pace.edge = 0.5; ink.want.edge = 0.1; }
        if (name === 'push') { state.gold = LINES; refresh(); ink.pace.edge = 0.34; ink.want.edge = 0; ink.want.clear = 0; }
        if (name === 'creep') { creeping = 0.5; ink.pace.edge = 0.2; ink.want.edge = 0.5; }
        if (name === 'messages') hearAll(skipped);
        if (name === 'pay') handOver(skipped);
        if (name === 'face down') $('phone').classList.remove('up');
        if (!root.classList.contains('film') || skipped) return skipped ? null : wait(times[name] ?? 700);

        // Nobody needs to read anything while there is this much to look at.
        root.classList.add('hush');
        return watched(here?.film, name).then(() => root.classList.remove('hush'));
    };

    // What the Narrator only has to say if there are no pictures of it.
    let rest = lines.filter(({ who }) => who !== 'Unseen' || !stage || still).map((one) => one.who === 'Unseen' ? { ...one, who: 'Narrator' } : one);

    while (rest.length) {
        const at = rest.findIndex((one) => one.type), now = at < 0 ? rest : rest.slice(0, at);
        if (now.length) await talk.play(now, { cue });
        if (at < 0) break;

        await write(rest[at].type);
        rest = rest.slice(at + 1);
    }

    $('art').innerHTML = '';
    desking = false;
    root.classList.remove('playing', 'paying', 'film', 'hush');
}

/* Somebody asks you to write something. There is no wrong way to do it. */
function write(text) {
    say($('trial-name'), 'Write it');
    say($('trial-how'), EASE < 1 ? 'Tap the words to type' : '');
    $('trial').className = 'trial small';
    $('trial').hidden = false;

    return new Promise((done) => {
        const over = async () => { $('trial').classList.add('won'); await wait(420); $('trial').hidden = true; done(); };
        trial.start('write', 0, { onWin: over, onLose: over }, null, text);
    });
}

/* What Tara says while you write, once each. */
function speakUp() {
    const due = W.tara.filter(({ lines }) => state.gold >= lines && !state.told.includes(`tara ${lines}`));
    state.told.push(...due.map(({ lines }) => `tara ${lines}`));
    if (due.length) talk.aside('Tara', due.at(-1).text);
}


/* ---------------- how it begins ---------------- */

let busy = false;                        // while something bigger than a line is happening

async function wake() {
    busy = true;
    $('lids').className = 'lids shut';
    await Promise.all([wait(1700), soon(here?.ready, 15000)]);
    $('lids').className = 'lids nearly';
    await wait(900);
    await play(W.waking, { times: { 'look up': 1300, window: 1500, panic: 350, leaves: 2600, shelf: 1700 } });
    $('lids').className = 'lids';
    state.seen.waking = true;
    busy = false;
    save();
    draw();
}

/* From one place to another. `change` happens while nobody can see. If it
   takes a while, there is something to look at. */
async function dim(on) {
    const el = $('portal');
    clearTimeout(dim.slow);

    if (on) {
        el.hidden = false;
        await wait(40);
        el.className = 'portal shown';
        dim.slow = setTimeout(() => el.classList.add('slow'), 1300);
        await wait(650);
        return;
    }

    el.className = 'portal';
    dim.slow = setTimeout(() => { el.hidden = true; }, 800);
}

async function passage(change) {
    await dim(true);
    try { await change(); } catch (error) { plain(error); }
    goTo();
    label();
    draw();
    await wait(250);
    dim(false);
}

async function travel(place, before = null) {
    if (busy || (state.place === place && within < 0)) return;

    busy = true;
    page.clear();
    clearShelf();
    talk.hush();
    await passage(() => {
        outside();
        state.place = place;
        root.dataset.place = place;
        ink.set.edge = 0;
    });
    if (before) await before();

    // The first time that you come outside.
    if (place === 'land') await roads();

    // Somebody has been here before you.
    if (place === 'archive' && !state.seen.note) {
        await wait(900);
        await play(W.note);
        state.seen.note = true;
    }

    busy = false;
    save();
    draw();
    nextLine();
}

/* One of the seven. The cart takes you as far as the door. */
async function enter(i) {
    const one = W.syntis[i], kind = TRIALS[i], sand = kind === 'warrior';
    if (busy || !one || within >= 0 || !reachable(state, i)) return;

    busy = true;
    if (!state.won[i]) offerFor(state);
    if (kind === 'priestess' && rooms) fetched('chapel');

    save();
    talk.hush();
    draw();
    if (stage && rooms) (sand ? people.expect('osk') : people.expect(kind)).catch(() => {});
    await ride(i, kind);

    // Nobody gets to the Crown without being asked what they think they are doing.
    if (i === LAST && !state.seen.seat) await meet();

    await passage(async () => {
        const was = inside;
        inside = null;
        if (was) { here = null; was.leave(); }
        within = i;
        root.dataset.room = kind;
        if (!stage || !rooms) return;

        // The light stays up until somebody is standing in it.
        inside = await raised(async () => (sand ? (await fetched('arena')).arena() : kind === 'priestess' ? (await fetched('chapel')).chapel(company().map(({ who }) => who)) : rooms.room(kind)));
        if (sand) await soon(inside?.rival?.(state.duels < RIVALS.length ? state.duels : -1), 20000);
    });

    title(one.room, one.like);
    await wait(2600);
    busy = false;
    if (sand) await colosseum();
    else await attempt();
}

/* The carriage goes there, and you watch. Mabry has something to call after
   it, the first time. */
async function ride(i, kind) {
    const takes = (here === places?.land ? here.ride(i) : 0) * 1000, key = `road ${kind}`;
    state.rides += 1;

    if (W.carts[kind] && !state.told.includes(key)) {
        state.told.push(key);
        talk.aside('Mabry', W.carts[kind]);
    }

    await wait(takes);
}

async function meeting(one) {
    talk.hush();
    await play(one.before);

    // Saying no is not for ever. They are not going anywhere.
    if (one.yes && !await asked(one.yes, one.no)) return;

    state.met.push(one.key);
    if (!one.yes) { save(); return; }

    await play(one.after);

    if (one.keep) {
        state.kept.push(one.keep);
        title(one.keep, accompanied(state) && state.kept.length > COMPANY ? 'You keep this. The Archive learns 2% more' : `They are coming with you. The Archive learns 2% more`);
        await wait(2400);
    }

    save();
}

/* Two buttons, and which of them it was. */
function asked(yes, no) {
    const box = $('offer'), [first, second] = box.children;
    first.textContent = yes;
    second.textContent = no;
    box.hidden = false;
    first.focus({ preventScroll: true });

    return new Promise((done) => {
        const answer = (which) => { box.hidden = true; first.onclick = second.onclick = null; done(which); };
        first.onclick = () => answer(true);
        second.onclick = () => answer(false);
    });
}

/* Puts the room away, if you are in one. */
function outside() {
    const was = inside;
    inside = null;
    within = -1;
    below = strolling = false;
    elsewhere = '';
    delete root.dataset.room;
    if (was) { here = null; was.leave(); }
}

async function leaveRoom() {
    if (busy || within < 0) return;

    trial.stop();
    vigil.stop();
    $('trial').hidden = true;

    busy = true;
    talk.hush();
    await passage(() => { places?.land?.stand?.(within); outside(); });
    facing = -1;
    busy = false;
    draw();
}

/* ---------------- the square, and whoever is in it ---------------- */

let strolling = false, listened = 0;

const company = () => state.kept.map((keep) => W.met.find((one) => one.keep === keep)).filter(Boolean);

const townsfolk = Array.from({ length: 8 }, (_, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.innerHTML = '<span><strong></strong><em></em></span>';
    el.addEventListener('click', () => speakTo(i));
    $('townsfolk').append(el);
    return { el, title: el.querySelector('strong'), note: el.querySelector('em') };
});

async function intoTown() {
    if (busy) return;

    busy = true;
    talk.hush();
    draw();
    if (stage && rooms) fetched('square');
    await ride(SQUARE, 'square');

    await passage(async () => {
        outside();
        strolling = true;
        elsewhere = `Sagacity, ${W.map[3]?.name.replace(/^The /, 'the ')}`;
        if (!stage || !rooms) return;

        inside = await raised(async () => (await fetched('square')).square(W.met.map(({ who }) => who)));
    });

    if (!state.seen.square) {
        await wait(900);
        await play(W.square, { times: { square: 2400, mabry: 1500 } });
        state.seen.square = true;
    }

    here?.cue?.('rest');
    listened = Date.now();
    busy = false;
    save();
    draw();
}

async function speakTo(i) {
    const one = W.met[i];
    if (!strolling || busy || !one || state.met.includes(one.key)) return;

    busy = true;
    talk.hush();
    draw();
    inside?.visit?.(i);
    await wait(inside ? 1100 : 0);
    await meeting(one);

    if (state.kept.length >= COMPANY && !state.seen.together && !state.won[CHAPEL]) {
        state.seen.together = true;
        await wait(700);
        await play(W.together, { times: { mabry: 1500 } });
    }

    here?.cue?.('rest');
    listened = Date.now();
    busy = false;
    save();
    draw();
}

/* If you stand there for long enough, you will hear something. */
function overhear() {
    if (!strolling || busy || talk.scene || Date.now() - listened < 9000) return;

    listened = Date.now();
    const next = W.overheard.find((_, i) => !state.told.includes(`overheard ${i}`));
    if (!next) return;

    state.told.push(`overheard ${W.overheard.indexOf(next)}`);
    talk.aside(next.who, next.text);
}

async function leaveSquare() {
    if (busy) return;

    busy = true;
    talk.hush();
    await passage(() => { places?.land?.stand?.(SQUARE); outside(); });
    facing = -1;
    busy = false;
    draw();
}

/* The eighth book, and where it goes. */
async function through() {
    await dim(true);
    leaveHome(state);
    save();
    await arrive();
}

async function arrive() {
    busy = true;
    await dim(true);
    setAct('arrive');

    // Nobody is going back to the library, so it can be put away.
    if (places && typeof places.home !== 'function') { places.home.leave(); places.home = null; }

    await soon(here?.ready, 12000);
    await wait(400);
    dim(false);

    await play(W.arriving, { times: { above: 1300, turn: 1100, guardian: 2300, threat: 1500, tara: 700, spell: 2300, off: 1900, her: 900, pile: 1700 } });
    busy = false;
    setAct('read');
    label();
    title('Sagacity', 'The nation of wisdom');
    refresh();
    save();
    draw();
}

/* The one that nobody sent. Both of you would like to know. */
async function gap() {
    busy = true;
    draw();
    talk.hush();
    here?.call?.(false);

    if (!state.seen.nobody) {
        await play(W.nobody, { art: stage ? '' : sealed(0), times: { book: 1700 } });
        state.seen.nobody = true;
    } else { here?.cue('book'); await wait(1100); }

    root.classList.add('playing');
    if (!stage) $('art').innerHTML = sealed(0);
    const yes = await asked(W.offer[0], W.offer[1]);
    $('art').innerHTML = '';
    root.classList.remove('playing');
    busy = false;
    save();

    if (yes) { openIt(); return; }

    here?.cue('back');
    talk.aside('Narrator', W.offer[2]);
    draw();
}

/* These lines do not wait for anybody, so that there is no time to stop it. */
async function openIt() {
    if (state.act !== 'read' || busy) return;

    busy = true;
    state.act = 'ink';          // nothing more can be looked at
    clearShelf();
    talk.hush();
    draw();
    save();

    // With 3D, you are standing in front of it. Without, there is a picture.
    const near = here === places?.archive && Boolean(stage), box = $('triumph'), text = $('open-text'), who = $('open-who');
    if (!near) $('open-art').innerHTML = ledger() + sealed(HANDS);

    root.classList.add('playing');
    say(text, '');
    say(who, '');
    box.hidden = false;
    await wait(80);
    box.className = `triumph shown${near ? ' bare' : ''}`;

    const middle = () => { ink.hole = [window.innerWidth / 2, window.innerHeight * 0.5, window.innerWidth * (window.innerWidth < 800 ? 0.62 : 0.44), window.innerHeight * 0.56]; };

    const does = {
        hands: 3900,
        open: () => { box.classList.add('opened'); return 1500; },
        ink: () => {
            box.classList.add('fading');
            ink.from = [0.5, near ? 0.4 : 0.42];
            ink.pace.cover = 0.28;
            ink.pace.edge = 0.3;
            ink.want.edge = 0.42;
            if (!near) ink.want.cover = 0.5;
            return 700;
        },

        // There is a hole in it, the size of what she can hold.
        shield: () => { middle(); ink.set.clear = near ? 1 : 0.7; ink.want.clear = near ? 1.15 : 0.7; ink.pace.cover = 0.5; ink.want.cover = 1.05; return 1300; },
        strain: () => { ink.pace.clear = 0.085; ink.want.clear = 0.42; return 900; },
    };

    const tell = async (name, words) => {
        text.classList.add('hush');
        who.classList.add('hush');
        await wait(260);
        say(who, name === 'Narrator' ? '' : name);
        box.dataset.who = name.toLowerCase();
        say(text, words);
        text.classList.remove('hush');
        who.classList.remove('hush');
        await wait(1050 + words.length * 43);
    };

    for (const one of W.triumph) {
        if (one.cue) { here?.cue(one.cue); await wait(typeof does[one.cue] === 'function' ? does[one.cue]() : does[one.cue] ?? 700); continue; }

        await tell(one.who, one.text);
    }

    // And then there is not enough of her.
    text.classList.add('hush');
    who.classList.add('hush');
    ink.pace.clear = 1.1;
    ink.want.clear = 0;
    ink.pace.cover = 0.6;
    ink.want.cover = 1.4;
    await wait(1700);
    box.hidden = true;
    box.className = 'triumph';
    delete box.dataset.who;
    root.classList.remove('playing');
    ink.pace.clear = 1.6;
    ink.pace.edge = 0.6;
    await dark();
}

/* One line, and everything else waits until you have written it. Gives back
   how fast it was, and how often you slipped. */
async function writeOut(text, top, below = 'Type the words you see') {
    show($('paper'), true);
    $('paper').classList.remove('done');
    say($('for'), top);
    said.delete($('pays'));
    say($('pays'), below);
    page.start(text, null, stained(text));
    soak(0);
    page.focus();
    return new Promise((done) => { finished = (speed, slips) => done({ speed, slips }); });
}

async function dark() {
    setAct('ink');
    busy = true;
    if (state.friend) { await gather(); return; }

    ink.pace.cover = 0.75;
    if (ink.set.cover < 0.6) ink.set.cover = 1.2;

    draw();
    here?.cue('taint');
    ink.want.clear = 0;
    ink.want.cover = 0;                  // it goes back to the edges, and takes the colour with it
    ink.want.edge = 0.36;
    await wait(1900);
    await play(W.dark, { times: { taint: 500, gone: 2300 } });
    ink.want.edge = 0.62;
    ink.want.clear = 0.55;
    const line = writeOut(W.first, 'One line is still here');
    ink.around($('paper'), 1.1);
    await line;
    await wait(600);
    show($('paper'), false);
    page.clear();

    // Somebody small has turned up.
    ink.want.edge = 0.4;
    ink.want.clear = 0;
    await play(W.meeting, { art: stage ? '' : tara('meet'), times: { down: 2300, light: 3600, her: 1100 } });
    state.friend = true;
    save();
    await gather();
}

/* You write, and there is light in it, and she catches that. */
async function gather() {
    busy = true;
    state.friend = true;
    ink.set.cover = ink.want.cover = 0;
    ink.want.clear = 0;
    root.classList.add('gathering');
    here?.cue('gather');
    here?.glean?.(state.gold / LINES);
    refresh();
    draw();
    if (!stage) show($('sprite'), true);

    while (state.gold < LINES) {
        const left = LINES - state.gold;
        ink.want.edge = 0.2 + left / LINES * 0.16;
        const { speed, slips } = await writeOut(W.torn[state.lines % W.torn.length], 'The Ink has been at this one. Write it out again', left === 1 ? 'This might be the last of them' : `${left} more, and that might be enough`);
        const done = restore(state, speed, EASE, slips);
        state.gold += 1;
        paid(done, speed);
        here?.glean?.(state.gold / LINES, true);
        chime.play('right', state.gold % 7, state.gold);
        refresh();
        save();
        draw();
        speakUp();
        await wait(1250);
    }

    await wait(500);
    show($('paper'), false);
    page.clear();
    show($('sprite'), false);
    root.classList.remove('gathering');
    talk.hush();
    draw();
    await play(W.enough, { art: stage ? '' : tara('meet'), times: { her: 1000, push: 3000, quill: 2400, creep: 1400, faint: 1300 } });
    $('lids').className = 'lids shut';
    wakeUp(state);
    state.seen.eight = true;
    setAct('mend');
    save();
    await wait(1500);
    await hospital();
}

/* ---------------- the torn page ---------------- */

let finished = null, resultUntil = 0;

$('stain').innerHTML = stain(3);

/* The Ink soaks out of the page as the line comes back, from 0 to 1. */
const soak = (far) => $('stain').style.setProperty('--out', far.toFixed(3));

const theWork = (i) => state.works[i] === 1 ? W.works[i].name : `${state.works[i]} ${W.works[i].many}`;

const page = new Line($('paper'), {
    onSlip: () => { if (!miss(state, page.slips) && state.act === 'mend') { chime.play('wrong'); draw(); } },

    onLetter: (far) => {
        soak(far);
        if (state.act === 'ink' && !state.friend) ink.want.clear = Math.min(1, ink.want.clear + 0.012);

        if (far < 1) say($('pays'), far > 0.12 && page.speed ? `${Math.round(page.speed)} words a minute` : 'Keep going');

        $('track').firstElementChild.style.transform = `scaleX(${along(page.speed).toFixed(3)})`;
    },

    onDone: (speed, slips) => {
        if (finished) {
            const done = finished;
            finished = null;
            done(speed, slips);
            return;
        }

        const done = restore(state, speed, EASE, slips), box = $('paper').getBoundingClientRect(), row = rows[done.on], pause = done.on >= 0 ? 1500 : 950;
        chime.play('right', state.lines % 7, state.streak);
        if (done.woke) { chime.play('clean'); rise(`${state.streak} without a slip. The Archive is awake`, window.innerWidth / 2, Math.max(120, box.top - 24), true); }
        if (row) again(row.el, 'back');

        paid(done, speed);
        resultUntil = Date.now() + pause;
        save();
        draw();
        setTimeout(nextLine, pause);
    },
});

/* The line pays, whatever the speed. The bonus is a line of its own. */
function paid({ worth, bonus, extra }, speed) {
    say($('for'), 'Restored');
    $('pays').replaceChildren(
        Object.assign(document.createElement('b'), { textContent: `+${number(worth)} Knowledge` }),
        Object.assign(document.createElement('span'), { textContent: bonus ? `${bonus.name}, ${Math.round(speed)} words a minute: +${number(extra)} more` : `${Math.round(speed)} words a minute` }),
    );
    said.delete($('pays'));
    $('paper').classList.add('done');
}

/* She has carried you there, and she could not stay. */
async function hospital() {
    busy = true;
    clearShelf();
    const built = stage && rooms ? await fetched('hospital') : null, hall = built ? await fetched('chrysalis') : null;
    if (built) people.expect('medic').catch(() => {});

    const into = (make, where_ = 'Sagacity, the clinic') => passage(async () => {
        const was = inside;
        inside = null;
        if (was) { here = null; was.leave(); }
        elsewhere = where_;
        creeping = 0;
        if (!built || !stage) return;

        inside = await raised(make);
    });

    await into(() => built.desk());
    $('lids').className = 'lids nearly';
    await wait(1100);
    await play(W.hospital, { times: { desk: 1500, matron: 1200, porter: 900, faint: 1500 } });

    // A few days go by.
    $('lids').className = 'lids shut';
    await wait(1500);
    await into(() => (hall ? hall.royal() : built.ward()), `Sagacity, ${W.syntis[0].room.replace(/^The /, 'the ')}`);
    await play(W.ward, { times: { 'look up': 1900, 'sit up': 1100, tea: 500, quill: 1300 } });
    cured(state);
    save();
    title('The Medic speaks for you', W.syntis[0].gift);
    await wait(3900);

    await into(() => built.desk());
    await owe();
    await play(W.settle, { times: { desk: 900, pay: 2600 } });
    state.seen.hospital = true;

    // And out, into the rest of it.
    await passage(() => { outside(); state.place = root.dataset.place = 'land'; places?.land?.stand?.(0); });
    await roads();
    busy = false;
    save();
    draw();
}

/* What it all came to. */
function owe() {
    $('bill').querySelector('dl').replaceChildren(...W.bill.flatMap(([what, much]) => [Object.assign(document.createElement('dt'), { textContent: what }), Object.assign(document.createElement('dd'), { textContent: much })]));
    $('bill').hidden = false;
    $('bill').scrollTop = 0;
    const fine = $('bill').querySelector('button');
    fine.focus({ preventScroll: true });

    return new Promise((done) => { fine.onclick = () => { $('bill').hidden = true; done(); }; });
}

/* Six of them have spoken for you, and the seventh would rather that they had not. */
async function meet() {
    await passage(() => { outside(); state.place = root.dataset.place = 'seat'; });
    await wait(900);
    await play(W.seat, { times: { seat: 2300, cast: 1500 } });
    await defy();
    await play(W.challenge, { times: { hold: 1700, cast: 1500 } });
    state.seen.seat = true;
    state.place = root.dataset.place = 'land';
    save();
}

/* The first time that you see how much of it there is. */
async function roads() {
    if (state.seen.roads) return;

    await wait(1200);
    await play(W.roads, { times: { roads: 2600 } });
    state.seen.roads = true;

    // It goes on earning while people talk, and that would be no journey at all.
    if (!state.seen.fare) state.knowledge = 0;
    save();
    title('Sagacity', 'All of it');
}

/* You write, and it holds. If they are quicker, the quill gives you another go. */
function defy() {
    say($('trial-name'), 'She is putting you out');
    say($('trial-how'), `Write back, and stay ahead of the light.${EASE < 1 ? ' Tap the words to type.' : ''}`);
    $('trial').className = 'trial outcast';
    $('trial').hidden = false;

    return new Promise((done) => {
        const go = () => trial.start('outcast', 0, {
            onWin: async () => {
                $('trial').classList.add('won');
                here?.push?.(0);
                await wait(1000);
                $('trial').hidden = true;
                done();
            },
            onLose: async () => {
                $('trial').classList.add('lost');
                here?.push?.(1);
                talk.aside('Narrator', W.out);
                await wait(1900);
                $('trial').classList.remove('lost');
                here?.push?.(0.4);
                go();
            },
        });

        go();
    });
}

/* Where the Ink has got to in a line: the longest words in it, and only a few. */
function stained(line) {
    const words = line.split(' ');
    return words.map((word, i) => [word.length, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 2 + state.lines % 2).map(([, i]) => i);
}

/* There is always another page. */
function nextLine() {
    if (state.act !== 'mend' || page.busy || busy || Date.now() < resultUntil - 30) return;

    const i = needy(state), now = state.place === 'archive' && state.seen.hospital === true && !talk.scene, line = W.torn[state.lines % W.torn.length];
    show($('paper'), now);
    show($('speeds'), now);
    $('paper').classList.remove('done');
    if (!now) { page.clear(); refresh(); return; }

    say($('for'), i < 0 ? small() && state.streak > 1 ? `${state.streak} without a slip, ${times_(streakGain(state))}. Write this one out` : 'The Ink has been at this one. Write it out again' : `The Ink has got back into your ${theWork(i)}. Write this out`);
    said.delete($('pays'));
    say($('pays'), `${EASE < 1 ? 'Tap to type. It pays' : 'It pays'} ${number(lineWorth(state) * streakGain(state))}${EASE < 1 ? '' : ' Knowledge'}${state.works[2] ? ', and the Halls will say it again' : ''}`);
    page.start(line, null, stained(line));
    soak(0);
    $('track').firstElementChild.style.transform = 'scaleX(0)';
    refresh();
    if (EASE === 1) page.focus();
}

/* The marks are evenly spaced, so there is always a next one in reach. */
const goals = BONUSES.map((one) => one.speed === RECORD ? RECORD : one.speed * EASE);

function along(speed) {
    const i = goals.findIndex((goal) => speed < goal);
    if (i < 0) return 1;

    const from = i ? goals[i - 1] : 0;
    return (i + (speed - from) / (goals[i] - from)) / goals.length;
}

for (const [i, one] of BONUSES.entries()) {
    const mark = document.createElement('span'), last = one.speed === RECORD, at = goals[i];
    mark.style.left = last ? 'calc(100% - 2px)' : `${along(at) * 100}%`;
    mark.innerHTML = `<b>${last ? '<i>Randy, </i>220' : Math.round(at)}<em>+${Math.round(one.more * 100)}%</em></b>`;
    if (last) mark.className = 'you';
    $('track').append(mark);
}


/* ---------------- Tara ---------------- */

/* With 3D, she is standing there. Without, she is a picture next to the page. */
$('sprite').innerHTML = tara('fly');


/* ---------------- things you can press ---------------- */

/* The buttons that lie over what is in 3D. */
const button = (into, name, act, press, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = name;
    el.innerHTML = '<span><strong></strong><em></em><b></b></span>';
    el.addEventListener('click', press);
    for (const [kind, on] of [['pointerenter', i], ['focus', i], ['pointerleave', -1], ['blur', -1]]) el.addEventListener(kind, () => { if (act.includes(state?.act) || act.includes(state?.place)) here?.hover(on); });
    into.append(el);
    return { el, title: el.querySelector('strong'), note: el.querySelector('em'), worth: el.querySelector('b') };
};

/* What you have learnt, on its way up to the rest of it. */
function rise(text, x, y, big) {
    if ($('flying').childElementCount > 14) return;

    const up = document.createElement('span');
    up.textContent = text;
    up.className = big ? 'big-one' : '';
    up.style.left = `${x}px`;
    up.style.top = `${y}px`;
    up.addEventListener('animationend', () => up.remove());
    setTimeout(() => up.remove(), 2500);
    $('flying').append(up);
}

// 29.40 M is easier to take in than 2.94e7.
useLetters(true);


/* ---------------- the library ---------------- */

const picks = [...W.list.map(({ title }) => title), W.strange].map((name, i) => {
    const made = button($('shelf'), '', ['room'], () => (i < LIST ? choose(i) : takeDown()), i);
    made.title.textContent = name;
    made.note.textContent = i < LIST ? '' : 'It is not on your list';
    return made;
});

const listed = W.list.map(({ title }) => { const el = document.createElement('li'); el.textContent = title; $('list').querySelector('ol').append(el); return el; });

/* One off the list. The evening goes on without you. */
function choose(i) {
    if (state.act !== 'room' || talk.scene || busy || state.list[i]) return;

    state.list[i] = true;
    const many = state.list.filter(Boolean).length, while_ = W.meanwhile[many - 1];
    talk.hush();
    talk.aside('You', W.list[i].said);
    if (while_ && while_ !== '...') talk.aside('Narrator', while_);
    if (many === 4) people?.expect('guardian').catch(() => {});

    here?.ring?.();
    save();
    refresh();
    draw();
    if (many === LIST) oneMore();
}

/* You look at your phone, and then you look at something else. */
async function oneMore() {
    busy = true;
    draw();
    await wait(3600);

    if (!state.seen.phone) {
        await play(W.phone, { times: { phone: 1000, messages: 1500, 'face down': 800, 'put away': 500 } });
        state.seen.phone = true;
        save();
    }

    await play(W.more, { times: { along: 1300, past: 1900, notice: 1900 } });
    state.seen.more = true;
    busy = false;
    save();
    draw();
}

/* Everything that you have missed, on the phone if you can see it, and on the
   page if not. They come in one after the other, but none of them waits. */
function hearAll(skipped) {
    if (stage) { W.messages.forEach((one, i) => { if (skipped) here?.message?.(one); else setTimeout(() => here?.message?.(one), i * 150); }); return; }
    if (skipped) return;

    $('phone').replaceChildren(...[...W.messages].reverse().flatMap(({ from, text }) => [Object.assign(document.createElement('b'), { textContent: from }), Object.assign(document.createElement('span'), { textContent: text })]));
    $('phone').classList.add('up');
}

let counting = false;

/* The clinic has what you know, and you watch it go. */
function handOver(skipped) {
    const had = state.knowledge, from = performance.now();
    settle(state);
    save();
    if (skipped) return;

    counting = true;
    root.classList.add('paying');
    chime.play('wrong');

    const count = (time) => {
        const far = still ? 1 : Math.max(0, Math.min(1, (time - from - 900) / 1500));
        said.delete($('knowledge'));
        $('knowledge').textContent = number(had * (1 - far) ** 3);
        counting = far < 1 && root.classList.contains('playing');
        if (counting) requestAnimationFrame(count);
    };

    requestAnimationFrame(count);
}

async function takeDown() {
    if (busy || talk.scene) return;
    if (!state.seen.more) { talk.hush(); talk.aside('You', W.soon); return; }

    busy = true;
    draw();
    talk.hush();
    peek(null);
    await play(W.taking, { times: { take: 1700, open: 2000 } });
    await through();
}

/* Anything else that is on the shelf. It is only for people who look. */
const looking = () => state?.act === 'room' && state.seen.waking && !busy && !talk.scene && Boolean(here?.over);

let peeked = null;

function peek(event) {
    const hit = event && looking() && event.target.closest && !event.target.closest('button, a, .list, .talk.scene') ? here.over(event.clientX / window.innerWidth * 2 - 1, 1 - event.clientY / window.innerHeight * 2) : null;
    if (!hit) here?.away?.();

    peeked = hit;
    show($('peek'), Boolean(hit));
    if (!hit) return;

    say($('peek'), hit.title);
    $('peek').style.left = `${Math.min(window.innerWidth - 130, Math.max(130, event.clientX))}px`;
    $('peek').style.top = `${Math.max(90, event.clientY)}px`;
}

window.addEventListener('pointermove', (event) => { if (event.pointerType !== 'touch') peek(event); });

window.addEventListener('click', (event) => {
    if (!looking()) return;

    peek(event);
    if (peeked?.line) { talk.hush(); talk.aside('You', peeked.line); }
});


/* ---------------- looking ---------------- */

/* The crate in front of you, and what is in it. */
let bay = null;

const KEEPING = W.list[3]?.title ?? '';

const small = () => window.innerWidth <= 800 || window.innerHeight < 560;

/* Whether there ought to be books in front of you. */
const shelving = () => state.act === 'read' && !talk.scene && !busy;

const rack = Array.from({ length: 8 }, (_, i) => {
    const el = document.createElement('button'), cover = document.createElement('canvas');
    el.type = 'button';
    el.addEventListener('click', () => reach(i));
    for (const [kind, on] of [['pointerenter', i], ['focus', i], ['pointerleave', -1], ['blur', -1]]) el.addEventListener(kind, (event) => { if (event.pointerType !== 'touch') point(on); });
    $('rack').append(el);
    return { el, cover };
});

// The arrow keys go along the shelf, and up and down it.
$('rack').addEventListener('keydown', (event) => {
    const on = rack.findIndex(({ el }) => el === document.activeElement), by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -(bay?.across ?? 5), ArrowDown: bay?.across ?? 5 }[event.key];
    if (on < 0 || !by) return;

    event.preventDefault();
    for (let n = on + by; n >= 0 && n < rack.length; n += Math.sign(by) * (Math.abs(by) > 1 ? 1 : Math.abs(by))) if (!rack[n].el.hidden && !rack[n].el.disabled) { rack[n].el.focus(); break; }
});

function clearShelf() {
    bay = null;
    for (const id of ['slip', 'rack', 'now', 'next-crate']) show($(id), false);
    say($('excerpt'), '');
    if (places?.archive && typeof places.archive !== 'function') places.archive.putAway();
}

/* How many books there are in a sealed crate. */
const many_ = () => small() ? 6 : 8;

/* The next of the three. */
function boxUp() {
    const last = state.crate >= BOXES - 1, mine = { nation: 'sagacity', title: KEEPING, line: '', had: state.seen.yours === true };
    const items = contents(W.books, W.nearly, state.crate, many_(), last ? { mine, ends: W.ends } : {});
    bay = { items, across: small() ? 3 : 4, many: many_(), open: !stage, had: new Set(mine.had && last ? [items.findIndex((one) => one.mine)] : []), on: -1 };

    rack.forEach(({ el, cover }, i) => {
        const one = items[i];
        show(el, Boolean(one));
        el.disabled = bay.had.has(i);
        el.className = one?.ends ? 'nothing' : '';
        if (!one) return;

        el.setAttribute('aria-label', one.ends ? state.seen.nobody ? one.title : 'A gap' : `${one.title}. Bound in ${W.nations[one.nation]}`);
        if (stage) return;

        if (one.ends) { el.replaceChildren(); return; }

        el.replaceChildren(cover);
        front(cover, one.nation, one.title, one.i, one.gone);
    });

    if (here === places?.archive) { here.box(items, BOXES - state.crate); if (last && mine.had) here.call(true); }
    slip();
    if (!stage) remark();
}

/* What Tara has to say about this one. */
function remark() {
    const key = `crate ${state.crate + 1}`, text = W.looking[key];
    if (!text || state.told.includes(`look ${key}`)) return;

    state.told.push(`look ${key}`);
    talk.hush();
    talk.aside('Tara', text);
}

/* The whole crate goes on the terminal. */
function dock() {
    const mine = bay;
    if (!mine || mine.going || mine.open || !shelving() || here !== places?.archive) return;

    const went = here.dock(() => { if (bay !== mine) return; mine.open = true; chime.play('home', 0); remark(); draw(); });
    if (!went) return;

    mine.going = true;
    chime.play('pick');
    draw();

    // It takes two seconds. If it has not, then it can be opened without all that.
    setTimeout(() => { if (bay === mine && !mine.open) { mine.open = true; remark(); draw(); } }, 9000);
}

/* You are pointing at one of them, so it is there. */
function point(i) {
    if (here === places?.archive) here.hover(i);
    if (!bay) return;

    bay.on = i;
    const one = bay.items[i];
    if (i >= 0 && one) tell(one.ends ? state.seen.nobody ? one.title : '' : one.title, true);
    else if ($('excerpt').classList.contains('name')) say($('excerpt'), '');
}

/* You have seen enough of this one. */
$('next-crate').addEventListener('click', () => {
    if (!bay?.open || !shelving() || state.crate >= BOXES - 1) return;

    state.crate += 1;
    talk.hush();
    say($('excerpt'), '');
    here?.next?.();
    save();
    bay = null;
    draw();
});

/* What it says at the top of the glass. */
function slip() {
    say($('slip-for'), state.seen.yours ? 'You were looking for' : 'You are looking for');
    say($('slip-want'), KEEPING);
    say($('slip-much'), `Crate ${state.crate + 1} of ${BOXES}`);
}

function tell(text, name = false) {
    say($('excerpt'), text);
    $('excerpt').classList.toggle('name', name);
    $('excerpt').classList.remove('up');
    void $('excerpt').offsetWidth;
    $('excerpt').classList.add('up');
}

const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

let pressed = '';

window.addEventListener('pointerdown', (event) => { pressed = event.pointerType; }, true);

/* You have put your hand on one of them. */
function reach(i) {
    if (!bay?.open || !shelving() || bay.had.has(i)) return;

    const one = bay.items[i], { el } = rack[i];
    if (!one) return;

    // With a thumb there is no pointing at it first, so that takes a tap of its own.
    if (stage && pressed === 'touch' && bay.on !== i) { point(i); return; }

    if (one.ends) {
        if (state.seen.yours) gap();
        else { again(el, 'no'); tell(W.nowhere); }
        return;
    }

    bay.had.add(i);
    el.disabled = true;
    here?.pick?.(i, one.mine === true);
    chime.play('pick');
    if (one.mine) { yours(); return; }

    // It is something else. It is always something else.
    bay.on = -1;
    if (here === places?.archive) here.hover(-1);
    tell(one.line);
}

/* You have found it. That was all that you came for. */
async function yours() {
    busy = true;
    say($('excerpt'), '');
    draw();
    talk.hush();
    await wait(stage ? 700 : 200);
    await play(W.yours, { times: { torn: 1500, gap: 1100, rest: 500 } });
    state.seen.yours = true;
    here?.call?.(true);
    busy = false;
    slip();
    save();
    draw();
}

// Any part of the screen that is not something else will do.
$('now').addEventListener('click', dock);
window.addEventListener('click', (event) => { if (!event.target.closest?.('button, a, input, .picture')) dock(); });
for (const [kind, on] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) $('now').addEventListener(kind, () => { if (here === places?.archive) here.reach(on); });

// Everything on the desk shifts a little as you look about.
window.addEventListener('pointermove', (event) => { if (event.pointerType !== 'touch' && here === places?.archive) here.look(event.clientX / window.innerWidth * 2 - 1, event.clientY / window.innerHeight * 2 - 1); });

/* The part of the screen that the terminal may have, and where Tara stands. */
function space() {
    const wide = window.innerWidth, high = window.innerHeight;
    if (wide <= 800) return { left: 6, top: 92, width: wide - 12, height: Math.max(120, high - 98) };

    return wide / high < 0.8 ? { left: 16, top: 172, width: wide - 46, height: Math.min(high - 190, 760) } : { left: 292, top: 84, width: wide - 328, height: high - 84 };
}


/* ---------------- the roads, and who is at the end of them ---------------- */

const HUB = TRIALS.length, SQUARE = HUB + 1, CHAPEL = TRIALS.indexOf('priestess'), SAND = TRIALS.indexOf('warrior'), LAST = TRIALS.indexOf('leader');

let facing = -1;

/* One for each of the seven, and the Archive in the middle. */
const thrones = [...TRIALS, 'archive', 'square'].map((kind, i) => button($('thrones'), kind, ['land'], () => face(i), i));

/* You can take hold of the land and move it, and come closer. */
const roaming = () => here === places?.land && Boolean(stage) && state?.place === 'land' && !busy && within < 0 && $('trial').hidden && !talk.scene;

let held_ = null, dragged = 0;
const fingers = new Map();

window.addEventListener('pointerdown', (event) => {
    if (!roaming() || event.target.closest('.asking, .bar, .sum, .side, .picture, .offer')) return;

    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    held_ = [event.clientX, event.clientY];
    dragged = 0;
});

window.addEventListener('pointermove', (event) => {
    if (!held_ || !fingers.has(event.pointerId) || !roaming()) return;

    if (fingers.size > 1) {
        // Two fingers bring it closer, or push it away.
        const wide = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }, was = wide();
        fingers.set(event.pointerId, [event.clientX, event.clientY]);
        here.zoom?.(was / wide());
        dragged = 99;
        return;
    }

    const dx = event.clientX - held_[0], dy = event.clientY - held_[1];
    dragged += Math.abs(dx) + Math.abs(dy);
    held_ = [event.clientX, event.clientY];
    fingers.set(event.pointerId, held_);
    if (dragged < 8) return;

    if (facing >= 0) { facing = -1; draw(); }
    here.pan?.(dx, dy);
});

for (const name of ['pointerup', 'pointercancel']) window.addEventListener(name, (event) => { fingers.delete(event.pointerId); if (!fingers.size) held_ = null; });

window.addEventListener('wheel', (event) => { if (roaming() && !event.target.closest('.asking, .side')) here.zoom?.(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.004)); }, { passive: true });

// The arrow keys do the same.
window.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[event.key];
    if (way && roaming()) { event.preventDefault(); facing = -1; here.pan?.(...way); draw(); }
    if (roaming() && (event.key === '+' || event.key === '=' || event.key === '-')) here.zoom?.(event.key === '-' ? 1.15 : 0.87);
});

function face(i) {
    if (dragged > 8) { dragged = 0; return; }

    if (busy || within >= 0 || !$('trial').hidden) return;

    facing = facing === i ? -1 : i;
    here?.face?.(facing);
    draw();
}

const trial = new Trial($('trial'), {
    ease: EASE,
    words: W,
    onFeel: (much, close) => { inside?.feel(much, close); if (trial.kind === 'outcast') here?.push?.(0.22 + close * 0.6); },
    onRace: (mine, theirs) => inside?.race?.(mine, theirs),
    onLine: (speed) => { if (trial.kind === 'duel') { keepPace(state, speed); state.best = Math.max(state.best, Math.round(speed)); } },
    onWin: async () => {
        const i = within;
        busy = true;
        pass(state, i);
        save();
        $('trial').classList.add('won');
        inside?.feel(1, 0);
        await wait(900);
        $('trial').hidden = true;
        inside?.look('near');
        await play(W.trials[i].after);

        // The Warrior's is under the sand, so that is where you come back up.
        if (i === SAND) await passage(upstairs);
        else await passage(() => { places?.land?.stand?.(i); outside(); });

        facing = -1;
        inside?.cheer?.(1);
        title(`${W.syntis[i]?.name} speaks for you`, W.syntis[i]?.gift ?? '');

        if (i === SAND) {
            await wait(3600);
            await play(W.board);
        }

        busy = false;
        save();
        draw();
    },
    onLose: async () => {
        $('trial').classList.add('lost');
        await wait(700);
        $('trial').hidden = true;
        inside?.look('near');
        inside?.feel(0, 0);
        talk.aside(W.syntis[within]?.name ?? '', W.again);
        draw();
    },
});

/* Everybody in the chapel has a word that they cannot say. */
const vigil = new Vigil($('vigil'), {
    ease: EASE,
    words: W.blessings,
    spots: () => inside?.seats?.(window.innerWidth, window.innerHeight) ?? Array.from({ length: SEATS }, (_, i) => [window.innerWidth * (0.5 + (i % 4 - 1.5) * Math.min(0.2, 230 / window.innerWidth)), window.innerHeight * (0.62 - Math.floor(i / 4) * 0.15)]),
    onFeel: (much) => { inside?.feel(much, 0); inside?.flames?.(vigil.wishes.map((one) => one.flame)); },
    onLit: (i, word, fresh) => { inside?.light?.(i); if (fresh && W.lit[word] && !state.told.includes(`lit ${word}`)) { state.told.push(`lit ${word}`); talk.aside(company()[i]?.wish === word ? company()[i].who.replace(/^./, (one) => one.toUpperCase()) : 'Somebody at the back', W.lit[word]); } },
    onWin: (seconds) => { state.vigil = Math.round(seconds); trial.usual.onWin(); },
});

$('leave-vigil').addEventListener('click', () => {
    // All twelve are lit, so there is nothing to step back from.
    if (vigil.over) return;

    vigil.stop(); inside?.look('near'); inside?.feel(0, 0); draw();
});

let tries = 0;

/* Opens the slate. `ends` is what happens after, if it is not one of the seven. */
function begin_(kind, name, how, ...rest) {
    talk.hush();
    inside?.look('trial');
    say($('trial-name'), name);
    say($('trial-how'), `${how}${EASE < 1 ? ' Tap the words to type.' : ''}`);
    $('trial').className = 'trial';
    $('trial').hidden = false;
    trial.start(kind, tries, ...rest);
    tries += 1;
    draw();
}

async function attempt() {
    const i = within, one = W.syntis[i];
    if (busy || !one || state.won[i]) return;

    busy = true;
    draw();

    if (!state.told.includes(`trial ${i}`)) {
        state.told.push(`trial ${i}`);
        if (TRIALS[i] !== 'priestess') inside?.look('near');
        await play(W.trials[i].before);
    }

    busy = false;

    if (TRIALS[i] === 'priestess') {
        talk.hush();
        inside?.look('pews');
        vigil.start(state.pace * EASE, tries, company().map(({ wish }) => wish));
        tries += 1;
        draw();
        return;
    }

    begin_(TRIALS[i], `${one.name}: ${one.trial}`, one.how);
}


/* ---------------- the colosseum ---------------- */

let below = false;                       // on the sand, or under it

/* Back into the light. */
async function upstairs() {
    const was = inside;
    below = false;
    inside = null;
    if (was) { here = null; was.leave(); }
    if (!stage || !rooms) return;

    inside = await raised(async () => (await fetched('arena')).arena());
}

async function downstairs() {
    if (busy) return;

    busy = true;
    talk.hush();
    draw();
    await passage(async () => {
        const was = inside;
        below = true;
        inside = null;
        if (was) { here = null; was.leave(); }
        if (!stage || !rooms) return;

        inside = await raised(() => rooms.room('warrior'));
    });
    busy = false;
    await attempt();
}

async function colosseum() {
    if (!state.seen.colosseum) {
        busy = true;
        await play(W.colosseum, { times: { gates: 2200, sand: 2200 } });
        state.seen.colosseum = true;
        busy = false;
        save();
        await duel();
    }

    draw();
}

/* What somebody across the sand is called, and how they type. */
function rivalOf(i) {
    return { name: W.rivals[i]?.name ?? 'Somebody', many: / and /.test(W.rivals[i]?.name ?? ''), wpm: rivalPace(state, i), ...RIVALS[i] };
}

async function duel() {
    const i = state.duels;
    if (busy || !RIVALS[i]) return;

    busy = true;
    draw();
    await soon(inside?.rival?.(i), 15000);

    if (!state.told.includes(`duel ${i}`)) {
        state.told.push(`duel ${i}`);
        await play(W.duels[i].before, { times: { rival: 1500 } });
    }

    busy = false;
    const rival = rivalOf(i);

    begin_('duel', `You and ${rival.name}`, 'The same line for both of you. First to the end takes it.', {
        onWin: async () => {
            busy = true;
            state.duels += 1;
            state.eased = 0;
            save();
            await cheers();
            await play(W.duels[i].after, { times: { knock: 700 } });

            if (state.duels === 2 && !state.seen.stands) {
                await soon(inside?.expect?.(), 9000);
                await play(W.stands, { times: { stands: 2600, sand: 1500 } });
                state.seen.stands = true;
            }

            busy = false;
            save();
            if (state.duels >= RIVALS.length) await downstairs();
            else draw();
        },
        onLose: () => { state.eased += 1; save(); return beaten(); },
    }, rival);
}

/* Anybody on the board, for as long as there is somebody left. */
async function challenge() {
    const i = state.board, last = i === BOARD.length - 1;
    if (busy || !BOARD[i]) return;

    busy = true;
    draw();
    await soon(inside?.rival?.(i === 1 ? 0 : i === 3 ? 1 : i === 4 ? 2 : i === 0 ? 3 : i === 2 ? 4 : i), 9000);
    inside?.look?.('rival');
    await wait(1500);
    busy = false;

    const name = W.champions[i] ?? 'Somebody';

    begin_('duel', `You and ${name}`, 'The same line for both of you. First to the end takes it.', {
        onWin: async () => {
            busy = true;
            state.board += 1;
            save();
            await cheers();
            title(`You have passed ${name}`, 'The Archive earns 5% more, for good');
            busy = false;
            draw();
        },
        onLose: beaten,
    }, { name, many: / and |together/.test(name), wpm: BOARD[i] * (last ? 1 : EASE) });
}

async function cheers() {
    $('trial').classList.add('won');
    inside?.cheer?.(1);
    await wait(1500);
    $('trial').hidden = true;
    inside?.look?.('near');
}

async function beaten() {
    $('trial').classList.add('lost');
    await wait(900);
    $('trial').hidden = true;
    inside?.look?.('sand');
    talk.aside('Pell', W.beaten);
    draw();
}


/* ---------------- the last door ---------------- */

/* As far as the road goes, for now. */
async function glimpse() {
    const next = stage ? await fetched('sentiment') : null;

    await passage(async () => {
        elsewhere = 'The road to Sentiment';
        if (next && stage) inside = await raised(() => next.sentiment());
    });

    await wait(1800);
    await play(W.glimpse, { times: { glad: 1500, rain: 1700, cross: 1900, fond: 1700, calm: 1500 } });
    await wait(1500);
    facing = -1;
    await passage(() => { outside(); state.place = 'land'; root.dataset.place = 'land'; });
}

async function lastDoor() {
    if (busy) return;

    busy = true;
    draw();
    if (stage && people) await soon(people.expect('wisdom'), 12000);
    await play(W.door, { times: { door: 2600, him: 2800, name: 900 } });
    state.door = state.seen.door = true;
    save();
    await glimpse();
    busy = false;
    save();
    title(W.keeperName, 'The god of wisdom');
    draw();
}

/* What the one button does, and what it says. It depends on where you are. */
function next() {
    const i = facing, all = passed(state) >= TRIALS.length;

    if (within === SAND && !below) {
        if (state.duels < RIVALS.length) return { text: 'Take your seat', go: duel };
        if (!state.won[SAND]) return { text: 'Go down to the gate', go: downstairs };

        return state.board < BOARD.length ? { text: `Call out ${W.champions[state.board]}`, go: challenge } : null;
    }

    // Nobody goes anywhere until the carriage has been paid, and only once.
    if (!state.seen.fare && within < 0 && state.place === 'land' && i >= 0 && i !== HUB) return state.knowledge >= fareOf(state) ? { text: `Pay the fare, ${number(fareOf(state))}`, go: paid_ } : { text: 'Go back to the Archive', go: home_ };

    if (strolling) return accompanied(state) && !state.won[CHAPEL] ? { text: 'Go up to the chapel', go: async () => { await leaveSquare(); await enter(CHAPEL); } } : null;
    if (i === SQUARE) return { text: 'Set off', go: intoTown };

    if (within >= 0) return { text: TRIALS[within] === 'priestess' ? 'Light them again' : 'Try again', go: attempt };
    if (state.place === 'seat') return state.door ? null : { text: 'Open the last door', go: lastDoor };
    if (i < 0) return null;
    if (i === HUB) return { text: 'Set off', go: home_ };
    if (i === LAST && all) return state.door ? null : { text: 'Climb to the last door', go: () => travel('seat') };
    if (state.won[i]) return i === SAND ? { text: 'Set off', go: () => enter(i) } : null;
    if (!reachable(state, i)) return null;

    return heard(state) >= 1 ? { text: 'Set off', go: () => enter(i) } : { text: 'Go back to the Archive', go: home_ };
}

/* The one time that you pay for it, and then it goes wherever you were looking. */
async function paid_() {
    if (busy || !payFare(state)) return;

    busy = true;
    chime.play('pick');
    save();
    draw();
    await play(W.fare);
    busy = false;
    draw();
    await next()?.go();
}

async function home_() {
    if (busy) return;

    busy = true;
    draw();
    await ride(HUB, 'archive');
    busy = false;
    facing = -1;
    await travel('archive');
}

$('go-seat').addEventListener('click', () => travel('land'));
$('open-map').addEventListener('click', () => travel('land'));
$('begin-trial').addEventListener('click', () => next()?.go());
$('leave-room').addEventListener('click', () => { if (strolling) leaveSquare(); else if (within >= 0) leaveRoom(); else travel('land'); });
$('leave-trial').addEventListener('click', () => {
    // Some of them are the middle of a scene, and there is nowhere to step back to.
    if (busy || ['write', 'outcast'].includes(trial.kind)) return;

    trial.stop(); $('trial').hidden = true; inside?.look('near'); inside?.feel(0, 0); draw();
});

function drawSeat() {
    const land = state.place === 'land', up = state.act === 'mend' && state.place !== 'archive' && state.seen.hospital === true && state.seen.roads === true, free = up && !busy && $('trial').hidden && !vigil.on && !talk.scene, room = within >= 0;
    show($('thrones'), free && !room && land && !strolling);
    show($('townsfolk'), free && strolling);
    show($('asking'), free);
    show($('leave-room'), room || !land || strolling);
    if (!free) return;

    townsfolk.forEach(({ el, title: name, note }, i) => {
        const one = W.met[i], done = !one || state.met.includes(one.key);
        el.hidden = !one;
        if (!one) return;

        say(name, one.called);
        say(note, !done ? one.does : state.kept.includes(one.keep) && !state.won[CHAPEL] ? 'Coming with you' : 'You have met');
        el.classList.toggle('done', done);
        el.classList.toggle('coming', done && state.kept.includes(one.keep));
    });

    const many = passed(state), all = many >= TRIALS.length, ready = heard(state) >= 1;

    thrones.forEach(({ el, title: name, note }, i) => {
        const won = state.won[i] === true, road = i >= HUB || reachable(state, i), some = i === SQUARE && state.won[0] && !accompanied(state);
        say(name, i === SQUARE ? W.map[3]?.name ?? '' : i === HUB ? W.map[0]?.name ?? '' : i === LAST ? W.map[1]?.name ?? '' : W.syntis[i]?.room ?? '');
        say(note, i === SQUARE ? some ? `${state.kept.length} of ${COMPANY} coming with you` : '' : i === HUB ? '' : won ? 'Speaks for you' : W.syntis[i]?.name ?? '');
        el.classList.toggle('done', won);
        el.classList.toggle('open', some || (road && !won && i < HUB));
        el.classList.toggle('shut', !road);
        el.classList.toggle('facing', facing === i);
        el.classList.toggle('next', some);
    });

    // What it is called, what it is, what you keep, and what is in the way.
    const i = room ? within : facing, one = W.syntis[i], won = state.won[i] === true;
    let name = '', how = '', gift = '', bar = false, more = '';

    if (land && !room && !strolling && i < 0 && state.kept.length) gift = `People have given you: ${state.kept.join('. ')}.`;

    if (strolling) {
        const many_ = state.kept.length, left = COMPANY - many_;
        [name, how] = [W.map[3]?.name ?? '', state.won[CHAPEL] ? 'You have already been blessed, but there is always somebody to talk to.' : left > 0 ? 'Nobody is blessed by themselves. Find three people who will come up to the chapel with you.' : 'That is enough people. The Priestess will have the door open.'];
        if (!state.won[CHAPEL]) more = left > 0 ? `${many_} of ${COMPANY} are coming. Pick somebody to talk to` : '';
    } else if (within === SAND && !below) {
        const beat = state.duels, champion = W.champions[state.board];
        if (beat < RIVALS.length) [name, how] = [`Duel ${beat + 1} of ${RIVALS.length}: ${W.rivals[beat]?.name}`, `${W.rivals[beat]?.note}. The same line for both of you, best of three.`];
        else if (!won) [name, how, gift] = [`${one.name}: ${one.trial}`, one.how, `You would keep this: ${one.gift.charAt(0).toLowerCase()}${one.gift.slice(1)}`];
        else if (champion) [name, how, gift, more] = [`The board: ${champion}`, `${BOARD[state.board]} words a minute, and they do not slow down for anybody.`, 'Pass them and the Archive earns 5% more, for good', `${state.board} of ${BOARD.length} names passed`];
        else [name, how] = ['The board', 'Every name on it is under yours.'];
    } else if (room) [name, how, gift] = [`${one.name}: ${one.trial}`, one.how, `You would keep this: ${one.gift.charAt(0).toLowerCase()}${one.gift.slice(1)}`];
    else if (!land) [name, how] = [W.map[2]?.name ?? 'The last door', 'All seven have spoken for you. He is on the other side of it.'];
    else if (i < 0) [name, how, more] = ['Where to?', state.door ? W.over : all ? 'All seven have spoken for you. The last door is at the top.' : `${many === 1 ? 'One of them has spoken for you.' : many ? `${many} of them have spoken for you.` : 'Nobody has spoken for you yet.'} ${state.won[0] && !accompanied(state) ? 'The chapel is next, but nobody goes there by themselves. Try the Asking Square, in the town.' : 'You need six before the Leader will listen.'}`, EASE < 1 ? 'Pick a place. Drag to look around, and pinch to come closer' : 'Pick a place. Drag to look around, and scroll to come closer'];
    else if (i === SQUARE) [name, how, more] = [W.map[3]?.name ?? '', `${W.map[3]?.note ?? ''}.`, accompanied(state) ? '' : `${state.kept.length} of ${COMPANY} are coming`];
    else if (i === HUB) [name, how] = [W.map[0]?.name ?? '', W.map[0]?.note ?? ''];
    else if (i === LAST && all) [name, how] = [W.map[2]?.name ?? '', state.door ? W.over : 'It is open. He is on the other side of it.'];
    else {
        const need = AFTER[TRIALS[i]] - many;
        [name, how] = [one.room, `${one.like}.`];
        gift = `${won ? 'You keep this' : 'You would keep this'}: ${one.gift.charAt(0).toLowerCase()}${one.gift.slice(1)}`;
        if (need > 0) more = `The road opens when ${need} more of them ${need === 1 ? 'has' : 'have'} spoken for you`;
        else if (i === CHAPEL && !accompanied(state)) more = 'Nobody is blessed by themselves. Find three people in the square, in the town, who will come with you';
        else if (!won && !ready) { bar = true; more = `The quill needs ${number(unheard(state))} more Knowledge to light this road`; }
    }

    // Somebody has to pay the carriage first.
    const short = land && !room && !strolling && !state.seen.fare;

    if (short && i < 0) [how, more] = ['The carriage goes everywhere from here, once it has been paid.', `The fare is ${number(fareOf(state))} Knowledge. Write in the Archive to earn it`];
    else if (short && i !== HUB) [more, bar] = [state.knowledge >= fareOf(state) ? '' : `The fare is ${number(fareOf(state))} Knowledge, and you have ${number(state.knowledge)}`, state.knowledge < fareOf(state)];

    say($('ask-name'), name);
    say($('ask-how'), how);
    say($('ask-gift'), gift);
    say($('ask-wait'), more);
    show($('ask-bar'), bar);
    $('ask-bar').firstElementChild.style.transform = `scaleX(${(short ? Math.min(1, state.knowledge / fareOf(state)) : heard(state)).toFixed(3)})`;

    const what = next();
    show($('begin-trial'), Boolean(what));
    if (what) say($('begin-trial').firstElementChild, what.text);
}

/* The same thing, where you can see it while you work towards it. */
function drawHearing() {
    const up = state.act === 'mend' && state.seen.hospital === true && state.place === 'archive' && !state.door, all = passed(state) >= TRIALS.length, ready = heard(state) >= 1;
    show($('hearing'), up);
    if (!up) return;

    // The fare comes before any of the roads.
    if (!state.seen.fare) {
        const cost = fareOf(state), enough = state.knowledge >= cost;
        say($('hearing-title'), 'The fare');
        say($('hearing-note'), enough ? `You have the ${number(cost)} Knowledge that the carriage wants` : `The carriage wants ${number(cost)} Knowledge. Every line that you write out pays`);
        $('hearing').classList.toggle('ready', enough);
        show($('go-seat'), enough);
        show($('hearing-bar'), !enough);
        $('hearing-bar').firstElementChild.style.transform = `scaleX(${Math.min(1, state.knowledge / cost).toFixed(3)})`;
        return;
    }

    say($('hearing-title'), all ? W.map[2]?.name ?? 'The last door' : 'The roads');
    say($('hearing-note'), all ? 'All seven have spoken for you' : ready ? 'The quill holds enough to light the way' : `The quill needs ${number(unheard(state))} more to light the next one. Nothing is taken from you`);
    $('hearing').classList.toggle('ready', ready);
    show($('go-seat'), ready);
    show($('hearing-bar'), !ready);
    $('hearing-bar').firstElementChild.style.transform = `scaleX(${heard(state).toFixed(3)})`;
}


/* Out of the Archive and on to the map, or back to it. */
const drawMap = () => {
    show($('open-map'), state.act === 'mend' && state.seen.hospital === true && state.place === 'archive' && !busy);
    show($('open-picture'), Boolean(stage) && !talk.scene && !busy && state.act !== 'ink');
    show($('sound'), ['read', 'mend'].includes(state.act) && !talk.scene && !busy);
};

/* ---------------- the Archive ---------------- */

/* How many you buy at a time. */
const AMOUNTS = [[1, 'One'], [TEN, 'Ten'], [Infinity, 'Most']];

let amount = 1;

const amounts = AMOUNTS.map(([many, name]) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = name;
    el.addEventListener('click', () => { amount = many; draw(); if (EASE === 1 && page.busy) page.focus(); });
    $('amount').append(el);
    return el;
});

const times_ = (much) => `×${much < 100 ? much.toFixed(much < 10 ? 2 : 1) : number(much)}`;

/* What each kind is doing for you at the moment. */
const DOING = [
    (now) => `They write ${number(quillGain(now), 1)} a second`,
    (now) => `Every Quill writes ${times_(deskGain(now))}`,
    (now) => `Each line pays ${times_(handGain(now))}. Echoes pay ${times_(echoGain(now))}`,
    (now) => `Prices climb ${Math.round((1 - (climb(now, 0) - 1) / (WORKS[0].climb - 1)) * 100)}% more slowly`,
    (now) => `Everything here earns ${times_(orreryGain(now))}, and rising`,
];

const rows = WORKS.map((one, i) => {
    const item = document.createElement('li'), el = document.createElement('button');
    el.type = 'button';
    el.className = 'work';
    el.innerHTML = '<span class="what"><strong><small></small><span></span></strong><em></em></span><b></b><span class="tag"></span><i class="ten"></i>';
    el.addEventListener('click', () => {
        for (let n = 0; n < Math.min(amount, 400) && buy(state, i); n++);

        draw();
        if (EASE === 1 && page.busy) page.focus();
    });
    el.title = W.works[i].does;
    item.append(el);
    item.hidden = true;
    $('works').append(item);

    const drop = document.createElement('span');
    drop.className = 'drop';
    drop.hidden = true;
    el.append(drop);

    return { item, el, drop, count: el.querySelector('small'), name: el.querySelector('strong span'), does: el.querySelector('em'), cost: el.querySelector('b'), tag: el.querySelector('.tag'), ten: el.querySelector('.ten') };
});

$('eyes').addEventListener('click', () => { if (sharpen(state)) save(); draw(); });

let quillShown = -1;

const lights = Array.from({ length: LINES }, () => { const one = document.createElement('i'); $('goal-art').append(one); return one; });



const seals = TRIALS.map((kind) => {
    const one = document.createElement('canvas');
    one.width = one.height = 96;
    emblem(one.getContext('2d'), kind, 48, 48, 42, EMBLEMS[kind].light, { ring: false, glow: 8 });
    $('seals').append(one);
    return one;
});

function draw() {
    const home = state.act === 'room', mend = state.act === 'mend';
    const archive = state.place === 'archive' && !elsewhere;

    // While it is being counted out of your hands, that has the figure to itself.
    if (root.classList.contains('paying')) state.knowledge = 0;
    if (!counting) say($('knowledge'), number(state.knowledge));

    // Yours, and the Archive's, are never mixed up.
    say($('hand-name'), 'From each line');
    say($('hand'), number(lineWorth(state) * streakGain(state)));
    say($('run'), mend && archive && state.streak > 1 ? `${state.streak} without a slip, ${times_(streakGain(state))}` : '');
    show($('auto').parentElement, !home);
    say($('auto'), rate(state) > 0 ? `${number(rate(state), 1)} a second${state.awake > 0 ? `, awake for ${Math.ceil(state.awake)}` : state.echo > 0 && state.works[2] ? `, echoing for ${Math.ceil(state.echo)}` : ''}` : mend ? 'Nothing' : 'Nothing yet');


    show($('own'), mend && archive && state.seen.hospital === true);
    root.dataset.place = state.place;
    show($('amount'), state.works.some((many) => many >= TEN) && mend);
    amounts.forEach((el, i) => el.setAttribute('aria-pressed', String(AMOUNTS[i][0] === amount)));

    rows.forEach((row, i) => {
        const has_ = state.works[i], blot = mend && state.blots[i] > 0;
        const most = amount === Infinity ? several(state, i, 400) : null, many = most ? Math.max(1, most.many) : amount, cost = most?.many ? most.sum : amount === TEN ? bulk(state, i, TEN) : priceOf(state, i);
        show(row.item, known(state, i));
        say(row.count, has_ ? String(has_) : '');
        show(row.count, has_ > 0);
        say(row.name, has_ === 1 ? W.works[i].name : W.works[i].many);
        say(row.does, blot ? 'Stopped. The Ink has got in' : has_ ? DOING[i](state) : W.works[i].does);
        say(row.cost, `${many > 1 ? `${many} for ` : ''}${price(cost)}`);
        row.ten.style.transform = `scaleX(${(has_ % TEN) / TEN})`;
        row.el.classList.toggle('blotted', blot);
        show(row.drop, blot);

        row.el.disabled = state.knowledge < cost || !mend;
    });

    const next = sharper(state);
    show($('yours'), Boolean(next) && mend && archive && state.seen.hospital === true);

    if (next) {
        say($('eyes-name'), W.eyes[state.eye]?.name ?? 'Look harder');
        say($('eyes-does'), W.eyes[state.eye]?.does ?? '');
        say($('eyes').lastElementChild, price(next.price));
        $('eyes').disabled = state.knowledge < next.price;
    }

    // The library, and the list that you came in with.
    const free = !talk.scene && !busy;
    show($('shelf'), home && free && state.seen.waking === true);
    show($('list'), home && state.seen.waking === true && !talk.scene && !(state.list.every(Boolean) && busy));
    picks.forEach(({ el }, i) => { const done = state.list[i] === true; el.disabled = done; show(el, true); el.classList.toggle('done', done); });
    listed.forEach((el, i) => el.classList.toggle('done', state.list[i]));
    $('list-name').dataset.far = `${state.list.filter(Boolean).length} of ${LIST}`;

    // The Archive, and whatever is in front of you.
    const now = shelving();
    if (now && !bay && (stage ? here === places.archive : root.classList.contains('flat'))) boxUp();
    const boxed = now && Boolean(bay);
    show($('rack'), boxed && bay.open);
    show($('next-crate'), boxed && bay.open && state.crate < BOXES - 1);
    show($('now'), boxed && !bay.open && !bay.going && Boolean(stage));
    show($('slip'), boxed);
    show($('excerpt'), boxed);
    root.classList.toggle('boxed', boxed);

    // How much light she has.
    const gathering = root.classList.contains('gathering');
    show($('goal'), gathering);

    if (gathering) {
        if (quillShown !== state.gold) { quillShown = state.gold; lights.forEach((one, i) => one.classList.toggle('lit', i < state.gold)); }
        say($('goal-title'), 'Light for Tara');
        say($('goal-note'), `${state.gold} of ${LINES}`);
    }

    if (mend) {
        say($('speed-note'), `Mending always pays in full. Going faster only adds to it.${state.best ? ` Your best is ${state.best}.` : ''}`);

        const up = state.seen.hospital === true;
        show($('seals'), up);
        show($('gold-quill'), false);
        show($('gold'), up && !(state.place === 'seat' && !$('trial').hidden));
        say($('gold-name'), `${passed(state)} of ${TRIALS.length} speak for you`);
        seals.forEach((one, n) => one.classList.toggle('full', state.won[n] === true));
        root.classList.toggle('quilled', quilled(state));
    } else { show($('speeds'), false); show($('gold'), false); }

    root.classList.toggle('unpaid', mend && !state.seen.hospital);
    root.classList.toggle('trying', !$('trial').hidden || vigil.on);
    drawSeat();
    drawHearing();
    drawMap();
}


/* ---------------- how much there is to draw ---------------- */

$('picture').firstElementChild.textContent = 'How much there is to draw. Changing it starts this room again, and nothing is lost.';

for (const { level, name } of quality.names) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = name;
    el.setAttribute('aria-pressed', String(quality.level === level));
    el.addEventListener('click', () => { quality.set(level); save(); window.location.reload(); });
    $('picture').lastElementChild.append(el);
}

/* Sound, or not. */
const spoken = () => { $('sound').textContent = chime.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(chime.on)); };
$('sound').addEventListener('click', () => { chime.set(!chime.on); spoken(); });
spoken();

const shut = (on) => { $('picture').hidden = !on; $('open-picture').setAttribute('aria-expanded', String(on)); };
$('open-picture').addEventListener('click', () => shut($('picture').hidden));
window.addEventListener('pointerdown', (event) => { if (!event.target.closest('#picture, #open-picture')) shut(false); });


/* ---------------- the clock ---------------- */

$('again').addEventListener('click', () => {
    if ($('again').dataset.sure) {
        state = null;
        try { localStorage.removeItem(KEY); } catch { /* nothing kept */ }
        window.location.reload();
        return;
    }

    $('again').dataset.sure = 'yes';
    $('again').textContent = 'Yes, start over';
    setTimeout(() => { delete $('again').dataset.sure; $('again').textContent = 'Start over'; }, 4000);
});

async function begin() {
    // Time away counts, but the Ink keeps to itself while nobody is here.
    const away = Math.min(7 * 86400, Math.max(0, (Date.now() - state.last) / 1000));
    if (state.act === 'mend') advance(state, away, true);

    // A game picked up again starts where it was, without a sunset.
    root.classList.add('at-once');
    root.dataset.act = state.act;
    setTimeout(() => root.classList.remove('at-once'), 200);
    root.dataset.place = state.place;
    if (state.act === 'mend') { ink.want.edge = 0; }

    // You have been carried out of there, but you never got as far as the road.
    if (state.act === 'mend' && state.seen.hospital && !state.seen.roads) state.place = root.dataset.place = 'land';

    await build();
    setAct(state.act);
    if (stage) root.classList.add('deep');
    draw();
    if (stage) setTimeout(packAhead, 9000);

    if (state.act === 'room' && !state.seen.waking) wake();
    else if (state.act === 'room' && state.list.every(Boolean) && !state.seen.more) oneMore();
    else if (state.act === 'arrive') arrive();
    else if (state.act === 'ink') { if (!state.friend) ink.set.cover = 1.2; dark(); }
    else if (state.act === 'mend' && !state.seen.hospital) { $('lids').className = 'lids shut'; hospital(); }
    else if (state.act === 'mend' && state.place === 'land' && !state.seen.roads) { busy = true; roads().then(() => { busy = false; draw(); }); }
    else if (state.act === 'mend') nextLine();
}

let last = performance.now(), drawn = 0, beat = 0;

const lay = (buttons, spots) => spots.forEach(([left, top, width, height], i) => { const box = buttons[i].el.style; box.left = `${left}px`; box.top = `${top}px`; box.width = `${width}px`; box.height = `${height}px`; });

/* What is written on the terminal goes wherever the glass does. */
function onGlass() {
    const [left, top, width, height] = here.glass(), style = root.style;
    root.classList.toggle('lit', here.lit);
    root.classList.toggle('upright', window.innerWidth / window.innerHeight < 0.8);
    for (const [name, much] of Object.entries({ left, top, width, height })) style.setProperty(`--glass-${name}`, `${much.toFixed(1)}px`);
}

function frame(time) {
    requestAnimationFrame(frame);

    const dt = Math.min(0.1, (time - last) / 1000);
    last = time;
    if (!state) return;

    if (state.act === 'mend') ink.want.edge = creeping ? creeping : state.place !== 'archive' || busy ? 0 : 0.03 + state.blots.filter(Boolean).length * 0.16;

    overhear();
    trial.step(dt);
    vigil.step(dt);
    ink.draw(dt, time / 1000);

    // Nothing is drawn behind what covers it, and less often behind the Ink.
    beat += 1;
    const covered = ink.set.cover > 1.1 || (!$('triumph').hidden && $('triumph').classList.contains('opened') && !$('triumph').classList.contains('bare'));
    if (!stage || !here || covered || document.hidden || (state.act === 'mend' && state.place === 'archive' && !inside && beat % 2)) return;

    try { picture(dt, time); } catch (error) { if ((spoilt += 1) > 20) plain(error); }
}

let spoilt = 0;

/* One picture, and whatever can be pressed in it. */
function picture(dt, time) {
    if (here === places.archive) here.frame(bay || desking || state.act === 'read' || state.act === 'ink' ? space() : null);
    stage.draw(state.act === 'mend' && state.place === 'archive' && !inside ? dt * 2 : dt, still ? 0 : time / 1000);

    if (strolling && here === inside) { const boxes = here.people(window.innerWidth, window.innerHeight); lay(townsfolk, boxes); boxes.forEach(([, , , , lift], i) => townsfolk[i].el.style.setProperty('--lift', `${(-lift).toFixed(1)}px`)); }

    const spots = here.spots(window.innerWidth, window.innerHeight);
    if (state.act === 'room') lay(picks, spots);
    if (here === places.archive) { lay(rack, spots); lay([{ el: $('now') }], [here.first()]); if (bay) onGlass(); }
    if (here === places.land) {
        lay(thrones, spots);

        // A name that would be behind something that you are reading waits until it is not.
        const taken = [$('knowledge').closest('.sum'), $('asking')].filter((one) => one && !one.hidden).map((one) => one.getBoundingClientRect()).filter(({ width }) => width > 0 && width < window.innerWidth * 0.8);
        spots.forEach(([left, top, width], i) => { const middle = left + width / 2; thrones[i].el.classList.toggle('under', facing !== i && taken.some((one) => middle + 78 > one.left && middle - 78 < one.right && top > one.top && top - 58 < one.bottom)); });
    }
    here.heard?.(talk.scene ? $('talk').dataset.who : '');
}

let ticked = Date.now();

setInterval(() => {
    if (!state) return;

    const now = Date.now(), seconds = Math.min(3600, Math.max(0, (now - ticked) / 1000));
    ticked = now;

    if (state.act === 'mend') advance(state, seconds, seconds > 5 || busy || Boolean(talk.scene));

    if (state.act === 'mend' && !page.busy && now > resultUntil && !busy) nextLine();

    if (now - drawn > 90 && state.act !== 'ink') { drawn = now; draw(); refresh(); }
}, 100);

setInterval(save, 5000);
window.addEventListener('pagehide', () => {
    // Somebody who leaves in the moment after the last candle has still done it.
    if (state && vigil.on && vigil.over) pass(state, CHAPEL);

    save();
});
window.addEventListener('resize', () => { if (bay && bay.many !== many_() && shelving()) { bay = null; here?.cue?.('rest'); draw(); } });
window.addEventListener('resize', () => { if (!$('paper').hidden && state?.act === 'ink') ink.around($('paper'), 1.1); });

// Typing goes to the page, wherever you last clicked.
window.addEventListener('keydown', (event) => {
    if (vigil.on && document.activeElement !== vigil.key && event.key.length === 1 && !event.ctrlKey && !event.metaKey) { vigil.focus(); return; }
    if (trial.on && document.activeElement !== trial.line.box && event.key.length === 1 && !event.ctrlKey && !event.metaKey) { trial.line.focus(); return; }
    if (page.busy && !talk.scene && !$('paper').hidden && document.activeElement !== page.box && event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) page.focus();
});

// The card has let go of everything, so there is nothing left to draw with.
$('world').addEventListener('webglcontextlost', (event) => { event.preventDefault(); setTimeout(() => plain('the graphics card let go'), 50); });


/* ---------------- never getting stuck ---------------- */

/* Twice a second, this looks for something that you can do. If there has been
   nothing for a while, and nothing is about to happen either, then whatever
   went wrong, it starts again from the last thing that was saved. */
const STUMBLES = 'nexus-stumbles';

function stumbled(more = false) {
    let when = [];

    try {
        when = (JSON.parse(localStorage.getItem(STUMBLES)) ?? []).filter((one) => Date.now() - one < 180000);
        if (more) { when.push(Date.now()); localStorage.setItem(STUMBLES, JSON.stringify(when)); }
    } catch { /* no storage, so nobody is counting */ }

    return when.length;
}

/* Whether that is on the screen, with nothing in front of it. */
function pressable(el) {
    if (!el || el.disabled) return false;

    const { left, top, right, bottom } = el.getBoundingClientRect(), x = (Math.max(0, left) + Math.min(window.innerWidth, right)) / 2, y = (Math.max(0, top) + Math.min(window.innerHeight, bottom)) / 2;
    if (right - left < 4 || bottom - top < 4) return false;

    const hit = document.elementFromPoint(x, y);
    return Boolean(hit) && (el === hit || el.contains(hit));
}

function way() {
    if (!state || !$('stuck').hidden) return true;
    if (talk.scene) return talk.shown;
    // These can be longer than the screen, and then you scroll.
    if (trial.on || vigil.on || !$('bill').hidden) return true;
    if (page.busy && !$('paper').hidden && $('paper').getClientRects().length) return true;

    // A book that is not on your list is no use until the list is finished.
    if (state.act === 'room' && !state.list.every(Boolean)) return [...document.querySelectorAll('#offer button, #shelf button:not(.done)')].some((one) => one !== $('shelf').lastElementChild && pressable(one));

    return ['#offer button', '#now', '#next-crate', '#rack button', '#begin-trial', '#thrones button', '#townsfolk button', '#leave-room', '#shelf button:not(.done)', '#open-map'].some((which) => [...document.querySelectorAll(which)].some(pressable));
}

let lost = 0, hurry = false;

window.addEventListener('unhandledrejection', () => { hurry = true; });

setInterval(() => {
    if (document.hidden || resting > 0 || way()) { lost = 0; hurry = false; return; }

    lost += 0.5;
    if (lost < (hurry ? 2 : 6)) return;

    lost = 0;
    console.warn('Nothing to press, so this starts again from the last save.', JSON.stringify({ act: state.act, place: state.place, within, busy, scene: Boolean(talk.scene) }));
    save();

    // Once or twice is an accident. After that, somebody had better be told.
    let kept = null;
    try { kept = localStorage.getItem(KEY); } catch { /* nowhere to go back to */ }

    if (kept && stumbled(true) < 4) window.location.reload();
    else show($('stuck'), true);
}, 500);

$('stuck').querySelector('button').addEventListener('click', () => { save(); window.location.reload(); });

begin();
requestAnimationFrame(frame);
