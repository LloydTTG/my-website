/* ============================================================
   Plays the opening and keeps the page up to date.

   script.txt everything that is said, and what things are called
   words.js   reads it
   game.js    the rules
   talk.js    the box that words come up in
   reading.js the book in your hands, and figures.js the drawings in it
   stage.js   the 3D canvas. home.js, archive.js, seat.js and rooms.js are
              the places, outside.js is the street, and sentiment.js is
              a first look at what comes next
   syntis.js  the seven, from the models in models/, and emblems.js their signs
   beings.js  the one who keeps the Archive, and quill.js his quill
   trials.js  the seven trials
   typing.js  the torn page you type on
   ink.js     the Ink
   art.js     the sealed book, Tara, and the stain on a page
   ============================================================ */

import { advance, BLOT, BONUSES, buy, CLASPS, endPay, faster, finishBook, FLOW_MOST, fresh, GOLD, heard, HOME, KINDS, known, leaveHome, lift, linePay, lineTime, lineWorth, mending, NEEDS, NOTICED, offerFor, open, pass, priceOf, quilled, rate, readFaster, readLine, RECORD, restore, SHELF, SPEEDS, TRIALS, undoClasp, unheard, unpack, WORKS } from './game.js';
import { fetchWords, linesIn } from './words.js';
import { number, price, useLetters } from '../nexus/format.js';
import { ledger, quill, sealed, stain, tara } from './art.js';
import { emblem, EMBLEMS } from './emblems.js';
import { Reading } from './reading.js';
import { Talk } from './talk.js';
import { Ink } from './ink.js';
import { Line } from './typing.js';
import { Trial } from './trials.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const KEY = 'nexus-next', still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Thumbs reach the same steps a little sooner. */
const EASE = window.matchMedia('(pointer: coarse)').matches ? 0.7 : 1;

let W = null;

try {
    W = await fetchWords();
} catch (error) {
    $('hand').textContent = 'The game could not read next/script.txt. Refresh the page to try again.';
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

const wait = (ms) => new Promise((done) => { setTimeout(done, still ? Math.min(ms, 300) : ms); });


/* ---------------- where you are ---------------- */

let stage = null, places = null, here = null, rooms = null, inside = null, within = -1, elsewhere = '';

/* Without 3D the game still plays. The books are only plainer. */
async function build() {
    try {
        const [{ Stage }, { home }, { archive }, { seat }] = await Promise.all([import('./stage.js'), import('./home.js'), import('./archive.js'), import('./seat.js')]);
        rooms = await import('./rooms.js').catch((error) => { console.warn('The seven rooms could not be built:', error); return null; });
        await Promise.all(['400 20px Alegreya', '700 20px Alegreya'].map((font) => document.fonts.load(font))).catch(() => {});
        stage = new Stage($('world'));
        places = { home: () => home(W.books.map(({ title }) => title)), archive, seat };
    } catch (error) {
        console.warn('Playing without 3D:', error);
        stage = null;
        root.classList.add('flat');
    }
}

function goTo() {
    if (!stage || !state) return;

    const name = state.act === 'room' ? 'home' : state.act === 'mend' && state.place === 'seat' ? 'seat' : 'archive';

    // Each place is built once, the first time you are in it. The seven
    // rooms are built as you walk in.
    if (typeof places[name] === 'function') places[name] = places[name]();

    const next = inside ?? places[name];
    if (here === next) return;

    here = next;
    refresh();
    stage.show(here);
    here.begin(name === 'home' ? !state.seen.waking : state.act === 'arrive');
    label();
}

/* Tells the place what has changed in the game. */
function refresh() {
    if (!here || here === inside) return;

    const { from, i } = state.open ?? {};
    if (here === places.home) { here.set(state); here.take(from === 'strange' ? SHELF.length : from === 'shelf' ? i : -1); }
    else if (here === places.seat) here.set(state, { door: state.door });
    else here.set(state, { reading: from === 'volume' ? i : -1, hidden: !['read', 'arrive'].includes(state.act) && !(state.act === 'mend' && state.desk === 'read') });

    // The colour goes out of the Archive with the words, and comes back with them.
    const owned = state.works.filter(Boolean).length, back = state.works.filter((count, n) => count && state.mended[n]).length / Math.max(1, owned);
    const taint = state.act === 'ink' ? 1 : state.act === 'mend' && state.place === 'archive' ? 1 - back * 0.3 - state.gold / GOLD.length * 0.7 : 0;
    root.style.setProperty('--taint', taint.toFixed(3));
}

/* Where this is, for anybody who has lost track. */
function label() {
    const name = within >= 0 ? W.syntis[within].room : W.map[state.place === 'seat' ? 1 : 0]?.name ?? '';
    say($('where'), ['room', 'arrive'].includes(state.act) ? '' : elsewhere ? elsewhere : `Sagacity, ${name.replace(/^The /, 'the ')}`);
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

/* A scene. The rest of the page gets out of the way until it is over. */
async function play(lines, { art = '', times = {}, voice = 'keeper' } = {}) {
    $('talk').dataset.voice = voice;
    root.classList.add('playing');
    $('art').innerHTML = art;

    await talk.play(lines, { cue: (name, skipped) => {
        here?.cue(name);
        if (name === 'look up') $('lids').className = 'lids';
        return skipped ? null : wait(times[name] ?? 700);
    } });

    $('art').innerHTML = '';
    root.classList.remove('playing');
}

/* Things that are said once, as soon as they are true. If several are,
   you only hear the last. */
const WHEN = {
    'clasp 1': (s) => s.clasps >= 1,
    'later 1': (s) => s.clasps >= 1 && s.knowledge > CLASPS[1].price * 0.5,
    'clasp 2': (s) => s.clasps >= 2,
    'later 2': (s) => s.clasps >= 2 && s.knowledge > CLASPS[2].price * 0.5,
    'clasp 3': (s) => s.clasps >= 3,
    'later 3': (s) => s.clasps >= 3 && s.knowledge > CLASPS[3].price * 0.5,
    'clasp 4': (s) => s.clasps >= 4,
    'clasp 5': (s) => s.clasps >= 5,
};

function once(steps) {
    const due = steps.filter(({ key, ready }) => ready && !state.told.includes(key));
    state.told.push(...due.map(({ key }) => key));
    return due.at(-1)?.text;
}

function speakUp() {
    if (talk.scene || busy) return;

    if (state.act === 'read') {
        const text = once(Object.entries(WHEN).map(([key, when]) => ({ key, ready: when(state), text: W.keeper[key] })));
        if (text) talk.aside('???', text);
    }

    if (state.act === 'mend' && state.place === 'archive') {
        const text = once(W.tara.map(({ lines, text: said }) => ({ key: `tara ${lines}`, ready: state.lines >= lines, text: said })));
        if (text) talk.aside('Tara', text);
    }
}


/* ---------------- how it begins ---------------- */

let busy = false;                        // while something bigger than a line is happening

async function wake() {
    $('lids').className = 'lids shut';
    await wait(1700);
    $('lids').className = 'lids nearly';
    await wait(900);
    await play(W.waking, { times: { 'look up': 1300, window: 2000, panic: 350, shelf: 1900 } });
    $('lids').className = 'lids';
    state.seen.waking = true;
    save();
    draw();
}

/* Somebody has been watching. */
async function introduce() {
    busy = true;
    state.seen.outlander = true;
    talk.hush();
    await wait(700);
    await play(W.outlander, { times: { dim: 900, appear: 1700, clasps: 1700, vanish: 1500 } });
    if (here === places?.archive) here.cue('vanish');

    busy = false;
    save();
    draw();
}

/* From one place to another, through a light. `change` happens while
   nobody can see. */
async function passage(change) {
    $('portal').hidden = false;
    await wait(60);
    $('portal').className = 'portal shown';
    await wait(1900);
    await change();
    goTo();
    label();
    draw();
    await wait(300);
    $('portal').className = 'portal shown over';
    setTimeout(() => { $('portal').hidden = true; $('portal').className = 'portal'; }, 1700);
}

async function travel(place, before = null) {
    if (busy || (state.place === place && within < 0)) return;

    busy = true;
    page.clear();
    book.close();
    state.open = null;
    root.classList.remove('reading');
    talk.hush();
    $('map').hidden = true;
    await passage(() => {
        outside();
        state.place = place;
        root.dataset.place = place;
        ink.set.edge = 0;
    });
    if (before) await before();

    busy = false;
    save();
    draw();
    nextLine();
}

/* One of the seven rooms. */
async function enter(i) {
    const one = W.syntis[i], kind = TRIALS[i];
    if (busy || !one || within >= 0) return;

    busy = true;
    offerFor(state);
    save();
    talk.hush();
    $('map').hidden = true;

    await passage(async () => {
        within = i;
        root.dataset.room = kind;
        if (!stage || !rooms) return;

        // The light stays up until somebody is standing in it.
        inside = rooms.room(kind);
        await Promise.race([inside.ready, wait(20000)]);
    });

    title(one.room, one.like);
    await wait(2600);
    busy = false;
    await attempt();
}

/* Puts the room away, if you are in one. */
function outside() {
    const was = inside;
    inside = null;
    within = -1;
    elsewhere = '';
    delete root.dataset.room;
    if (was) { here = null; was.leave(); }
}

async function leaveRoom() {
    if (busy || within < 0) return;

    busy = true;
    talk.hush();
    await passage(outside);
    busy = false;
    draw();
}

/* The last page of the last book, and where it goes. */
async function through() {
    $('portal').hidden = false;
    await wait(60);
    $('portal').className = 'portal shown';
    await wait(2100);
    leaveHome(state);
    save();
    putAway();
    await arrive();
}

async function arrive() {
    $('portal').hidden = false;
    $('portal').className = 'portal shown';
    setAct('arrive');
    await wait(500);
    $('portal').className = 'portal shown over';
    setTimeout(() => { $('portal').hidden = true; $('portal').className = 'portal'; }, 1700);

    await play(W.arriving, { times: { above: 1500, turn: 900, terminal: 1700, lecterns: 1200 } });
    setAct('read');
    label();
    title('Sagacity', 'The nation of knowledge');
    refresh();
    save();
    draw();
}

/* You get what you worked for. Then you get the rest of it. */
async function openIt() {
    if (state.act !== 'read' || state.clasps < CLASPS.length) return;

    state.act = 'ink';          // nothing more can be read or bought
    state.open = null;
    book.close();
    talk.hush();
    putAway();
    save();
    $('open-art').innerHTML = ledger() + sealed(CLASPS.length);
    say($('open-text'), '');
    $('triumph').hidden = false;
    await wait(80);
    $('triumph').className = 'triumph shown';
    await wait(1300);
    $('triumph').classList.add('opened');

    const tell = async (text, ms) => {
        $('open-text').classList.add('hush');
        await wait(420);
        say($('open-text'), text);
        $('open-text').classList.remove('hush');
        await wait(ms);
    };

    await wait(700);
    await tell(W.triumph[0], 2300);
    await tell(W.triumph[1], 3300);

    // The light goes out of it slowly.
    $('triumph').classList.add('fading');
    await tell(W.triumph[2], 3300);

    const box = $('open-art').getBoundingClientRect();
    ink.from = [(box.left + box.width / 2) / window.innerWidth, (box.top + box.height * 0.55) / window.innerHeight];
    ink.pace.cover = 0.03;
    ink.want.cover = 1.25;
    await tell(W.triumph[3], 2600);
    ink.pace.cover = 0.1;
    await wait(2300);
    ink.pace.cover = 0.4;
    await tell(W.triumph[4] ?? '', 2300);
    $('open-text').classList.add('hush');
    await wait(1100);
    $('triumph').hidden = true;
    $('triumph').className = 'triumph';
    await dark();
}

async function typeInTheDark(text, top, clear) {
    show($('paper'), true);
    say($('for'), top);
    say($('pays'), 'Type the words you see');
    page.start(text);
    soak(0);
    ink.around($('paper'), 1.1);
    ink.want.clear = clear;
    page.focus();
    await new Promise((done) => { finished = done; });
    await wait(600);
    show($('paper'), false);
    page.clear();
}

async function dark() {
    setAct('ink');
    busy = true;
    ink.pace.cover = 0.75;
    if (ink.set.cover < 0.6) ink.set.cover = 1.2;

    draw();
    here?.cue('taint');
    ink.want.clear = 0;
    ink.want.cover = 0;                  // it goes back to the edges, and takes the colour with it
    ink.want.edge = 0.36;
    await wait(1900);
    await play(W.dark, { times: { taint: 500, gone: 1700 } });
    ink.want.edge = 0.62;
    await typeInTheDark(W.first[0], 'One line is still here', 0.55);

    // Somebody small has turned up.
    ink.want.edge = 0.4;
    ink.want.clear = 0;
    here?.cue('rest');
    await play(W.meeting, { art: tara('meet'), voice: 'tara' });

    state.friend = true;
    show($('sprite'), true);
    ink.want.edge = 0.5;
    await typeInTheDark(W.first[1] ?? W.first[0], 'Tara is holding the light', 0.8);
    show($('sprite'), false);
    ink.want.edge = 0.4;
    ink.want.clear = 0;
    await play(W.plan, { art: tara('meet'), voice: 'tara' });

    here?.cue('rest');
    setAct('mend');
    if (mending(state) < 0) state.mended = state.mended.map(() => true);

    busy = false;
    save();
    show($('sprite'), true);
    nextLine();
}


/* ---------------- the torn page ---------------- */

let finished = null, resultUntil = 0, carried = null;

$('stain').innerHTML = stain(3);

/* The Ink soaks out of the page as the line comes back, from 0 to 1. */
const soak = (far) => $('stain').style.setProperty('--out', far.toFixed(3));

const theWork = (i) => state.works[i] === 1 ? W.works[i].name : `${state.works[i]} ${W.works[i].many}`;

const page = new Line($('paper'), {
    onLetter: (far) => {
        soak(far);
        if (state.act === 'ink') ink.want.clear = Math.min(1, ink.want.clear + 0.012);

        if (far < 1) say($('pays'), far > 0.12 && page.speed ? `${Math.round(page.speed)} words a minute` : 'Keep going');

        $('track').firstElementChild.style.transform = `scaleX(${along(page.speed).toFixed(3)})`;
    },
    onDone: (speed) => {
        if (finished) {
            const done = finished;
            finished = null;
            done();
            return;
        }

        goldBefore = state.gold;
        const { worth, bonus, extra, back, on } = restore(state, speed, EASE);

        // The line pays, whatever the speed. The bonus is a line of its own.
        say($('for'), 'Restored');
        $('pays').replaceChildren(
            Object.assign(document.createElement('b'), { textContent: `+${number(worth)} Knowledge` }),
            Object.assign(document.createElement('span'), { textContent: bonus ? `${bonus.name}, ${Math.round(speed)} words a minute: +${number(extra)} more` : `${Math.round(speed)} words a minute` }),
        );
        said.delete($('pays'));
        $('paper').classList.add('done');
        resultUntil = Date.now() + 1700;

        // Tara takes it home, and only then does the work wake up.
        if (on >= 0) {
            const row = rows[on];
            carried = { i: on, until: Date.now() + 850 };
            setTimeout(() => {
                carried = null;
                row.el.classList.remove('back', 'closer');
                void row.el.offsetWidth;
                row.el.classList.add(back === null ? 'closer' : 'back');
                draw();
            }, 850);
        }

        save();
        draw();
        setTimeout(() => { if (!golden()) nextLine(); }, 1700);
    },
});

let goldBefore = 0;

/* A piece of the quill has come loose, and that is always worth stopping for. */
function golden() {
    if (state.gold <= goldBefore) return false;

    goldBefore = state.gold;
    celebrate(W.pieces[state.gold - 1]);

    if (!state.seen.gold) { first(); return true; }
    if (state.gold >= GOLD.length && !state.seen.eight) { eighth(); return true; }

    return false;
}

function celebrate(wrote = '') {
    $('found').hidden = false;
    $('found').innerHTML = `<div>${quill(state.gold / GOLD.length)}</div><b></b><span></span><em></em>`;
    $('found').querySelector('b').textContent = `Piece ${state.gold} of ${GOLD.length}. It remembers writing this`;
    $('found').querySelector('span').textContent = 'The First Quill';
    $('found').querySelector('em').textContent = wrote;
    $('found').classList.remove('up');
    void $('found').offsetWidth;
    $('found').classList.add('up');
    clearTimeout(celebrate.over);
    celebrate.over = setTimeout(() => { $('found').hidden = true; }, 5600);
}

async function first() {
    busy = true;
    state.seen.gold = true;
    show($('paper'), false);
    show($('speeds'), false);
    talk.hush();
    await wait(3600);
    here?.cue('terminal');
    await play(W.firstPiece, { voice: 'tara' });
    here?.cue('rest');
    busy = false;
    save();
    nextLine();
}

async function eighth() {
    busy = true;
    state.seen.eight = true;
    show($('paper'), false);
    show($('speeds'), false);
    talk.hush();
    await wait(3800);
    await play(W.whole, { voice: 'tara', times: { terminal: 1600 } });
    busy = false;
    await travel('seat', meet);
}

/* They would rather that you had not come. */
async function meet() {
    if (state.seen.seat) return;

    await wait(900);
    await play(W.seat, { times: { seat: 2300, cast: 1500 }, voice: 'tara' });
    await defy();
    await play(W.challenge, { times: { hold: 1700 }, voice: 'tara' });
    here?.cue('rest');
    state.seen.seat = true;
    save();
    title(W.map[1]?.name ?? '', 'Sagacity, above the last floor');
}

/* You write, and it holds. If they are quicker, the quill gives you another go. */
function defy() {
    say($('trial-name'), 'They are putting you out');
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

function nextLine() {
    if (state.act !== 'mend' || page.busy || busy) return;

    const i = mending(state), now = state.place === 'archive' && (i >= 0 || state.desk === 'type');
    show($('paper'), now);
    show($('speeds'), now);
    $('paper').classList.remove('done');

    if (!now) { page.clear(); return; }

    const left = i >= 0 ? NEEDS[i] - state.onWork : 0;
    say($('for'), i < 0 ? (state.gold < GOLD.length ? 'Restore this to shake loose a piece of the quill' : 'A torn page has drifted in') : left === 1 ? `Type this line to bring back your ${theWork(i)}` : `Type ${left} lines to bring back your ${theWork(i)}`);
    say($('pays'), `${EASE < 1 ? 'Tap to type. It pays' : 'Finishing it pays'} ${number(lineWorth(state))}${EASE < 1 ? '' : ' Knowledge'}`);
    page.start(W.torn[state.lines % W.torn.length]);
    soak(0);
    $('track').firstElementChild.style.transform = 'scaleX(0)';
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

$('sprite').innerHTML = tara('fly');

/* There is only one of her. She keeps up with the letter you are on, carries
   finished lines home, comes down to speak, and otherwise waits nearby. */
function follow() {
    const el = $('sprite');
    if (el.hidden) return;

    el.classList.toggle('away', !$('trial').hidden || !$('found').hidden || !$('map').hidden);
    const going = carried && Date.now() < carried.until, box = $('paper').hidden ? null : $('paper').getBoundingClientRect();
    let x, y;

    if (going) {
        const to = rows[carried.i].el.getBoundingClientRect();
        [x, y] = [to.left + 46, to.top + to.height / 2];
    } else if (box && page.busy && page.typed > 0) {
        const to = page.spot();
        [x, y] = [to.left + to.width / 2, $('paper').querySelector('.words').getBoundingClientRect().top - 11];
    } else if (state.act === 'mend' && $('talk').classList.contains('up') && $('talk').dataset.who === 'tara') {
        const to = $('talk').querySelector('.name').getBoundingClientRect();
        [x, y] = [to.left - 44, to.top + 30];
    } else if (box) [x, y] = [box.right - 34, box.top - 4];
    else [x, y] = window.innerWidth > 800 ? [window.innerWidth * 0.13, window.innerHeight * 0.62] : [window.innerWidth - 40, window.innerHeight * 0.2];

    el.classList.toggle('going', Boolean(going));
    el.classList.toggle('busy', !going && page.busy && page.typed > 0);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}


/* ---------------- books ---------------- */

let touched = Date.now(), rested = 0, putting = 0;

/* The three volumes on offer. They all move on when you finish one. */
const volumeOf = (kind) => W.volumes[kind][state.volumes % W.volumes[kind].length];

const readings = { shelf: (i) => W.books[i], strange: () => W.strange, volume: volumeOf };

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

const tidy = (worth) => number(worth, 1).replace(/\.0$/, '');

const book = new Reading($('book'), {
    seconds: (flow) => lineTime(state, flow),
    onLine: (row) => {
        if (!state.open) return;

        touched = Date.now();
        const worth = readLine(state), box = row.getBoundingClientRect();
        if (worth) rise(`+${tidy(worth)}`, box.right + 6, box.top + 4);

        draw();
    },
    onEnd: (lines) => {
        if (!state.open) return;
        if (state.open.from === 'strange') { through(); return; }

        goldBefore = state.gold;
        const { from } = state.open, worth = finishBook(state, lines), box = $('book').getBoundingClientRect();
        rise(`+${number(worth)} Knowledge`, box.left + box.width / 2, box.top + box.height * 0.3, true);
        putting = Date.now() + 340;
        $('book').classList.add('closing');
        setTimeout(putAway, still ? 0 : 340);

        if (from === 'shelf') {
            const read = state.shelf.filter(Boolean).length;
            ring(read);
            talk.aside('You', W.thoughts[read - 1] ?? '...');
        }

        if (state.act === 'mend') golden();

        save();
        refresh();
        draw();
    },
});

/* Picks a book up, or carries on with the one you had. */
function pick(from, i) {
    if (state.open || Date.now() < putting || talk.scene || busy) return;

    state.open = { from, i, line: 0 };
    hold();
    save();
}

function hold() {
    const { from, i, line } = state.open, one = readings[from](i);
    book.open(one, line);
    state.open.line = book.count;
    $('book').classList.remove('closing');
    $('book').dataset.theme = one.theme ?? 'light';
    $('book').dataset.kind = from === 'volume' ? KINDS[i].key : from;
    root.classList.add('reading');
    if (state.act === 'room') talk.hush();

    touched = Date.now();
    refresh();
    draw();
    $('book').focus({ preventScroll: true });
}

function putAway() {
    root.classList.remove('reading');
    $('book').classList.remove('closing');
    refresh();
    draw();
}

$('back').addEventListener('click', () => {
    if (!state.open || state.open.from === 'strange') return;

    book.close();
    state.open = null;
    putAway();
    save();
});

/* The buttons that lie over the 3D books. */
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

const picks = [...W.books, W.strange].map((one, i) => {
    const last = i === SHELF.length, made = button($('shelf'), '', ['room'], () => pick(last ? 'strange' : 'shelf', last ? 0 : i), i), lines = linesIn(one.pages);
    made.title.textContent = one.title;
    made.note.textContent = last ? 'It was not here before' : `${lines} lines`;
    made.worth.textContent = last ? '' : `+${number(lines * 2 + SHELF[i])} Knowledge`;
    return made;
});

const offers = KINDS.map(({ note, key }, i) => {
    const made = button($('offers'), key, ['read', 'mend'], () => pick('volume', i), i);
    made.note.textContent = note;
    return made;
});


/* ---------------- the phone ---------------- */

let hung = 0;

/* It tries, for a while. */
function ring(read) {
    const text = W.phone[read - 1];
    if (!text) return;

    clearTimeout(hung);
    here?.ring?.();
    hung = setTimeout(() => {
        say($('phone-text'), state.speed >= HOME - 1 ? W.hung : text);
        $('phone').classList.add('up');
        hung = setTimeout(() => $('phone').classList.remove('up'), 6000);
    }, 700);
}


/* ---------------- the Seat, and the trials ---------------- */

let facing = -1;

const thrones = TRIALS.map((kind, i) => button($('thrones'), kind, ['seat'], () => face(i), i));

function face(i) {
    if (busy || within >= 0 || !$('trial').hidden) return;

    facing = facing === i ? -1 : i;
    here?.face?.(facing);
    draw();
}

const trial = new Trial($('trial'), {
    ease: EASE,
    words: W,
    onFeel: (much, close) => { inside?.feel(much, close); if (trial.kind === 'outcast') here?.push?.(0.22 + close * 0.6); },
    onWin: async () => {
        const i = state.passed;
        busy = true;
        pass(state);
        save();
        $('trial').classList.add('won');
        inside?.feel(1, 0);
        await wait(900);
        $('trial').hidden = true;
        inside?.look('near');
        await play(W.trials[i].after, { voice: 'tara' });
        await passage(outside);
        facing = -1;
        busy = false;
        title(`Trial ${i + 1} of ${TRIALS.length} passed`, W.syntis[i]?.gift ?? '');
        draw();
    },
    onLose: async () => {
        $('trial').classList.add('lost');
        await wait(700);
        $('trial').hidden = true;
        inside?.look('near');
        inside?.feel(0, 0);
        talk.aside(W.syntis[state.passed]?.name ?? '', W.again);
        draw();
    },
});

let tries = 0;

async function attempt() {
    const i = within, one = W.syntis[i];
    if (busy || !one || i !== state.passed) return;

    busy = true;
    draw();

    if (!state.told.includes(`trial ${i}`)) {
        state.told.push(`trial ${i}`);
        inside?.look('near');
        await play(W.trials[i].before, { voice: 'tara' });
    }

    busy = false;
    talk.hush();
    inside?.look('trial');
    say($('trial-name'), `${one.name}: ${one.trial}`);
    say($('trial-how'), `${one.how}${EASE < 1 ? ' Tap the words to type.' : ''}`);
    $('trial').className = 'trial';
    $('trial').hidden = false;
    trial.start(TRIALS[i], tries);
    tries += 1;
    draw();
}

/* As far as the road goes, for now. */
async function glimpse() {
    const next = stage ? await import('./sentiment.js').catch(() => null) : null;

    await passage(() => {
        elsewhere = 'The road to Sentiment';
        if (next) inside = next.sentiment();
    });

    await wait(1800);
    await play(W.glimpse, { times: { rain: 1500, glad: 1800 }, voice: 'tara' });
    await wait(1500);
    await passage(outside);
}

async function lastDoor() {
    if (busy) return;

    busy = true;
    facing = -1;
    state.door = state.seen.door = true;
    draw();
    await play(W.door, { times: { door: 2600, name: 900 } });
    here?.cue('rest');
    save();
    await glimpse();
    busy = false;
    save();
    title(W.keeperName, 'The god of wisdom');
    draw();
}

$('go-seat').addEventListener('click', () => travel('seat', meet));
$('begin-trial').addEventListener('click', () => {
    if (within >= 0) attempt();
    else if (state.passed >= TRIALS.length) lastDoor();
    else if (heard(state) >= 1) enter(state.passed);
    else travel('archive');
});

$('leave-room').addEventListener('click', leaveRoom);
$('leave-trial').addEventListener('click', () => { trial.stop(); $('trial').hidden = true; inside?.look('near'); inside?.feel(0, 0); draw(); });

function drawSeat() {
    const up = state.place === 'seat' && state.act === 'mend' && state.seen.seat === true, free = up && !busy && $('trial').hidden && !talk.scene, room = within >= 0;
    show($('thrones'), free && !room);
    show($('asking'), free);
    show($('leave-room'), room);
    if (up && rooms && !room && state.passed < TRIALS.length) rooms.expect(TRIALS[state.passed]).catch(() => {});
    if (!free) return;

    const i = room ? within : facing >= 0 ? facing : Math.min(state.passed, TRIALS.length - 1), one = W.syntis[i] ?? {}, done = i < state.passed, next = i === state.passed, all = state.passed >= TRIALS.length;
    thrones.forEach(({ el, title: name, note, worth }, n) => { say(name, W.syntis[n]?.name ?? ''); say(note, n < state.passed ? 'Passed' : W.syntis[n]?.room ?? ''); say(worth, ''); el.classList.toggle('done', n < state.passed); el.classList.toggle('next', n === state.passed); });

    if (all && facing < 0) {
        say($('ask-name'), W.map[2]?.name ?? 'The last door');
        say($('ask-how'), state.door ? W.over : 'All seven seals are lit. He is on the other side of it.');
        say($('ask-gift'), '');
    } else {
        say($('ask-name'), room ? `${one.name}: ${one.trial}` : one.room);
        say($('ask-how'), room ? one.how : `${one.name}\u2019s trial, ${one.trial}. ${one.how}`);
        say($('ask-gift'), done ? `You keep: ${one.gift}` : `If you pass: ${one.gift}`);
    }

    const ready = heard(state) >= 1, again = state.offered > state.passed, shut = all && (facing >= 0 || state.door);
    show($('begin-trial'), room || (!shut && (next || all)));
    say($('begin-trial').firstElementChild, room ? 'Try again' : all ? 'Open the last door' : again ? 'Go back in' : ready ? 'Write your name on the door' : 'Go back to the Archive');
    show($('ask-bar'), !room && next && !all && !ready);
    $('ask-bar').firstElementChild.style.transform = `scaleX(${heard(state).toFixed(3)})`;
    say($('ask-wait'), room || all || done ? '' : !next ? `${W.syntis[state.passed]?.room ?? ''} comes first` : ready ? '' : `The quill needs ${number(unheard(state))} more Knowledge to open this`);
}

/* The same thing, where you can see it while you work towards it. */
function drawHearing() {
    const one = W.syntis[state.passed], up = state.act === 'mend' && state.seen.seat === true && state.place === 'archive' && !state.door, all = state.passed >= TRIALS.length, ready = heard(state) >= 1;
    show($('hearing'), up);
    if (!up) return;

    say($('hearing-title'), all ? W.map[2]?.name ?? 'The last door' : one?.room);
    say($('hearing-note'), all ? 'All seven seals are lit' : ready ? 'The quill holds enough to open the door' : `The quill needs ${number(unheard(state))} more. Nothing is taken from you`);
    if (rooms && !all && heard(state) > 0.4) rooms.expect(TRIALS[state.passed]).catch(() => {});
    $('hearing').classList.toggle('ready', ready);
    show($('go-seat'), ready);
    show($('hearing-bar'), !ready);
    $('hearing-bar').firstElementChild.style.transform = `scaleX(${heard(state).toFixed(3)})`;
}


/* ---------------- the map ---------------- */

const spotsOnMap = W.map.map(({ name, note }, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.innerHTML = '<b></b><span></span><em></em>';
    el.querySelector('b').textContent = name;
    el.querySelector('span').textContent = note;
    el.className = `spot spot-${i}`;
    el.addEventListener('click', () => { if (i === 0) travel('archive'); else if (i === 1 || i === 2) travel('seat', meet); });
    $('places').append(el);
    return el;
});

function drawMap() {
    show($('open-map'), state.act === 'mend' && state.seen.seat === true && $('trial').hidden && within < 0);
    if ($('map').hidden) return;

    const at = state.place === 'seat' ? 1 : 0;
    spotsOnMap.forEach((el, i) => {
        const can = i === 0 || i === 1 || (i === 2 && state.passed >= TRIALS.length);
        el.disabled = !can || i === at || (i === 2 && at === 1);
        el.classList.toggle('shut', !can);
        say(el.querySelector('em'), i === at ? 'You are here' : can && !el.disabled ? 'Go' : i === 2 && !can ? `${state.passed} of ${TRIALS.length} seals` : i > 2 ? 'Not yet' : '');
    });
}

$('open-map').addEventListener('click', () => { $('map').hidden = !$('map').hidden; drawMap(); });
$('close-map').addEventListener('click', () => { $('map').hidden = true; });
window.addEventListener('keydown', (event) => { if (event.key === 'Escape') $('map').hidden = true; });

$('swap').addEventListener('click', () => {
    if (busy || state.open) return;

    state.desk = state.desk === 'type' ? 'read' : 'type';
    page.clear();
    show($('paper'), false);
    refresh();
    nextLine();
    draw();
    save();
});


/* ---------------- the goal ---------------- */

$('clasp').addEventListener('click', () => {
    if (state.clasps >= CLASPS.length) { openIt(); return; }

    if (undoClasp(state)) {
        $('goal').classList.remove('undone');
        void $('goal').offsetWidth;
        $('goal').classList.add('undone');
        save();
    }

    draw();
});


/* ---------------- the Archive ---------------- */

const wiped = WORKS.map(() => 0);

const rows = WORKS.map((one, i) => {
    const item = document.createElement('li'), el = document.createElement('button');
    el.type = 'button';
    el.className = 'work';
    el.innerHTML = '<span class="what"><strong><small></small><span></span></strong></span><b></b><span class="tag"></span>';
    el.addEventListener('click', () => {
        // The last press that wipes a blot away should not also buy something.
        if (state.blots[i] && state.act === 'mend') { lift(state, i); wiped[i] = Date.now(); }
        else if (Date.now() - wiped[i] > 700) buy(state, i);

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

    return { item, el, drop, count: el.querySelector('small'), name: el.querySelector('strong span'), cost: el.querySelector('b'), tag: el.querySelector('.tag') };
});

$('eyes').addEventListener('click', () => { if (readFaster(state)) { save(); refresh(); } draw(); });

let undoneShown = -1;

let quillShown = -1;

const seals = TRIALS.map((kind) => {
    const one = document.createElement('canvas');
    one.width = one.height = 96;
    emblem(one.getContext('2d'), kind, 48, 48, 42, EMBLEMS[kind].light, { ring: false, glow: 8 });
    $('seals').append(one);
    return one;
});

function draw() {
    const home = state.act === 'room', reading = state.act === 'read', mend = state.act === 'mend', wpm = SPEEDS[state.speed].wpm;

    say($('knowledge'), number(state.knowledge));

    // Yours, and the Archive's, are never mixed up.
    say($('hand-name'), mend ? 'From your writing' : home ? 'You read' : 'From your reading');
    say($('hand'), mend ? `${number(lineWorth(state))} a line` : home ? `${number(wpm)} words a minute` : `${tidy(linePay(state, { from: 'volume', i: 0 }))} a line`);
    show($('auto').parentElement, !home);
    say($('auto'), rate(state) > 0 ? `${number(rate(state), 1)} a second${state.awake > 0 ? `, awake for ${Math.ceil(state.awake)}` : ''}` : mend ? 'Nothing' : 'Nothing yet');

    const aim = mend ? mending(state) : -1;

    show($('own'), reading || (mend && state.place === 'archive'));
    root.dataset.place = state.place;
    root.dataset.desk = state.desk;
    rows.forEach((row, i) => {
        const has = state.works[i], waiting = carried?.i === i;
        const under = mend && (!open(state, i) || waiting), blot = mend && !waiting ? state.blots[i] : 0, cost = priceOf(state, i);
        show(row.item, known(state, i) && (!mend || has > 0 || open(state, i)));
        say(row.count, has ? String(has) : '');
        show(row.count, has > 0);
        say(row.name, has === 1 ? W.works[i].name : W.works[i].many);
        say(row.cost, price(cost));
        row.el.classList.toggle('drowned', under);
        row.el.classList.toggle('next', under && (carried ? waiting : aim === i));
        row.el.classList.toggle('blotted', blot > 0);
        show(row.drop, blot > 0);
        row.drop.style.setProperty('--big', (0.35 + blot / BLOT * 0.65).toFixed(2));

        const left = NEEDS[i] - (aim === i ? state.onWork : 0);
        say(row.tag, blot ? 'Stopped. Press to wipe it' : under ? `${theWork(i)}. ${waiting ? 'Tara is coming' : `${left} ${left === 1 ? 'line' : 'lines'} to go`}` : '');
        row.el.disabled = under || (!blot && state.knowledge < cost) || !(reading || mend);
    });

    const next = faster(state);
    show($('yours'), Boolean(next) && (home ? state.shelf.some(Boolean) : reading));

    if (next) {
        say($('eyes-name'), W.faster[state.speed] ?? 'Read faster');
        say($('eyes-does'), `${number(next.wpm)} words a minute`);
        say($('eyes').lastElementChild, price(next.price));
        $('eyes').disabled = !(home || reading) || state.knowledge < next.price;
    }

    const free = !state.open && !talk.scene && !busy && Date.now() >= putting, volumes = reading || (mend && state.place === 'archive' && state.desk === 'read' && aim < 0);
    show($('shelf'), home && free && state.seen.waking === true);
    show($('offers'), volumes && free);
    picks.forEach(({ el }, i) => { const done = state.shelf[i] === true; el.disabled = done; show(el, i < SHELF.length || state.shelf.every(Boolean)); el.classList.toggle('done', done); });

    if (volumes && free) offers.forEach(({ title, worth }, i) => {
        const one = volumeOf(i), lines = linesIn(one.pages), this_ = { from: 'volume', i };
        say(title, one.title);
        say(worth, `${lines} lines, +${number(linePay(state, this_) * lines + endPay(state, this_, lines))}`);
    });

    if (state.open) {
        const left = book.total - book.count;
        say($('hint'), state.read < 3 ? 'Press for each line, or hold. Pressing more hurries it along' : state.open.from === 'strange' ? '' : `${left} ${left === 1 ? 'line' : 'lines'} to go`);
        show($('back'), state.open.from !== 'strange' && state.read >= 3);
    }

    show($('goal'), reading && state.seen.outlander === true);
    if (reading && !state.seen.outlander && state.volumes >= NOTICED && free) { introduce(); return; }

    if (reading) {
        if (undoneShown !== state.clasps) { undoneShown = state.clasps; $('goal-art').innerHTML = sealed(state.clasps); }

        const clasp = CLASPS[state.clasps], left = CLASPS.length - state.clasps;
        say($('goal-note'), clasp ? `${left} ${left === 1 ? 'clasp holds' : 'clasps hold'}. They let go once you know enough.` : 'Nothing is holding it shut.');
        say($('clasp').firstElementChild, clasp ? `Undo the ${W.clasps[state.clasps] ?? 'next clasp'}` : 'Open the book');
        say($('clasp').lastElementChild, clasp ? price(clasp.price) : '');
        $('clasp').disabled = Boolean(clasp) && state.knowledge < clasp.price;
        $('goal').classList.toggle('ready', !clasp);
        $('goal-bar').firstElementChild.style.transform = `scaleX(${clasp ? Math.min(1, state.knowledge / clasp.price).toFixed(3) : 1})`;

        const idle = Date.now() - touched > 40000 && state.volumes > 2 && state.clasps < CLASPS.length;
        if (idle && rested !== touched) { rested = touched; talk.aside('???', W.resting[Math.floor(Math.random() * W.resting.length)]); }
    }

    if (mend) {
        const all = state.gold >= GOLD.length;
        say($('speed-note'), `Every finished line pays in full. Going faster only adds to it.${state.best ? ` Your best is ${state.best}.` : ''}`);
        show($('swap'), aim < 0 && state.place === 'archive' && !state.open && !busy && state.seen.gold === true);
        say($('swap'), state.desk === 'type' ? 'Read from the lecterns instead' : 'Back to the torn pages');

        show($('gold'), aim < 0 && !(state.place === 'seat' && !$('trial').hidden));
        const up = state.seen.seat === true, so = all ? 1 : (state.gold + state.shine / GOLD[state.gold]) / GOLD.length;
        show($('seals'), up);
        show($('gold-quill'), !up);
        say($('gold-name'), up ? `Trials passed: ${state.passed} of ${TRIALS.length}` : 'The First Quill');
        say($('gold-note'), up ? '' : all ? 'Whole' : `${state.gold} of ${GOLD.length} pieces`);
        if (!up && Math.abs(so - quillShown) > 0.004) { quillShown = so; $('gold-quill').innerHTML = quill(so); }
        seals.forEach((one, n) => one.classList.toggle('full', n < state.passed));
        root.classList.toggle('quilled', quilled(state));
    } else { show($('speeds'), false); show($('swap'), false); show($('gold'), false); }

    root.classList.toggle('trying', !$('trial').hidden);
    drawSeat();
    drawHearing();
    drawMap();
    speakUp();
}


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
    if (state.act === 'read' || state.act === 'mend') advance(state, away, true);

    // A game picked up again starts where it was, without a sunset.
    root.classList.add('at-once');
    root.dataset.act = state.act;
    setTimeout(() => root.classList.remove('at-once'), 200);
    root.dataset.place = state.place;
    if (state.act === 'mend') { ink.want.edge = state.place === 'seat' ? 0 : 0.6; show($('sprite'), true); }
    goldBefore = state.gold;

    await build();
    setAct(state.act);
    draw();
    if (stage) root.classList.add('deep');

    if (state.act === 'room' && !state.seen.waking) wake();
    else if (state.act === 'arrive') arrive();
    else if (state.act === 'ink') { ink.set.cover = 1.2; dark(); }
    else if (state.open) hold();
    else if (state.act === 'mend' && state.place === 'seat' && !state.seen.seat) { busy = true; meet().then(() => { busy = false; draw(); }); }
    else if (state.act === 'mend' && state.gold >= GOLD.length && !state.seen.eight) eighth();
    else if (state.act === 'mend' && state.seen.eight && !state.seen.seat) travel('seat', meet);
    else if (state.act === 'mend') nextLine();
}

let last = performance.now(), drawn = 0, beat = 0;

const lay = (buttons, spots) => spots.forEach(([left, top, width, height], i) => { const box = buttons[i].el.style; box.left = `${left}px`; box.top = `${top}px`; box.width = `${width}px`; box.height = `${height}px`; });

function frame(time) {
    requestAnimationFrame(frame);

    const dt = Math.min(0.1, (time - last) / 1000);
    last = time;
    if (!state) return;

    if (state.act === 'mend') ink.want.edge = state.place === 'seat' || busy ? 0 : state.works.some((count, i) => count && !state.mended[i]) ? 0.62 : 0.34 * (1 - state.gold / GOLD.length) + state.blots.filter(Boolean).length * 0.12;

    if (state.open) {
        book.step(dt);
        $('flow').style.setProperty('--flow', (book.flow / FLOW_MOST).toFixed(3));
    }

    trial.step(dt);
    follow();
    ink.draw(dt, time / 1000);

    // Nothing is drawn behind what covers it, and less often behind the Ink.
    beat += 1;
    const covered = ink.set.cover > 1.1 || (!$('triumph').hidden && $('triumph').classList.contains('opened'));
    if (!stage || !here || covered || document.hidden || (state.act === 'mend' && state.place === 'archive' && beat % 2)) return;

    stage.draw(state.act === 'mend' && state.place === 'archive' ? dt * 2 : dt, still ? 0 : time / 1000);

    const spots = here.spots(window.innerWidth, window.innerHeight);
    if (state.act === 'room') lay(picks, spots);
    if (here === places.archive) lay(offers, spots);
    if (here === places.seat) lay(thrones, spots);
    here.heard?.(talk.scene ? $('talk').dataset.who : '');
}

let ticked = Date.now();

setInterval(() => {
    if (!state) return;

    const now = Date.now(), seconds = Math.min(3600, Math.max(0, (now - ticked) / 1000));
    ticked = now;

    if (state.act === 'read' || state.act === 'mend') advance(state, seconds, seconds > 5);

    if (state.act === 'mend' && !page.busy && now > resultUntil && $('paper').hidden && !busy) nextLine();

    if (now - drawn > 90 && state.act !== 'ink') { drawn = now; draw(); refresh(); }
}, 100);

setInterval(save, 5000);
window.addEventListener('pagehide', save);
window.addEventListener('resize', () => { if (!$('paper').hidden && state?.act === 'ink') ink.around($('paper'), 1.1); });

// Typing goes to the page, wherever you last clicked.
window.addEventListener('keydown', (event) => {
    if (trial.on && document.activeElement !== trial.line.box && event.key.length === 1 && !event.ctrlKey && !event.metaKey) { trial.line.focus(); return; }
    if (page.busy && !talk.scene && !$('paper').hidden && document.activeElement !== page.box && event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) page.focus();
});

begin();
requestAnimationFrame(frame);
