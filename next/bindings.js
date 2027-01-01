/* ============================================================
   How each nation binds its books. The front of every one is painted here,
   and tomes.js gives it a back, a spine and whatever sticks out of it.

     sagacity       emerald leather, and more gold leaf than is needed
     sentiment      red velvet, tied up with a ribbon
     radiance       white and gold, with the sun coming out of it
     tenebrosity    midnight blue, silver, and white writing
     dreams         mother of pearl, and never quite straight
     time           blue enamel, with the works showing
     primordiality  bark. Some of it is still growing
     mortem         there is only one, and nobody has seen another
   ============================================================ */

export const NATIONS = ['sagacity', 'sentiment', 'radiance', 'tenebrosity', 'dreams', 'time', 'primordiality'];

export const WIDE = 384, TALL = 540;

/* What a book of theirs looks like from the other side of the room. */
export const HUES = { sagacity: '#1f8f63', sentiment: '#c02f4a', radiance: '#ffd873', tenebrosity: '#8f86ff', dreams: '#c9c2f2', time: '#2f62b8', primordiality: '#8a5f35' };

/* And what it looks like while it is only made of light. */
export const GLOWS = { sagacity: '#38ffa4', sentiment: '#ff5f8a', radiance: '#ffcf4a', tenebrosity: '#8a78ff', dreams: '#d8dcff', time: '#3fa9ff', primordiality: '#a9f04a' };

/* How many dots there are to each of those. */
export const SHARP = 1.75;

const TAU = Math.PI * 2;

const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const canvasOf = (wide, tall) => Object.assign(document.createElement('canvas'), { width: wide, height: tall });

const fade = (b, from, to, stops) => { const g = b.createLinearGradient(...from, ...to); stops.forEach(([at, colour]) => g.addColorStop(at, colour)); return g; };
const round = (b, x, y, r, stops) => { const g = b.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([at, colour]) => g.addColorStop(at, colour)); return g; };
const fill = (b, colour, x = 0, y = 0, w = WIDE, h = TALL) => { b.fillStyle = colour; b.fillRect(x, y, w, h); };
const disc = (b, x, y, r, colour) => { b.fillStyle = colour; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); };

function line(b, colour, wide, draw) {
    b.strokeStyle = colour;
    b.lineWidth = wide;
    b.beginPath();
    draw(b);
    b.stroke();
}

/* Gold leaf, which is never one colour. */
const gilt = (b) => fade(b, [0, 0], [WIDE, TALL], [[0, '#fff0b4'], [0.24, '#d29a3a'], [0.46, '#ffe9a0'], [0.68, '#b67c26'], [1, '#ffe7a2']]);

/* Pressed into the cover: a dark edge above, and a pale one below. */
function pressed(b, draw, wide = 4, colour = gilt(b)) {
    b.lineCap = b.lineJoin = 'round';
    b.save(); b.translate(0, -1.6); line(b, 'rgba(0, 0, 0, .55)', wide + 1.4, draw); b.restore();
    b.save(); b.translate(0, 1.3); line(b, 'rgba(255, 255, 255, .16)', wide, draw); b.restore();
    line(b, colour, wide, draw);
}

const grain = (b, roll, many, dark, pale, size = 2.4) => { for (let i = 0; i < many; i++) { b.fillStyle = i % 2 ? dark : pale; b.beginPath(); b.ellipse(roll() * WIDE, roll() * TALL, 0.6 + roll() * size, 0.4 + roll() * size * 0.6, roll() * 3, 0, TAU); b.fill(); } };

/* Darker where hands have been, and at the edges. */
const worn = (b, much = 0.5) => { fill(b, round(b, WIDE / 2, TALL * 0.44, TALL * 0.66, [[0, 'rgba(255, 255, 255, .1)'], [0.5, 'rgba(0, 0, 0, 0)'], [1, `rgba(0, 0, 0, ${much})`]])); fill(b, fade(b, [0, 0], [34, 0], [[0, 'rgba(0, 0, 0, .5)'], [0.55, 'rgba(0, 0, 0, .12)'], [0.7, 'rgba(255, 255, 255, .12)'], [1, 'rgba(0, 0, 0, 0)']])); };

const leafAt = (b, x, y, long, turn) => { b.save(); b.translate(x, y); b.rotate(turn); b.beginPath(); b.moveTo(0, 0); b.quadraticCurveTo(long * 0.34, -long * 0.5, 0, -long); b.quadraticCurveTo(-long * 0.34, -long * 0.5, 0, 0); b.fill(); b.restore(); };


/* ---------------- the six of them ---------------- */

/* `ink` is the colour of the title, and `room` where it goes. `flat` is
   whether everything that ought to stick out has to be painted on instead. */
const BINDINGS = {
    sagacity: {
        ink: '#ffe9a8', room: [82, 208, 220, 136], font: '700',
        paint(b, roll, flat) {
            fill(b, fade(b, [0, 0], [WIDE, TALL], [[0, '#1c7a55'], [0.5, '#0f5a3e'], [1, '#07382a']]));
            grain(b, roll, 2600, 'rgba(0, 20, 12, .18)', 'rgba(150, 255, 200, .05)');
            worn(b, 0.55);

            pressed(b, () => b.rect(22, 22, WIDE - 44, TALL - 44), 5);
            pressed(b, () => b.rect(33, 33, WIDE - 66, TALL - 66), 1.6);

            if (!flat) return;

            // A branch in every corner.
            for (const [x, y, sx, sy] of [[40, 40, 1, 1], [WIDE - 40, 40, -1, 1], [40, TALL - 40, 1, -1], [WIDE - 40, TALL - 40, -1, -1]]) {
                b.save(); b.translate(x, y); b.scale(sx, sy);
                pressed(b, () => { b.moveTo(4, 92); b.bezierCurveTo(8, 40, 40, 8, 96, 4); }, 2.6);
                b.fillStyle = gilt(b);
                for (let i = 0; i < 7; i++) { const t = i / 6, px = 4 + 92 * t * t + 10 * t * (1 - t), py = 92 - 88 * (1 - (1 - t) ** 2); leafAt(b, px, py, 21 - Math.abs(i - 3) * 1.6, 0.2 + t * 1.5 - 0.75); leafAt(b, px, py, 21 - Math.abs(i - 3) * 1.6, 0.2 + t * 1.5 + 0.95); }
                b.restore();
            }

            // One very large stone, over a quill.
            b.fillStyle = gilt(b);
            for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -0.35 + i * 0.46; leafAt(b, 192 + side * Math.cos(a) * 58, 112 - Math.sin(a) * 50, 34, side * (Math.PI / 2 - a * 0.7)); }
            disc(b, 192, 112, 56, '#8a5c1c'); disc(b, 192, 112, 53, gilt(b)); disc(b, 192, 112, 44, '#0a3626');
            disc(b, 192, 112, 41, round(b, 180, 98, 58, [[0, '#d9ffec'], [0.24, '#4ff0a8'], [0.7, '#12935f'], [1, '#07482f']]));
            pressed(b, () => { b.moveTo(192, 478); b.quadraticCurveTo(200, 440, 226, 414); }, 3);
            b.fillStyle = gilt(b);
            for (let i = 0; i < 8; i++) { leafAt(b, 199 + i * 3.6, 452 - i * 5, 17, 1.35); leafAt(b, 199 + i * 3.6, 452 - i * 5, 15, -0.55); }
        },
    },

    sentiment: {
        ink: '#ffd9b8', room: [90, 152, 204, 142], font: '700',
        paint(b, roll, flat) {
            fill(b, fade(b, [0, 0], [WIDE, TALL], [[0, '#e8604f'], [0.34, '#c02b45'], [0.72, '#8f1738'], [1, '#520a20']]));
            // Velvet, brushed both ways.
            for (let i = 0; i < 5200; i++) { const x = roll() * WIDE, y = roll() * TALL; b.strokeStyle = i % 2 ? 'rgba(255, 170, 170, .09)' : 'rgba(50, 0, 14, .14)'; b.lineWidth = 1; b.beginPath(); b.moveTo(x, y); b.lineTo(x + (roll() - 0.5) * 3, y + 3 + roll() * 6); b.stroke(); }
            for (let i = 0; i < 9; i++) { const x = roll() * WIDE, y = roll() * TALL, r = 60 + roll() * 90; fill(b, round(b, x, y, r, [[0, i % 2 ? 'rgba(255, 150, 150, .13)' : 'rgba(50, 0, 14, .2)'], [1, 'rgba(0, 0, 0, 0)']])); }
            worn(b, 0.5);

            // Roses, sewn on by somebody in a hurry.
            if (flat) {
            const rose = (x, y, r) => { for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 5 + ring; k++) { const turn = k / (5 + ring) * TAU + ring, far = ring * r * 0.27; b.fillStyle = `hsl(${350 + ring * 3}, 82%, ${46 + ring * 9}%)`; b.beginPath(); b.ellipse(x + Math.cos(turn) * far, y + Math.sin(turn) * far, r * 0.3, r * 0.19, turn + 1.57, 0, TAU); b.fill(); } disc(b, x, y, r * 0.17, '#ffd9b0'); };
            b.fillStyle = '#e7c98a';
            for (const [x, y, turn] of [[64, 66, 2.2], [92, 48, 1], [320, 66, -2.2], [292, 48, -1], [40, 100, 2.8], [344, 100, -2.8]]) leafAt(b, x, y, 36, turn);
            rose(58, 58, 34); rose(326, 58, 34); rose(192, 46, 24);
            }

            line(b, 'rgba(255, 214, 160, .85)', 3, () => { b.setLineDash([11, 7]); b.rect(17, 17, WIDE - 34, TALL - 34); });
            b.setLineDash([]);

            // A label, which is only just held on.
            b.save();
            b.shadowColor = 'rgba(40, 0, 10, .6)'; b.shadowBlur = 12; b.shadowOffsetY = 5;
            b.fillStyle = fade(b, [0, 118], [0, 334], [[0, '#7d1230'], [0.5, '#4d0a20'], [1, '#650f29']]);
            b.beginPath();
            for (let i = 0; i <= 80; i++) { const side = Math.floor(i / 20) % 4, t = (i % 20) / 20, w = 272, h = 212, bump = Math.sin(t * Math.PI * 10) ** 2 * 5; b.lineTo(...[[56 + w * t, 120 - bump], [56 + w + bump, 120 + h * t], [56 + w * (1 - t), 120 + h + bump], [56 - bump, 120 + h * (1 - t)]][side]); }
            b.fill();
            b.restore();
            line(b, '#f2b08a', 4, () => b.roundRect(63, 127, 258, 198, 8));
            line(b, 'rgba(255, 214, 180, .5)', 1.4, () => b.roundRect(72, 136, 240, 180, 5));
        },
    },

    radiance: {
        ink: '#8f4a00', room: [82, 214, 220, 128], font: '700',
        paint(b, roll, flat) {
            fill(b, fade(b, [0, 0], [WIDE, TALL], [[0, '#fffdf2'], [0.5, '#fff0c4'], [1, '#f0c465']]));
            for (let i = 0; i < 48; i++) { const turn = i / 48 * TAU, x = 192, y = 40; b.fillStyle = i % 2 ? 'rgba(240, 184, 70, .3)' : 'rgba(255, 255, 255, .55)'; b.beginPath(); b.moveTo(x, y); b.lineTo(x + Math.cos(turn - 0.045) * 640, y + Math.sin(turn - 0.045) * 640); b.lineTo(x + Math.cos(turn + 0.045) * 640, y + Math.sin(turn + 0.045) * 640); b.fill(); }
            for (let i = 0; i < 700; i++) { b.fillStyle = 'rgba(255, 255, 255, .5)'; b.fillRect(roll() * WIDE, roll() * TALL, 1.6, 1.6); }
            worn(b, 0.24);
            pressed(b, () => b.rect(17, 17, WIDE - 34, TALL - 34), 5);
            pressed(b, () => b.rect(27, 27, WIDE - 54, TALL - 54), 1.6);
            fill(b, round(b, 192, 270, 190, [[0, 'rgba(255, 253, 240, .95)'], [0.6, 'rgba(255, 252, 232, .7)'], [1, 'rgba(255, 252, 232, 0)']]));
            if (!flat) return;

            for (let i = 0; i < 24; i++) { const turn = i / 24 * TAU; b.fillStyle = gilt(b); b.beginPath(); b.moveTo(192 + Math.cos(turn - 0.1) * 40, 92 + Math.sin(turn - 0.1) * 40); b.lineTo(192 + Math.cos(turn) * (i % 2 ? 58 : 74), 92 + Math.sin(turn) * (i % 2 ? 58 : 74)); b.lineTo(192 + Math.cos(turn + 0.1) * 40, 92 + Math.sin(turn + 0.1) * 40); b.fill(); }
            disc(b, 192, 92, 37, '#fff6cf');
            pressed(b, () => b.arc(192, 92, 37, 0, TAU), 3);
            for (let i = 0; i < 5; i++) pressed(b, () => b.arc(192, 520, 34 + i * 20, Math.PI * 1.08, Math.PI * 1.92), 3);
        },
    },

    tenebrosity: {
        ink: '#f4f2ff', room: [82, 212, 220, 130], font: '700',
        paint(b, roll, flat) {
            const silver = fade(b, [0, 0], [WIDE, TALL], [[0, '#ffffff'], [0.3, '#8d93b8'], [0.5, '#f2f4ff'], [0.75, '#70759c'], [1, '#e9ecff']]);
            fill(b, fade(b, [0, 0], [WIDE, TALL], [[0, '#1d1a4a'], [0.5, '#0d0b2a'], [1, '#030310']]));
            for (let i = 0; i < 26; i++) { const t = i / 25, x = 330 - t * 290 + roll() * 60, y = 40 + t * 440 + roll() * 60, r = 50 + roll() * 70; fill(b, round(b, x, y, r, [[0, `hsla(${240 + roll() * 60}, 80%, 62%, .16)`], [1, 'rgba(0, 0, 0, 0)']])); }
            for (let i = 0; i < 420; i++) { b.globalAlpha = 0.25 + roll() * 0.75; disc(b, roll() * WIDE, roll() * TALL, 0.4 + roll() ** 5 * 2.6, '#ffffff'); }
            b.globalAlpha = 1;
            worn(b, 0.5);
            pressed(b, () => b.rect(17, 17, WIDE - 34, TALL - 34), 4, silver);
            pressed(b, () => b.rect(27, 27, WIDE - 54, TALL - 54), 1.4, silver);
            fill(b, round(b, 192, 270, 180, [[0, 'rgba(6, 5, 24, .8)'], [0.6, 'rgba(6, 5, 24, .5)'], [1, 'rgba(6, 5, 24, 0)']]));
            if (!flat) return;

            b.save(); b.shadowColor = '#b9b4ff'; b.shadowBlur = 26; b.fillStyle = '#eef0ff'; b.beginPath(); b.arc(192, 96, 48, 0.75, 0.75 + Math.PI * 1.42); b.arc(206, 84, 38, 0.75 + Math.PI * 1.36, 0.8, true); b.fill(); b.restore();
            disc(b, 192, 452, 32, '#02020a');
            pressed(b, () => b.arc(192, 452, 34, 0, TAU), 3, silver);
        },
    },

    dreams: {
        ink: '#4a3aa0', room: [86, 200, 212, 130], font: '700', lean: -0.045,
        paint(b, roll, flat) {
            fill(b, fade(b, [0, 0], [WIDE, TALL], [[0, '#f6e6fb'], [0.25, '#d2f1f4'], [0.5, '#fbeedd'], [0.75, '#d9d0fa'], [1, '#bfe3f2']]));
            for (let i = 0; i < 34; i++) { const x = roll() * WIDE, y = roll() * TALL, r = 40 + roll() * 110; fill(b, round(b, x, y, r, [[0, `hsla(${170 + roll() * 170}, 80%, 84%, .5)`], [1, 'rgba(255, 255, 255, 0)']])); }
            // Shell, with the light going through it in bands.
            for (let i = 0; i < 60; i++) { b.strokeStyle = `hsla(${180 + i * 5}, 70%, 92%, .35)`; b.lineWidth = 2 + roll() * 4; b.beginPath(); for (let x = -10; x <= WIDE + 10; x += 16) b.lineTo(x, i * 10 - 20 + Math.sin(x * 0.014 + i * 0.35) * 22 + Math.sin(x * 0.05 + i) * 3); b.stroke(); }
            worn(b, 0.2);

            if (flat) {
            const cloud = (x, y, s, colour) => { b.fillStyle = colour; for (const [dx, dy, r] of [[-34, 4, 18], [-14, -8, 25], [12, -13, 29], [36, 0, 21], [0, 7, 26]]) { b.beginPath(); b.arc(x + dx * s, y + dy * s, r * s, 0, TAU); b.fill(); } };
            b.save(); b.shadowColor = 'rgba(90, 70, 170, .4)'; b.shadowBlur = 14; b.shadowOffsetY = 5;
            disc(b, 280, 92, 41, '#fff8e2'); cloud(228, 118, 0.92, '#ffffff'); cloud(96, 452, 1.1, '#ffffff'); cloud(292, 478, 0.74, '#f2eaff');
            b.restore();

            // A boat, with nobody rowing it. It is a hat if you turn it over.
            b.fillStyle = '#6a5ab8'; b.beginPath(); b.moveTo(70, 428); b.quadraticCurveTo(100, 466, 142, 426); b.quadraticCurveTo(106, 436, 70, 428); b.fill();
            line(b, '#6a5ab8', 3, () => { b.moveTo(105, 434); b.lineTo(105, 386); });
            b.fillStyle = '#fbc6d6'; b.beginPath(); b.moveTo(108, 388); b.quadraticCurveTo(138, 402, 108, 424); b.fill();
            }

            for (let i = 0; i < 22; i++) { const x = 24 + roll() * (WIDE - 48), y = i % 2 ? 24 + roll() * 130 : 390 + roll() * 126; b.save(); b.translate(x, y); b.rotate(roll()); b.fillStyle = '#ffffff'; const r = 3 + roll() * 6; b.beginPath(); for (let k = 0; k < 8; k++) b.lineTo(Math.cos(k / 8 * TAU) * (k % 2 ? r * 0.3 : r), Math.sin(k / 8 * TAU) * (k % 2 ? r * 0.3 : r)); b.fill(); b.restore(); }
            line(b, 'rgba(126, 108, 206, .75)', 3, () => { for (let i = 0; i <= 120; i++) { const t = i / 120 * TAU, c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.93; b.lineTo(192 + c * k * 168 + Math.sin(t * 9) * 4, 270 + s * k * 246 + Math.cos(t * 7) * 4); } });
            fill(b, round(b, 192, 270, 178, [[0, 'rgba(255, 255, 255, .85)'], [0.62, 'rgba(255, 255, 255, .5)'], [1, 'rgba(255, 255, 255, 0)']]));
        },
    },

    time: {
        ink: '#dff3ff', room: [88, 94, 208, 106], font: '700',
        paint(b, roll, flat) {
            fill(b, fade(b, [0, 0], [WIDE, TALL], [[0, '#3f7ad6'], [0.4, '#1d4a9c'], [1, '#0a1f52']]));
            // Engine turning, under the enamel.
            for (let i = 0; i < 46; i++) line(b, i % 2 ? 'rgba(170, 214, 255, .16)' : 'rgba(0, 8, 40, .2)', 1.6, () => { const turn = i / 46 * TAU; for (let k = 0; k < 40; k++) { const r = k * 11, a = turn + Math.sin(k * 0.34) * 0.16; b.lineTo(192 + Math.cos(a) * r, 378 + Math.sin(a) * r); } });
            worn(b, 0.5);
            pressed(b, () => b.rect(18, 18, WIDE - 36, TALL - 36), 9);
            if (flat) for (const [x, y] of [[30, 30], [WIDE - 30, 30], [30, TALL - 30], [WIDE - 30, TALL - 30], [30, 270], [WIDE - 30, 270]]) { disc(b, x, y, 10, '#8a5c1c'); disc(b, x - 1, y - 1.5, 8, gilt(b)); line(b, '#6a4412', 2.4, () => { b.moveTo(x - 5, y + 4); b.lineTo(x + 5, y - 5); }); }

            // A plate, held on with rather more care than the last one.
            b.save(); b.shadowColor = 'rgba(0, 0, 20, .65)'; b.shadowBlur = 12; b.shadowOffsetY = 5;
            b.fillStyle = fade(b, [60, 62], [324, 232], [[0, '#ffe9b0'], [0.3, '#d8a548'], [0.55, '#f9dc98'], [1, '#b67f2c']]);
            b.beginPath(); b.roundRect(54, 62, 276, 170, 20); b.fill(); b.restore();
            b.fillStyle = fade(b, [0, 74], [0, 222], [[0, '#16305f'], [0.5, '#0a1a3c'], [1, '#0e2450']]);
            b.beginPath(); b.roundRect(66, 74, 252, 146, 12); b.fill();
            b.save(); b.beginPath(); b.roundRect(66, 74, 252, 146, 12); b.clip();
            fill(b, round(b, 192, 147, 150, [[0, 'rgba(90, 190, 255, .34)'], [0.7, 'rgba(60, 140, 240, .1)'], [1, 'rgba(0, 0, 0, 0)']]));
            b.fillStyle = 'rgba(200, 232, 255, .07)'; b.beginPath(); b.moveTo(66, 74); b.lineTo(178, 74); b.lineTo(112, 220); b.lineTo(66, 220); b.fill();
            b.restore();
            line(b, 'rgba(70, 40, 6, .8)', 2.4, () => b.roundRect(66, 74, 252, 146, 12));

            if (!flat) return;

            // The works, with a face over some of them.
            const gear = (x, y, r, teeth, colour, start = 0) => { b.save(); b.shadowColor = 'rgba(0, 0, 20, .7)'; b.shadowBlur = 8; b.shadowOffsetY = 3; b.fillStyle = colour; b.beginPath(); for (let i = 0; i < teeth * 4; i++) { const a = start + i / (teeth * 4) * TAU, far = i % 4 < 2 ? r : r * 0.85; b.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); } b.closePath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.moveTo(x + Math.cos(a) * r * 0.5 + r * 0.19, y + Math.sin(a) * r * 0.5); b.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.19, 0, TAU, true); } b.fill(); b.restore(); disc(b, x, y, r * 0.16, '#6a4412'); };
            gear(104, 444, 52, 15, '#c08a34'); gear(286, 456, 42, 12, '#9fb2c4', 0.1); gear(292, 318, 34, 11, '#d8a548', 0.2); gear(92, 322, 28, 10, '#9fb2c4');
            disc(b, 192, 378, 90, gilt(b)); disc(b, 192, 378, 81, '#0c2458'); disc(b, 192, 378, 77, '#f8f1dc');
            for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, long = i % 5 ? 5 : 13; line(b, '#1b2a55', i % 5 ? 1.4 : 4, () => { b.moveTo(192 + Math.cos(a) * 71, 378 + Math.sin(a) * 71); b.lineTo(192 + Math.cos(a) * (71 - long), 378 + Math.sin(a) * (71 - long)); }); }
            b.lineCap = 'round';
            line(b, '#1b2a55', 7, () => { b.moveTo(192, 378); b.lineTo(192 - 24, 378 - 28); });
            line(b, '#1b2a55', 4.4, () => { b.moveTo(192, 378); b.lineTo(192 + 26, 378 - 49); });
            line(b, '#c02f2f', 2, () => { b.moveTo(192 - 10, 378 - 16); b.lineTo(192 + 38, 378 + 50); });
            disc(b, 192, 378, 6, '#c08a34');
        },
    },

    primordiality: {
        ink: '#e9ffc4', room: [104, 204, 176, 132], font: '700',
        paint(b, roll, flat) {
            fill(b, fade(b, [0, 0], [WIDE, TALL], [[0, '#7b5836'], [0.5, '#573a21'], [1, '#2f1e11']]));
            // Bark, in long plates.
            for (let i = 0; i < 150; i++) { const x = roll() * WIDE, y = roll() * TALL, w = 12 + roll() * 26, h = 50 + roll() * 130, l = 18 + roll() * 20; b.fillStyle = `hsla(${24 + roll() * 12}, 38%, ${l}%, .75)`; b.beginPath(); b.moveTo(x, y); b.bezierCurveTo(x + w, y + h * 0.2, x + w * 0.7, y + h * 0.7, x + w * 0.2, y + h); b.bezierCurveTo(x - w * 0.5, y + h * 0.7, x - w * 0.6, y + h * 0.3, x, y); b.fill(); line(b, 'rgba(14, 7, 2, .6)', 2.2, () => { b.moveTo(x, y); b.bezierCurveTo(x + w, y + h * 0.2, x + w * 0.7, y + h * 0.7, x + w * 0.2, y + h); }); line(b, 'rgba(214, 172, 120, .2)', 1.4, () => { b.moveTo(x - 3, y + 4); b.bezierCurveTo(x - w * 0.6, y + h * 0.3, x - w * 0.5, y + h * 0.7, x + w * 0.1, y + h); }); }
            worn(b, 0.45);

            // Where it was cut, so that somebody could write on it.
            b.save(); b.shadowColor = 'rgba(0, 0, 0, .7)'; b.shadowBlur = 12;
            const slab = (k) => { b.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; b.lineTo(192 + Math.cos(a) * (142 * k + Math.sin(a * 3 + 1) * 5), 270 + Math.sin(a) * (122 * k + Math.cos(a * 4) * 5)); } };
            slab(1.06); b.fillStyle = '#c79a5a'; b.fill(); b.restore();
            slab(1); b.fillStyle = round(b, 186, 268, 150, [[0, '#3a2a14'], [0.6, '#2a1c0c'], [1, '#170e05']]); b.fill();
            for (let i = 1; i < 9; i++) { slab(i / 9); b.strokeStyle = 'rgba(214, 160, 90, .13)'; b.lineWidth = 1.6; b.stroke(); }

            // Moss, ferns and somebody small.
            for (let i = 0; i < 520; i++) { const corner = i % 3, x = corner === 0 ? roll() ** 2 * 170 : corner === 1 ? WIDE - roll() ** 2 * 150 : roll() * WIDE, y = corner === 0 ? roll() ** 2 * 120 : corner === 1 ? TALL - roll() ** 1.6 * 130 : TALL - roll() ** 3 * 60; disc(b, x, y, 2 + roll() * 6.5, `hsla(${82 + roll() * 34}, ${46 + roll() * 20}%, ${24 + roll() * 28}%, .85)`); }
            if (!flat) return;

            const fern = (x, y, long, turn) => { b.save(); b.translate(x, y); b.rotate(turn); line(b, '#9cc257', 2.4, () => { b.moveTo(0, 0); b.quadraticCurveTo(10, -long * 0.6, 0, -long); }); b.fillStyle = '#7fae45'; for (let i = 1; i < 11; i++) { const t = i / 11; leafAt(b, 9 * Math.sin(t * 2.4) * 0.9, -long * t, (1 - t) * long * 0.33 + 5, 1.15); leafAt(b, 9 * Math.sin(t * 2.4) * 0.9, -long * t, (1 - t) * long * 0.33 + 5, -1.15); } b.restore(); };
            fern(60, 540, 128, 0.32); fern(26, 536, 96, -0.1); fern(338, 6, 112, Math.PI - 0.5); fern(362, 20, 84, Math.PI + 0.1);

            // Amber, with something in it that was in the way at the time.
            b.save(); b.shadowColor = 'rgba(255, 170, 40, .8)'; b.shadowBlur = 22; disc(b, 300, 446, 31, round(b, 290, 434, 42, [[0, '#fff0a8'], [0.4, '#ffb53a'], [1, '#a8500c']])); b.restore();
            line(b, 'rgba(70, 26, 4, .85)', 2, () => { b.ellipse(300, 448, 5, 10, 0.5, 0, TAU); for (const s of [-1, 1]) for (const k of [-5, 0, 5]) { b.moveTo(300, 448 + k); b.lineTo(300 + s * 13, 448 + k * 2.1); } });
            disc(b, 289, 434, 6, 'rgba(255, 255, 255, .8)');
        },
    },
};

/* ---------------- tooling ---------------- */

/* The fine work, which takes longer than the rest of the book. Some of it is
   filled in with metal, and some is only pressed into the cover, where you
   find it with your thumb. `out` is a part that has something else over it. */
const TOOLS = {
    sagacity:      { metal: ['#fff0b4', '#c78d30', '#ffe9a0'], small: 'leaf', ground: 'eye', ring: 24 },
    sentiment:     { metal: ['#ffe3cc', '#d97f62', '#ffc9ab'], small: 'heart', ground: 'rose', ring: 0, out: [50, 112, 284, 228] },
    radiance:      { metal: ['#fff3b8', '#cf8f26', '#ffe08a'], small: 'ray', ground: 'sun', ring: 32 },
    tenebrosity:   { metal: ['#ffffff', '#7f86b4', '#dfe3ff'], small: 'moon', ground: 'star', ring: 28 },
    dreams:        { metal: ['#a48df2', '#6f5cc8', '#5fb6cc'], small: 'wave', ground: 'shell', ring: 0 },
    time:          { metal: ['#ffe9a6', '#b67c26', '#ffdf93'], small: 'tick', ground: 'cog', ring: 0, out: [50, 68, 284, 186] },
    primordiality: { metal: ['#ffd9a0', '#8f5a26', '#e8b46a'], small: 'knot', ground: null, ring: 0, slab: true },
};

/* One small thing, about sixteen across, to be repeated. */
const SMALL = {
    leaf(b) { b.moveTo(-9, 4); b.quadraticCurveTo(0, -3, 9, 4); for (const x of [-5, 0, 5]) { b.moveTo(x, 1); b.quadraticCurveTo(x - 5, -4, x - 1, -8); b.quadraticCurveTo(x + 3, -4, x, 1); } },
    heart(b) { b.moveTo(0, 6); b.bezierCurveTo(-11, -2, -5, -9, 0, -3); b.bezierCurveTo(5, -9, 11, -2, 0, 6); b.moveTo(-11, 3); b.quadraticCurveTo(-7, 7, -4, 5); b.moveTo(11, 3); b.quadraticCurveTo(7, 7, 4, 5); },
    ray(b) { b.moveTo(-9, 5); b.lineTo(-5, -7); b.lineTo(-1, 5); b.moveTo(1, 5); b.lineTo(4, -3); b.lineTo(7, 5); b.moveTo(-10, 6.5); b.lineTo(10, 6.5); },
    moon(b) { b.arc(-2, 0, 6.4, 0.7, 5.6); b.moveTo(3, 4); b.quadraticCurveTo(-2, 0, 3, -4.2); b.moveTo(9, -3); b.lineTo(9, 3); b.moveTo(6.4, 0); b.lineTo(11.6, 0); },
    wave(b) { b.moveTo(-11, 5); b.bezierCurveTo(-7, -9, 5, -9, 4, 0); b.bezierCurveTo(3, 5, -3, 3, -1, -1); b.moveTo(4, 5); b.quadraticCurveTo(8, 7, 11, 5); },
    tick(b) { for (let i = -2; i < 3; i++) { b.moveTo(i * 4.2, 6); b.lineTo(i * 4.2, i ? 1 : -6); } b.moveTo(-10, 6.6); b.lineTo(10, 6.6); },
    knot(b) { b.moveTo(-11, 0); b.bezierCurveTo(-4, -9, 4, 9, 11, 0); b.moveTo(-11, 0); b.bezierCurveTo(-4, 9, 4, -9, 11, 0); },
    eye(b) { b.moveTo(-9, 0); b.quadraticCurveTo(0, -8, 9, 0); b.quadraticCurveTo(0, 8, -9, 0); b.moveTo(2.6, 0); b.arc(0, 0, 2.6, 0, TAU); },
    rose(b) { b.arc(0, 0, 2.2, 0, TAU); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); b.arc(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 3.8, a, a + TAU); } },
    sun(b) { b.arc(0, 0, 3.4, 0, TAU); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.moveTo(Math.cos(a) * 5.4, Math.sin(a) * 5.4); b.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); } },
    star(b) { for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU - Math.PI / 2, r = i % 2 ? 2.4 : 8.5; b[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } },
    shell(b) { for (let i = 0; i < 5; i++) { const a = Math.PI * (1.12 + i * 0.19); b.moveTo(0, 6); b.lineTo(Math.cos(a) * 9, 5 + Math.sin(a) * 11); } b.moveTo(9, 2); b.arc(0, 5, 9.5, -0.3, -Math.PI + 0.3, true); },
    cog(b) { for (let i = 0; i <= 32; i++) { const a = i / 32 * TAU, r = i % 4 < 2 ? 8.4 : 6.4; b[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } b.moveTo(3, 0); b.arc(0, 0, 3, 0, TAU); },
};

/* A curl that goes in on itself, with a bud at the end of it. */
function curl(b, x, y, r, from, way, turns = 1.35) { for (let i = 0; i <= 34; i++) { const t = i / 34, a = from + way * t * turns * TAU, k = r * (1 - t * 0.86); b[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } }

/* `foil` and `blind` are how to draw each of the two sorts of line. */
function tooling(b, nation, foil, blind) {
    const { small, ground, ring, out, slab } = TOOLS[nation], cut = (draw, wide, how) => how(draw, wide);
    b.lineCap = b.lineJoin = 'round';
    b.save();

    // Round whatever is already there.
    if (out || slab) { b.beginPath(); b.rect(0, 0, WIDE, TALL); if (out) b.rect(...out); else b.ellipse(192, 270, 156, 135, 0, 0, TAU); b.clip('evenodd'); }

    const place = (x, y, turn, size, draw, wide, how) => { b.save(); b.translate(x, y); b.rotate(turn); b.scale(size, size); cut(() => draw(b), wide / size, how); b.restore(); };

    // All over the cloth, in rows that lean on each other.
    if (ground) for (let row = 0; row < 15; row++) for (let n = 0; n < 9; n++) {
        const x = 34 + n * 40 + (row % 2) * 20, y = 34 + row * 34;
        if (x > WIDE - 30 || y > TALL - 24) continue;

        place(x, y, 0, 0.82, SMALL[ground], 1.3, blind);
        cut(() => { b.moveTo(x - 20, y); b.quadraticCurveTo(x - 9, y - 6, x, y - 17); b.moveTo(x + 20, y); b.quadraticCurveTo(x + 9, y - 6, x, y - 17); }, 0.9, blind);
    }

    // A band of something small, between two lines and two more.
    const inset = 47, across = Math.round((WIDE - inset * 2 - 70) / 23), down = Math.round((TALL - inset * 2 - 70) / 23);
    for (const gap of [37.5, 57.5]) cut(() => b.roundRect(gap, gap, WIDE - gap * 2, TALL - gap * 2, 7), 1.5, foil);
    cut(() => b.roundRect(61.5, 61.5, WIDE - 123, TALL - 123, 5), 0.8, foil);
    for (let i = 0; i <= across; i++) for (const side of [0, 1]) place(inset + 35 + i * (WIDE - inset * 2 - 70) / across, side ? TALL - inset : inset, side ? Math.PI : 0, 0.8, SMALL[small], 1.25, foil);
    for (let i = 0; i <= down; i++) for (const side of [0, 1]) place(side ? WIDE - inset : inset, inset + 35 + i * (TALL - inset * 2 - 70) / down, side ? Math.PI / 2 : -Math.PI / 2, 0.8, SMALL[small], 1.25, foil);

    // Corners, where there is room to show off.
    for (const [x, y, sx, sy] of [[62, 62, 1, 1], [WIDE - 62, 62, -1, 1], [62, TALL - 62, 1, -1], [WIDE - 62, TALL - 62, -1, -1]]) {
        b.save();
        b.translate(x, y);
        b.scale(sx, sy);
        cut(() => { b.moveTo(3, 78); b.bezierCurveTo(3, 40, 40, 3, 78, 3); }, 2.2, foil);
        cut(() => { b.moveTo(6, 96); b.bezierCurveTo(10, 62, 24, 52, 30, 30); b.moveTo(96, 6); b.bezierCurveTo(62, 10, 52, 24, 30, 30); }, 1.3, foil);
        cut(() => { curl(b, 20, 20, 13, 0.8, 1); curl(b, 46, 40, 12, 3.6, -1); curl(b, 40, 46, 0.1, 0, 1); }, 1.6, foil);
        cut(() => { curl(b, 71, 19, 10, 2.6, 1); curl(b, 19, 71, 10, 2.1, -1); }, 1.3, foil);
        cut(() => { curl(b, 100, 13, 6, 3, -1); curl(b, 13, 100, 6, 1.7, 1); }, 1.1, foil);
        for (const [u, v, r] of [[58, 58, 2.4], [66, 50, 1.6], [50, 66, 1.6], [74, 42, 1.1], [42, 74, 1.1], [112, 8, 1.5], [8, 112, 1.5]]) cut(() => b.arc(u, v, r, 0, TAU), r * 0.9, foil);
        place(30, 30, -Math.PI / 4, 1.1, SMALL[small], 1.2, foil);
        b.restore();
    }

    // Behind the title: a wheel, for anybody who holds it up to the lamp.
    if (ring) {
        for (const [r, wide] of [[132, 1.6], [126, 0.8], [104, 0.8], [98, 1.4]]) cut(() => b.arc(192, 270, r, 0, TAU), wide, blind);
        for (let i = 0; i < ring; i++) { const a = i / ring * TAU; place(192 + Math.cos(a) * 115, 270 + Math.sin(a) * 115, a + Math.PI / 2, 0.86, SMALL[small], 1.4, blind); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; cut(() => { b.moveTo(192 + Math.cos(a) * 96, 270 + Math.sin(a) * 96); b.quadraticCurveTo(192 + Math.cos(a + 0.5) * 60, 270 + Math.sin(a + 0.5) * 60, 192 + Math.cos(a + 1.05) * 96, 270 + Math.sin(a + 1.05) * 96); }, 1, blind); }
    }

    // And one over the top of it, and one below.
    for (const side of [1, -1]) {
        b.save();
        b.translate(192, side > 0 ? 62 : TALL - 62);
        b.scale(1, side);
        cut(() => { b.moveTo(-60, 2); b.quadraticCurveTo(-30, 2, -22, 14); b.quadraticCurveTo(-10, 30, 0, 32); b.quadraticCurveTo(10, 30, 22, 14); b.quadraticCurveTo(30, 2, 60, 2); }, 1.8, foil);
        cut(() => { curl(b, -34, 13, 8, 5, 1); curl(b, 34, 13, 8, 4.4, -1); }, 1.3, foil);
        place(0, 15, 0, 1.15, SMALL[small], 1.3, foil);
        b.restore();
    }

    b.restore();
}

const reliefs = new Map();

/* The same lines, for the light to find. How deep they are is in the red, and
   whether there is metal in them is in the green. */
export function relief(nation) {
    if (reliefs.has(nation)) return reliefs.get(nation);

    const made = canvasOf(Math.round(WIDE * SHARP), Math.round(TALL * SHARP)), b = made.getContext('2d');
    b.scale(SHARP, SHARP);
    fill(b, '#000000');
    b.globalCompositeOperation = 'lighter';
    tooling(b, nation, (draw, wide) => { line(b, 'rgba(90, 0, 0, 1)', wide + 1.6, draw); line(b, 'rgba(165, 255, 0, 1)', wide, draw); }, (draw, wide) => line(b, 'rgba(120, 0, 0, 1)', wide, draw));
    reliefs.set(nation, made);
    return made;
}

const bare = new Map();

/* The binding with nothing written on it. There are three of each, so that
   two side by side are not the same. */
function blank(nation, i, flat) {
    const key = `${nation} ${i % 3} ${flat}`;

    if (!bare.has(key)) {
        const made = canvasOf(Math.round(WIDE * SHARP), Math.round(TALL * SHARP)), b = made.getContext('2d');
        b.scale(SHARP, SHARP);
        BINDINGS[nation].paint(b, dice(4021 + (i % 3) * 977 + nation.length * 131), flat);

        const { metal } = TOOLS[nation], leaf = fade(b, [0, 0], [WIDE, TALL], [[0, metal[0]], [0.2, metal[1]], [0.42, metal[2]], [0.6, metal[1]], [0.8, metal[0]], [1, metal[1]]]);
        tooling(b, nation, (draw, wide) => pressed(b, draw, wide, leaf), (draw, wide) => { b.save(); b.translate(0, -0.7); line(b, 'rgba(0, 0, 0, .3)', wide, draw); b.restore(); b.save(); b.translate(0, 0.6); line(b, 'rgba(255, 255, 255, .15)', wide, draw); b.restore(); });
        bare.set(key, made);
    }

    return bare.get(key);
}

/* Puts a title in a box, as large as it will go. `gone` is which of its
   words the Ink has had. */
function lettered(b, title, [x, y, w, h], ink, lean = 0, gone = [], bare_ = false) {
    const words = title.split(' '), pale = parseInt(ink.slice(1, 3), 16) > 128;
    let size = 56, lines = [];

    for (; size > 20; size -= 2) {
        b.font = `700 ${size}px Alegreya, Georgia, serif`;
        lines = [[]];

        for (const [i, word] of words.entries()) {
            const last = lines.at(-1);
            if (last.length && b.measureText([...last.map((one) => one.word), word].join(' ')).width > w) lines.push([{ word, i }]);
            else last.push({ word, i });
        }

        if (lines.length * size * 1.02 <= h && lines.every((one) => b.measureText(one.map(({ word }) => word).join(' ')).width <= w)) break;
    }

    b.save();
    b.translate(x + w / 2, y + h / 2);
    b.rotate(lean);
    b.textBaseline = 'middle';

    lines.forEach((one, n) => {
        const at = (n - (lines.length - 1) / 2) * size * 1.02 + size * 0.04;
        let along = -b.measureText(one.map(({ word }) => word).join(' ')).width / 2;

        for (const { word, i } of one) {
            const wide = b.measureText(word).width;
            if (bare_ && gone.includes(i)) { along += wide + b.measureText(' ').width; continue; }
            if (!bare_) { b.fillStyle = pale ? 'rgba(0, 0, 0, .55)' : 'rgba(255, 255, 255, .4)'; b.fillText(word, along, at + (pale ? -2 : 2)); }
            b.fillStyle = ink;
            b.fillText(word, along, at);
            if (gone.includes(i)) blot(b, along + wide / 2, at - size * 0.04, wide * 0.6 + 7, size * 0.44, i + title.length);
            along += wide + b.measureText(' ').width;
        }
    });

    b.restore();
}

/* Ink, where a word was, and running. */
function blot(b, x, y, wide, tall, seed) {
    const roll = dice(311 + seed * 7919);
    b.fillStyle = '#07060f';
    b.beginPath();
    for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU, c = Math.cos(a), s = Math.sin(a), out = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25; b.lineTo(x + c * out * wide * (1 + Math.sin(a * 5 + seed) * 0.05), y + s * out * tall * (1 + Math.cos(a * 7 + seed) * 0.12)); }
    b.fill();

    for (let i = 0; i < 3; i++) {
        const at = x + (roll() - 0.5) * wide * 1.5, long = tall * (1.3 + roll() * 1.9);
        b.fillRect(at - 1.8, y, 3.6, long);
        disc(b, at, y + long, 4, '#07060f');
    }

    disc(b, x - wide * 0.6, y - tall * 0.42, tall * 0.13, 'rgba(150, 130, 220, .55)');
}

/* The front of a book, painted on to `into`. */
export function front(into, nation, title, i = 0, gone = [], flat = true) {
    const b = into.getContext('2d'), { ink, room, lean } = BINDINGS[nation];
    into.width = Math.round(WIDE * SHARP);
    into.height = Math.round(TALL * SHARP);
    b.scale(SHARP, SHARP);
    b.drawImage(blank(nation, i, flat), 0, 0, WIDE, TALL);
    lettered(b, title, room, ink, lean, gone);
    return into;
}

/* Only the title: the letters in red, and the light that comes off them in green. */
export function glyphs(into, nation, title, gone = []) {
    const b = into.getContext('2d'), { room, lean } = BINDINGS[nation], write = (colour) => lettered(b, title, room, colour, lean, gone, true);
    [into.width, into.height] = [WIDE, TALL];
    fill(b, '#000000');
    b.globalCompositeOperation = 'lighter';

    // A shadow is the only blur that every browser has, so the words themselves are kept off the page.
    b.save();
    b.translate(-WIDE * 3, 0);
    b.shadowOffsetX = WIDE * 3;
    for (const [colour, wide] of [['#00ff00', 26], ['#00ff00', 26], ['#009000', 8]]) { b.shadowColor = colour; b.shadowBlur = wide; write('#ffffff'); }
    b.restore();

    write('#ff0000');
    return into;
}


/* ---------------- a sign for each ---------------- */

/* What is over each gate, for when there is no room for a whole book. */
export function sign(canvas, nation) {
    const b = canvas.getContext('2d'), s = canvas.width / 100, line = (...points) => { b.beginPath(); points.forEach(([x, y]) => b.lineTo(x, y)); b.stroke(); }, ring = (x, y, r, from = 0, to = 7) => { b.beginPath(); b.arc(x, y, r, from, to); };
    b.clearRect(0, 0, canvas.width, canvas.height);
    b.save();
    b.scale(s, s);
    b.translate(50, 50);
    b.strokeStyle = b.fillStyle = '#ffffff';
    b.lineWidth = 6;
    b.lineCap = b.lineJoin = 'round';

    ({
        sagacity() { b.beginPath(); b.moveTo(-20, 22); b.bezierCurveTo(-34, -8, -4, -34, 32, -38); b.bezierCurveTo(34, -6, 12, 22, -14, 20); b.fill(); line([-34, 38], [-16, 16]); b.save(); b.globalCompositeOperation = 'destination-out'; b.lineWidth = 3.4; line([-22, 24], [16, -20]); b.restore(); },
        sentiment() { b.beginPath(); b.moveTo(0, 32); b.bezierCurveTo(-54, -4, -28, -44, 0, -16); b.bezierCurveTo(28, -44, 54, -4, 0, 32); b.fill(); },
        radiance() { ring(0, 0, 16); b.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; line([Math.cos(a) * 26, Math.sin(a) * 26], [Math.cos(a) * 38, Math.sin(a) * 38]); } },
        tenebrosity() { b.beginPath(); b.arc(0, 0, 32, 0.9, Math.PI * 2 - 0.3); b.arc(13, -7, 25, -0.35, 1.05, true); b.fill(); },
        dreams() { b.beginPath(); b.arc(-19, 10, 16, 1.57, 4.9); b.arc(1, -9, 21, 3.7, 6); b.arc(23, 10, 16, 4.9, 7.85); b.closePath(); b.fill(); },
        time() { ring(0, 0, 32); b.stroke(); line([0, -19], [0, 0], [13, 9]); },
        primordiality() { line([0, 38], [0, -6]); for (const k of [-1, 1]) { b.beginPath(); b.moveTo(0, 14); b.bezierCurveTo(k * 8, -14, k * 28, -18, k * 36, -16); b.bezierCurveTo(k * 34, 6, k * 18, 18, 0, 14); b.fill(); } b.beginPath(); b.moveTo(0, -2); b.bezierCurveTo(-18, -18, -10, -34, 0, -42); b.bezierCurveTo(10, -34, 18, -18, 0, -2); b.fill(); },
        keep() { line([-26, 26], [-26, -30], [24, -30], [24, 26], [-26, 26]); b.beginPath(); b.moveTo(-6, -30); b.lineTo(-6, 6); b.lineTo(3, -3); b.lineTo(12, 6); b.lineTo(12, -30); b.fill(); },
    })[nation]?.();

    b.restore();
}
