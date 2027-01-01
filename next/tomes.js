/* ============================================================
   Books you can walk round. bindings.js paints the cloth and the title, and
   everything else is here: boards, pages, a spine, and whatever each nation
   has thought fit to put on the outside. None of them has held back.

   They are made of light until somebody reaches for one. The one from
   Mortem is at the end, by itself, and has never been made of light.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dice, drawn, ease, glow, halo } from './stage.js';
import { quality } from './quality.js';
import { front, GLOWS, glyphs, NATIONS, relief, SHARP, TALL, WIDE } from './bindings.js';

export const W = WIDE / TALL, H = 1, D = 0.17;       // one unit is one book high

const TAU = Math.PI * 2, tone = new THREE.Color(), at = new THREE.Object3D(), roll = dice(6007);

/* ---------------- pieces ---------------- */

/* Collects painted shapes and hands them back as one. */
function heap() {
    const all = [];

    const one = {
        add(shape, colour, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], size = 1) {
            const piece = shape.index ? shape.toNonIndexed() : shape.clone();
            for (const name of Object.keys(piece.attributes)) if (!['position', 'normal', 'uv'].includes(name)) piece.deleteAttribute(name);

            at.position.set(x, y, z);
            at.rotation.set(rx, ry, rz);
            if (Array.isArray(size)) at.scale.set(...size); else at.scale.setScalar(size);
            at.updateMatrix();
            piece.applyMatrix4(at.matrix);

            const spots = piece.attributes.position, tint = new Float32Array(spots.count * 3);
            for (let i = 0; i < spots.count; i++) { tone.set(typeof colour === 'function' ? colour(spots.getX(i), spots.getY(i), spots.getZ(i)) : colour); tint.set([tone.r, tone.g, tone.b], i * 3); }
            piece.setAttribute('color', new THREE.BufferAttribute(tint, 3));
            all.push(piece);
            return one;
        },

        box(wide, tall, deep, colour, ...more) { return one.add(new THREE.BoxGeometry(wide, tall, deep), colour, ...more); },
        ball(r, colour, where, size = 1) { const n = r > 0.03 && quality.level !== 'low' ? 15 : 9; return one.add(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), colour, where, [0, 0, 0], size); },
        done() { return all.length ? mergeGeometries(all) : null; },
    };

    return one;
}

/* Cloth and paper, then metal, then whatever gives off light. */
const layers = () => ({ cloth: heap(), metal: heap(), light: heap() });

const GOLD = '#ffc94f', PALE = '#ffe9a6', SILVER = '#e3e7ff';

const toothed = (r, teeth, thick) => { const shape = new THREE.Shape(); for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * TAU, far = i % 4 < 2 ? r : r * 0.83; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * far, Math.sin(a) * far); } shape.closePath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, hole = new THREE.Path(); hole.absarc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.19, 0, TAU, true); shape.holes.push(hole); } return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -thick / 2); };
const petal = (long, wide, thick = 0.007) => { const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(wide, long * 0.5, 0, long); shape.quadraticCurveTo(-wide, long * 0.5, 0, 0); return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 6 }); };
const hoop = (points, r, many = 20, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), many, r, sides);
const crescent = (r, thick) => { const shape = new THREE.Shape(); shape.absarc(0, 0, r, 0.62, TAU - 0.62, false); shape.absarc(r * 0.46, 0, r * 0.74, TAU - 0.95, 0.95, true); return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: r * 0.05, bevelThickness: r * 0.08, bevelSegments: 2, curveSegments: 22 }).translate(0, 0, -thick / 2); };
const heart = (r) => { const shape = new THREE.Shape(); shape.moveTo(0, -r); shape.bezierCurveTo(-r * 0.4, -r * 0.5, -r * 1.25, -r * 0.05, -r * 0.9, r * 0.5); shape.bezierCurveTo(-r * 0.62, r * 0.95, -r * 0.1, r * 0.8, 0, r * 0.36); shape.bezierCurveTo(r * 0.1, r * 0.8, r * 0.62, r * 0.95, r * 0.9, r * 0.5); shape.bezierCurveTo(r * 1.25, -r * 0.05, r * 0.4, -r * 0.5, 0, -r); return new THREE.ExtrudeGeometry(shape, { depth: r * 0.2, bevelEnabled: true, bevelSize: r * 0.2, bevelThickness: r * 0.26, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -r * 0.1); };

/* Boards, a round spine and the pages between them. */
function plain(cover, spine, { edge = '#f4e7c4', bands = 4, band = GOLD, inside = '#3a2a1a' } = {}) {
    const body = layers(), lid = layers();
    body.cloth.box(W, H, 0.026, cover, [0, 0, -D / 2]);
    body.cloth.add(new THREE.CylinderGeometry(D / 2 + 0.012, D / 2 + 0.012, H, 18, 1, false, Math.PI, Math.PI), spine, [-W / 2 + 0.004, 0, 0], [0, 0, 0], [0.52, 1, 1]);

    // A few thicknesses of page, so that the edge catches the light.
    for (let i = 0; i < 6; i++) body.cloth.box(W - 0.035 - (i % 2) * 0.007, H - 0.045 - (i % 2) * 0.008, (D - 0.03) / 6 - 0.002, i % 2 ? edge : new THREE.Color(edge).multiplyScalar(0.8).getStyle(), [0.008, 0, -D / 2 + 0.02 + (i + 0.5) * (D - 0.034) / 6]);
    for (let i = 0; i < bands; i++) body.metal.add(new THREE.TorusGeometry(D / 2 + 0.014, 0.016, 8, 18, Math.PI), band, [-W / 2 + 0.004, H * (0.36 - i * 0.72 / Math.max(1, bands - 1)), 0], [Math.PI / 2, 0, Math.PI / 2], [1, 0.54, 1.4]);

    lid.cloth.add(new THREE.BoxGeometry(W, H, 0.022, 8, 12, 1), (x, y, z) => (z < 0 ? inside : typeof cover === 'function' ? cover(x, y) : cover));
    return { body, lid, moving: [] };
}

/* A frame that stands up off the edge of the cover. */
function framed(lid, colour, thick = 0.016, out = 0.004) {
    for (const s of [-1, 1]) { lid.metal.box(thick, H + thick, thick * 1.6, colour, [s * (W / 2 + out - thick / 2), 0, 0.014]); lid.metal.box(W + thick, thick, thick * 1.6, colour, [0, s * (H / 2 + out - thick / 2), 0.014]); }
}

/* Plates over the corners, in two thicknesses, with a stone in each. `only` is
   for when something else has got to some of them first. */
const plateOf = (r, dip) => { const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(r, 0); shape.quadraticCurveTo(r * 0.98, r * 0.2, r * 0.74, r * 0.2); shape.bezierCurveTo(r * 0.6, r * dip, r * dip, r * 0.6, r * 0.2, r * 0.74); shape.quadraticCurveTo(r * 0.2, r * 0.98, 0, r); shape.closePath(); return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 9 }); };

function caps(lid, metal, pale, stone, { r = 0.17, only = [0, 1, 2, 3], dip = 0.34 } = {}) {
    for (const n of only) {
        const sx = n % 2 ? 1 : -1, sy = n < 2 ? 1 : -1, x = sx * (W / 2 + 0.004), y = sy * (H / 2 + 0.004), flat = { size: [-sx, -sy, 1] };
        // Turned inside out by being the other way round, so each is drawn from both sides.
        lid.metal.add(plateOf(r, dip), metal, [x, y, 0.014], [0, 0, 0], flat.size);
        lid.metal.add(plateOf(r * 0.7, dip * 0.8), pale, [x - sx * 0.008, y - sy * 0.008, 0.03], [0, 0, 0], flat.size);
        const u = x - sx * r * 0.27, v = y - sy * r * 0.27;
        lid.metal.add(new THREE.TorusGeometry(0.031, 0.008, 8, 28), pale, [u, v, 0.05]);
        lid.light.add(new THREE.SphereGeometry(0.029, 18, 12), stone, [u, v, 0.048], [0, 0, 0], [1, 1, 0.6]);
        lid.light.ball(0.0065, '#ffffff', [u - 0.01, v + 0.011, 0.063], [1, 1, 0.4]);
        for (const [a, b] of [[r * 0.82, r * 0.1], [r * 0.1, r * 0.82]]) lid.metal.ball(0.0105, pale, [x - sx * a, y - sy * b, 0.03], [1, 1, 0.7]);
    }
}

/* Small round things in a line. */
const beads = (heap_, colour, from, to, many, r) => { for (let i = 0; i < many; i++) { const t = i / (many - 1); heap_.add(new THREE.SphereGeometry(r, 9, 7), colour, from.map((v, k) => v + (to[k] - v) * t), [0, 0, 0], [1, 1, 0.8]); } };

/* Something that moves by itself: what it is made of, where it hangs, and how it goes. */
const mover = (kind, make, where, go, onLid = true) => { const h = heap(); make(h); return { kind, shape: h.done(), where, go, onLid }; };


/* ---------------- the seven that anybody has seen ---------------- */

/* Nothing on any of these is thin enough to snap off. Whatever stands up from
   the cover is cut out of something thick, with its edges taken off. */
const FINE = { low: 3, medium: 4, high: 6 }[quality.level] ?? 5, ROUND = { low: 18, medium: 28, high: 36 }[quality.level] ?? 28;

const solid = (shape, deep = 0.018, edge = 0.006) => new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: true, bevelSize: edge, bevelThickness: edge, bevelSegments: 2, curveSegments: FINE });

/* A feather, or a leaf, with a ridge down it. */
const plume = (long, wide, deep = 0.012) => {
    // One thin strip after another, so that the ridge has somewhere to be.
    const n = FINE + 4, spots = [], order = [], half = (t) => wide * 0.62 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.75 * (1 - t * 0.12);
    for (let i = 0; i <= n; i++) { const t = i / n, w = i === n ? 0.001 : half(t), y = t * long, up = deep + 0.012 * Math.sin(Math.PI * Math.min(1, t + 0.12)); spots.push([-w, y, 0], [-w * 0.94, y, deep * 0.8], [-w * 0.42, y, deep + 0.004], [0, y, up], [w * 0.42, y, deep + 0.004], [w * 0.94, y, deep * 0.8], [w, y, 0]); if (i < n) for (let k = 0; k < 6; k++) { const a = i * 7 + k; order.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } }
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(spots.flat(), 3));
    made.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(spots.length * 2), 2));
    made.setIndex(order);
    made.computeVertexNormals();
    return made;
};

/* A big stone, in a setting with steps to it. */
function jewel(lid, [x, y], r, { metal = GOLD, pale = PALE, stone = '#1fd48a', deep = '#0a6a46', claws = 8, tall = 1 } = {}) {
    lid.metal.add(new THREE.CylinderGeometry(r * 1.42, r * 1.5, 0.022, ROUND), metal, [x, y, 0.02], [Math.PI / 2, 0, 0], [1, 1, tall]);
    lid.metal.add(new THREE.TorusGeometry(r * 1.36, r * 0.1, 8, ROUND), pale, [x, y, 0.032], [0, 0, 0], [1, tall, 1]);
    lid.metal.add(new THREE.TorusGeometry(r * 1.04, r * 0.13, 8, ROUND), metal, [x, y, 0.038], [0, 0, 0], [1, tall, 1]);
    for (let i = 0; i < claws; i++) { const a = (i + 0.5) / claws * TAU; lid.metal.add(new THREE.SphereGeometry(r * 0.115, 8, 6), pale, [x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2 * tall, 0.036]); }

    // Dark at the edge, and lit from somewhere underneath.
    const inside = new THREE.Color(stone), outside = new THREE.Color(deep), mixed = new THREE.Color();
    lid.light.add(new THREE.SphereGeometry(r, 26, 16), (u, v) => { const far = Math.min(1, Math.hypot(u - x, (v - y) / tall) / r), high = Math.max(0, 1 - Math.hypot(u - x + r * 0.34, (v - y) / tall - r * 0.38) / (r * 0.34)); return `#${mixed.copy(inside).lerp(outside, far ** 2.2 * 0.92).lerp(new THREE.Color('#ffffff'), Math.min(1, high * 1.5) * 0.9).getHexString()}`; }, [x, y, 0.03], [0, 0, 0], [1, tall, 0.42]);
}

const MADE = {
    /* It would rather that you asked it something. */
    sagacity() {
        const made = plain('#0f6547', '#0b4a34', { edge: '#ffe08c', bands: 5, inside: '#0a3626' }), { body, lid } = made, y = 0.3;
        framed(lid, GOLD, 0.026);
        caps(lid, GOLD, PALE, '#4dffb0', { r: 0.19 });

        // A wreath, as thick as your finger, round one very large stone.
        for (const side of [-1, 1]) {
            for (let i = 0; i < 5; i++) { const a = -0.35 + i * 0.46; lid.metal.add(plume(0.115 - i * 0.006, 0.05), i % 2 ? PALE : GOLD, [side * Math.cos(a) * 0.152, y + Math.sin(a) * 0.13 - 0.01, 0.018 + (i % 2) * 0.005], [0, 0, side * (a - 0.42)]); }
            lid.metal.box(0.13, 0.075, 0.034, GOLD, [W / 2 - 0.028, side * 0.19, 0.014]).ball(0.021, PALE, [W / 2 - 0.066, side * 0.19, 0.032], [1, 1, 0.6]);
            body.metal.box(0.032, 0.075, D + 0.034, GOLD, [W / 2 + 0.024, side * 0.19, -0.004]);
        }

        jewel(lid, [0, y], 0.094);

        // And his quill, which is the reason for all of it.
        const vane = new THREE.Shape(); vane.moveTo(-0.022, -0.1); vane.bezierCurveTo(-0.1, -0.02, -0.075, 0.13, 0.03, 0.2); vane.bezierCurveTo(0.085, 0.1, 0.075, -0.02, 0.012, -0.1); vane.closePath();
        const quill = solid(vane, 0.014, 0.006), stem = hoop([[-0.045, -0.165, 0.02], [-0.01, -0.09, 0.032], [0.018, 0.04, 0.034], [0.028, 0.19, 0.028]], 0.0095, 24, 8);
        lid.metal.add(quill, '#fff1c4', [0.0, -0.31, 0.016], [0, 0, -0.42]).add(stem, GOLD, [0.0, -0.31, 0.012], [0, 0, -0.42]);
        return made;
    },

    /* It has a pulse. */
    sentiment() {
        const made = plain('#a81f3c', '#7a1029', { edge: '#ffd2ba', bands: 4, band: '#f2a483', inside: '#4d0a1c' }), { lid } = made, ROSE = '#f2a483', BLUSH = '#ffd9c2';
        framed(lid, ROSE, 0.024);
        for (const x of [-1, 1]) beads(lid.cloth, '#fff1e4', [x * (W / 2 - 0.042), 0.2, 0.022], [x * (W / 2 - 0.042), -0.27, 0.022], 17, 0.0125);

        const rose = (x, y, r, colour = 350) => { const h = lid.cloth; for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 4 + ring; k++) { const a = k / (4 + ring) * TAU + ring * 0.9, far = r * (0.1 + ring * 0.25); h.add(new THREE.SphereGeometry(r * (0.24 + ring * 0.085), FINE + 3, 4, 0, TAU, 0, Math.PI * 0.52), `hsl(${colour + ring * 4}, ${84 - ring * 4}%, ${27 + ring * 9}%)`, [x + Math.cos(a) * far, y + Math.sin(a) * far, 0.03 + r * (0.62 - ring * 0.17)], [Math.PI / 2 - 0.5 * Math.sin(a), 0.5 * Math.cos(a), 0, 'XYZ'], [1, 0.46, 1]); } h.ball(r * 0.24, '#ff7a8c', [x, y, 0.03 + r * 0.7]); };
        const leaf = (x, y, turn) => lid.metal.add(plume(0.12, 0.07), ROSE, [x, y, 0.016], [0, 0, turn]);
        for (const side of [-1, 1]) for (const [x, y, turn] of [[0.2, 0.36, -2.1], [0.31, 0.3, 2.9], [0.24, -0.4, 1.25], [0.33, -0.34, -0.1]]) leaf(side * x, y, side * turn);
        rose(-0.275, 0.395, 0.12); rose(0.275, 0.395, 0.12, 344); rose(0, 0.42, 0.135, 347); rose(-0.145, 0.43, 0.085, 356); rose(0.145, 0.43, 0.085, 352);
        rose(-0.295, -0.42, 0.09, 352); rose(0.295, -0.42, 0.09, 348);

        // Wings, for the heart. They are the same shape as somebody else's.
        for (const side of [-1, 1]) for (let i = 0; i < 4; i++) lid.metal.add(plume(0.2 - i * 0.026, 0.085, 0.014), i % 2 ? BLUSH : ROSE, [side * 0.05, -0.31, 0.016 + (3 - i) * 0.006], [0, 0, side * -(0.62 + i * 0.36)]);

        made.moving.push(mover('gem', (h) => h.add(heart(0.102), '#ff2a55'), [0, -0.3, 0.07], (one, t) => { const beat = (t * 1.15) % 1, much = Math.exp(-beat * 9) + Math.exp(-Math.abs(beat - 0.27) * 12) * 0.7; one.scale.setScalar(1 + much * 0.1); }));
        return made;
    },

    /* The sun is not cross. It is only standing very close. */
    radiance() {
        const made = plain('#fbe6ad', '#fff3cf', { edge: '#fffbe8', bands: 5, inside: '#b98a34' }), { lid } = made, y = 0.352;
        framed(lid, GOLD, 0.028);
        caps(lid, GOLD, '#fff0be', '#fff6c0', { r: 0.18 });

        // Twelve rays, and each of them would hold a door open.
        const ray = (long, wide) => { const shape = new THREE.Shape(); shape.moveTo(-wide, 0); shape.quadraticCurveTo(-wide * 0.5, long * 0.6, 0, long); shape.quadraticCurveTo(wide * 0.5, long * 0.6, wide, 0); shape.closePath(); return solid(shape, 0.012, 0.006); };
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, big = i % 2 === 0; lid.metal.add(ray(big ? 0.1 : 0.066, big ? 0.027 : 0.017), big ? GOLD : PALE, [Math.cos(a) * 0.118, y + Math.sin(a) * 0.118, big ? 0.02 : 0.014], [0, 0, a - Math.PI / 2]); }
        jewel(lid, [0, y], 0.088, { stone: '#fff7c8', deep: '#f0a21e', claws: 12 });

        // White wings, folded underneath it.
        for (const side of [-1, 1]) for (let i = 0; i < 5; i++) lid.cloth.add(plume(0.3 - i * 0.034, 0.1, 0.014), i % 2 ? '#fff3d6' : '#ffffff', [side * 0.03, -0.375 + i * 0.006, 0.014 + (4 - i) * 0.007], [0, 0, side * -(0.78 + i * 0.24)]);
        lid.metal.add(new THREE.CylinderGeometry(0.05, 0.056, 0.03, 30), GOLD, [0, -0.375, 0.05], [Math.PI / 2, 0, 0]).ball(0.034, PALE, [0, -0.375, 0.064], [1, 1, 0.6]);
        made.moving.push(mover('light', (h) => h.ball(0.05, '#ffffff', [0, 0, 0], [1, 1, 0.3]), [0, y, 0.064], (one, t) => { one.scale.setScalar(1 + Math.sin(t * 2) * 0.12); }));
        return made;
    },

    /* He has never been late, and he has never been thanked for it. */
    tenebrosity() {
        const made = plain('#12103a', '#0b0a28', { edge: '#c9cbe8', bands: 5, band: SILVER, inside: '#05050f' }), { lid } = made, y = 0.325;
        framed(lid, SILVER, 0.024);
        caps(lid, '#c9cfee', '#ffffff', '#8f78ff', { r: 0.18 });

        // A dark plate, with a moon on it that you could hang a coat from.
        lid.metal.add(new THREE.CylinderGeometry(0.178, 0.186, 0.02, 56), '#c9cfee', [0, y, 0.018], [Math.PI / 2, 0, 0]);
        lid.cloth.add(new THREE.CylinderGeometry(0.16, 0.16, 0.014, 56), '#0c0a2c', [0, y, 0.026], [Math.PI / 2, 0, 0]);
        lid.metal.add(new THREE.TorusGeometry(0.168, 0.012, 10, 56), '#ffffff', [0, y, 0.032]);
        lid.metal.add(crescent(0.128, 0.03), '#f4f5ff', [-0.006, y, 0.05], [0, 0, 0.42]);
        lid.light.add(new THREE.SphereGeometry(0.03, 20, 14), '#d9d2ff', [0.052, y + 0.022, 0.04], [0, 0, 0], [1, 1, 0.6]);

        // Black wings, the same shape as hers.
        for (const side of [-1, 1]) for (let i = 0; i < 5; i++) lid.cloth.add(plume(0.3 - i * 0.034, 0.1, 0.014), i % 2 ? '#2b2570' : '#4a3f9c', [side * 0.03, -0.375 + i * 0.006, 0.014 + (4 - i) * 0.007], [0, 0, side * -(0.78 + i * 0.24)]);
        lid.metal.add(new THREE.CylinderGeometry(0.056, 0.062, 0.03, 30), SILVER, [0, -0.375, 0.05], [Math.PI / 2, 0, 0]);
        lid.cloth.ball(0.043, '#020208', [0, -0.375, 0.06], [1, 1, 0.5]);
        made.moving.push(mover('light', (h) => h.add(new THREE.TorusGeometry(0.046, 0.007, 8, 40), '#b9b4ff'), [0, -0.375, 0.07], (one, t) => { one.scale.setScalar(1 + Math.sin(t * 1.3) * 0.06); }));
        return made;
    },

    /* You did not see it arrive. You will not remember it leaving. */
    dreams() {
        const made = plain('#d9d0f6', '#c9e6f2', { edge: '#ffffff', bands: 4, band: '#cbb8ff', inside: '#9a8fd6' }), { lid } = made, y = 0.3;
        const cloud = (x, y_, z, s, colour = '#ffffff') => { for (const [dx, dy, r] of [[-0.085, -0.006, 0.042], [-0.036, 0.022, 0.06], [0.03, 0.03, 0.068], [0.09, 0, 0.046], [0, -0.016, 0.054]]) lid.cloth.ball(r * s, colour, [x + dx * s, y_ + dy * s, z], [1, 0.9, 0.62]); };
        framed(lid, '#cbb8ff', 0.026);

        // A shell, opened, and what was in it.
        for (let i = 0; i < 9; i++) { const a = -1.32 + i * 0.33; lid.metal.add(plume(0.175 - Math.abs(i - 4) * 0.006, 0.062, 0.014), ['#e8dcff', '#c8f0f6', '#ffe0ee'][i % 3], [0, y - 0.075, 0.014 + (4 - Math.abs(i - 4)) * 0.004], [0, 0, -a]); }
        lid.light.add(new THREE.SphereGeometry(0.068, 32, 20), (u, v) => `#${new THREE.Color('#ffffff').lerp(new THREE.Color('#c9a8f6'), Math.min(1, Math.hypot(u + 0.02, v - y + 0.03) / 0.085) ** 1.6).getHexString()}`, [0, y - 0.05, 0.062], [0, 0, 0], [1, 1, 0.8]);
        cloud(-0.24, 0.43, 0.036, 1.15); cloud(0.25, 0.43, 0.034, 1.1, '#f6e6ff');
        cloud(-0.22, -0.42, 0.036, 1.35, '#fff0f6'); cloud(0.23, -0.42, 0.036, 1.4); cloud(0, -0.445, 0.044, 1.2, '#e4f4ff');

        // The boat that was a bed.
        const hull = new THREE.Shape(); hull.moveTo(-0.12, 0.03); hull.quadraticCurveTo(-0.09, -0.055, 0, -0.055); hull.quadraticCurveTo(0.09, -0.055, 0.12, 0.03); hull.quadraticCurveTo(0, 0.004, -0.12, 0.03);
        const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.quadraticCurveTo(0.12, 0.05, 0, 0.17); sail.closePath();
        const jib = new THREE.Shape(); jib.moveTo(0, 0); jib.quadraticCurveTo(-0.075, 0.03, 0, 0.12); jib.closePath();
        made.moving.push(mover('cloth', (h) => h.add(solid(hull, 0.03, 0.008), '#7a63cf').add(solid(sail, 0.014, 0.006), '#ffb9d2', [0.008, 0.022, 0.012]).add(solid(jib, 0.014, 0.006), '#fff6fb', [-0.012, 0.022, 0.012]), [0, -0.345, 0.035], (one, t) => { one.scale.setScalar(0.9); one.rotation.z = Math.sin(t * 0.9) * 0.09; one.position.y = -0.345 + Math.sin(t * 1.2) * 0.01; }));
        return made;
    },

    /* Please do not wind it. It knows what time it is, and it has a storm in it. */
    time() {
        const made = plain('#1b3f8f', '#15316e', { edge: '#eef3fb', bands: 6, band: '#d98a4e', inside: '#0b1c4a' }), { lid } = made, y = -0.235, COPPER = '#e08f55', BRIGHT = '#ffc79a', IRON = '#3a4a6e';
        framed(lid, GOLD, 0.03);
        caps(lid, GOLD, PALE, '#7fd4ff', { r: 0.15 });

        // A ring that you could moor a boat to, with a bolt at every hour.
        lid.metal.add(new THREE.CylinderGeometry(0.192, 0.204, 0.05, 56), GOLD, [0, y, 0.03], [Math.PI / 2, 0, 0]);
        lid.metal.add(new THREE.TorusGeometry(0.17, 0.02, 12, 56), PALE, [0, y, 0.06]);
        lid.metal.add(new THREE.TorusGeometry(0.146, 0.009, 10, 56), COPPER, [0, y, 0.062]);
        lid.cloth.add(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 48), '#071433', [0, y, 0.054], [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, big = i % 3 === 0; lid.metal.add(new THREE.CylinderGeometry(0.0115, 0.0125, 0.02, 6), COPPER, [Math.cos(a) * 0.1845, y + Math.sin(a) * 0.1845, 0.062], [Math.PI / 2, 0, 0]); lid.light.box(big ? 0.017 : 0.009, big ? 0.036 : 0.02, 0.008, big ? '#d9f4ff' : '#6fc8ff', [Math.cos(a) * 0.119, y + Math.sin(a) * 0.119, 0.064], [0, 0, a - Math.PI / 2]); }

        // On both sides of it, copper, wound round and round iron, with something caught at the top.
        for (const side of [-1, 1]) {
            const x = side * 0.272, low = -0.31, high = -0.045, turns = quality.level === 'low' ? 6 : 9, r = 0.03;
            lid.metal.add(new THREE.CylinderGeometry(0.022, 0.022, high - low, 16), IRON, [x, (low + high) / 2, 0.04]);
            for (let i = 0; i < turns; i++) lid.metal.add(new THREE.TorusGeometry(r, 0.0125, 8, 20), i % 2 ? COPPER : BRIGHT, [x, low + 0.022 + i * (high - low - 0.044) / (turns - 1), 0.042], [Math.PI / 2 + 0.14, 0, 0]);
            for (const at_ of [low - 0.006, high + 0.006]) lid.metal.add(new THREE.CylinderGeometry(0.043, 0.047, 0.024, 20), GOLD, [x, at_, 0.04]).add(new THREE.TorusGeometry(0.04, 0.006, 6, 20), PALE, [x, at_ + 0.01, 0.04], [Math.PI / 2, 0, 0]);
            lid.light.add(new THREE.SphereGeometry(0.03, 22, 14), (u, v) => `#${new THREE.Color('#e9fbff').lerp(new THREE.Color('#2f8cf0'), Math.min(1, Math.hypot(u - x + 0.006, v - high - 0.052) / 0.034) ** 1.5).getHexString()}`, [x, high + 0.044, 0.042]);
            lid.metal.add(new THREE.TorusGeometry(0.031, 0.006, 8, 24), GOLD, [x, high + 0.044, 0.042], [0, Math.PI / 2, 0]);

            // Pipes, as thick as they need to be, from there to the plate.
            lid.metal.add(hoop([[x, high + 0.07, 0.036], [x, high + 0.12, 0.036], [x - side * 0.022, high + 0.15, 0.036], [side * 0.225, high + 0.152, 0.032]], 0.0135, 18, 10), COPPER);
            lid.metal.add(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 14), GOLD, [side * 0.228, high + 0.152, 0.034], [0, 0, Math.PI / 2]);
            lid.metal.box(0.07, 0.034, 0.04, GOLD, [side * 0.212, y, 0.03]);
        }

        // A frame round the title, with its corners bolted on.
        for (const s of [-1, 1]) { lid.metal.box(0.52, 0.021, 0.026, GOLD, [0, 0.228 + s * 0.152, 0.02]).box(0.021, 0.325, 0.026, GOLD, [s * 0.25, 0.228, 0.02]); for (const u of [-1, 1]) lid.metal.add(new THREE.CylinderGeometry(0.026, 0.029, 0.03, 8), COPPER, [s * 0.25, 0.228 + u * 0.152, 0.026], [Math.PI / 2, 0.39, 0]).ball(0.0135, PALE, [s * 0.25, 0.228 + u * 0.152, 0.043], [1, 1, 0.6]); }

        const wheel = (r, teeth, colour, hub) => (h) => { h.add(toothed(r, teeth, 0.03), colour).add(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.044, 20), hub, [0, 0, 0], [Math.PI / 2, 0, 0]); }, hand = (long, wide, colour) => (h) => h.add(plume(long, wide, 0.008), colour).add(plume(long * 0.3, wide, 0.008), colour, [0, 0, 0], [0, 0, Math.PI]).add(new THREE.CylinderGeometry(0.017, 0.019, 0.02, 18), COPPER, [0, 0, 0.006], [Math.PI / 2, 0, 0]);
        made.moving.push(
            mover('storm', (h) => h.add(new THREE.CircleGeometry(0.15, 48), '#ffffff'), [0, y, 0.0615], () => {}),
            mover('metal', hand(0.118, 0.026, PALE), [0, y, 0.072], (one, t) => { one.rotation.z = -Math.floor(t * 2) * TAU / 60 - Math.min(1, (t * 2 % 1) * 9) * TAU / 60; }),
            mover('metal', hand(0.078, 0.032, GOLD), [0, y, 0.067], (one, t) => { one.rotation.z = 0.9 - t * 0.02; }),
            mover('metal', wheel(0.082, 12, GOLD, '#8a5c1c'), [0.17, -0.43, 0.026], (one, t) => { one.rotation.z = t * 0.6; }),
            mover('metal', wheel(0.074, 11, COPPER, '#5a3418'), [-0.175, -0.432, 0.026], (one, t) => { one.rotation.z = -t * 0.68; }),
        );
        return made;
    },

    /* It has not been told that it is a book. */
    primordiality() {
        const bark = (x, y) => ['#5a3c22', '#6e4a2a', '#49301a'][Math.abs(Math.round(x * 31 + y * 17)) % 3], made = plain(bark, '#4f351f', { edge: '#e2cc96', bands: 0, inside: '#33210f' }), { lid } = made, green = ['#5f9a35', '#86bf45', '#3f7a2c', '#9ccc50'];

        // Roots as thick as a wrist, all the way round, and holding on.
        const limb = (points, r) => { const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), shape = new THREE.TubeGeometry(curve, 22, r, 8), p = shape.attributes.position, mid = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 9) / 22; curve.getPoint(t, mid); const k = 0.78 + Math.sin(t * 19 + r * 90) * 0.13 + Math.sin(t * Math.PI) * 0.2; p.setXYZ(i, mid.x + (p.getX(i) - mid.x) * k, mid.y + (p.getY(i) - mid.y) * k, mid.z + (p.getZ(i) - mid.z) * k); } shape.computeVertexNormals(); lid.cloth.add(shape, (x, y) => ['#7a522e', '#8a6038', '#69451f'][Math.abs(Math.round(y * 40 + x * 9)) % 3]); };
        for (const side of [-1, 1]) {
            limb([[side * 0.3, -0.49, 0.02], [side * 0.345, -0.25, 0.03], [side * 0.325, 0, 0.026], [side * 0.345, 0.25, 0.03], [side * 0.29, 0.48, 0.02]], 0.036);
            limb([[side * 0.35, -0.36, 0.024], [side * 0.22, -0.455, 0.036], [side * 0.02, -0.47, 0.03]], 0.03);
            limb([[side * 0.35, 0.36, 0.024], [side * 0.22, 0.455, 0.036], [side * 0.02, 0.47, 0.03]], 0.03);
            for (const [x, y, turn, k] of [[0.27, 0.36, 0.9, 0], [0.31, 0.27, 2.2, 1], [0.24, 0.43, -0.4, 2], [0.29, -0.3, 0.6, 1], [0.32, -0.38, 2.4, 0]]) lid.cloth.add(plume(0.135, 0.09, 0.012), green[k], [side * x, y, 0.045], [0, 0, side * turn]);
        }

        for (let i = 0; i < 26; i++) { const top = i % 2; lid.cloth.ball(0.03 + roll() * 0.022, green[i % 4], [(roll() - 0.5) * W * 0.94, (top ? 1 : -1) * (H / 2 - 0.02 - roll() * 0.03), 0.016 + roll() * 0.01], [1.35, 0.8, 0.8]); }

        // Amber. It is older than the word for it.
        jewel(lid, [0, 0.36], 0.07, { metal: '#a8743a', pale: '#d8a860', stone: '#ffcf5a', deep: '#b0520c', claws: 6 });

        // Mushrooms. They are the ones giving off the light.
        for (const [x, y, s] of [[-0.03, -0.375, 1.9], [0.085, -0.405, 1.35], [-0.125, -0.41, 1.2]]) { lid.cloth.add(new THREE.CylinderGeometry(0.02 * s, 0.026 * s, 0.075 * s, 14), '#fff2d6', [x, y, 0.045], [0.25, 0, 0]); lid.light.add(new THREE.SphereGeometry(0.046 * s, 22, 10, 0, TAU, 0, Math.PI / 2), (u, v) => v > y + 0.06 * s ? '#c4ffe0' : '#5fe8a8', [x, y + 0.032 * s, 0.05], [0.3, 0, 0], [1, 0.8, 0.8]); }
        return made;
    },
};

/* Nothing from the nation of Dreams is quite straight. */
const BENT = { dreams: (x, y, z) => [x + Math.sin(y * 4.2) * 0.026 + y * 0.045, y + Math.sin(x * 5) * 0.02, z + Math.sin(y * 5 + x * 4) * 0.012] };


/* ---------------- what age does to things ---------------- */

/* One square of wear, which repeats. Red is the grain of the leather, green
   is where it is darker for no reason, and blue is where it has been scratched. */
let worn_ = null;

function wear() {
    if (worn_) return worn_;

    const size = 256, any = dice(90210), data = new Uint8Array(size * size * 4), lattice = (n) => Float32Array.from({ length: n * n }, any);
    const layer = (n) => { const all = lattice(n); return (x, y) => { const u = x / size * n, v = y / size * n, i = Math.floor(u), k = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - k) ** 2 * (3 - 2 * (v - k)), q = (a, b) => all[(b % n) * n + (a % n)]; return (q(i, k) * (1 - f) + q(i + 1, k) * f) * (1 - g) + (q(i, k + 1) * (1 - f) + q(i + 1, k + 1) * f) * g; }; };
    const fine = [layer(64), layer(128)], wide = [layer(4), layer(9), layer(21), layer(48)], scratch = new Float32Array(size * size);

    // Pebbles: every point belongs to the nearest seed, and the gaps are the creases.
    const seeds = Array.from({ length: 900 }, () => [any() * size, any() * size]), cells = Array.from({ length: 256 }, () => []);
    seeds.forEach(([x, y]) => cells[(y >> 4) * 16 + (x >> 4)].push([x, y]));

    for (let i = 0; i < 46; i++) { let x = any() * size, y = any() * size; const turn = any() * 7, long = 20 + any() * 90, deep = 0.3 + any() * 0.7; for (let k = 0; k < long; k++) { x += Math.cos(turn); y += Math.sin(turn) + (any() - 0.5) * 0.3; scratch[((y & 255) << 8) + (x & 255)] = deep * Math.sin(k / long * Math.PI); } }

    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        let one = 99, two = 99;
        for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) for (const [sx, sy] of cells[((y >> 4) + b & 15) * 16 + ((x >> 4) + a & 15)]) { let dx = Math.abs(x - sx), dy = Math.abs(y - sy); dx = Math.min(dx, size - dx); dy = Math.min(dy, size - dy); const far = Math.hypot(dx, dy); if (far < one) { two = one; one = far; } else if (far < two) two = far; }

        const crease = Math.min(1, (two - one) / 3.4), n = (y * size + x) * 4;
        data[n] = 255 * (crease * 0.62 + fine[0](x, y) * 0.22 + fine[1](x, y) * 0.16);
        data[n + 1] = 255 * (wide[0](x, y) * 0.42 + wide[1](x, y) * 0.28 + wide[2](x, y) * 0.18 + wide[3](x, y) * 0.12);
        data[n + 2] = 255 * scratch[y * size + x];
        data[n + 3] = 255;
    }

    worn_ = new THREE.DataTexture(data, size, size);
    worn_.wrapS = worn_.wrapT = THREE.RepeatWrapping;
    worn_.magFilter = THREE.LinearFilter;
    worn_.minFilter = THREE.LinearMipmapLinearFilter;
    worn_.generateMipmaps = true;
    worn_.anisotropy = 4;
    worn_.needsUpdate = true;
    return worn_;
}

/* Adds it to a material, going by where each point is in `vIn`. `much` is how
   dirty it is, `grain` how deep the leather is, and `fine` how many times it
   all repeats over one unit. */
function weather(shader, skin, { much = 1, grain = 0.5, fine = 3.6, tooled = null } = {}) {
    Object.assign(shader.uniforms, { worn: { value: wear() }, much: { value: much }, fine: { value: fine }, grain: { value: grain } });
    if (tooled) shader.uniforms.tooled = tooled;
    const lit = skin.isMeshStandardMaterial;

    shader.fragmentShader = `${tooled ? 'uniform sampler2D tooled; vec2 cut_;' : ''} uniform sampler2D worn; uniform float much, fine, grain; vec3 age;
        vec3 aged(vec3 at, vec3 way) { vec3 w = pow(abs(way), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(worn, at.zy).rgb * w.x + texture2D(worn, at.xz).rgb * w.y + texture2D(worn, at.xy).rgb * w.z; }
        ${shader.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
        {
            vec3 way = normalize(cross(dFdx(vIn), dFdy(vIn)) + 1e-9);
            ${tooled ? 'cut_ = texture2D(tooled, vMapUv).rg;' : ''}
            age = aged(vIn * fine, way);
            float old = aged(vIn * fine * .31 + .37, way).g;
            diffuseColor.rgb *= mix(1., .5 + age.g * .52 + old * .42, much) * mix(1., .7 + age.r * .42, grain);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35 + vec3(.05, .035, .015), age.b * .5 * much);
            ${lit && skin.metalness > 0.5 ? 'diffuseColor.rgb *= mix(vec3(1.), vec3(.4, .3, .2), smoothstep(.5, .74, old) * .72 * much);' : ''}
        }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (.52 - age.g) * .5 * much + (1. - age.r) * .3 * grain, .06, 1.);
        ${tooled ? 'roughnessFactor = mix(roughnessFactor, .3 + (1. - age.g) * .22, cut_.g);' : ''}`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        ${tooled ? 'metalnessFactor = mix(metalnessFactor, .86, cut_.g);' : ''}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
            // The grain catches the light.
            vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), a = cross(py, normal), b = cross(normal, px);
            float far = dot(px, a), big = min(4., length(px) / max(length(dFdx(vIn)), 1e-6)), tall = (age.r * .016 * grain * (1. ${tooled ? '- cut_.g * .8' : ''}) / fine ${tooled ? '+ cut_.r * .0042' : ''}) * big;
            normal = normalize(abs(far) * normal + sign(far) * (dFdx(tall) * a + dFdy(tall) * b));
        }`);
}

/* The same, for something that is only ever itself. `also` is anything else
   that has to be done to it, and `at` is where a point is, if there are many. */
export function aged(skin, { at = 'transformed', also = null, ...how } = {}) {
    skin.onBeforeCompile = (shader) => {
        also?.(shader);
        shader.vertexShader = `varying vec3 vIn;\n${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>\n            vIn = ${at};`);
        shader.fragmentShader = `varying vec3 vIn;\n${shader.fragmentShader}`;
        weather(shader, skin, how);
    };

    skin.customProgramCacheKey = () => `aged ${skin.metalness > 0.5} ${at} ${also ? also.name : ''}`;
    return skin;
}


/* ---------------- light, until you reach for it ---------------- */

/* Every nation has its own idea of what a title ought to do. Sagacity's is
   polished by somebody who is not there, Sentiment's is still burning,
   Radiance's gives off light, Tenebrosity's is made of stars, nobody can agree
   on the colour of Dreams', Time's has a current through it, and
   Primordiality's is growing. Behind all of them there is the same light. */
const LIT_UP = [`uniform sampler2D word; uniform float kind;
    float ridge_(vec2 at) { return 1. - abs(texture2D(worn, at).g * 2. - 1.); }`, `{
        vec2 on = vMapUv, up = vec2(on.x * .711, on.y);
        vec3 word_ = texture2D(word, on).rgb, add = vec3(0.);
        float letter = word_.r, halo_ = word_.g, slow = texture2D(worn, up * .9 + vec2(clock * .012, -clock * .03)).g, fine_ = texture2D(worn, up * 3.1 + vec2(0., -clock * .05)).g, edge = halo_ * (1. - letter);

        // What makes them all look as if they belonged on an altar.
        vec2 from = up - vec2(.3555, kind > 4.5 && kind < 5.5 ? .27 : .84);
        float round_ = atan(from.y, from.x), out_ = length(from), beam = pow(.5 + .5 * sin(round_ * 14. + clock * .16), 5.) + pow(.5 + .5 * sin(round_ * 9. - clock * .11 + 2.), 7.);
        add += mix(hue, vec3(1.), .55) * beam * smoothstep(.72, .1, out_) * smoothstep(.06, .2, out_) * .085 * (1. - letter);

        if (kind < .5) { float sweep = exp(-pow((fract(clock * .11 - up.x * .55 - up.y * .35) - .5) * 15., 2.)); add += vec3(1., .86, .46) * letter * (.2 + sweep * 1.5) + vec3(.2, 1., .62) * edge * (.24 + sweep * .4); }
        else if (kind < 1.5) { float beat = fract(clock * 1.15), thump = exp(-beat * 6.) + exp(-abs(beat - .27) * 10.) * .6, hot = smoothstep(.36, .68, slow * .5 + fine_ * .5 + thump * .1); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(1., .3, .26), vec3(1., .82, .5), hot), letter * .8); add += vec3(1., .5, .2) * letter * (.12 + hot * .3) + vec3(1., .24, .3) * edge * (.4 + thump * .3); }
        else if (kind < 2.5) { float shine_ = .5 + .5 * sin(round_ * 30. + clock * .7); float sweep = exp(-pow((fract(clock * .1 - up.x * .5) - .5) * 9., 2.)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.46, .17, .0), vec3(.86, .46, .03), sweep), letter * .9); add += vec3(1., .8, .34) * edge * (.18 + shine_ * .22); }
        else if (kind < 3.5) { vec2 cell = up * 74.; float star = fract(sin(dot(floor(cell), vec2(12.98, 78.23))) * 43758.5), lit_ = step(.72, star) * smoothstep(.55, .05, length(fract(cell) - .5)) * (.5 + .5 * sin(clock * (1. + star * 3.) + star * 40.)); add += vec3(1.) * letter * lit_ * 1.6 + vec3(.52, .44, 1.) * edge * (.5 + .16 * sin(clock * .9)) + vec3(.45, .4, 1.) * letter * .16; }
        else if (kind < 4.5) { vec3 many = .5 + .5 * cos(6.283 * (up.x * 1.5 + up.y * .9 + slow * .7 - clock * .07 + vec3(0., .33, .67))); gl_FragColor.rgb = mix(gl_FragColor.rgb, many * vec3(.62, .5, .95) + vec3(.02, .0, .16), letter * .72); add += many * edge * .3; }
        else if (kind < 5.5) {
            float beat = clock * 3.2, tick = floor(beat), jump = fract(sin(tick * 91.7) * 437.5), fading = sin(fract(beat) * 3.1416), alive = .9 + .1 * sin(clock * 9.);
            float arc = pow(ridge_(up * vec2(1.5, 1.1) + vec2(tick * .137, tick * .071)), 26.) + pow(ridge_(up * vec2(2.3, 1.9) + vec2(-tick * .093, tick * .117) + .4), 34.) * .7;
            add += vec3(.42, .82, 1.) * letter * alive * .7 + vec3(.12, .5, 1.) * edge * (.7 * alive) + vec3(.4, .8, 1.) * arc * smoothstep(.01, .12, halo_) * smoothstep(.75, .3, halo_) * (.3 + jump * .7) * fading * .8;
        }
        else { float grown = smoothstep(.4, .62, slow * .6 + fine_ * .4 + .08 * sin(clock * .5)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(1., .72, .24), vec3(.72, 1., .42), grown), letter * .85); add += vec3(.4, .9, .2) * letter * grown * .3 + vec3(.42, .95, .26) * edge * (.24 + grown * .3); }

        gl_FragColor.rgb += add * (1. - grey_) * (.22 + real * .78);
    }`];

/* Turns a material into one that can be half here. `own` belongs to one
   book: `real` goes from 0, all light, to 1, all there. */
function ghostly(skin, own, how) {
    skin.transparent = true;
    const written = how?.word ? LIT_UP : ['', ''];

    skin.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, own);
        shader.vertexShader = `uniform mat4 back; varying vec3 vIn; varying vec3 vSee; varying vec3 vFace;\n${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
            vIn = (back * modelMatrix * vec4(transformed, 1.)).xyz; vSee = -mvPosition.xyz; vFace = normalMatrix * normal;`);
        if (how?.word) Object.assign(shader.uniforms, { word: how.word, kind: how.kind });
        shader.fragmentShader = `uniform float real, clock, bright, grey_, pale; uniform vec3 hue; varying vec3 vIn; varying vec3 vSee; varying vec3 vFace;\n${written[0]}\n${shader.fragmentShader}`.replace('#include <opaque_fragment>', `#include <opaque_fragment>
            {
                ${written[1]}
                // Some of them have lost their colour.
                gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(.3, .59, .11))) * vec3(.98, 1., 1.03), grey_);

                // It fills in from the bottom, behind a bright line.
                float line = mix(-.95, .95, real) + sin(vIn.x * 19. + clock * 3.) * .014, there = 1. - smoothstep(line - .015, line + .015, vIn.y), seam = exp(-abs(vIn.y - line) * 34.) * step(.004, real) * step(real, .996);
                float rim = pow(1. - abs(dot(normalize(vSee), normalize(vFace))), 1.6), grey = smoothstep(.02 + max(0., pale - .66) * .5, pale, dot(gl_FragColor.rgb, vec3(.3, .59, .11)));
                float scan = .8 + .2 * sin(vIn.y * 210. - clock * 5.), flick = .94 + .06 * sin(clock * 31. + vIn.y * 7.);
                vec3 light = (hue * (.035 + grey * 1.05) + mix(hue, vec3(1.), .5) * (rim * 1.7 + pow(grey, 2.5) * .75)) * scan * flick * bright;
                gl_FragColor = vec4(mix(light, gl_FragColor.rgb, there) + mix(hue, vec3(1.), .5) * seam * 1.6, mix(.56 + rim * .3 + grey * .16, gl_FragColor.a, there));
            }`);
        weather(shader, skin, how);
    };

    skin.customProgramCacheKey = () => `ghostly ${skin.metalness > 0.5} ${Boolean(how?.tooled)} ${Boolean(how?.word)}`;
    return skin;
}

let kit = null;

function parts() {
    if (kit) return kit;

    const written = drawn(256, 360, (b, w, h) => { b.fillStyle = '#fffbea'; b.fillRect(0, 0, w, h); b.fillStyle = '#6d6a55'; for (let y = 34; y < h - 30; y += 15) for (let x = 24; x < w - 30;) { const long = 10 + roll() * 34; b.fillRect(x, y, Math.min(long, w - 24 - x), 3.4); x += long + 8; } });

    // A room for the metal to have in it: warm above, dark below, and a few windows.
    const room = drawn(256, 128, (b, w, h) => { const sky = b.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#fff4d8'); sky.addColorStop(0.42, '#a9b7a8'); sky.addColorStop(0.55, '#3c4a44'); sky.addColorStop(1, '#141a18'); b.fillStyle = sky; b.fillRect(0, 0, w, h); b.fillStyle = '#ffffff'; for (const [x, y, wide, tall] of [[20, 18, 26, 34], [88, 12, 16, 44], [150, 20, 34, 26], [216, 14, 14, 40]]) b.fillRect(x, y, wide, tall); b.fillStyle = 'rgba(255, 200, 110, .8)'; b.fillRect(0, 76, w, 7); });
    room.mapping = THREE.EquirectangularReflectionMapping;

    const cut = (nation) => { const one = new THREE.CanvasTexture(relief(nation)); one.anisotropy = 4; return one; };
    kit = { written, room, reliefs: Object.fromEntries(NATIONS.map((nation) => [nation, cut(nation)])), sheet: new THREE.PlaneGeometry(W - 0.05, H - 0.06) };

    for (const nation of NATIONS) {
        const { body, lid, moving } = MADE[nation](), bend = BENT[nation], made = { body: {}, lid: {}, moving, face: new THREE.PlaneGeometry(W - 0.004, H - 0.004, 8, 12) };

        for (const kind of ['cloth', 'metal', 'light']) { made.body[kind] = body[kind].done(); made.lid[kind] = lid[kind].done(); }

        // What sticks out of the top and the bottom has to fit between two shelves.
        for (const shape of [...Object.values(made.body), ...Object.values(made.lid)]) if (shape) { const p = shape.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.53) p.setY(i, 0.53 + (y - 0.53) * 0.66); if (y < -0.53) p.setY(i, -0.53 + (y + 0.53) * 0.6); } }

        if (bend) for (const shape of [made.face, ...Object.values(made.body), ...Object.values(made.lid)]) if (shape) { const p = shape.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...bend(p.getX(i), p.getY(i), p.getZ(i))); }

        kit[nation] = made;
    }

    return kit;
}

const MOVERS = quality.level === 'low' ? 2 : 6;                // how much of it moves


/* Brown paper, string, and a label that somebody has forgotten to fill in.
   Whatever is on the front of the book has already come through it. */
let paper_ = null;

function wrapping(own) {
    paper_ ??= (() => {
        const map = drawn(512, 720, (b, w, h) => {
            const any = dice(6060);
            b.fillStyle = '#b98f5c';
            b.fillRect(0, 0, w, h);
            for (let i = 0; i < 2600; i++) { b.fillStyle = i % 2 ? 'rgba(255, 236, 200, .09)' : 'rgba(60, 34, 10, .09)'; b.fillRect(any() * w, any() * h, 2 + any() * 16, 1.4); }
            for (let i = 0; i < 34; i++) { const x = any() * w, y = any() * h, turn = any() * 7, long = 40 + any() * 170, u = Math.cos(turn), v = Math.sin(turn); b.lineWidth = 2 + any() * 3; b.strokeStyle = 'rgba(66, 38, 12, .3)'; b.beginPath(); b.moveTo(x, y); b.lineTo(x + u * long, y + v * long); b.stroke(); b.strokeStyle = 'rgba(255, 234, 194, .3)'; b.beginPath(); b.moveTo(x - v * 3, y + u * 3); b.lineTo(x + u * long - v * 3, y + v * long + u * 3); b.stroke(); }
            b.save(); b.translate(w * 0.5, h * 0.7); b.rotate(-0.06); b.fillStyle = '#f3ead2'; b.fillRect(-120, -52, 240, 104); b.strokeStyle = '#a3341f'; b.lineWidth = 5; b.strokeRect(-110, -42, 220, 84); b.fillStyle = '#4a3a28'; b.font = '700 40px Alegreya, Georgia, serif'; b.textAlign = 'center'; b.fillText('To:', -66, 12); b.fillRect(-34, 12, 128, 3); b.restore();
        }), string = heap();

        for (const [w, h] of [[0.024, H + 0.075], [W + 0.075, 0.024]]) string.box(w, h, D + 0.078, '#e8dcc0', [0, w < h ? 0 : 0.1, 0]);
        for (const [x, y, turn] of [[-0.07, 0.15, 0.6], [0.07, 0.15, -0.6], [-0.045, 0.02, -0.4], [0.05, 0.03, 0.5]]) string.box(0.018, 0.15, 0.014, '#e8dcc0', [x, y, D / 2 + 0.045], [0, 0, turn]);
        return { map, box: new THREE.BoxGeometry(W + 0.06, H + 0.06, D + 0.06), string: string.done() };
    })();

    return [
        new THREE.Mesh(paper_.box, ghostly(new THREE.MeshStandardMaterial({ map: paper_.map, roughness: 0.92, fog: false }), own, { grain: 0.3, fine: 3 })),
        new THREE.Mesh(paper_.string, ghostly(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false }), own, { grain: 0.6, fine: 9 })),
    ];
}

/* One book. It can be bound again as something else at any time. `dim` is for
   somewhere with lamps, where nothing gives off a light of its own. */
export function tome({ real = 0, dim = false } = {}) {
    const all = parts(), group = new THREE.Group(), hinge = new THREE.Group(), cover = new THREE.Group(), canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round(WIDE * SHARP), Math.round(TALL * SHARP)];

    const map = new THREE.CanvasTexture(canvas), own = { real: { value: real }, clock: { value: 0 }, bright: { value: 1 }, grey_: { value: 0 }, pale: { value: 0.66 }, hue: { value: new THREE.Color('#8dffcb') }, back: { value: new THREE.Matrix4() } };
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    // The title again, by itself, for the light to come out of.
    const said = document.createElement('canvas');
    [said.width, said.height] = [WIDE, TALL];
    const word = { value: new THREE.CanvasTexture(said) }, kind = { value: 0 };

    const tooled = { value: kit.reliefs.sagacity }, paint = ghostly(new THREE.MeshStandardMaterial({ map, roughness: 0.72, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: dim ? 0.02 : 0.1, envMap: all.room, envMapIntensity: dim ? 0.35 : 0.85, fog: false }), own, { grain: 0.75, tooled, word, kind });
    const skins = {
        cloth: ghostly(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, fog: false }), own, { much: 1.25, grain: 0.5, fine: 5 }),
        metal: ghostly(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.9, envMap: all.room, envMapIntensity: dim ? 0.5 : 1.25, side: THREE.DoubleSide, fog: false }), own, { grain: 0.14, fine: 5 }),
        light: ghostly(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), own, { much: 0.3, grain: 0 }),
    };
    // Weather, under glass, for the ones that keep some.
    skins.storm = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...own, worn: { value: wear() } },
        vertexShader: 'varying vec2 on; void main() { on = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform sampler2D worn; uniform float clock, real, grey_; varying vec2 on;
            void main() {
                float r = length(on), a = atan(on.y, on.x), all = 0.;

                // Five of them, each from the middle to somewhere on the ring, and each in its own time.
                for (float i = 0.; i < 5.; i++) {
                    float beat = clock * (.7 + i * .13) + i * 3.7, n = floor(beat), aim = fract(sin(n * 12.9 + i * 78.2) * 43758.5) * 6.283, bend = (texture2D(worn, vec2(r * .34 + n * .37, i * .21 + clock * .03)).g - .5) * 1.5 * r + (texture2D(worn, vec2(r * 1.2 - n * .13, i * .4)).g - .5) * .5 * r;
                    float off = abs(mod(a - aim - bend + 3.1416, 6.2832) - 3.1416) * max(r, .05);
                    all += (.010 / (off + .008) - .05) * sin(fract(beat) * 3.1416) * smoothstep(1., .82, r) * step(0., .2 - off);
                }

                float cloud = texture2D(worn, on * .22 + vec2(clock * .02, -clock * .013)).g, glass = smoothstep(.6, 1., r) * .35 + smoothstep(.34, .0, length(on - vec2(-.36, .46))) * .3;
                vec3 colour = vec3(.2, .56, 1.) * (all * .9 + cloud * cloud * .5 + exp(-r * 5.) * .9 + glass) + vec3(.8, .95, 1.) * all * all * .5;
                colour = mix(colour, vec3(dot(colour, vec3(.33))), grey_);
                gl_FragColor = vec4(colour * smoothstep(1., .96, r) * (.35 + real * .65), 1.);
            }`,
    });
    skins.gem = ghostly(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.3, envMap: all.room, envMapIntensity: 1.3, emissive: '#ff1f4a', emissiveIntensity: 0.45, fog: false }), own, { much: 0.3, grain: 0 });

    const mesh = (into, skin) => { const one = new THREE.Mesh(all.sheet, skin); one.visible = false; into.add(one); return one; };
    const body = {}, lid = {}, movers = Array.from({ length: MOVERS }, () => mesh(cover, skins.cloth));
    for (const kind of ['cloth', 'metal', 'light']) { body[kind] = mesh(group, skins[kind]); lid[kind] = mesh(cover, skins[kind]); }

    const face = mesh(cover, paint), plain = new THREE.MeshBasicMaterial({ map: all.written, fog: false }), sheet = new THREE.Mesh(all.sheet, plain), aura = glow('#8dffcb', 1.9, 0.2);
    hinge.position.set(-W / 2, 0, D / 2);
    cover.position.x = W / 2;
    face.visible = true;
    face.position.z = 0.0128;
    sheet.position.set(0.006, 0, D / 2 - 0.012);
    sheet.visible = false;
    aura.position.z = -0.25;
    aura.material.map = halo;
    aura.visible = !dim;
    hinge.add(cover);
    group.add(hinge, sheet, aura);

    let bound = '', going = [], parcel = null, rags = null;

    return {
        group, paint, own,

        /* `i` picks one of the three of that kind, and `gone` is which words the Ink has had. */
        bind(nation, title, i = 0, gone = []) {
            const key = [nation, title, i, gone].join('|');
            if (bound === key) return;

            bound = key;
            front(canvas, nation, title, i, gone, false);
            glyphs(said, nation, title, gone);
            word.value.needsUpdate = true;
            kind.value = NATIONS.indexOf(nation);
            map.needsUpdate = true;
            tooled.value = all.reliefs[nation];
            own.hue.value.set(GLOWS[nation]);
            own.pale.value = ['dreams', 'radiance'].includes(nation) ? 1.06 : 0.66;      // white leather would be nothing but light
            aura.material.color.set(GLOWS[nation]);

            const made = all[nation], put = (one, shape) => { one.visible = Boolean(shape); if (shape) one.geometry = shape; };
            for (const kind of ['cloth', 'metal', 'light']) { put(body[kind], made.body[kind]); put(lid[kind], made.lid[kind]); }
            face.geometry = made.face;
            own.grey_.value = 0;
            this.wrap(false);
            this.rip(false);

            going = made.moving.slice(0, MOVERS);
            movers.forEach((one, n) => {
                const it = going[n];
                one.visible = Boolean(it);
                if (!it) return;

                (it.onLid ? cover : group).add(one);
                one.geometry = it.shape;
                one.material = skins[it.kind];
                one.position.set(...it.where);
                one.rotation.set(0, 0, 0, 'XYZ');
                one.scale.set(1, 1, 1);
            });
        },

        /* What it is called, on the back of it, for a book that is going to be on a shelf. */
        label(title) {
            const long = H * 0.6, wide = D * 0.86, map_ = drawn(128, 512, (b, w, h) => {
                b.fillStyle = '#10261d';
                b.fillRect(0, 0, w, h);
                b.strokeStyle = b.fillStyle = '#e6c26a';
                b.lineWidth = 7;
                b.strokeRect(6, 6, w - 12, h - 12);
                b.translate(w / 2, h / 2);
                b.rotate(Math.PI / 2);
                b.textAlign = 'center';
                b.textBaseline = 'middle';
                const words = title.split(' '), half = Math.ceil(words.length / 2), rows = words.length > 2 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [title];
                let size = 62;
                do { size -= 2; b.font = `700 ${size}px Alegreya, Georgia, serif`; } while (size > 20 && rows.some((one) => b.measureText(one).width > h - 50));
                rows.forEach((one, i) => b.fillText(one, 0, (i - (rows.length - 1) / 2) * 46 + 3));
            }), plate = new THREE.Mesh(new THREE.BoxGeometry(0.012, long, wide), ghostly(new THREE.MeshStandardMaterial({ map: map_, roughness: 0.7, fog: false }), own, { grain: 0.6 }));
            plate.position.set(-W / 2 - 0.026, 0.02, 0);
            return plate;
        },

        /* From 0, shut, to 1. */
        open(much) { hinge.rotation.y = -much * 2.7; sheet.visible = much > 0.01; },

        /* Whether somebody has had the middle out of it. What is left has an edge. */
        rip(on) {
            if (on && !rags) rags = new THREE.MeshBasicMaterial({ map: all.written, fog: false, alphaTest: 0.5, alphaMap: drawn(256, 360, (b, w, h) => { b.fillStyle = '#000000'; b.fillRect(0, 0, w, h); b.fillStyle = '#ffffff'; b.beginPath(); b.moveTo(0, 0); b.lineTo(w * 0.34, 0); for (let y = 0; y <= h; y += 9) b.lineTo(w * (0.2 + 0.1 * Math.sin(y * 0.021) + roll() * 0.13), y); b.lineTo(0, h); b.fill(); }) });
            sheet.material = on ? rags : plain;
        },

        /* In brown paper, or without any colour. */
        wrap(on) { if (on && !parcel) { parcel = wrapping(own); group.add(...parcel); } parcel?.forEach((one) => { one.visible = on; }); face.visible = !on; },
        fade(much) { own.grey_.value = much; if (much) { own.hue.value.set('#cfd8d8'); aura.material.color.set('#cfd8d8'); } },

        /* How much of it is there, from 0 to 1. */
        real(much) { own.real.value = much; },

        step(time) {
            own.clock.value = time;
            aura.material.opacity = 0.13 + own.real.value * 0.2 + Math.sin(time * 1.4) * 0.03;
            group.updateWorldMatrix(true, false);
            own.back.value.copy(group.matrixWorld).invert();
            going.forEach((it, n) => it.go(movers[n], time));
        },
    };
}


/* ---------------- the one from Mortem ---------------- */

const CLASPS = ['#d9a441', '#d7e0e6', '#efe6cf', '#bfeef0', '#1b1a24'];

/* Names, scratched over names. They were all in a hurry, and he was not. */
const skin_ = (title) => drawn(720, 1024, (b, w, h) => {
    const any = dice(4441);
    const back = b.createLinearGradient(0, 0, w, h);
    back.addColorStop(0, '#34323d'); back.addColorStop(0.5, '#1d1b25'); back.addColorStop(1, '#0c0b12');
    b.fillStyle = back;
    b.fillRect(0, 0, w, h);

    for (let i = 0; i < 90; i++) { const x = any() * w, y = any() * h, r = 30 + any() * 120, g = b.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? 'rgba(150, 146, 170, .09)' : 'rgba(0, 0, 0, .2)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)'); b.fillStyle = g; b.fillRect(x - r, y - r, r * 2, r * 2); }

    // Too small to read, unless one of them is yours.
    b.lineWidth = 1.3;
    for (let y = 26; y < h; y += 15) for (let x = 20 + any() * 20; x < w - 30;) { const long = 26 + any() * 60; b.strokeStyle = `rgba(206, 204, 226, ${0.14 + any() * 0.3})`; b.beginPath(); b.moveTo(x, y); for (let k = 0; k < long; k += 3) b.lineTo(x + k, y + (any() - 0.5) * 8); b.stroke(); x += long + 12; }

    // Cracks, and something the colour of ash underneath.
    for (let i = 0; i < 26; i++) { let x = any() * w, y = any() * h, turn = any() * 7; b.beginPath(); b.moveTo(x, y); for (let k = 0; k < 14; k++) { turn += (any() - 0.5) * 0.9; x += Math.cos(turn) * 15; y += Math.sin(turn) * 15; b.lineTo(x, y); } b.strokeStyle = 'rgba(0, 0, 0, .8)'; b.lineWidth = 3.4; b.stroke(); b.strokeStyle = 'rgba(170, 168, 186, .28)'; b.lineWidth = 1; b.stroke(); }

    // Somebody has mended it, more than once, with silver thread.
    const sew = (points) => { for (const [colour, thick] of [['rgba(150, 146, 166, .5)', 9], ['#050409', 6]]) { b.strokeStyle = colour; b.lineWidth = thick; b.beginPath(); points.forEach(([x, y]) => b.lineTo(x, y)); b.stroke(); } for (let i = 0; i + 1 < points.length; i++) { const [x0, y0] = points[i], [x1, y1] = points[i + 1], many = Math.round(Math.hypot(x1 - x0, y1 - y0) / 26); for (let k = 0; k < many; k++) { const x = x0 + (x1 - x0) * (k + 0.5) / many, y = y0 + (y1 - y0) * (k + 0.5) / many, a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2 + 0.25; b.strokeStyle = '#dfe3ee'; b.lineWidth = 3.4; b.beginPath(); b.moveTo(x - Math.cos(a) * 10, y - Math.sin(a) * 10); b.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); b.stroke(); } } };
    sew([[60, 790], [150, 742], [214, 800], [300, 772]]);
    sew([[690, 250], [604, 224], [560, 160], [486, 150]]);
    sew([[470, 1000], [500, 900], [610, 862]]);

    // What it is called. Whoever wrote this pressed much harder than the rest.
    if (!title) return;

    b.textAlign = 'center';
    b.textBaseline = 'middle';
    let size = 104, lines = [''];
    for (; size > 40; size *= 0.94) { b.font = `700 ${size}px Alegreya, Georgia, serif`; lines = ['']; for (const word of title.split(' ')) { const next = `${lines.at(-1)} ${word}`.trim(); if (b.measureText(next).width > w * 0.62 && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; } if (lines.length < 3 && lines.every((one) => b.measureText(one).width <= w * 0.62)) break; }
    lines.forEach((one, i) => { const y = h * 0.72 + (i - (lines.length - 1) / 2) * size * 0.96; b.fillStyle = '#050409'; b.fillText(one, w * 0.52 + 4, y + 5); b.fillStyle = '#e9e4d4'; b.shadowColor = '#b9b4e6'; b.shadowBlur = 16; b.fillText(one, w * 0.52, y); b.shadowBlur = 0; });
});

/* What is on the first page, and on all of the others. The last one is still wet. */
const names = () => drawn(420, 600, (b, w, h) => {
    const any = dice(8101);
    b.fillStyle = '#fbf6e6';
    b.fillRect(0, 0, w, h);
    const old = b.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.7);
    old.addColorStop(0, 'rgba(0, 0, 0, 0)'); old.addColorStop(1, 'rgba(120, 90, 40, .4)');
    b.fillStyle = old;
    b.fillRect(0, 0, w, h);
    b.strokeStyle = '#23222e';
    b.lineCap = 'round';

    for (let row = 0; row < 25; row++) for (const x0 of [34, 224]) {
        const y = 36 + row * 21.5, last = row === 24 && x0 === 224;
        if (last) b.strokeStyle = '#050409';
        b.lineWidth = last ? 3.4 : 1.7;

        for (let part = 0, x = x0 + any() * 6; part < 2; part++) {
            const long = last && part ? 26 : 34 + any() * 42;
            b.beginPath();
            b.moveTo(x, y);
            b.quadraticCurveTo(x + 3, y - 17, x + 9, y - 1);
            for (let k = 10; k < long; k += 5) b.quadraticCurveTo(x + k + 1, y - 4 - any() * (any() > 0.8 ? 11 : 5), x + k + 5, y);
            b.stroke();
            x += long + 12;
        }
    }
});

/* `set` says how many of its clasps are undone. It opens its eye as they go. */
export function sealed(title = '') {
    const group = new THREE.Group(), hinge = new THREE.Group(), wide = 0.78, tall = 1.1, deep = 0.26, map = skin_(title);
    const bone = aged(new THREE.MeshStandardMaterial({ color: '#ece4cf', roughness: 0.62, fog: false, vertexColors: true }), { grain: 0.25, fine: 5 }), hide = aged(new THREE.MeshStandardMaterial({ map, roughness: 0.78, fog: false }), { grain: 1, fine: 2.6 });

    /* ---- boards and pages ---- */

    const pages = heap();
    for (let i = 0; i < 13; i++) { const wander = Math.sin(i * 2.7) * 0.014; pages.box(wide - 0.06 + wander, tall - 0.07 + Math.cos(i * 3.1) * 0.016, (deep - 0.05) / 13 - 0.0016, ['#b9b4a6', '#8f8b83', '#cfc9b8', '#6f6c69'][i % 4], [0.012 + wander / 2, 0, -deep / 2 + 0.03 + (i + 0.5) * (deep - 0.05) / 13], [0, 0, Math.sin(i * 1.9) * 0.012]); }

    const rough = (shape, much) => { const p = shape.attributes.position, any = dice(977); for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) > wide / 2 - 0.02 || Math.abs(p.getY(i)) > tall / 2 - 0.02) { const k = Math.sin(p.getX(i) * 41 + p.getY(i) * 37) * much + (any() - 0.5) * 0.002; p.setX(i, p.getX(i) * (1 + k)); p.setY(i, p.getY(i) * (1 + k * 0.8)); } shape.computeVertexNormals(); return shape; };
    const board = () => rough(new THREE.BoxGeometry(wide, tall, 0.034, 18, 26, 1), 0.022), back = new THREE.Mesh(board(), hide), lining = aged(new THREE.MeshStandardMaterial({ color: '#2a2436', roughness: 0.9, fog: false }), { grain: 1, fine: 2.6 }), lid = new THREE.Mesh(board(), [hide, hide, hide, hide, hide, lining]), paper = new THREE.Mesh(pages.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false }));
    back.position.z = -deep / 2;
    group.add(back, paper);

    // What you would see first, if it were ever open.
    const list = new THREE.Mesh(new THREE.PlaneGeometry(wide - 0.08, tall - 0.09), new THREE.MeshBasicMaterial({ map: names(), fog: false }));
    list.position.z = deep / 2 - 0.018;
    list.visible = false;
    group.add(list);

    /* ---- a spine, in the other sense ---- */

    const spine = heap(), ivory = (k) => ['#efe7d2', '#dcd2b8', '#f6f0df'][k % 3];

    for (let i = 0; i < 11; i++) {
        const y = tall / 2 - 0.05 - i * (tall - 0.1) / 10, big = 1 + Math.sin(i / 10 * Math.PI) * 0.18;
        spine.add(new THREE.CylinderGeometry(0.066, 0.078, 0.066, 12), ivory(i), [-wide / 2 - 0.012, y, 0], [0, 0, 0], [0.86 * big, 1, 1.24 * big]);
        spine.add(new THREE.CylinderGeometry(0.081, 0.068, 0.02, 12), ivory(i + 1), [-wide / 2 - 0.012, y + 0.036, 0], [0, 0, 0], [0.86 * big, 1, 1.24 * big]);
        spine.add(new THREE.SphereGeometry(0.046, 14, 10), ivory(i + 2), [-wide / 2 - 0.07 * big, y - 0.01, 0], [0, 0, 0], [1.1, 0.72, 0.9]);
    }

    group.add(new THREE.Mesh(spine.done(), bone));

    /* ---- the front: ribs, flowers, and an eye ---- */

    hinge.position.set(-wide / 2, 0, deep / 2);
    lid.position.x = wide / 2;
    hinge.add(lid);
    group.add(hinge);

    const ribs = heap(), z = 0.03, from = -0.004;
    for (const y of [0.44, -0.44]) { const reach = 0.36, sink = Math.sign(y) * -0.035; ribs.add(hoop([[from, y, 0.012], [0.08, y + sink * 0.2, z + 0.03], [reach * 0.62, y + sink * 0.7, z + 0.028], [reach, y + sink * 2.1, z - 0.004]], 0.029, 28, 10), '#efe7d2'); ribs.ball(0.036, '#f6f0df', [reach, y + sink * 2.1, z - 0.002]); }

    // Asphodel, in the corners. Somebody asked for it to be put there.
    const flower = (x, y, size_, turn, size = size_ * 1.15) => { for (let i = 0; i < 6; i++) ribs.add(petal(0.075 * size, 0.026 * size), i % 2 ? '#ffffff' : '#e9e6f4', [x, y, 0.024 + (i % 2) * 0.004], [0.32, 0, turn + i / 6 * TAU]); ribs.ball(0.011 * size, '#e8c65e', [x, y, 0.036]); };
    flower(wide - 0.1, tall / 2 - 0.11, 1.15, 0); flower(wide - 0.2, tall / 2 - 0.07, 0.72, 0.4); flower(wide - 0.075, tall / 2 - 0.215, 0.66, 0.9);
    flower(wide - 0.1, -tall / 2 + 0.12, 1, 0.3); flower(wide - 0.19, -tall / 2 + 0.075, 0.62, 0.7);
    for (const [x, y, turn] of [[wide - 0.16, tall / 2 - 0.16, 2.4], [wide - 0.23, tall / 2 - 0.12, 1.9], [wide - 0.17, -tall / 2 + 0.17, 0.8]]) ribs.add(petal(0.11, 0.018), '#7f8f7c', [x, y, 0.02], [0.1, 0, turn]);
    hinge.add(new THREE.Mesh(ribs.done(), bone));

    const eye = new THREE.Group(), lids = [], LONG = 0.25, HIGH = 0.132;
    eye.position.set(wide * 0.5, 0.115, 0.018);
    hinge.add(eye);

    const rim = heap(), almond = [];
    for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; almond.push([Math.cos(a) * (LONG + 0.02), Math.sin(a) * (HIGH + 0.012) * Math.abs(Math.sin(a)) ** 0.42, 0.006]); }
    rim.add(hoop(almond, 0.026, 80, 10), '#e6dcc2');
    eye.add(new THREE.Mesh(rim.done(), bone));

    const iris = drawn(256, 256, (b, w) => { const c = w / 2, g = b.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#020205'); g.addColorStop(0.3, '#05050a'); g.addColorStop(0.36, '#7fe9d0'); g.addColorStop(0.62, '#2b5f86'); g.addColorStop(0.9, '#1a1836'); g.addColorStop(1, '#07060f'); b.fillStyle = g; b.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; b.strokeStyle = `rgba(210, 255, 244, ${i % 3 ? 0.12 : 0.34})`; b.lineWidth = 1.4; b.beginPath(); b.moveTo(c + Math.cos(a) * c * 0.35, c + Math.sin(a) * c * 0.35); b.lineTo(c + Math.cos(a) * c * (0.6 + (i % 5) * 0.06), c + Math.sin(a) * c * (0.6 + (i % 5) * 0.06)); b.stroke(); } b.fillStyle = 'rgba(255, 255, 255, .9)'; b.beginPath(); b.arc(c - 26, c - 30, 11, 0, 7); b.fill(); });
    const well = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: '#0a0911', fog: false })), ball = new THREE.Mesh(new THREE.CircleGeometry(0.135, 48), new THREE.MeshBasicMaterial({ map: iris, fog: false, transparent: true }));
    well.scale.set(LONG + 0.012, HIGH + 0.004, 1);
    well.position.z = 0.002;
    ball.position.z = 0.005;
    eye.add(well, ball);

    // Two lids, that let go of each other a little at a time.
    for (const side of [1, -1]) {
        const shape = new THREE.PlaneGeometry(2, 1, 28, 6), p = shape.attributes.position, rest = p.array.slice();
        eye.add(new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: '#565066', roughness: 0.55, side: THREE.DoubleSide, fog: false })));

        lids.push((much) => {
            for (let i = 0; i < p.count; i++) {
                const x = rest[i * 3], v = rest[i * 3 + 1] + 0.5, edge = Math.sqrt(Math.max(0, 1 - x * x)) ** 1.42, y = edge * (much + (1 - much) * v), swell = Math.sqrt(Math.max(0, 1 - x * x - y * y * 0.86));
                p.setXYZ(i, x * (LONG + 0.012), side * y * (HIGH + 0.012), 0.009 + swell * 0.036);
            }

            p.needsUpdate = true;
            shape.computeVertexNormals();
        });
    }

    // One tear. It has been on its way down for a very long time.
    const wet = new THREE.MeshStandardMaterial({ color: '#05050b', roughness: 0.12, metalness: 0.2, fog: false }), tear = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 14, 12), wet), track = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 1, 0.004).translate(0, -0.5, 0), wet);
    tear.scale.set(1, 1.5, 0.6);
    track.position.set(0.012, -HIGH * 0.8, 0.012);
    eye.add(tear, track);

    /* ---- five hands that hold it shut ---- */

    const clasps = CLASPS.map((colour, i) => {
        const hand = new THREE.Group(), y = tall / 2 - 0.13 - i * (tall - 0.26) / 4, made = heap(), metal = aged(new THREE.MeshStandardMaterial({ color: colour, roughness: [0.3, 0.25, 0.6, 0.08, 0.35][i], metalness: [0.55, 0.55, 0, 0.1, 0.4][i], transparent: i === 3, opacity: i === 3 ? 0.72 : 1, emissive: colour, emissiveIntensity: i === 3 ? 0.22 : 0.06, fog: false }), { much: i === 3 ? 0.3 : 1, grain: 0.15, fine: 5 });
        const strap = heap();
        strap.box(0.06, 0.07, 0.02, '#ffffff', [-0.004, 0, -deep - 0.04]).box(0.02, 0.066, deep + 0.05, '#ffffff', [0.026, 0, -deep / 2 - 0.02]).add(new THREE.CylinderGeometry(0.017, 0.017, 0.086, 12), '#ffffff', [0.026, 0, 0.006]);
        // Four fingers and a thumb, bent over the edge.
        for (let f = 0; f < 4; f++) { const fy = 0.036 - f * 0.024, long = [0.1, 0.13, 0.12, 0.09][f]; made.add(hoop([[0.024, fy, -0.01], [0.022, fy, 0.03], [-0.02, fy, 0.05], [-long, fy + (1.5 - f) * 0.006, 0.031]], 0.0135, 14, 9), '#ffffff'); made.ball(0.0158, '#ffffff', [-0.012, fy, 0.049]).ball(0.0148, '#ffffff', [-long * 0.62, fy + (1.5 - f) * 0.004, 0.043]); }
        made.add(hoop([[0.024, -0.045, -0.01], [0.012, -0.062, 0.028], [-0.045, -0.072, 0.036]], 0.0145, 10, 9), '#ffffff');
        hand.add(new THREE.Mesh(made.done().translate(-0.026, 0, -0.006), metal));
        hand.position.set(wide / 2 + 0.032, y, deep / 2 + 0.012);
        const arm = new THREE.Mesh(strap.done(), metal);
        arm.position.set(wide / 2 + 0.006, y, deep / 2 + 0.006);
        group.add(hand, arm);
        return { hand, open: 0 };
    });

    const shine = glow('#c9c4ff', 3.2, 0.2);
    shine.position.z = -0.4;
    group.add(shine);

    let undone = 0, wake = 0, wide_ = 0;

    return {
        group, shine,
        set(many) { undone = many; },
        now(many) { undone = many; wake = many / 5; clasps.forEach((one, i) => { one.open = i < many ? 1 : 0; }); },
        open(much) { wide_ = much; },

        step(dt, time) {
            clasps.forEach((one, i) => {
                one.open = ease(one.open, i < undone ? 1 : 0, 3.4, dt);
                one.hand.rotation.y = one.open * 2.3;
            });

            wake = ease(wake, undone / 5, 1.6, dt);
            const blink = undone && time % 6.1 < 0.22 ? Math.sin(time % 6.1 / 0.22 * Math.PI) : 0, much = wake * 0.86 * (1 - blink);
            lids[0](much);
            lids[1](much * 0.72);
            ball.position.x = Math.sin(time * 0.43) * 0.028 * wake;
            ball.position.y = Math.sin(time * 0.31) * 0.012 * wake;

            const fall = (time * 0.05) % 1, down = 0.03 + fall ** 1.6 * 0.07;
            tear.position.set(0.012, -HIGH * 0.8 - down, 0.016);
            track.scale.y = down;
            hinge.rotation.y = -wide_ * 2.6;
            list.visible = wide_ > 0.01;
            shine.material.opacity = 0.12 + Math.sin(time * 0.9) * 0.05;
        },
    };
}
