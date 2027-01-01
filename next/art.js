/* ============================================================
   Drawings: the First Quill, the stain on a torn page, and Tara.
   ============================================================ */

/* The one from Mortem, photographed. `undone` is how many hands have let go. */
export const sealed = (undone) => `<img class="sealed" src="${new URL(`pictures/sealed-${undone}.webp`, import.meta.url).href}" alt="">`;

/* The First Quill, as far as it has been put back together. `much` is 0 to 1. */
export function quill(much) {
    const barbs = [];

    for (let i = 0; i < 40; i++) {
        const at = i / 40, y = 150 - at * 118, long = 21 * Math.sin(Math.PI * (0.1 + at * 0.84)) ** 0.6;
        barbs.push(`M40 ${y}q${long * 0.6} -4 ${long} -12M40 ${y}q${-long * 0.55} -4 ${-long * 0.86} -12`);
    }

    const feather = `<path d="${barbs.join('')}" fill="none" stroke-width="2.5" stroke-linecap="round"/><path d="M40 176V24" stroke-width="3.4" stroke-linecap="round"/><path d="M35 172H45L40 190Z" stroke="none"/>`;
    return `<svg class="quill" viewBox="0 0 80 196" aria-hidden="true"><defs><clipPath id="so-far"><rect x="0" y="${(192 - much * 184).toFixed(1)}" width="80" height="196"/></clipPath></defs><g transform="rotate(14 40 100)"><g stroke="#ffdc82" fill="#ffdc82" opacity=".2">${feather}</g></g><g clip-path="url(#so-far)"><g transform="rotate(14 40 100)" stroke="#ffd25e" fill="#ffd25e">${feather}</g></g></svg>`;
}

/* What was inside it: names, page after page, and room for more. */
export function ledger() {
    const rows = [];

    for (let i = 0; i < 13; i++) {
        const y = 24 + i * 8.4, long = 26 + ((i * 37) % 23);
        rows.push(`<path d="M20 ${y}h${long}M${50 + ((i * 13) % 6)} ${y}h${30 - ((i * 29) % 17)}"/>`);
    }

    return `<svg class="ledger" viewBox="0 0 124 156" aria-hidden="true"><path d="M8 8H98Q104 8 104 14V140Q104 146 98 146H8Z" fill="#8d8b86"/><path d="M8 8H96V138H8Z" fill="#fbf8ee"/><path d="M8 8H22V138H8Z" fill="#d8d2c1"/><g stroke="#2b2c36" stroke-width="1.7" stroke-linecap="round">${rows.join('')}</g></svg>`;
}

/* Ink that has soaked in from the edges of a page: a full sheet with a
   ragged hole, which grows until all of it has gone over the sides. */
export function stain(seed) {
    const points = [];

    for (let i = 0; i < 90; i++) {
        const a = i / 90 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const wave = Math.sin(a * 5 + seed) * 2.4 + Math.sin(a * 11 + seed * 2.3) * 1.7 + Math.sin(a * 23 + seed * 4.1) * 0.9;

        // Between an oval and a rectangle, so that it follows the page.
        const reach = 1 / Math.max(0.001, (Math.abs(c) ** 7 + Math.abs(s) ** 7) ** (1 / 7));
        points.push(`${(50 + c * (46.5 * reach - wave * 0.6)).toFixed(2)} ${(50 + s * (42 * reach - wave * 1.7)).toFixed(2)}`);
    }

    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill-rule="evenodd" fill="#05060d" d="M-80 -80H180V180H-80ZM${points.join('L')}Z"/></svg>`;
}

/* A spark with a face. Look at her outline for long enough and you may
   wonder about it. */
export const tara = (id) => `
<svg class="tara" viewBox="-60 -66 120 126" role="img" aria-label="Tara, a small warm light">
    <defs>
        <radialGradient id="${id}-glow"><stop offset="0" stop-color="#ffd9b8" stop-opacity=".95"/><stop offset=".35" stop-color="#ff8f7d" stop-opacity=".42"/><stop offset="1" stop-color="#ff6f6b" stop-opacity="0"/></radialGradient>
        <radialGradient id="${id}-body" cx=".5" cy=".36" r=".72"><stop offset="0" stop-color="#fffbea"/><stop offset=".45" stop-color="#ffd0a4"/><stop offset="1" stop-color="#ff7f73"/></radialGradient>
    </defs>
    <circle class="glow" r="58" fill="url(#${id}-glow)"/>
    <g class="flit left"><path d="M-14 -4C-32 -26 -52 -24 -50 -11C-49 0 -30 5 -14 3Z" fill="#ffe9d6" fill-opacity=".85"/><path d="M-13 4C-28 6 -39 15 -33 22C-26 27 -15 16 -11 8Z" fill="#ffc6b4" fill-opacity=".85"/></g>
    <g class="flit right"><path d="M14 -4C32 -26 52 -24 50 -11C49 0 30 5 14 3Z" fill="#ffe9d6" fill-opacity=".85"/><path d="M13 4C28 6 39 15 33 22C26 27 15 16 11 8Z" fill="#ffc6b4" fill-opacity=".85"/></g>
    <path d="M0 27C-13 16 -21 5 -19 -8C-17 -19 -6 -22 0 -14C6 -22 17 -19 19 -8C21 5 13 16 0 27Z" fill="url(#${id}-body)"/>
    <g fill="#5a1520"><ellipse cx="-7" cy="-2" rx="2.3" ry="3.4"/><ellipse cx="7" cy="-2" rx="2.3" ry="3.4"/></g><path d="M-4 6Q0 10 4 6" fill="none" stroke="#5a1520" stroke-width="1.8" stroke-linecap="round"/>
    <g fill="#ff9a86" fill-opacity=".8"><circle cx="-12" cy="4" r="2.6"/><circle cx="12" cy="4" r="2.6"/></g>
</svg>`;

/* A crate, with a lock on it that would like to know what you know. `open` is
   for when there are not any more. */
export const crate = (open = false) => `<svg viewBox="0 0 60 60" aria-hidden="true"><g fill="none" stroke="#3a2a16" stroke-width="2"><path d="M6 20h48v32H6z" fill="#b48c56"/><path d="M6 31h48M6 42h48"/><path d="M11 20v32M49 20v32" stroke-width="5" stroke="#7d5c32"/><path d="${open ? 'M4 14L52 4l2 6L6 20z' : 'M4 13h52v7H4z'}" fill="#cfa86c"/></g>${open ? '<path d="M18 20v-7h6v7M27 20v-9h5v9M35 20v-6h7v6" fill="#7df0b4"/>' : '<g><path d="M25 34v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#e8d48a" stroke-width="3"/><rect x="22" y="33" width="16" height="13" rx="2" fill="#e8c65e"/><circle cx="30" cy="39" r="2.4" fill="#3a2a16"/></g>'}</svg>`;
