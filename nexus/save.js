/* ============================================================
   Keeping the game safe: in this browser, and as a backup code.

   Anything read back is checked field by field, so that an old,
   damaged or hand-edited save can never break the page.
   ============================================================ */

import Big from './big.js';
import { fresh, GUARDIANS, KEEPSAKES, MOODS } from './game.js';

const KEY = 'nexus-save', SPARE = 'nexus-save-before', UNREAD = 'nexus-save-unread';


const amount = (value, spare) => {
    if (typeof value !== 'string' && typeof value !== 'number') return spare;

    const big = new Big(value);
    return Number.isFinite(big.mantissa) && big.exponent < 1e12 && big.gte(0) ? big : spare;
};

const count = (value, spare = 0) => Number.isFinite(value) && value >= 0 ? Math.floor(value) : spare;


/* Text to state. Returns null when there is nothing worth keeping. */
export function unpack(text, now = Date.now()) {
    let raw;

    try {
        raw = JSON.parse(text);
    } catch {
        return null;
    }

    if (!raw || typeof raw !== 'object' || raw.version !== 1) return null;

    const state = fresh(now);

    for (const key of ['knowledge', 'most', 'everMost', 'passion', 'everPassion']) state[key] = amount(raw[key], state[key]);

    for (const key of ['study', 'deeper', 'ended']) state[key] = count(raw[key]);

    state.guardians = GUARDIANS.map((_, tier) => ({
        amount: amount(raw.guardians?.[tier]?.amount, new Big(0)),
        bought: count(raw.guardians?.[tier]?.bought),
    }));

    state.keepsakes = KEEPSAKES.map((one) => one.key).filter((key) => Array.isArray(raw.keepsakes) && raw.keepsakes.includes(key));
    state.hold = Number.isInteger(raw.hold) && MOODS[raw.hold] ? raw.hold : null;
    state.setOut = raw.setOut === null || raw.setOut === undefined ? null : amount(raw.setOut, null);
    state.hired = raw.hired !== false;
    state.played = Number.isFinite(raw.played) && raw.played >= 0 ? raw.played : 0;
    state.fastest = Number.isFinite(raw.fastest) && raw.fastest >= 0 ? raw.fastest : null;
    state.look = raw.look && typeof raw.look === 'object' ? { letters: raw.look.letters === true, nation: String(raw.look.nation ?? 'sagacity') } : { letters: false, nation: 'sagacity' };

    // A clock that has been wound back earns nothing, and loses nothing.
    for (const key of ['begun', 'runBegun', 'last']) state[key] = Number.isFinite(raw[key]) && raw[key] > 0 ? Math.min(raw[key], now) : now;

    if (state.everMost.lt(state.most)) state.everMost = state.most;

    return state;
}

export const pack = (state) => JSON.stringify(state);


/* Storage can be full, switched off or missing. The game goes on. */
export function load() {
    try {
        const text = localStorage.getItem(KEY), state = text && unpack(text);

        if (state) {
            localStorage.setItem(SPARE, text);
            return state;
        }

        // A save that cannot be read, perhaps from a newer version, is put
        // aside rather than written over.
        if (text) localStorage.setItem(UNREAD, text);

        const spare = localStorage.getItem(SPARE);
        return spare ? unpack(spare) : null;
    } catch {
        return null;
    }
}

export function store(state) {
    try {
        localStorage.setItem(KEY, pack(state));
        return true;
    } catch {
        return false;
    }
}

export function wipe() {
    try {
        localStorage.removeItem(KEY);
        localStorage.removeItem(SPARE);
    } catch { /* nothing was kept anyway */ }
}

/* Calls back when another tab saves over this one. */
export const watch = (then) => window.addEventListener('storage', (event) => {
    if (event.key === KEY && event.newValue) then();
});


/* The backup code: the save as plain letters, safe to paste anywhere. */
export const toCode = (state) => 'NEXUS1.' + btoa(pack(state));

export function fromCode(code) {
    const clean = String(code).replace(/\s+/g, '');
    if (!clean.startsWith('NEXUS1.')) return null;

    try {
        return unpack(atob(clean.slice(7)));
    } catch {
        return null;
    }
}
