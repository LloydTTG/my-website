/* ============================================================
   What is in each crate. Nothing about how it looks, which is in desk.js.
   ============================================================ */

import { NATIONS } from './bindings.js';

const pick = (list, luck) => list[Math.floor(luck() * list.length)];

export function shuffled(list, luck = Math.random) {
    const all = [...list];
    for (let i = all.length - 1; i > 0; i--) { const n = Math.floor(luck() * (i + 1)); [all[i], all[n]] = [all[n], all[i]]; }

    return all;
}

/* What is in one of the sealed crates. Two of them are nearly what you came
   for. In the last one there is yours, and next to it there is a gap. */
export function contents(books, nearly, which, many, { mine = null, ends = null, luck = Math.random } = {}) {
    const share = Math.floor(nearly.length / 3), some = nearly.slice(which * share, which * share + share), some_ = shuffled(some, luck).slice(0, mine ? 1 : 2), all = shuffled(NATIONS, luck), items = [...some_];

    for (let i = 0; items.length < many - (mine ? 2 : 0); i++) {
        const nation = all[i % all.length], one = pick(pick(books[nation], luck), luck);
        if (!items.some(({ title }) => title === one.title)) items.push({ nation, ...one });
    }

    const laid = shuffled(items, luck);
    if (mine) laid.splice(Math.floor(many / 2) - 2, 0, { ...mine, mine: true }, { title: ends, nation: 'sagacity', line: '', ends: true });

    return laid.map((one, i) => ({ i: i % 3, gone: [], ...one }));
}
