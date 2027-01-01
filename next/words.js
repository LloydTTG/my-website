/* ============================================================
   Reads script.txt, where all of the writing lives. Nothing in here
   needs to change when the writing does.
   ============================================================ */

import { NATIONS } from './bindings.js';

/* The parts of the file, by name, as lists of lines. */
export function parts(file) {
    const found = {};
    let part = null;

    for (const raw of file.replace(/\r/g, '').split('\n')) {
        const line = raw.trim(), name = line.match(/^\[(.+)\]$/);

        if (name) part = found[name[1].toLowerCase()] = [];
        else if (part && line && !line.startsWith('#')) part.push(line);
    }

    return found;
}

/* "Name: words" becomes a speaker, "* cue" something that happens, and
   "> words" something to type. */
const speech = (line) => {
    if (line.startsWith('>')) return { type: plain(line.slice(1)) };
    if (line.startsWith('*')) return { cue: line.slice(1).trim().toLowerCase() };

    const said = line.match(/^([^:]{1,24}):\s+(.+)$/);
    return said ? { who: said[1], text: said[2] } : { who: '', text: line };
};

const pieces = (line) => line.split('|').map((one) => one.trim());

/* Somebody who stops the cart. */
function meeting(key, [first = '', ...rest]) {
    const [who, yes, no, keep, wish, does] = pieces(first), lines = rest.map(speech), at = lines.findIndex(({ cue }) => cue === 'offer');

    const called = who.match(/^(\S+)\s*\((.+)\)$/);

    return { key, who: (called?.[1] ?? who).toLowerCase(), called: called?.[2] ?? `The ${who.toLowerCase()}`, yes, no, keep, wish: wish ? plain(wish) : '', does: does ?? '', before: at < 0 ? lines : lines.slice(0, at), after: at < 0 ? [] : lines.slice(at + 1) };
}

/* A book with only one of it: who bound it, its title, and what is in it. */
const bound = (line) => { const [nation, title, inside] = pieces(line); return { nation, title: title ?? nation, line: inside ?? '' }; };

/* Lines you type have to be typeable. */
const plain = (line) => line.toLowerCase().replace(/[\u2018\u2019]/g, '\'').replace(/[^a-z0-9' ]/g, ' ').replace(/ +/g, ' ').trim();

export function read(file) {
    const found = parts(file), missing = [];

    const get = (name) => {
        if (!found[name]?.length) { missing.push(name); return ['...']; }

        return found[name];
    };

    const keyed = (name) => Object.fromEntries(get(name).map(speech).map(({ who, text }) => [who.toLowerCase(), text]));
    const steps = (name) => get(name).map(speech).map(({ who, text }) => ({ lines: Number(who) || 0, text }));
    /* Three titles to a family, each with a line out of the book. */
    const shelves = (name) => { const all = get(name).map(pieces).map(([title, line]) => ({ title, line: line ?? '' })), families = []; for (let i = 0; i < all.length; i += 3) families.push(all.slice(i, i + 3)); return families; };

    const words = {
        waking: get('waking').map(speech), arriving: get('arriving').map(speech), dark: get('in the dark').map(speech), meeting: get('tara comes back').map(speech), enough: get('enough light').map(speech), note: get('a note from tara').map(speech),
        list: get('the reading list').map(pieces).map(([title, said]) => ({ title, said: said ?? title })), meanwhile: get('meanwhile'), phone: get('the phone').map(speech), messages: get('messages').map(pieces).map(([from, text]) => ({ from, text: text ?? '' })),
        others: get('other books').map(pieces).map(([title, line]) => ({ title, line: line ?? '' })).slice(0, 96),
        more: get('one more').map(speech), strange: get('strange book')[0], soon: get('too soon')[0], taking: get('taking it down').map(speech),
        eyes: get('a better hand').map(pieces).map(([name, does]) => ({ name, does: does ?? '' })),
        books: Object.fromEntries(NATIONS.map((nation) => [nation, shelves(`books of ${nation}`)])),
        nations: keyed('nations'),
        nearly: get('nearly your book').map(bound), looking: keyed('while you look'), nowhere: get('nothing there')[0],
        ends: get('the death book')[0], nobody: get('the book nobody sent').map(speech), offer: get('opening it').map(pieces)[0],
        yours: get('your book').map(speech),
        tara: steps('tara'),
        seat: get('the seat').map(speech), defy: get('lines against them').map(plain), challenge: get('the challenge').map(speech), out: get('put out')[0], door: get('the last door').map(speech), glimpse: get('a glimpse of sentiment').map(speech), over: get('the end for now')[0], fare: get('the fare').map(speech), roads: get('the roads').map(speech), carts: keyed('on the road'),
        colosseum: get('the colosseum').map(speech), stands: get('somebody in the stands').map(speech), board: get('the board').map(speech), beaten: get('duel lost')[0],
        rivals: get('rivals').map(pieces).map(([name, note]) => ({ name, note: note ?? '' })), champions: get('champions'),
        duels: Array.from({ length: 3 }, (_, i) => ({ before: get(`duel ${i + 1}`).map(speech), after: get(`duel ${i + 1} won`).map(speech) })),
        again: get('trial failed')[0],
        syntis: get('syntis').map(pieces).map(([name, trial, how, gift, room, like]) => ({ name, trial: trial ?? name, how: how ?? '', gift: gift ?? '', room: room ?? name, like: like ?? '' })),
        trials: Array.from({ length: 7 }, (_, i) => i ? { before: get(`trial ${i + 1}`).map(speech), after: get(`trial ${i + 1} passed`).map(speech) } : null),
        hospital: get('the hospital').map(speech), ward: get('the ward').map(speech), bill: get('the bill').map(pieces), settle: get('settling up').map(speech),
        square: get('the square').map(speech), together: get('three of you').map(speech), overheard: get('overheard').map(speech),
        met: Object.keys(found).filter((name) => /^met \d+$/.test(name)).map((name) => meeting(name, found[name])),
        blessings: get('blessings').flatMap((line) => plain(line).split(' ')), lit: keyed('lit'),
        keeperName: get('the last door').map(speech).find(({ who }) => who && who !== '???' && !['you', 'tara', 'narrator', 'leader', 'guardian'].includes(who.toLowerCase()))?.who ?? 'The god of wisdom',
        short: get('trial lines').map(plain), single: get('trial words').flatMap((line) => plain(line).split(' ')).filter((word) => word.length > 2),
        map: get('map').map(pieces).map(([name, note]) => ({ name, note: note ?? '' })),
        works: get('works').map(pieces).map(([name, many, does]) => ({ name, many: many ?? name, does: does ?? '' })),
        triumph: get('opening the sealed book').map(speech), first: get('the line in the dark').map(plain)[0], torn: get('torn lines').map(plain).filter((line) => line.length > 3),
    };

    if (missing.length) console.warn('script.txt has nothing under:', missing.join(', '));

    return words;
}

export async function fetchWords() {
    const answer = await fetch(new URL('script.txt', import.meta.url), { cache: 'no-cache' });
    if (!answer.ok) throw new Error(`script.txt: ${answer.status}`);

    return read(await answer.text());
}
