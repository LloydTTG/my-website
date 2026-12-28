/* ============================================================
   The drawings: the map, Senti's face and the keepsakes.
   ============================================================ */

/* Each nation is a piece of floating ground, like the ones above the
   island. `top` is drawn standing on it. */
const NATIONS = [
    { key: 'sagacity',  name: 'Sagacity',                  color: '#5fc596', top: '<path d="M-26 0V-34H26V0M-26 -17H26M-15 -17V-30M-7 -17V-28M2 -17V-31M12 -17V-27M-17 0V-13M-6 0V-14M6 0V-12M16 0V-14"/>' },
    { key: 'sentiment', name: 'Sentiment',                 color: '#ff7a74', top: '<path d="M0 0C-30 -22 -24 -46 -10 -44C-4 -43 0 -38 0 -34C0 -38 4 -43 10 -44C24 -46 30 -22 0 0Z"/>' },
    { key: 'twins',     name: 'Radiance and Tenebrosity',  color: '#ffd977', top: '<path d="M0 -42A19 19 0 0 0 0 -4Z" fill="currentColor"/><circle cy="-23" r="19"/><path d="M-27 -23H-33M-19 -42L-24 -47M-19 -4L-24 1"/>' },
    { key: 'dreams',    name: 'Dreams',                    color: '#f1edff', top: '<path d="M0 0V-22M0 -12L-11 -23M0 -15L11 -26M-22 -27A11 11 0 0 1 -10 -41A13 13 0 0 1 12 -42A11 11 0 0 1 22 -27A10 10 0 0 1 8 -22A12 12 0 0 1 -10 -22A9 9 0 0 1 -22 -27Z"/>' },
    { key: 'time',      name: 'Time',                      color: '#86b7e8', top: '<path d="M-15 -44H15M-15 0H15M-11 -44C-11 -26 11 -18 11 0M11 -44C11 -26 -11 -18 -11 0M-5 -4H5"/>' },
    { key: 'life',      name: 'Primordiality',             color: '#b5cf6a', top: '<path d="M0 0V-30M0 -18C-22 -18 -24 -32 -24 -38C-10 -38 0 -32 0 -18ZM0 -26C18 -26 21 -38 21 -46C8 -45 0 -38 0 -26Z"/>' },
    { key: 'mortem',    name: 'Mortem',                    color: '#d9d9dd', top: '<path d="M-18 0V-28A18 18 0 0 1 18 -28V0M-8 0V-26A8 8 0 0 1 8 -26V0"/>' },
];

const ROCK = 'M-58 0C-50 14 -44 22 -34 30C-24 38 -20 52 -8 74C-4 82 2 82 5 72C12 50 24 42 34 30C44 22 52 12 58 0';

/* A long name goes on two lines. */
const label = (name) => name.length < 16 ? name : name.replace(/^(\S+ \S+) (.*)$/, '<tspan x="0">$1</tspan><tspan x="0" dy="23">$2</tspan>');

/* `reached` and `finished` are sets of keys. */
export function drawMap(svg, reached, finished) {
    const upright = svg.clientWidth && svg.clientWidth < 620;
    const [wide, high, rx, ry] = upright ? [560, 900, 190, 330] : [1080, 640, 400, 218];
    const cx = wide / 2, cy = high / 2 - 8;
    svg.setAttribute('viewBox', `0 0 ${wide} ${high}`);

    let paths = '', lands = '', stars = '';

    for (let i = 0; i < 90; i++) {
        const x = (i * 7919 % 997) / 997 * wide, y = (i * 6101 % 991) / 991 * high;
        stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${i % 9 ? 0.9 : 1.7}"/>`;
    }

    NATIONS.forEach((one, i) => {
        const angle = (i / 7 * 360 - 90) * Math.PI / 180;
        const x = cx + Math.cos(angle) * rx, y = cy + Math.sin(angle) * ry;
        const open = reached.has(one.key), lit = finished.has(one.key);
        const bend = [cx + (x - cx) * 0.5 - (y - cy) * 0.12, cy + (y - cy) * 0.5 + (x - cx) * 0.12];

        // Stops at the edge of the Nexus, clear of the seat.
        const end = [cx + Math.cos(angle) * 88, cy + (Math.sin(angle) < 0 ? Math.sin(angle) * 74 : Math.sin(angle) * 40)];
        paths += `<path class="way${lit ? ' lit' : ''}" style="color:${one.color}" d="M${x} ${y + 6}Q${bend[0]} ${bend[1]} ${end[0]} ${end[1]}"/>`;
        lands += `<g class="land${open ? ' open' : ''}" data-nation="${one.key}" style="color:${one.color}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"
            ${open ? 'tabindex="0" role="button"' : 'role="img"'} aria-label="${one.name}${open ? '' : ', closed'}">
            <rect x="-92" y="-56" width="184" height="168" fill="transparent"/>
            <g class="float" style="animation-delay:${-i * 1.3}s"><path class="rock" d="${ROCK}Z"/><ellipse class="turf" rx="58" ry="11"/><g class="top">${one.top}</g></g>
            <text y="104">${label(one.name)}</text></g>`;
    });

    const seat = finished.size >= 7;
    svg.innerHTML = `<g class="stars">${stars}</g>${paths}
        <g class="land nexus${seat ? ' open' : ''}" role="img" aria-label="The Nexus, dark" transform="translate(${cx} ${cy})">
            <g transform="scale(1.35)"><path class="rock" d="${ROCK}Z"/><ellipse class="turf" rx="58" ry="11"/><g class="top"><path d="M-13 0V-22H13V0M-13 -22V-52L0 -60L13 -52V-22M-13 -11H13"/></g></g>
            <text y="134">The Nexus</text></g>${lands}`;
}


/* Senti, as she would draw herself. The mood is a class on the svg. */
export const SENTI = `
<svg class="senti" id="senti" viewBox="-110 -104 220 214" role="img" aria-label="Sentira">
    <g class="body">
        <path class="heart" d="M0 92C-46 58 -96 22 -92 -32C-89 -70 -42 -88 -12 -58C-7 -53 -3 -47 0 -40C4 -48 9 -55 15 -60C46 -86 92 -66 92 -28C92 24 44 60 0 92Z"/>
        <g class="cheeks"><ellipse cx="-50" cy="6" rx="12" ry="7"/><ellipse cx="50" cy="6" rx="12" ry="7"/></g>
        <g class="face playful"><path d="M-42 -12Q-31 -30 -20 -12M20 -12Q31 -30 42 -12"/><path class="fill" d="M-20 10Q0 44 20 10Z"/></g>
        <g class="face curious"><circle class="fill" cx="-31" cy="-16" r="7"/><circle class="fill" cx="31" cy="-20" r="11"/><path d="M18 -44Q31 -52 45 -42"/><circle cx="2" cy="22" r="7"/></g>
        <g class="face brave"><path d="M-46 -34L-18 -24M46 -34L18 -24"/><circle class="fill" cx="-31" cy="-12" r="7"/><circle class="fill" cx="31" cy="-12" r="7"/><path d="M-20 18Q2 32 24 12"/></g>
        <g class="face tender"><path d="M-42 -16Q-31 -4 -20 -16M20 -16Q31 -4 42 -16"/><path d="M-11 18Q0 27 11 18"/></g>
    </g>
</svg>`;


/* Small enough to have come out of a pocket. */
const THINGS = {
    ribbon:  '<path d="M20 18C10 6 4 10 6 18S12 26 20 20C28 26 32 26 34 18S30 6 20 18ZM18 20L11 35M22 20L29 35"/>',
    whistle: '<path d="M4 16H24A9 9 0 1 1 16 25V21H4ZM25 25H25.1M27 11V7M33 13L36 10"/>',
    pebbles: '<path d="M5 28C5 20 16 19 18 26S5 36 5 28ZM18 30C18 21 34 21 35 29S18 38 18 30ZM14 17C14 10 26 10 26 17S14 23 14 17Z"/>',
    kite:    '<path d="M22 4L34 16L18 28L10 12ZM22 4L18 28M10 12L34 16M18 28C14 32 20 34 14 37"/>',
    song:    '<path d="M14 30V10L30 6V18M14 30A5 4 0 1 1 13 27M14 16L30 12"/>',
    box:     '<path d="M6 18H34V34H6ZM6 18L10 9H30L34 18M20 24V28M34 26H38M27 9V4"/>',
    crayon:  '<path d="M8 32L12 22L28 6L34 12L18 28ZM24 10L30 16M12 22L18 28M5 36H16"/>',
    jar:     '<path d="M12 10H28M13 10V14C8 17 8 20 8 24V32Q8 36 12 36H28Q32 36 32 32V24C32 20 32 17 27 14V10M16 24H16.1M24 21H24.1M21 30H21.1"/>',
    mirror:  '<path d="M20 4A11 11 0 1 1 19.9 4ZM18 26V37H22V26M14 14L20 9"/>',
    letter:  '<path d="M5 11H35V31H5ZM5 11L20 23L35 11"/>',
    drum:    '<path d="M6 14A14 5 0 1 0 34 14A14 5 0 1 0 6 14V29A14 5 0 0 0 34 29V14M11 18L16 33M29 18L24 33M20 19V34"/>',
    lantern: '<path d="M14 14H26L29 32H11ZM15 14V10H25V14M20 10V5M20 28C16 24 20 22 20 18C24 22 24 25 20 28Z"/>',
};

export const thing = (key) => `<svg class="thing" viewBox="0 0 40 40" aria-hidden="true">${THINGS[key]}</svg>`;


/* The blank volume. One stroke for each time, in fives. */
export function tally(times) {
    const shown = Math.min(times, 150);
    let marks = '';

    for (let i = 0; i < shown; i++) {
        const set = Math.floor(i / 5), x = (set % 6) * 46 + 6, y = Math.floor(set / 6) * 34 + 6, k = i % 5;
        marks += k < 4 ? `<path d="M${x + k * 8} ${y}l${(i * 7 % 3) - 1} 22"/>` : `<path d="M${x - 5} ${y + 17}l34 -12"/>`;
    }

    const rows = Math.max(1, Math.ceil(shown / 30));
    return `<svg class="tally" viewBox="0 0 280 ${rows * 34 + 4}" style="max-width:280px" role="img" aria-label="${times} ${times === 1 ? 'mark' : 'marks'}">${marks}</svg>`;
}
