/* ============================================================
   Drawings: the sealed book, the stain on a torn page, and Tara.
   ============================================================ */

/* Bone white, no title, five clasps. `undone` is how many are open. */
export function sealed(undone) {
    const metals = ['#c79a3c', '#b9c2c6', '#e9e2cf', '#a8d8d2', '#23242b'];

    const clasps = metals.map((colour, i) => {
        const y = 25 + i * 25, open = i < undone;
        return `<g transform="translate(97 ${y})${open ? ' rotate(52)' : ''}" opacity="${open ? 0.45 : 1}"><rect x="-13" y="-6" width="34" height="12" rx="3" fill="${colour}"/><circle cx="13" cy="0" r="3" fill="rgba(20, 20, 26, .6)"/></g>`;
    }).join('');

    return `<svg class="sealed" viewBox="0 0 124 156" aria-hidden="true">
        <path d="M14 14H104V146H14Q6 146 6 136V22Q6 14 14 14Z" fill="#8d8b86"/><path d="M12 8H100V136H12Z" fill="#f7f4ea"/><path d="M12 12H100M12 17H100" stroke="#cfcabb"/>
        <path d="M12 8H98Q104 8 104 14V134Q104 140 98 140H12Q6 140 6 134V14Q6 8 12 8Z" fill="#dcd9d0"/><path d="M6 14Q6 8 12 8H22V140H12Q6 140 6 134Z" fill="#c4c0b5"/>
        <g class="front"><path d="M32 24H82V124H32Z" fill="none" stroke="#b7b2a6" stroke-width="1.6"/><path d="M57 58C49 68 47 77 57 88C67 77 65 68 57 58Z" fill="#17181f"/></g>${clasps}</svg>`;
}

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
