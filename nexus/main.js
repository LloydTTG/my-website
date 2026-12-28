/* ============================================================
   Runs the game and keeps the page up to date.

   game.js    the rules
   story.js   the words
   save.js    saving, loading and backup codes
   art.js     the map, Senti, the Syntis and the keepsakes
   format.js  numbers and lengths of time
   ============================================================ */

import Big from './big.js';
import {
    advance, buyDeeper, buyEverything, buyKeepsake, buyStudy, DEEPER, deeperPrice, fillShelf, fresh, hire, KEEPSAKES,
    known, leave, moodAt, moodLeft, MOODS, NEXT_ROAD, output, owns, passionFor, priceOf, ROAD, shared, SHELF, strength, studyPrice, touched, WORKS,
    // the Syntis
    call, doorShut, findBook, HELP, holdDoor, met, offer, offerGain, offerNow, openParcel, parcelWorth, places, resting, stands, SYNTIS, topShelf,
} from './game.js';
import { LETTERS, VOICES, VOLUMES, volumesRead } from './story.js';
import { fromCode, load, store, toCode, unpack, pack, watch, wipe } from './save.js';
import { drawMap, figure, SENTI, tally, thing } from './art.js';
import { length, number, price, useLetters } from './format.js';

const $ = (id) => document.getElementById(id);

const saved = load();
let state = saved ?? fresh();
state.look ??= { letters: false, nation: 'sagacity' };

let stopped = false;          // another tab has taken over, or the page is about to reload
let page = null, open = null, letterOpen = null, sure = false;
let readBefore = volumesRead(state.everMost), lettersBefore = 0, metBefore = SYNTIS.filter((one) => met(state, one.key)).length;

const lettersRead = () => LETTERS.filter((one) => state.ended >= one.ended).length;


/* Only touches the page when something has changed. */
const said = new WeakMap();

function say(el, text) {
    if (said.get(el) === text) return;

    said.set(el, text);
    el.textContent = text;
}

function show(el, on) {
    if (el.hidden === on) el.hidden = !on;
}

let newsTimer = 0;

function tell(text, stay = 9000) {
    const el = $('news');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(newsTimer);
    newsTimer = setTimeout(() => { el.hidden = true; }, stay);
}


/* ---------------- time ---------------- */

/* Lets `seconds` go by. Short stretches run in tenths of a second. Long
   ones, when nobody was here, are cut into at most two thousand steps. */
function pass(seconds, away) {
    const steps = Math.min(2000, Math.max(1, Math.ceil(seconds / (away ? 1 : 0.1)))), each = seconds / steps;
    const until = state.last + seconds * 1000;

    for (let i = 1; i <= steps; i++) {
        const now = until - (steps - i) * each * 1000, mood = away ? 'any' : moodAt(state, now);

        advance(state, each, volumesRead(state.everMost), mood);
        hire(state);

        const ready = state.setOut && owns(state, 'letter') && now - state.runBegun > 10000;
        if (ready && passionFor(state, mood).gte(state.setOut.max(1))) leave(state, mood, now);
    }

    state.last = until;
    state.played += away ? 0 : seconds;
}

function catchUp() {
    const now = Date.now(), gone = Math.min((now - state.last) / 1000, 60 * 86400);

    // A clock that has gone backwards just starts again from here.
    if (gone <= 0) { state.last = now; return; }

    const away = gone > 60, before = state.knowledge, ended = state.ended, passion = state.passion;
    pass(gone, away);
    state.last = now;

    if (away) {
        const left = state.ended - ended;
        const got = left ? `${number(state.passion.minus(passion))} Passion, by setting out ${left === 1 ? 'once' : `${left} times`}` : `${number(state.knowledge.minus(before).max(0))} Knowledge`;
        tell(`You were away for ${length(gone)}. The Archive kept going and brought in ${got}.`, 20000);
    }
}


/* ---------------- building the page ---------------- */

const tiers = WORKS.map((one, tier) => {
    const row = document.createElement('li');
    row.innerHTML = `<div class="who"><h3></h3><p></p></div><div class="shelf">${'<i></i>'.repeat(SHELF)}</div>
        <div class="count"><b></b><span></span></div><button type="button" class="act"><span></span> <b></b></button>`;
    row.querySelector('h3').textContent = one.name;
    row.querySelector('.who p').textContent = one.does;
    row.hidden = true;
    $('tiers').append(row);

    row.querySelectorAll('i').forEach((book, i) => {
        const roll = (tier * 37 + i * 53 + i * i * 7) % 11;
        book.style.setProperty('--tall', `${66 + roll * 3}%`);
        book.style.setProperty('--shade', (tier * 3 + i * 5) % 4);
    });

    const [countEl, multEl] = row.querySelector('.count').children, button = row.querySelector('button');
    button.addEventListener('click', () => fill(tier));

    return { row, books: [...row.querySelectorAll('i')], shelf: row.querySelector('.shelf'), countEl, multEl, button, words: button.children[0], cost: button.children[1] };
});

function fill(tier) {
    if (fillShelf(state, tier)) touched(state);

    draw();
}

$('portrait').innerHTML = SENTI;

const gifts = KEEPSAKES.map((one) => {
    const item = document.createElement('li'), button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = `${thing(one.key)}<span><strong></strong><em></em></span><b></b>`;
    button.querySelector('strong').textContent = one.name;
    button.querySelector('em').textContent = one.does;
    button.addEventListener('click', () => { buyKeepsake(state, one.key); draw(); });
    item.append(button);
    $('keepsakes').append(item);

    return { ...one, item, button, cost: button.querySelector('b') };
});

$('ask').append(...['Let her be', ...MOODS.map((one) => one.name)].map((name, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => { state.hold = i ? i - 1 : null; draw(); });
    return button;
}));


/* ---------------- pages ---------------- */

const finished = () => new Set([state.ended > 0 && 'sagacity', state.everPassion.gte(NEXT_ROAD) && 'sentiment'].filter(Boolean));

function go(name) {
    if (!['map', 'sagacity', 'sentiment'].includes(name) || (name === 'sentiment' && !state.ended)) name = 'sagacity';

    page = name;
    state.look.nation = name;
    document.body.dataset.nation = name;

    for (const one of ['map', 'sagacity', 'sentiment']) $(one).hidden = one !== name;

    for (const button of document.querySelectorAll('[data-go]')) button.toggleAttribute('aria-current', button.dataset.go === name);

    if (name === 'map') chart();

    draw();
    window.scrollTo(0, 0);
}

function chart() {
    const reached = new Set(['sagacity', state.ended > 0 && 'sentiment']);
    drawMap($('chart'), reached, finished());
    say($('map-note'), state.ended ? 'The Nexus is dark. Each nation you finish lights one path to it.' : 'You have only just arrived. The road out of Sagacity is still closed.');
}

function visit(event) {
    const land = event.target.closest('.land');
    if (!land || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;

    event.preventDefault();

    if (land.classList.contains('nexus')) say($('map-note'), 'Nobody has sat there for as long as anyone can remember.');
    else if (land.classList.contains('open')) go(land.dataset.nation);
    else say($('map-note'), `No road goes to ${land.getAttribute('aria-label').replace(', closed', '')} yet.`);
}

$('chart').addEventListener('click', visit);
$('chart').addEventListener('keydown', visit);

for (const button of document.querySelectorAll('[data-go]')) button.addEventListener('click', () => go(button.dataset.go));


/* ---------------- drawing ---------------- */

/* The line-up. Everyone you have met, and the shape of whoever is next. */
const SHORT = { resource: 'Resource', medic: 'Medic', archivist: 'Archives', priestess: 'Priestess', law: 'Law', warrior: 'Warrior', leader: 'Leader' };

const line = SYNTIS.map((one) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'synti';
    button.innerHTML = `${figure(one.key)}<span></span>`;
    button.addEventListener('click', () => { call(state, one.key); draw(); });
    $('line').append(button);

    return { ...one, button, label: button.lastElementChild };
});

const clock = (seconds) => `${Math.floor(Math.ceil(seconds) / 60)}:${String(Math.ceil(seconds) % 60).padStart(2, '0')}`;

/* What each of them does, and the thing you do with them. `now` is asked
   ten times a second and gives a line of news and what the button says. */
const WAYS = {
    resource: {
        does: 'Brings a parcel every minute and holds on to five. Each is worth a minute and a half of Knowledge.',
        press: 'Open a parcel', act: () => openParcel(state, volumesRead(state.everMost), moodAt(state, Date.now())),
        now: (volumes, mood) => ({
            news: state.help.parcels ? `${state.help.parcels} waiting` : `Back in ${clock(HELP.parcelEvery - state.help.walked)}`,
            side: number(parcelWorth(state, volumes, mood)), can: state.help.parcels > 0,
        }),
    },
    medic: {
        does: 'Leave the shelves alone and they get faster, up to half as fast again after three minutes. Adding anything by hand starts it over.',
        now: () => ({ news: `Everything \u00d7${resting(state).toFixed(2)}`, part: Math.min(1, state.help.rest / HELP.restFor) }),
    },
    archivist: {
        does: 'Hides a glowing book on your shelves. Find it, and everything works 2.5 times as fast for half a minute.',
        now: () => state.help.found > 0 ? { news: `Found. Everything \u00d7${HELP.foundGain} for ${clock(state.help.found)}`, part: state.help.found / HELP.foundFor }
            : { news: state.help.hidden ? 'She has hidden one. Look along the shelves' : 'She is looking for a good place' },
    },
    priestess: {
        does: 'Give up your Stray Pages and Restless Quills. The more there are, the faster your highest shelf works, until you leave.',
        press: 'Make the offering', act: () => offer(state),
        now: () => {
            const next = offerGain(offerNow(state)), so = offerGain(state.help.offered), high = topShelf(state) >= 2, more = offerNow(state) > state.help.offered;
            return { news: high ? `${WORKS[topShelf(state)].name} \u00d7${so.toFixed(2)}` : 'She is waiting for you to have a Lantern Desk', side: more ? `\u00d7${next.toFixed(2)}` : '', can: high && more };
        },
    },
    law: {
        does: 'One shelf works five times as fast. You choose which, and may change your mind.',
        now: () => ({ news: `${WORKS[state.help.favour].name} \u00d7${HELP.favour}` }),
    },
    warrior: {
        does: 'Hold the cold door for a minute. Nothing can be added until it is over, and then everything is 12% faster until you leave.',
        press: 'Hold the door', act: () => holdDoor(state),
        now: () => ({
            news: doorShut(state) ? `${clock(state.help.door)} left. Touch nothing` : `Held ${state.help.held} of ${HELP.doorMost} times. Everything \u00d7${(HELP.doorGain ** state.help.held).toFixed(2)}`,
            part: doorShut(state) ? 1 - state.help.door / HELP.doorFor : undefined, side: '', can: !doorShut(state) && state.help.held < HELP.doorMost,
        }),
    },
};

const helpers = Object.entries(WAYS).map(([key, way]) => {
    const el = document.createElement('article');
    el.innerHTML = `<h3></h3><q></q><p class="does"></p><p class="state"></p><div class="path"><i></i></div>${way.press ? '<button type="button" class="act"><span></span> <b></b></button>' : ''}`;
    el.querySelector('h3').textContent = SYNTIS.find((one) => one.key === key).name;
    el.querySelector('.does').textContent = way.does;
    el.hidden = true;

    const button = el.querySelector('button');

    if (button) {
        button.firstElementChild.textContent = way.press;
        button.addEventListener('click', () => { way.act(); draw(); });
    }

    if (key === 'law') {
        const pick = document.createElement('select');
        pick.setAttribute('aria-label', 'The shelf he favours');
        pick.append(...WORKS.map((one, tier) => new Option(one.name, tier)));
        pick.addEventListener('change', () => { state.help.favour = Number(pick.value); draw(); });
        el.append(pick);
        way.pick = pick;
    }

    $('helpers').append(el);
    return { key, way, el, quote: el.querySelector('q'), news: el.querySelector('.state'), bar: el.querySelector('.path'), button };
});

/* The book the Guardian hides. There is only ever one. */
const lost = document.createElement('button');
lost.type = 'button';
lost.className = 'lost';
lost.setAttribute('aria-label', 'The hidden book');
lost.addEventListener('click', () => { findBook(state); draw(); });

function drawSyntis(volumes, mood) {
    const count = line.filter((one) => met(state, one.key)).length;
    show($('syntis'), count > 0);

    line.forEach((one, i) => {
        show(one.button, i <= count);
        const here = i < count, beside = here && stands(state, one.key);
        one.button.classList.toggle('stranger', !here);
        one.button.classList.toggle('beside', beside);
        one.button.disabled = !here || one.key === 'leader';
        one.button.setAttribute('aria-pressed', String(beside));
        say(one.label, here ? SHORT[one.key] : number(one.at));
        if (!here) one.button.setAttribute('aria-label', `Somebody you will meet at ${number(one.at)} Knowledge`);
        else one.button.removeAttribute('aria-label');
    });

    const room = places(state), taken = state.help.beside.length;
    say($('line-note'), taken ? `${taken} of ${room} beside you.${met(state, 'leader') ? ' The Leader has made room for one more.' : room === 1 && count > 1 ? ' Calling somebody else over sends them back.' : ''}` : 'Call somebody over to stand with you.');

    show($('helpers'), taken > 0);

    for (const one of helpers) {
        const on = stands(state, one.key);
        show(one.el, on);
        if (!on) continue;

        const { news, side, can, part } = one.way.now(volumes, mood);
        say(one.quote, VOICES[one.key][state.ended ? 'again' : 'first']);
        say(one.news, news);
        show(one.bar, part !== undefined);
        if (part !== undefined) one.bar.firstElementChild.style.transform = `scaleX(${part.toFixed(3)})`;

        if (one.button) {
            say(one.button.lastElementChild, side);
            one.button.disabled = !can;
        }

        if (one.way.pick) {
            [...one.way.pick.options].forEach((option, tier) => { option.hidden = option.disabled = !known(state, tier); });
            if (document.activeElement !== one.way.pick) one.way.pick.value = state.help.favour;
        }
    }

    const { hidden } = state.help, spot = hidden && stands(state, 'archivist') && known(state, hidden.tier) ? tiers[hidden.tier].shelf : null;

    if (!spot) lost.remove();
    else if (lost.parentElement !== spot || lost.dataset.place !== String(hidden.place)) {
        lost.dataset.place = hidden.place;
        lost.style.setProperty('--place', hidden.place);
        spot.append(lost);
    }
}

function drawBook(volumes) {
    if (open === null || open >= volumes) open = volumes - 1;

    show($('earlier'), open > 0);
    show($('later'), open < volumes - 1);

    const one = VOLUMES[open], key = `${open}/${state.ended}`;
    say($('which'), one ? `Volume ${open + 1} of ${VOLUMES.length}` : 'The Archive');
    say($('volume-title'), one ? one.title || 'This volume has no title' : 'Nothing read yet');

    if (said.get($('volume-text')) !== key) {
        said.set($('volume-text'), key);

        if (!one) $('volume-text').innerHTML = '<p>Volumes open as your Knowledge grows. Each one you read makes the whole Archive a tenth faster, for good.</p>';
        else if (!one.blank) $('volume-text').replaceChildren(Object.assign(document.createElement('p'), { textContent: one.text }));
        else if (!state.ended) $('volume-text').innerHTML = '<p>The pages are empty. It is heavier than the others.</p>';
        else $('volume-text').innerHTML = `${tally(state.ended)}<p>${state.ended === 1 ? 'There is a mark on the first page. It was not there before.' : 'Somebody has been keeping count.'}</p>`;
    }

    say($('next-volume'), volumes < VOLUMES.length ? `The next volume opens at ${number(VOLUMES[volumes].at)} Knowledge` : 'You have read every volume here');
}

function drawSagacity(now) {
    const volumes = volumesRead(state.everMost), mood = moodAt(state, now), all = shared(state, volumes), shut = doorShut(state);

    say($('knowledge'), number(state.knowledge));

    const rate = output(state, 0, all, mood);
    say($('rate'), rate.gt(0) ? `${number(rate, 1)} a second` : 'Add a Stray Page to begin');

    tiers.forEach((one, tier) => {
        const here = known(state, tier);
        show(one.row, here);
        if (!here) return;

        const work = state.works[tier], cost = priceOf(state, tier), on = work.bought % SHELF, room = SHELF - on;
        const can = shut ? 0 : Math.min(room, Math.floor(state.knowledge.div(cost).min(room).toNumber())), count = Math.max(1, can);

        const done = work.bought > 0 && on === 0;
        one.books.forEach((book, i) => { book.className = done ? 'done' : i < on ? 'in' : i < on + can ? 'could' : ''; });

        say(one.countEl, number(work.amount));
        say(one.multEl, `\u00d7${number(strength(state, tier, all, mood), 1)}`);
        say(one.words, `Add ${count}`);
        say(one.cost, price(cost.times(count)));
        one.button.disabled = !can;
    });

    say($('study').children[1], price(studyPrice(state)));
    $('study').disabled = shut || state.knowledge.lt(studyPrice(state));
    $('everyone').disabled = shut;
    say($('study-note'), `The whole Archive works 5% faster for each night. ${state.study ? `${state.study} so far.` : ''}`);

    drawSyntis(volumes, mood);
    drawBook(volumes);

    // The road out.
    const far = Math.min(1, Math.max(0, state.most.log10() / Math.log10(ROAD))), gain = passionFor(state, mood), ready = gain.gte(1);
    $('path').firstElementChild.style.transform = `scaleX(${far.toFixed(4)})`;
    $('path').setAttribute('aria-valuenow', Math.floor(far * 100));
    say($('road-note'), ready ? 'The road to Sentiment is open.' : `The road to Sentiment opens at ${number(ROAD)} Knowledge.`);
    show($('set-out'), ready);

    if (!ready) sure = false;
    else {
        const words = state.ended ? `Leave for Sentiment with ${number(gain)} Passion` : sure ? 'Yes, leave all this behind' : 'Take the road to Sentiment';
        say($('leave'), words);
        say($('leave-note'), state.ended ? 'The shelves will be empty when you come back.' : 'The shelves and your Knowledge stay behind and are gone. What you have read stays with you, and so do the Syntis.');
    }
}

function drawSentiment(now) {
    const mood = moodAt(state, now), held = state.hold !== null && owns(state, 'mirror'), strong = owns(state, 'crayon');

    if ($('senti').dataset.mood !== mood.key) $('senti').dataset.mood = mood.key;

    say($('mood-name'), mood.name);
    say($('mood-says'), strong ? { playful: 'The lowest two shelves work eight times as fast', curious: 'The middle three shelves work six times as fast', brave: 'The highest two shelves work eight times as fast', tender: 'Leaving Sagacity brings three times as much Passion' }[mood.key] : mood.says);

    const left = Math.ceil(moodLeft(now));
    say($('mood-left'), held ? 'She is staying like this because you asked' : `Her mood changes in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    show($('ask'), owns(state, 'mirror'));
    [...$('ask').children].forEach((button, i) => button.setAttribute('aria-pressed', String((state.hold === null ? 0 : state.hold + 1) === i)));

    say($('passion'), number(state.passion));
    say($('passion-note'), `You have left Sagacity ${state.ended === 1 ? 'once' : `${state.ended.toLocaleString('en-GB')} times`}`);

    const read = lettersRead();
    if (letterOpen === null || letterOpen >= read) letterOpen = read - 1;

    say($('letter'), LETTERS[letterOpen].text);
    show($('letter-earlier'), letterOpen > 0);
    show($('letter-later'), letterOpen < read - 1);

    // What you have, and the next few you could have.
    let ahead = 0;

    for (const one of gifts) {
        const mine = owns(state, one.key);
        if (!mine) ahead += 1;

        show(one.item, mine || ahead <= 3);
        one.item.classList.toggle('mine', mine);
        one.button.disabled = mine || state.passion.lt(one.price);
        say(one.cost, mine ? 'Yours' : price(one.price));
    }

    say($('deeper').children[1], price(deeperPrice(state)));
    $('deeper').disabled = state.passion.lt(deeperPrice(state));
    say($('deeper-note'), `Doubles all the Passion you bring back. Now \u00d7${number(Big.pow(DEEPER.gain, state.deeper))}.`);

    show($('auto'), owns(state, 'letter'));

    const far = Math.min(1, state.everPassion.plus(1).log10() / Math.log10(NEXT_ROAD)), done = state.everPassion.gte(NEXT_ROAD);
    $('twin-path').firstElementChild.style.transform = `scaleX(${far.toFixed(4)})`;
    $('twin-path').setAttribute('aria-valuenow', Math.floor(far * 100));
    say($('twin-note'), done ? 'You can see two lights at the end of the next road, one bright and one dark. That road is still being built, so this is the end for now. Thank you for playing.' : `The road to Radiance and Tenebrosity opens once you have been given ${number(NEXT_ROAD)} Passion in all. So far, ${number(state.everPassion)}.`);
}

function draw() {
    const now = Date.now();

    show(document.querySelector('[data-go="sentiment"]'), state.ended > 0);

    if (page === 'sagacity') drawSagacity(now);
    else if (page === 'sentiment') drawSentiment(now);

    const title = page === 'sentiment' ? `${number(state.passion)} Passion` : `${number(state.knowledge)} Knowledge`;
    if (document.title !== title) document.title = title;

    // New words since the last look.
    const volumes = volumesRead(state.everMost), read = lettersRead();

    if (volumes > readBefore) {
        open = volumes - 1;
        if (page !== 'sagacity') tell('A new volume has opened in the Archive.');
    }

    if (read > lettersBefore) {
        letterOpen = read - 1;
        if (page !== 'sentiment') tell('Senti has something to say to you.');
    }

    // Somebody new joins, and stands with you if there is room.
    for (const one of SYNTIS.slice(metBefore)) {
        if (!met(state, one.key)) break;

        metBefore += 1;
        if (state.help.beside.length < places(state)) call(state, one.key);

        tell(`${one.name} would like to help you. \u201c${VOICES[one.key].first}\u201d`, 14000);
    }

    readBefore = volumes;
    lettersBefore = read;
}


/* ---------------- controls ---------------- */

const everyone = () => { if (buyEverything(state)) touched(state); draw(); };

$('study').addEventListener('click', () => { if (buyStudy(state)) touched(state); draw(); });
$('everyone').addEventListener('click', everyone);
$('deeper').addEventListener('click', () => { buyDeeper(state); draw(); });
$('earlier').addEventListener('click', () => { open -= 1; draw(); });
$('later').addEventListener('click', () => { open += 1; draw(); });
$('letter-earlier').addEventListener('click', () => { letterOpen -= 1; draw(); });
$('letter-later').addEventListener('click', () => { letterOpen += 1; draw(); });

$('leave').addEventListener('click', () => {
    const first = state.ended === 0;

    // The first time is worth asking about.
    if (first && !sure) { sure = true; draw(); return; }

    const gain = leave(state, moodAt(state, Date.now()), Date.now());
    sure = false;
    if (!gain) return;

    store(state);

    if (first) {
        lettersBefore = lettersRead();
        go('sentiment');
    } else {
        tell(`Senti gives you ${number(gain)} Passion.`);
        draw();
    }
});

window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || stopped || document.querySelector('dialog[open]') || event.target.closest('input, textarea')) return;

    if (page !== 'sagacity') return;

    if (event.key === 'm' || event.key === 'M') everyone();
    else if (/^[1-7]$/.test(event.key)) fill(event.key - 1);
});

$('auto').addEventListener('submit', (event) => event.preventDefault());

$('auto-at').addEventListener('change', (event) => {
    const text = event.target.value.trim().replace(/,/g, ''), given = text && /^\d+(\.\d+)?(e\d+)?$/i.test(text) ? new Big(text) : null;
    state.setOut = given?.gte(1) ? given : null;
    event.target.value = state.setOut ? number(state.setOut) : '';
});


/* ---------------- saving ---------------- */

function save() {
    if (stopped) return;

    const kept = store(state);
    say($('saved'), kept ? 'Saved in this browser every few seconds.' : 'This browser is not letting the game save. Copy your code before you close the page.');
}

/* Puts a state in place and starts the page again from it. */
function begin(next) {
    stopped = true;

    if (next) store(next);
    else wipe();

    window.location.reload();
}

let overSure = false;

$('open-settings').addEventListener('click', () => {
    save();
    overSure = false;
    $('over').textContent = 'Start over';
    $('code').value = '';
    $('code-note').textContent = '';
    $('hired').checked = state.hired;
    $('hired-row').hidden = !KEEPSAKES.some((one) => one.hires && owns(state, one.key));
    document.querySelector(`[name="numbers"][value="${state.look.letters ? 'letters' : 'powers'}"]`).checked = true;
    $('settings').showModal();
});

$('close-settings').addEventListener('click', () => $('settings').close());
$('hired').addEventListener('change', (event) => { state.hired = event.target.checked; });

for (const input of document.querySelectorAll('[name="numbers"]')) {
    input.addEventListener('change', () => {
        state.look.letters = input.value === 'letters';
        useLetters(state.look.letters);
        draw();
    });
}

$('copy').addEventListener('click', async () => {
    const code = toCode(state);
    $('code').value = code;
    $('code').select();

    try {
        await navigator.clipboard.writeText(code);
        $('code-note').textContent = 'Copied. Keep it somewhere safe.';
    } catch {
        $('code-note').textContent = 'The code is selected above. Copy it from there.';
    }
});

$('bring').addEventListener('click', () => {
    const next = fromCode($('code').value);

    if (next) begin(next);
    else $('code-note').textContent = $('code').value.trim() ? 'That code does not work. Check that all of it was copied.' : 'Paste a code into the box first.';
});

$('over').addEventListener('click', () => {
    if (overSure) { begin(null); return; }

    overSure = true;
    $('over').textContent = 'Yes, erase everything';
});

watch(() => {
    if (stopped) return;

    stopped = true;
    if (!$('elsewhere').open) $('elsewhere').showModal();
});

$('elsewhere').addEventListener('cancel', (event) => event.preventDefault());
$('here').addEventListener('click', () => window.location.reload());

window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });


/* ---------------- the clock ---------------- */

useLetters(state.look.letters);
lettersBefore = lettersRead();
$('auto-at').value = state.setOut ? number(state.setOut) : '';
catchUp();
go(state.look.nation);
save();

let drawn = 0;

function turn() {
    if (stopped) return;

    catchUp();

    if (!document.hidden && Date.now() - drawn > 90) {
        drawn = Date.now();
        draw();
    }
}

setInterval(turn, 100);
setInterval(save, 10000);
window.addEventListener('resize', () => { if (page === 'map') chart(); });
