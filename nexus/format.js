/* ============================================================
   Numbers and lengths of time, as people read them.
   ============================================================ */

import Big from './big.js';

const LETTERS = ['', '', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

let letters = false;
export const useLetters = (on) => { letters = on; };


export function number(value, places = 0) {
    const big = new Big(value);
    if (big.lt(1000)) return big.toNumber().toFixed(places && big.lt(100) && big.gt(0) ? places : 0);

    if (big.lt(1e6)) return Math.floor(big.toNumber()).toLocaleString('en-GB');

    // Rounded down, so that a price never looks affordable too early.
    const cut = (n) => (Math.floor(n * 100 + 1e-6) / 100).toFixed(2);
    const group = Math.floor(big.exponent / 3);

    if (letters && LETTERS[group]) return `${cut(big.mantissa * 10 ** (big.exponent - group * 3))} ${LETTERS[group]}`;

    return `${cut(big.mantissa)}e${big.exponent.toLocaleString('en-GB')}`;
}

/* A price, rounded up. */
export function price(value) {
    const big = new Big(value);
    if (big.lt(1e6)) return Math.ceil(big.toNumber() - 1e-9).toLocaleString('en-GB');

    return number(big.times(1.0000001));
}

export function length(seconds) {
    const s = Math.max(0, Math.floor(seconds)), m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
    const some = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

    if (d) return h % 24 ? `${some(d, 'day')} and ${some(h % 24, 'hour')}` : some(d, 'day');

    if (h) return m % 60 ? `${some(h, 'hour')} and ${some(m % 60, 'minute')}` : some(h, 'hour');

    return m ? some(m, 'minute') : some(s, 'second');
}
