/* ============================================================
   The seven emblems, and the one that belongs to the god of wisdom.

   Each has a glyph in the middle and a ring of its own around it.
   They are drawn inside a circle one unit wide, so the same drawing
   works as a halo, a pattern on cloth, or a small button.
   ============================================================ */

const TAU = Math.PI * 2;

/* What each stands for, and the colour of its light. */
export const EMBLEMS = {
    medic:     { name: 'The Mending Moth',  means: 'What is broken can still be carried', light: '#8dffcb' },
    resource:  { name: 'The Seven Seeds',   means: 'Everything ripens, and then it falls', light: '#ffd873' },
    priestess: { name: 'The Lone Flame',    means: 'One light is enough to choose by', light: '#fff1c4' },
    law:       { name: 'The Level Line',    means: 'Neither side is lifted',           light: '#bff4ff' },
    guardian:  { name: 'The Closed Book',   means: 'What is kept is not lost',         light: '#5dffb0' },
    warrior:   { name: 'The Held Door',     means: 'Nothing gets past',                light: '#d8ff5e' },
    leader:    { name: 'The Seven Branches', means: 'Seven hands, and one root',       light: '#ffe08a' },
    wisdom:    { name: 'The Open Page',     means: 'There is always one more line',    light: '#d9fff0' },
};

const line = (b, wide, path) => { b.lineWidth = wide; b.beginPath(); path(); b.stroke(); };
const round = (b, x, y, r) => { b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); };
const about = (b, many, draw, from = 0) => { for (let i = 0; i < many; i++) { b.save(); b.rotate(from + i / many * TAU); draw(i); b.restore(); } };
const leaf = (b, y, long, wide, full = true) => { b.beginPath(); b.moveTo(0, y); b.quadraticCurveTo(wide, y - long * 0.45, 0, y - long); b.quadraticCurveTo(-wide, y - long * 0.45, 0, y); if (full) b.fill(); else b.stroke(); };
const twice = (b, draw) => { for (const side of [1, -1]) { b.save(); b.scale(side, 1); draw(); b.restore(); } };

const glyphs = {
    medic(b) {
        twice(b, () => {
            line(b, 0.045, () => { b.moveTo(0.03, 0.02); b.bezierCurveTo(0.16, -0.3, 0.42, -0.46, 0.56, -0.4); b.bezierCurveTo(0.54, -0.2, 0.42, 0, 0.05, 0.08); });
            line(b, 0.045, () => { b.moveTo(0.05, 0.1); b.bezierCurveTo(0.3, 0.1, 0.4, 0.2, 0.32, 0.32); b.bezierCurveTo(0.27, 0.42, 0.34, 0.5, 0.4, 0.6); b.bezierCurveTo(0.2, 0.52, 0.12, 0.34, 0.04, 0.2); });
            line(b, 0.028, () => { b.moveTo(0.02, -0.16); b.quadraticCurveTo(0.05, -0.36, 0.2, -0.46); });
            round(b, 0.36, -0.24, 0.055);
        });
        b.beginPath(); b.moveTo(0, -0.2); b.quadraticCurveTo(0.12, 0.12, 0, 0.26); b.quadraticCurveTo(-0.12, 0.12, 0, -0.2); b.fill();
    },

    resource(b) {
        line(b, 0.05, () => { b.moveTo(0, 0.5); b.lineTo(0, -0.1); });
        for (const [y, s] of [[0.3, 1], [0.08, 0.86]]) twice(b, () => { b.save(); b.translate(0, y); b.rotate(0.95); leaf(b, 0, 0.42 * s, 0.17 * s); b.restore(); });
        leaf(b, -0.1, 0.42, 0.17);
        twice(b, () => { round(b, 0.3, -0.34, 0.055); round(b, 0.46, -0.1, 0.045); round(b, 0.2, 0.5, 0.045); });
        round(b, 0, 0.56, 0.05);
    },

    priestess(b) {
        b.beginPath(); b.moveTo(0, -0.52); b.bezierCurveTo(0.08, -0.3, 0.24, -0.16, 0.2, 0.06); b.bezierCurveTo(0.17, 0.24, -0.17, 0.24, -0.2, 0.06); b.bezierCurveTo(-0.22, -0.1, -0.06, -0.24, 0, -0.52); b.fill();
        line(b, 0.045, () => { b.arc(0, 0.06, 0.46, 0.35, Math.PI - 0.35); });
        line(b, 0.04, () => { b.moveTo(0, 0.24); b.lineTo(0, 0.42); });
        twice(b, () => { round(b, 0.4, -0.12, 0.035); round(b, 0.3, -0.32, 0.028); });
    },

    law(b) {
        line(b, 0.045, () => { b.moveTo(0, -0.5); b.lineTo(0, 0.42); b.moveTo(-0.24, 0.46); b.lineTo(0.24, 0.46); });
        line(b, 0.055, () => { b.moveTo(-0.5, -0.24); b.lineTo(0.5, -0.24); });
        twice(b, () => { line(b, 0.026, () => { b.moveTo(0.46, -0.24); b.lineTo(0.3, 0.1); b.moveTo(0.46, -0.24); b.lineTo(0.62, 0.1); }); b.beginPath(); b.arc(0.46, 0.09, 0.17, 0, Math.PI); b.fill(); });
        b.save(); b.translate(0, -0.5); b.rotate(Math.PI / 4); b.fillRect(-0.06, -0.06, 0.12, 0.12); b.restore();
    },

    guardian(b) {
        twice(b, () => {
            line(b, 0.045, () => { b.moveTo(0.1, -0.12); b.bezierCurveTo(0.3, -0.24, 0.36, -0.4, 0.34, -0.62); b.moveTo(0.27, -0.27); b.quadraticCurveTo(0.44, -0.3, 0.54, -0.44); b.moveTo(0.2, -0.2); b.quadraticCurveTo(0.17, -0.36, 0.2, -0.5); });
        });
        b.save();
        line(b, 0.05, () => { b.rect(-0.3, -0.06, 0.6, 0.58); });
        line(b, 0.035, () => { b.moveTo(-0.2, -0.06); b.lineTo(-0.2, 0.52); });
        b.restore();
        round(b, 0.05, 0.17, 0.075);
        b.beginPath(); b.moveTo(0.05, 0.17); b.lineTo(0.11, 0.36); b.lineTo(-0.01, 0.36); b.fill();
    },

    warrior(b) {
        line(b, 0.055, () => { b.moveTo(0, 0.6); b.lineTo(0, -0.3); });
        b.beginPath(); b.moveTo(0, -0.66); b.lineTo(0.12, -0.36); b.lineTo(0, -0.24); b.lineTo(-0.12, -0.36); b.fill();
        twice(b, () => {
            line(b, 0.05, () => { b.moveTo(0.14, 0.46); b.lineTo(0.14, -0.08); b.quadraticCurveTo(0.42, -0.1, 0.44, 0.12); b.lineTo(0.44, 0.46); b.closePath(); });
            line(b, 0.035, () => { b.moveTo(0.14, 0.18); b.lineTo(0.44, 0.18); });
            b.save(); b.translate(0.2, -0.22); b.rotate(1.05); leaf(b, 0, 0.3, 0.1); b.restore();
        });
    },

    leader(b) {
        about(b, 7, () => { line(b, 0.045, () => { b.moveTo(0, -0.12); b.quadraticCurveTo(0.07, -0.3, 0, -0.46); }); leaf(b, -0.42, 0.24, 0.1); });
        round(b, 0, 0, 0.13);
    },

    /* An open book that is also an eye. */
    wisdom(b) {
        twice(b, () => {
            line(b, 0.05, () => { b.moveTo(0, -0.3); b.quadraticCurveTo(0.3, -0.42, 0.62, 0); b.quadraticCurveTo(0.3, 0.34, 0, 0.4); });
            for (const y of [-0.12, 0.02, 0.16]) line(b, 0.024, () => { b.moveTo(0.27, y); b.lineTo(0.42 - Math.abs(y - 0.02) * 0.5, y); });
        });
        line(b, 0.03, () => { b.arc(0, 0.02, 0.19, 0, TAU); });
        b.beginPath(); b.moveTo(0, -0.12); b.lineTo(0.05, 0.04); b.lineTo(0, 0.18); b.lineTo(-0.05, 0.04); b.fill();
        for (let i = -3; i <= 3; i++) round(b, i * 0.13, -0.56 + Math.abs(i) * 0.045, i ? 0.026 : 0.04);
    },
};

const rings = {
    medic(b) { line(b, 0.022, () => b.arc(0, 0, 0.7, 0, TAU)); about(b, 12, (i) => { if (i % 2) leaf(b, -0.74, 0.2, 0.09); else { leaf(b, -0.74, 0.14, 0.07, false); round(b, 0, -0.95, 0.018); } }); },
    resource(b) { line(b, 0.026, () => b.arc(0, 0, 0.72, 0, TAU)); about(b, 28, (i) => { b.translate(0, -0.72); b.rotate(i % 2 ? 0.75 : -0.75); leaf(b, 0, 0.19, 0.075); }); about(b, 7, () => round(b, 0, -0.95, 0.032)); },
    priestess(b) { line(b, 0.03, () => b.arc(0, 0, 0.78, -1.15, Math.PI + 1.15)); line(b, 0.014, () => b.arc(0, 0, 0.7, -0.9, Math.PI + 0.9)); for (let i = 0; i < 11; i++) { const turn = -Math.PI / 2 + (i - 5) * 0.27, big = 1 - Math.abs(i - 5) / 7; b.save(); b.rotate(turn + Math.PI / 2); leaf(b, -0.84, 0.14 * big + 0.02, 0.05 * big + 0.012); b.restore(); } },
    law(b) { for (const turn of [0, Math.PI / 4]) { b.save(); b.rotate(turn); line(b, 0.028, () => b.rect(-0.62, -0.62, 1.24, 1.24)); b.restore(); } line(b, 0.02, () => b.arc(0, 0, 0.95, 0, TAU)); about(b, 8, () => { b.save(); b.translate(0, -0.95); b.rotate(Math.PI / 4); b.fillRect(-0.035, -0.035, 0.07, 0.07); b.restore(); }, Math.PI / 8); },
    guardian(b) { line(b, 0.03, () => { for (let i = 0; i <= 6; i++) { const turn = i / 6 * TAU + Math.PI / 6; b.lineTo(Math.cos(turn) * 0.9, Math.sin(turn) * 0.9); } }); line(b, 0.016, () => b.arc(0, 0, 0.74, 0, TAU)); about(b, 6, () => { round(b, 0, -0.88, 0.05); leaf(b, -0.76, -0.1, 0.04); }); about(b, 24, () => line(b, 0.016, () => { b.moveTo(0, -0.68); b.lineTo(0, -0.73); })); },
    warrior(b) { line(b, 0.03, () => b.arc(0, 0, 0.7, 0, TAU)); about(b, 16, (i) => { const long = i % 2 ? 0.14 : 0.27; b.beginPath(); b.moveTo(-0.055, -0.72); b.lineTo(0, -0.72 - long); b.lineTo(0.055, -0.72); b.fill(); }); },
    wisdom(b) { line(b, 0.022, () => b.arc(0, 0, 0.72, 0, TAU)); line(b, 0.014, () => b.arc(0, 0, 0.96, 0, TAU)); about(b, 48, (i) => { if (i % 7 === 3) return; const long = 0.05 + (i * 37 % 5) * 0.022; line(b, 0.024, () => { b.moveTo(0, -0.78); b.lineTo(0, -0.78 - long); }); }); },
    leader(b) { line(b, 0.024, () => b.arc(0, 0, 0.74, 0, TAU)); line(b, 0.014, () => b.arc(0, 0, 0.8, 0, TAU)); about(b, 7, () => { b.beginPath(); b.moveTo(-0.13, -0.8); b.lineTo(-0.07, -0.9); b.lineTo(0, -0.99); b.lineTo(0.07, -0.9); b.lineTo(0.13, -0.8); b.fill(); }); about(b, 7, () => round(b, 0, -0.88, 0.028), Math.PI / 7); },
};

/* Draws one in the middle of whatever `brush` is drawing on. */
export function emblem(brush, kind, x, y, size, colour, { ring = true, glyph = true, glow = 0 } = {}) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.strokeStyle = brush.fillStyle = colour;
    brush.lineCap = brush.lineJoin = 'round';
    if (glow) { brush.shadowColor = EMBLEMS[kind].light; brush.shadowBlur = glow; }

    const small = ring ? 0.8 : 1.5;
    if (glyph) { brush.save(); brush.scale(small, small); glyphs[kind](brush); brush.restore(); }
    if (ring) rings[kind](brush);

    brush.restore();
}
