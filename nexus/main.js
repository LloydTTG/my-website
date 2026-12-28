/* ============================================================
   Runs the game and keeps the page up to date.

   game.js    the rules
   story.js   the words
   save.js    saving, loading and backup codes
   art.js     the map, Senti and the keepsakes
   format.js  numbers and lengths of time
   ============================================================ */

import Big from './big.js';
import {
    advance, buyDeeper, buyEverything, buyKeepsake, buyStudy, DEEPER, deeperPrice, fillShelf, fresh, GUARDIANS, hire, KEEPSAKES,
    known, leave, moodAt, moodLeft, MOODS, NEXT_ROAD, output, owns, passionFor, priceOf, ROAD, shared, SHELF, strength, studyPrice,
} from './game.js';
import { LETTERS, VOLUMES, volumesRead } from './story.js';
import { fromCode, load, store, toCode, unpack, pack, watch, wipe } from './save.js';
import { drawMap, SENTI, tally, thing } from './art.js';
import { length, number, price, useLetters } from './format.js';

const $ = (id) => document.getElementById(id);

const saved = load();
let state = saved ?? fresh();
state.look ??= { letters: false, nation: 'sagacity' };

let stopped = false;          // another tab has taken over, or the page is about to reload
let page = null, open = null, letterOpen = null, sure = false;
let readBefore = volumesRead(state.everMost), lettersBefore = 0;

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
        tell(`You were away for ${length(gone)}. The guardians kept going and brought in ${got}.`, 20000);
    }
}


/* ---------------- building the page ---------------- */

const JOBS = ['Gathers Knowledge', ...GUARDIANS.slice(0, -1).map((one) => `Recruits ${one.key === 'resource' ? 'Resource' : `the ${one.name}`}`)];

const tiers = GUARDIANS.map((one, tier) => {
    const row = document.createElement('li');
    row.innerHTML = `<div class="who"><h3></h3><p></p></div><div class="shelf" aria-hidden="true">${'<i></i>'.repeat(SHELF)}</div>
        <div class="count"><b></b><span></span></div><button type="button" class="act"><span></span> <b></b></button>`;
    row.querySelector('h3').textContent = one.name;
    row.querySelector('.who p').textContent = JOBS[tier];
    row.hidden = true;
    $('tiers').append(row);

    row.querySelectorAll('i').forEach((book, i) => {
        const roll = (tier * 37 + i * 53 + i * i * 7) % 11;
        book.style.setProperty('--tall', `${66 + roll * 3}%`);
        book.style.setProperty('--shade', (tier * 3 + i * 5) % 4);
    });

    const [countEl, multEl] = row.querySelector('.count').children, button = row.querySelector('button');
    button.addEventListener('click', () => { fillShelf(state, tier); draw(); });

    return { row, books: [...row.querySelectorAll('i')], countEl, multEl, button, words: button.children[0], cost: button.children[1] };
});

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

function drawBook(volumes) {
    if (open === null || open >= volumes) open = volumes - 1;

    show($('earlier'), open > 0);
    show($('later'), open < volumes - 1);

    const one = VOLUMES[open], key = `${open}/${state.ended}`;
    say($('which'), one ? `Volume ${open + 1} of ${VOLUMES.length}` : 'The Archive');
    say($('volume-title'), one ? one.title || 'This volume has no title' : 'Nothing read yet');

    if (said.get($('volume-text')) !== key) {
        said.set($('volume-text'), key);

        if (!one) $('volume-text').innerHTML = '<p>Volumes open as your Knowledge grows. Each one you read makes every guardian a tenth faster, for good.</p>';
        else if (!one.blank) $('volume-text').replaceChildren(Object.assign(document.createElement('p'), { textContent: one.text }));
        else if (!state.ended) $('volume-text').innerHTML = '<p>The pages are empty. It is heavier than the others.</p>';
        else $('volume-text').innerHTML = `${tally(state.ended)}<p>${state.ended === 1 ? 'There is a mark on the first page. It was not there before.' : 'Somebody has been keeping count.'}</p>`;
    }

    say($('next-volume'), volumes < VOLUMES.length ? `The next volume opens at ${number(VOLUMES[volumes].at)} Knowledge` : 'You have read every volume here');
}

function drawSagacity(now) {
    const volumes = volumesRead(state.everMost), mood = moodAt(state, now), all = shared(state, volumes);

    say($('knowledge'), number(state.knowledge));

    const rate = output(state, 0, all, mood);
    say($('rate'), rate.gt(0) ? `${number(rate, 1)} a second` : 'Recruit Resource to begin');

    tiers.forEach((one, tier) => {
        const here = known(state, tier);
        show(one.row, here);
        if (!here) return;

        const guardian = state.guardians[tier], cost = priceOf(state, tier), on = guardian.bought % SHELF, room = SHELF - on;
        const can = Math.min(room, Math.floor(state.knowledge.div(cost).min(room).toNumber())), count = Math.max(1, can);

        const done = guardian.bought > 0 && on === 0;
        one.books.forEach((book, i) => { book.className = done ? 'done' : i < on ? 'in' : i < on + can ? 'could' : ''; });

        say(one.countEl, number(guardian.amount));
        say(one.multEl, `\u00d7${number(strength(state, tier, all, mood), 1)}`);
        say(one.words, `Recruit ${count}`);
        say(one.cost, price(cost.times(count)));
        one.button.disabled = !can;
    });

    say($('study').children[1], price(studyPrice(state)));
    $('study').disabled = state.knowledge.lt(studyPrice(state));
    say($('study-note'), `Every guardian works 5% faster for each night. ${state.study ? `${state.study} so far.` : ''}`);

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
        say($('leave-note'), state.ended ? 'The shelves will be empty when you come back.' : 'The guardians, the shelves and your Knowledge stay behind and are gone. What you have read stays with you.');
    }
}

function drawSentiment(now) {
    const mood = moodAt(state, now), held = state.hold !== null && owns(state, 'mirror'), strong = owns(state, 'crayon');

    if ($('senti').dataset.mood !== mood.key) $('senti').dataset.mood = mood.key;

    say($('mood-name'), mood.name);
    say($('mood-says'), strong ? { playful: 'Resource and the Medic work eight times as fast', curious: 'The middle three guardians work six times as fast', brave: 'The Warrior and the Leader work eight times as fast', tender: 'Leaving Sagacity brings three times as much Passion' }[mood.key] : mood.says);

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

    readBefore = volumes;
    lettersBefore = read;
}


/* ---------------- controls ---------------- */

const everyone = () => { buyEverything(state); draw(); };

$('study').addEventListener('click', () => { buyStudy(state); draw(); });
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
    else if (/^[1-7]$/.test(event.key)) { fillShelf(state, event.key - 1); draw(); }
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
