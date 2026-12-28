/* ============================================================
   Small maths: easing, repeatable random numbers and noise.
   ============================================================ */

export const clamp  = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix    = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Repeatable random numbers, so the island is the same every visit. */
let seed = 7;
export const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function hash(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi);
    return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}

export const rough = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 5) * 0.16;
