/* ============================================================
   Reads script.txt, where all of the writing lives. Nothing in here
   needs to change when the writing does.
   ============================================================ */

export const WIDE = 28;                           // letters to a line in a book

/* Breaks a page into the lines that you read. */
export function wrap(text) {
    const lines = [''];

    for (const word of text.split(' ')) {
        if (`${lines.at(-1)} ${word}`.trim().length > WIDE) lines.push('');

        lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim();
    }

    return lines.filter(Boolean);
}

export const linesIn = (pages) => pages.reduce((sum, page) => sum + wrap(page.text).length, 0);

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

/* "Name: words" becomes a speaker, and "* cue" something that happens. */
const speech = (line) => {
    if (line.startsWith('*')) return { cue: line.slice(1).trim().toLowerCase() };

    const said = line.match(/^([^:]{1,24}):\s+(.+)$/);
    return said ? { who: said[1], text: said[2] } : { who: '', text: line };
};

const pieces = (line) => line.split('|').map((one) => one.trim());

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
    const spreads = (line) => { const [title, ...rest] = pieces(line), pages = []; for (let i = 0; i + 1 < rest.length; i += 2) pages.push({ figure: rest[i], text: rest[i + 1] }); return { title, pages: pages.length ? pages : [{ figure: 'quill', text: title }] }; };
    const bound = (name, figure) => { const [title, ...pages] = get(name); return { title, pages: (pages.length ? pages : ['...']).map((text, i) => ({ figure: `${figure}${i % 2 ? 'b' : 'a'}`, text })) }; };

    const words = {
        waking: get('waking').map(speech), arriving: get('arriving').map(speech), dark: get('in the dark').map(speech), meeting: get('meeting tara').map(speech), plan: get('tara\'s plan').map(speech),
        thoughts: get('thoughts'), phone: get('phone'), hung: get('phone turned over')[0], resting: get('resting'),
        faster: [...get('reading at home'), ...get('reading in sagacity')],
        books: ['revise', 'cells', 'bridges', 'circuits', 'weather', 'stars', 'heart'].map((figure, i) => ({ ...bound(`book ${i + 1}`, figure), theme: figure })),
        strange: { ...bound('strange book', 'strange'), theme: 'strange' },
        outlander: get('the outlander').map(speech), keeper: keyed('god of wisdom'), tara: steps('tara'),
        firstPiece: get('the first piece').map(speech), pieces: get('what the quill remembers'), whole: get('the first quill').map(speech),
        seat: get('the seat').map(speech), defy: get('lines against them').map(plain), challenge: get('the challenge').map(speech), out: get('put out')[0], door: get('the last door').map(speech), glimpse: get('a glimpse of sentiment').map(speech), over: get('the end for now')[0], again: get('trial failed')[0],
        syntis: get('syntis').map(pieces).map(([name, trial, how, gift, room, like]) => ({ name, trial: trial ?? name, how: how ?? '', gift: gift ?? '', room: room ?? name, like: like ?? '' })),
        trials: Array.from({ length: 7 }, (_, i) => ({ before: get(`trial ${i + 1}`).map(speech), after: get(`trial ${i + 1} passed`).map(speech) })),
        keeperName: get('the last door').map(speech).find(({ who }) => who && who !== '???' && !['you', 'tara', 'narrator'].includes(who.toLowerCase()))?.who ?? 'The god of wisdom',
        short: get('trial lines').map(plain), single: get('trial words').flatMap((line) => plain(line).split(' ')).filter((word) => word.length > 2),
        map: get('map').map(pieces).map(([name, note]) => ({ name, note: note ?? '' })),
        works: get('works').map(pieces).map(([name, many, does]) => ({ name, many: many ?? name, does: does ?? '' })),
        clasps: get('clasps'),
        volumes: [get('quick volumes').map(spreads), get('long volumes').map(spreads), get('loose pages').map(spreads)],
        triumph: get('opening the sealed book'), first: get('lines in the dark').map(plain), torn: get('torn lines').map(plain).filter((line) => line.length > 3),
    };

    if (missing.length) console.warn('script.txt has nothing under:', missing.join(', '));

    return words;
}

export async function fetchWords() {
    const answer = await fetch(new URL('script.txt', import.meta.url), { cache: 'no-cache' });
    if (!answer.ok) throw new Error(`script.txt: ${answer.status}`);

    return read(await answer.text());
}
