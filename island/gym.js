/* ============================================================
   The gym: a timber hall with one station for each lift.

   Every bar is loaded with the plates that add up to the weight on
   its board, so the numbers and the equipment always agree.

   Built around its own floor centre, with the front doors towards
   +z. Equipment is modelled in metres, then scaled up by K to suit
   the size of the island.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const K = 1.9;
const HALL = { w: 36, d: 28, wall: 8, rise: 5 };

/* All three face the front doors. `mark` is where the diamond floats,
   and `look` is where you stand and what you face for a closer look. */
export const STATIONS = {
    squat:    { x: -11.5, z: -9.6, label: 'Squat',       board: [-11.5, 6.45, -13.55], mark: [-11.5, 2.5, -8.4], look: { from: [1.0, 3.5, 9.4], to: [0, 3.7, 0] } },
    deadlift: { x: 0,     z: -4.6, label: 'Deadlift',    board: [0, 9.75, -13.55],     mark: [0, 1.6, -4.2],     look: { from: [1.0, 4.6, 9.0], to: [0, 2.7, 0] } },
    bench:    { x: 11.5,  z: -9.4, label: 'Bench press', board: [11.5, 6.45, -13.55],  mark: [11.5, 2.75, -9.8], look: { from: [1.0, 3.5, 9.2], to: [0, 3.5, 0] } },
};

/* What you cannot walk through: centre x, centre z, half width, half depth. */
export const BLOCKS = [
    [-18, 0, 0.5, 14.4], [18, 0, 0.5, 14.4],
    [-10.9, 14, 7.4, 0.5], [10.9, 14, 7.4, 0.5], [-11.6, -14, 6.6, 0.5], [11.6, -14, 6.6, 0.5],
    [-11.5, -9.6, 2.4, 1.6], [11.5, -9.4, 2.1, 1.9], [0, -4.6, 2.2, 0.6],
    [16.2, 7.2, 1.2, 4.0], [16.4, -2.4, 1.2, 3.6], [-15.2, 10.2, 1.9, 2.0], [8.4, 9.6, 0.8, 1.6],
    [-6.6, 17, 1.9, 1.9], [6.6, 17, 1.9, 1.9],
];


/* ---------------- the numbers ---------------- */

/* Heaviest row for each lift. The more recent one wins a tie, which is
   the same rule the Personal page uses. */
export function bestLifts(rows) {
    const best = {};

    for (const row of rows ?? []) {
        const weight = Number(row?.weight_kg), key = row?.lift;
        if (!(key in STATIONS) || !Number.isFinite(weight) || weight <= 0) continue;

        const now = best[key];
        const newer = now && String(row.achieved_on ?? '') > String(now.achieved_on ?? '');
        if (!now || weight > now.weight || (weight === now.weight && newer)) {
            best[key] = { weight, reps: Number(row.reps) || null, achieved_on: row.achieved_on ?? null };
        }
    }

    return best;
}

/* The other sets worth showing: lighter than the best, but for more
   reps than anything heavier. 115 x 1, 110 x 4, 105 x 6 and so on. */
export function repSets(rows, key, best) {
    const sets = (rows ?? [])
        .filter((row) => row?.lift === key)
        .map((row) => ({ weight: Number(row.weight_kg), reps: Number(row.reps) }))
        .filter(({ weight, reps }) => weight > 0 && Number.isInteger(reps) && reps > 0 && best && weight < best.weight)
        .sort((a, b) => b.weight - a.weight || b.reps - a.reps);

    let most = best?.reps ?? 1;
    return sets.filter(({ reps }) => {
        const more = reps > most;
        most = Math.max(most, reps);
        return more;
    }).slice(0, 4);
}

export const kilos = (n) => String(Number(Number(n).toFixed(2)));

export function liftDetail({ reps, achieved_on }) {
    const parts = [];
    if (reps) parts.push(reps === 1 ? 'Single' : `${reps} reps`);

    const found = /^(\d{4})-(\d{2})/.exec(achieved_on ?? '');
    if (found) {
        const month = new Date(Date.UTC(+found[1], found[2] - 1, 1));
        parts.push(month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }));
    }

    return parts.join(', ');
}

/* Competition plates: kilos, colour, radius, thickness. */
const PLATES = [
    [25, '#b5202c', 0.225, 0.060], [20, '#1d4aa8', 0.225, 0.052], [15, '#e0a81c', 0.225, 0.042], [10, '#2b8a4b', 0.225, 0.034],
    [5, '#e8e6e0', 0.115, 0.026], [2.5, '#8f2029', 0.095, 0.020], [1.25, '#b9bdc2', 0.080, 0.015],
];

/* The plates for one side of a 20 kg bar, heaviest first. */
export function platesFor(weight) {
    let left = (weight - 20) / 2;
    const side = [];

    for (const plate of PLATES) {
        while (left >= plate[0] - 0.001 && side.length < 9) {
            side.push(plate);
            left -= plate[0];
        }
    }

    return side;
}


/* ---------------- building blocks ---------------- */

/* Gathers shapes by material and draws each material once. */
class Kit {
    constructor() { this.bins = new Map(); }

    add(material, shape, place) {
        const plain = shape.index ? shape.toNonIndexed() : shape.clone();
        for (const name of Object.keys(plain.attributes)) if (!['position', 'normal'].includes(name)) plain.deleteAttribute(name);
        if (place) plain.applyMatrix4(place);
        if (!this.bins.has(material)) this.bins.set(material, []);
        this.bins.get(material).push(plain);
    }

    box(material, w, h, d, x, y, z, place, tilt = 0) {
        this.add(material, new THREE.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z), place);
    }

    rod(material, r, long, axis, x, y, z, place, sides = 14) {
        const shape = new THREE.CylinderGeometry(r, r, long, sides);
        if (axis === 'x') shape.rotateZ(Math.PI / 2);
        if (axis === 'z') shape.rotateX(Math.PI / 2);
        this.add(material, shape.translate(x, y, z), place);
    }

    build(group) {
        for (const [material, shapes] of this.bins) {
            const mesh = new THREE.Mesh(mergeGeometries(shapes), material);
            mesh.castShadow = !material.transparent;
            mesh.receiveShadow = true;
            group.add(mesh);
        }
    }
}


const plateShapes = new Map();

function plateShape(r, thick) {
    const key = `${r},${thick}`;
    if (!plateShapes.has(key)) {
        const t = thick / 2, small = r < 0.2;
        const side = small
            ? [[0.026, t], [r * 0.93, t], [r, t * 0.6]]
            : [[0.026, t * 1.05], [0.062, t * 1.05], [0.068, t * 0.45], [r * 0.80, t * 0.45], [r * 0.85, t], [r * 0.975, t], [r, t * 0.75]];
        const outline = [...side, ...side.toReversed().map(([a, b]) => [a, -b])].map(([a, b]) => new THREE.Vector2(a, -b));
        plateShapes.set(key, new THREE.LatheGeometry(outline, 40).rotateZ(Math.PI / 2));
    }
    return plateShapes.get(key);
}

const move = (x, y, z, turn = 0, size = 1) => new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size, size));


/* ---------------- the hall ---------------- */

export function buildGym({ solid, weather, lifts }) {
    const group = new THREE.Group(), kit = new Kit();

    const timber = weather(new THREE.MeshStandardMaterial({ color: '#8a5f3c', roughness: 0.78 }), { size: 0.22, bump: 0.35, stain: 0.6 });
    const dark   = weather(new THREE.MeshStandardMaterial({ color: '#3b2a20', roughness: 0.8 }), { size: 0.22, bump: 0.35, stain: 0.5 });
    const stone  = weather(new THREE.MeshStandardMaterial({ color: '#cbbfa8', roughness: 0.92 }), { size: 0.13, bump: 0.6, stain: 0.55, moss: 0.35 });
    const plain  = weather(new THREE.MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.9 }), { size: 0.10, bump: 0.18, stain: 0.28 });
    const roof   = weather(new THREE.MeshStandardMaterial({ color: '#4a5a58', roughness: 0.75 }), { size: 0.16, bump: 0.4, stain: 0.6, moss: 0.75 });
    const rubber = weather(new THREE.MeshStandardMaterial({ color: '#4a4a4b', roughness: 0.93 }), { size: 0.7, bump: 0.22, stain: 0.55 });
    const deck   = weather(new THREE.MeshStandardMaterial({ color: '#c08a54', roughness: 0.5 }), { size: 0.3, bump: 0.12, stain: 0.35 });
    const pad    = weather(new THREE.MeshStandardMaterial({ color: '#17181b', roughness: 0.55 }), { size: 0.9, bump: 0.12, stain: 0.3 });
    const red    = weather(new THREE.MeshStandardMaterial({ color: '#b5202c', roughness: 0.5 }), { size: 0.5, bump: 0.08, stain: 0.2 });
    const frame  = weather(new THREE.MeshStandardMaterial({ color: '#2d2c2d', roughness: 0.5, metalness: 0.2 }), { size: 1.3, bump: 0.04, stain: 0.25 }), steel = solid('#c5cad1', 0.24, 0.9);
    const glass  = new THREE.MeshStandardMaterial({ color: '#cfe6ea', roughness: 0.05, transparent: true, opacity: 0.13, depthWrite: false, emissive: '#ffb45a', emissiveIntensity: 0 });
    const strip  = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffe2b0', emissiveIntensity: 1.6 });

    const paints = new Map();
    const paint = (color) => {
        if (!paints.has(color)) paints.set(color, weather(new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide }), { size: 0.7, bump: 0.05, stain: 0.18 }));
        return paints.get(color);
    };

    const { w, d, wall, rise } = HALL, half = w / 2;
    const R = (half * half + rise * rise) / (2 * rise), mid = wall + rise - R;
    const arch = (x) => mid + Math.sqrt(R * R - x * x);


    // End walls follow the curve of the roof, with holes for doors and windows.
    const hole = (x0, x1, y0, y1) => new THREE.Path([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => new THREE.Vector2(x, y)));

    const endWall = (z, holes) => {
        const line = [new THREE.Vector2(-half, -1.5), new THREE.Vector2(half, -1.5)];
        for (let i = 0; i <= 24; i++) { const x = half - i / 24 * w; line.push(new THREE.Vector2(x, arch(x))); }
        const shape = new THREE.Shape(line);
        shape.holes = holes.map((one) => hole(...one));
        kit.add(plain, new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).translate(0, 0, z - 0.3));
    };

    const pane = (x0, x1, y0, y1, z) => {
        const wide = x1 - x0, tall = y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2;
        kit.box(glass, wide, tall, 0.06, x, y, z);
        for (let i = 0; i <= 3; i++) kit.box(dark, 0.22, tall + 0.2, 0.5, x0 + wide * i / 3, y, z);
        for (let i = 0; i <= 2; i++) kit.box(dark, wide + 0.2, 0.2, 0.46, x, y0 + tall * i / 2, z);
    };

    endWall(d / 2, [[-3.5, 3.5, 0.02, 6.6], [-15.5, -6, 2.2, 7], [6, 15.5, 2.2, 7]]);
    endWall(-d / 2, [[-5, 5, 0.02, 7]]);
    pane(-15.5, -6, 2.2, 7, d / 2);
    pane(6, 15.5, 2.2, 7, d / 2);

    const sideWall = (x, windows) => {
        const shape = new THREE.Shape([[-d / 2, -1.5], [d / 2, -1.5], [d / 2, wall], [-d / 2, wall]].map(([a, b]) => new THREE.Vector2(a, b)));
        shape.holes = windows.map(([a, b]) => hole(a, b, 2.6, 7));
        kit.add(plain, new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3).rotateY(-Math.PI / 2).translate(x, 0, 0));
        for (const [a, b] of windows) {
            kit.box(glass, 0.06, 4.4, b - a, x, 4.8, (a + b) / 2);
            for (let i = 0; i <= 2; i++) kit.box(dark, 0.5, 4.6, 0.22, x, 4.8, a + (b - a) * i / 2);
            for (let i = 0; i <= 2; i++) kit.box(dark, 0.46, 0.2, b - a + 0.2, x, 2.6 + 2.2 * i, (a + b) / 2);
        }
    };
    sideWall(-half, [[-11.6, -7.6], [-5, 0.4], [2.6, 8]]);
    sideWall(half, [[-11.6, -7.6], [2.4, 6.6], [8, 12.6]]);

    // A stone plinth, timber posts and a heavy door frame.
    for (const side of [-1, 1]) {
        kit.box(stone, 1.3, 3.2, d + 1.4, side * (half + 0.1), -0.1, 0);
        kit.box(stone, 14.4, 3.2, 1.2, side * 11.1, -0.1, d / 2 + 0.1);
        kit.box(stone, 13, 3.2, 1.2, side * 11.8, -0.1, -d / 2 - 0.1);
        for (const z of [-14.2, -7, 0, 7, 14.2]) kit.box(timber, 0.9, wall + 1.4, 0.9, side * (half + 0.45), wall / 2 - 0.6, z);
        kit.box(timber, 0.8, 7.2, 1.56, side * 3.9, 3.5, d / 2 + 0.15);
        kit.box(timber, 0.8, 7.6, 1.56, side * 5.4, 3.7, -d / 2 - 0.15);
    }
    kit.box(timber, 9.6, 0.9, 1.5, 0, 7.1, d / 2 + 0.15);
    kit.box(timber, 12.6, 0.9, 1.5, 0, 7.5, -d / 2 - 0.15);

    // Sliding doors, pushed open.
    for (const side of [-1, 1]) {
        kit.box(dark, 3.3, 6.4, 0.16, side * 5.6, 3.25, d / 2 + 0.95);
        for (const y of [1.2, 3.2, 5.2]) kit.box(timber, 3.4, 0.34, 0.26, side * 5.6, y, d / 2 + 0.98);
    }
    kit.rod(steel, 0.09, 15, 'x', 0, 6.75, d / 2 + 0.95);

    // A vaulted roof with two long skylights, carried on ribs.
    const vault = (from, to, inner, outer, z0, z1, material) => {
        const line = [];
        for (let i = 0; i <= 12; i++) { const a = from + (to - from) * i / 12; line.push(new THREE.Vector2(Math.sin(a) * outer, mid + Math.cos(a) * outer)); }
        for (let i = 12; i >= 0; i--) { const a = from + (to - from) * i / 12; line.push(new THREE.Vector2(Math.sin(a) * inner, mid + Math.cos(a) * inner)); }
        kit.add(material, new THREE.ExtrudeGeometry(new THREE.Shape(line), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0));
    };

    const deg = Math.PI / 180, edge = 34.5 * deg, long = d / 2 + 2.2;
    for (const [a, b] of [[-edge, -15 * deg], [-7 * deg, 7 * deg], [15 * deg, edge]]) {
        vault(a, b, R + 0.22, R + 0.75, -long, long, roof);
        vault(a, b, R, R + 0.2, -d / 2 + 0.3, d / 2 - 0.3, timber);
    }
    for (const side of [-1, 1]) vault(side * 7 * deg, side * 15 * deg, R + 0.35, R + 0.42, -long, long, glass);
    for (let i = 0; i < 7; i++) {
        const z = -d / 2 + 1 + i * (d - 2) / 6;
        vault(-31 * deg, 31 * deg, R - 0.62, R + 0.05, z - 0.24, z + 0.24, timber);
        kit.rod(steel, 0.06, w - 0.6, 'x', 0, wall - 0.05, z);
        for (const x of [-9, 9]) kit.rod(steel, 0.05, arch(x) - wall - 0.4, 'y', x, (arch(x) + wall) / 2, z);
    }
    for (const x of [-6.4, 6.4]) {
        kit.box(frame, 0.5, 0.16, 20, x, 8.6, 0);
        kit.box(strip, 0.3, 0.06, 19.6, x, 8.5, 0);
        for (const z of [-8, 0, 8]) kit.rod(steel, 0.025, 3, 'y', x, 10.2, z);
    }

    // Rubber floor in large tiles, with a wooden walkway through the middle.
    kit.box(stone, w + 1, 2.6, d + 1, 0, -1.42, 0);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) kit.box(rubber, 3.94, 0.12, 3.94, -16 + i * 4, -0.05, -12 + j * 4);
    kit.box(deck, 5.6, 0.13, d - 0.6, 0, -0.03, 0);
    for (const side of [-1, 1]) kit.box(red, 0.16, 0.135, d - 0.6, side * 2.85, -0.03, 0);


    // ---------------- equipment ----------------

    const loadedBar = (place, weight, height) => {
        const at = place.clone().multiply(new THREE.Matrix4().makeTranslation(0, height, 0));
        kit.rod(steel, 0.0145, 1.32, 'x', 0, 0, 0, at, 12);

        for (const side of [-1, 1]) {
            kit.rod(steel, 0.025, 0.43, 'x', side * 0.875, 0, 0, at, 16);
            kit.rod(steel, 0.037, 0.03, 'x', side * 0.662, 0, 0, at, 18);

            let x = 0.68;
            for (const [, color, r, thick] of weight ? platesFor(weight) : []) {
                kit.add(paint(color), plateShape(r, thick), at.clone().multiply(new THREE.Matrix4().makeTranslation(side * (x + thick / 2), 0, 0)));
                if (r > 0.2) kit.rod(steel, 0.058, thick * 1.12, 'x', side * (x + thick / 2), 0, 0, at, 20);
                x += thick + 0.003;
            }
            if (x > 0.7) kit.rod(frame, 0.042, 0.045, 'x', side * (x + 0.026), 0, 0, at, 18);
        }
    };

    const stationAt = (key) => move(STATIONS[key].x, 0.02, STATIONS[key].z, 0, K);

    // Squat: a full power rack.
    {
        const at = stationAt('squat');
        for (const x of [-0.58, 0.58]) {
            for (const z of [-0.62, 0.42]) {
                kit.box(frame, 0.075, 2.35, 0.075, x, 1.175, z, at);
                for (let y = 0.35; y < 2.2; y += 0.11) kit.rod(steel, 0.013, 0.079, 'x', x, y, z, at, 8);
            }
            kit.box(frame, 0.075, 0.075, 1.12, x, 0.04, -0.1, at);
            kit.box(frame, 0.075, 0.075, 1.12, x, 2.31, -0.1, at);
            kit.box(red, 0.06, 0.09, 1.0, x, 0.86, -0.1, at);
            kit.box(frame, 0.085, 0.13, 0.13, x, 1.40, 0.51, at);
            kit.box(red, 0.03, 0.11, 0.03, x, 1.47, 0.575, at);

            // Spare plates on the back posts.
            for (const [i, y] of [[0, 0.55], [1, 1.12]]) {
                const [, color, r, thick] = PLATES[i];
                kit.rod(steel, 0.024, 0.3, 'x', x * 1.36, y, -0.62, at);
                for (let n = 0; n < 2; n++) kit.add(paint(color), plateShape(r, thick), at.clone().multiply(new THREE.Matrix4().makeTranslation(Math.sign(x) * (0.66 + n * 0.066), y, -0.62)));
            }
        }
        for (const [y, z] of [[2.31, -0.62], [0.04, -0.62], [2.31, 0.42]]) kit.box(frame, 1.16, 0.075, 0.075, 0, y, z, at);
        kit.rod(steel, 0.016, 1.16, 'x', 0, 2.22, 0.42, at);
        loadedBar(at, lifts.squat?.weight, 1.485 - 0.03);
    }

    // Bench: competition bench with its own uprights.
    {
        const at = stationAt('bench');
        kit.box(pad, 0.32, 0.09, 1.24, 0, 0.42, -0.18, at);
        kit.box(red, 0.33, 0.025, 1.25, 0, 0.365, -0.18, at);
        kit.box(frame, 0.09, 0.07, 1.4, 0, 0.32, -0.14, at);
        kit.box(frame, 0.075, 0.32, 0.075, 0, 0.16, 0.42, at);
        kit.box(frame, 0.56, 0.06, 0.09, 0, 0.03, 0.42, at);
        for (const x of [-0.55, 0.55]) {
            kit.box(frame, 0.075, 1.0, 0.075, x, 0.5, -0.72, at);
            kit.box(frame, 0.085, 0.10, 0.13, x, 0.98, -0.66, at);
            kit.box(red, 0.03, 0.10, 0.03, x, 1.04, -0.60, at);
            kit.box(frame, 0.09, 0.06, 0.75, x, 0.03, -0.55, at);
        }
        kit.box(frame, 1.1, 0.075, 0.075, 0, 0.30, -0.72, at);
        loadedBar(at, lifts.bench?.weight, 1.045);
    }

    // Deadlift: the bar on a wooden platform.
    {
        const at = stationAt('deadlift');
        kit.box(deck, 1.24, 0.06, 2.3, 0, 0.03, 0.1, at);
        for (const x of [-1, 1]) kit.box(rubber, 0.76, 0.062, 2.3, x * 1.0, 0.031, 0.1, at);
        for (const z of [-1.07, 1.27]) kit.box(frame, 2.86, 0.075, 0.05, 0, 0.036, z, at);
        for (const x of [-1.41, 1.41]) kit.box(frame, 0.05, 0.075, 2.39, x, 0.036, 0.1, at);
        loadedBar(at, lifts.deadlift?.weight, 0.06 + (platesFor(lifts.deadlift?.weight ?? 0)[0]?.[2] ?? 0.04));
    }

    // Dumbbells along the window wall, heavier towards the bottom.
    {
        const at = move(16.3, 0.02, 7.2, -Math.PI / 2, K * 0.94);
        for (const x of [-1.6, 1.6]) for (const z of [-0.22, 0.2]) kit.box(frame, 0.07, 1.1, 0.07, x, 0.55, z, at);

        for (let shelf = 0; shelf < 3; shelf++) {
            const y = 0.24 + shelf * 0.38, z = 0.12 - shelf * 0.12;
            kit.box(frame, 3.3, 0.04, 0.16, 0, y, z - 0.13, at, 0.25);
            kit.box(frame, 3.3, 0.04, 0.16, 0, y + 0.02, z + 0.13, at, 0.25);
            const count = 9 + shelf * 2, r = 0.088 - shelf * 0.017;
            for (let i = 0; i < count; i++) {
                const x = -1.48 + 2.96 * i / (count - 1);
                kit.rod(steel, 0.016, 0.16, 'z', x, y + r + 0.03, z, at, 10);
                for (const end of [-1, 1]) kit.rod(rubber, r, 0.13, 'z', x, y + r + 0.03, z + end * 0.135, at, 6);
            }
        }
    }

    // Cable tower with a lat pulldown bar and a seat.
    {
        const at = move(16.5, 0.02, -2.4, -Math.PI / 2, K * 0.92);
        for (const x of [-1.5, 1.5]) {
            kit.box(frame, 0.09, 2.4, 0.09, x - 0.16, 1.2, 0, at);
            kit.box(frame, 0.09, 2.4, 0.09, x + 0.16, 1.2, 0, at);
            kit.box(frame, 0.5, 0.07, 0.8, x, 0.035, 0, at);
            for (let i = 0; i < 14; i++) kit.box(i < 9 ? pad : steel, 0.21, 0.044, 0.1, x, 0.14 + i * 0.05, 0, at);
            kit.rod(steel, 0.008, 1.5, 'y', x, 1.6, 0, at, 6);
            kit.add(red, new THREE.CylinderGeometry(0.07, 0.07, 0.035, 20).rotateX(Math.PI / 2).translate(x, 2.25, 0.07), at);
        }
        kit.box(frame, 3.5, 0.1, 0.1, 0, 2.42, 0, at);
        kit.rod(steel, 0.006, 0.55, 'y', 0, 2.1, 0.1, at, 6);
        kit.rod(steel, 0.016, 0.9, 'x', 0, 1.82, 0.1, at);
        kit.box(pad, 0.36, 0.08, 0.36, 0, 0.5, 0.42, at);
        kit.box(frame, 0.08, 0.48, 0.08, 0, 0.24, 0.42, at);
        kit.rod(pad, 0.06, 0.5, 'x', 0, 0.72, 0.18, at);
    }

    // Kettlebells and a plate tree in the front corner.
    {
        const at = move(-15.2, 0.02, 10.2, Math.PI / 2, K);
        for (let i = 0; i < 6; i++) {
            const r = 0.075 + i * 0.012, x = -0.85 + i * 0.33, color = ['#e8e6e0', '#e0a81c', '#1d4aa8', '#2b8a4b', '#b5202c', '#202329'][i];
            kit.add(paint(color), new THREE.SphereGeometry(r, 20, 14).scale(1, 0.94, 1).translate(x, r * 0.92, 0.55), at);
            kit.add(steel, new THREE.TorusGeometry(r * 0.62, 0.015, 8, 20, Math.PI * 1.25).rotateZ(-Math.PI * 0.125).translate(x, r * 1.95, 0.55), at);
        }
        kit.box(frame, 0.08, 1.3, 0.08, 0, 0.65, -0.35, at);
        kit.box(frame, 0.7, 0.06, 0.6, 0, 0.03, -0.35, at);
        [[0, 0.42], [1, 0.42], [2, 0.92], [3, 0.92]].forEach(([i, y], n) => {
            const side = n % 2 ? 1 : -1, [, color, r, thick] = PLATES[i];
            kit.rod(steel, 0.024, 0.34, 'x', side * 0.2, y, -0.35, at);
            for (let k = 0; k < 3; k++) kit.add(paint(color), plateShape(r, thick), at.clone().multiply(new THREE.Matrix4().makeTranslation(side * (0.09 + k * (thick + 0.005)), y, -0.35)));
        });
    }

    // A flat bench near the doors, and a chalk bowl.
    {
        const at = move(8.4, 0.02, 9.6, 0, K);
        kit.box(pad, 0.32, 0.09, 1.2, 0, 0.42, 0, at);
        for (const z of [-0.45, 0.45]) { kit.box(frame, 0.07, 0.36, 0.07, 0, 0.19, z, at); kit.box(frame, 0.5, 0.05, 0.08, 0, 0.025, z, at); }
        const bowl = move(-5.4, 0.02, -3.2, 0, K);
        kit.add(frame, new THREE.CylinderGeometry(0.03, 0.2, 0.75, 16).translate(0, 0.375, 0), bowl);
        kit.add(red, new THREE.CylinderGeometry(0.24, 0.13, 0.15, 24, 1).translate(0, 0.8, 0), bowl);
        kit.add(strip, new THREE.CylinderGeometry(0.21, 0.21, 0.02, 20).translate(0, 0.872, 0), bowl);
    }

    // Two stacks of oversized plates beside the entrance.
    for (const side of [-1, 1]) {
        let y = 0.1;
        for (const [i, size] of [[0, 7], [1, 7], [2, 6]]) {
            const [, color, r, thick] = PLATES[i], tall = thick * size * 1.3;
            kit.add(paint(color), plateShape(r, thick).clone().rotateZ(Math.PI / 2).scale(size, size * 1.3, size).translate(side * 6.6, y + tall / 2 - 0.2, 17));
            y += tall;
        }
    }

    kit.build(group);


    // ---------------- boards ----------------

    const FONT = '"Familjen Grotesk", "Helvetica Neue", Arial, sans-serif';

    const screen = (wide, tall, draw, x, y, z, turn) => {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = Math.round(1024 * tall / wide);
        const pen = canvas.getContext('2d');
        draw(pen, canvas.width, canvas.height);

        const picture = new THREE.CanvasTexture(canvas);
        picture.colorSpace = THREE.SRGBColorSpace;
        picture.anisotropy = 8;

        const board = new THREE.Group();
        const back = new THREE.Mesh(new THREE.BoxGeometry(wide + 0.4, tall + 0.4, 0.24), frame);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map: picture }));
        face.position.z = 0.13;
        back.castShadow = true;
        board.add(back, face);
        board.position.set(x, y, z);
        board.rotation.y = turn;
        group.add(board);
        return face.material;
    };

    const boards = {};

    for (const [key, { board: [x, y, z], label }] of Object.entries(STATIONS)) {
        boards[key] = screen(5.4, 2.85, (pen, w1, h1) => {
            const best = lifts[key];
            pen.fillStyle = '#10151c';
            pen.fillRect(0, 0, w1, h1);
            pen.fillStyle = best ? '#f4bd19' : '#5a6472';
            pen.fillRect(0, 0, w1, 20);

            pen.fillStyle = '#e9edf2';
            pen.font = `700 ${best ? 86 : 118}px ${FONT}`;
            pen.fillText(label, 60, best ? 134 : h1 / 2 + 48);

            if (best) {
                pen.fillStyle = '#ffd563';
                pen.font = `700 252px ${FONT}`;
                pen.fillText(kilos(best.weight), 50, 366);
                const after = 50 + pen.measureText(kilos(best.weight)).width;
                pen.font = `700 96px ${FONT}`;
                pen.fillText('kg', after + 24, 366);
                pen.fillStyle = '#a9b4c2';
                pen.font = `500 60px ${FONT}`;
                pen.fillText(liftDetail(best), 60, 468);
            }
        }, x, y, z, 0);
    }

    screen(12, 2.9, (pen, w1, h1) => {
        pen.fillStyle = '#151a21';
        pen.fillRect(0, 0, w1, h1);

        // The sign's own emblem: a loaded bar, end on.
        const cx = 132, cy = h1 / 2;
        for (const [r, color] of [[96, '#b5202c'], [74, '#8f1822'], [62, '#b5202c'], [30, '#d5dae0'], [13, '#151a21']]) {
            pen.fillStyle = color;
            pen.beginPath();
            pen.arc(cx, cy, r, 0, Math.PI * 2);
            pen.fill();
        }

        pen.fillStyle = '#fff4dc';
        let size = 150;
        do { pen.font = `700 ${size -= 4}px ${FONT}`; } while (pen.measureText('Randy\u2019s Gym').width > w1 - 262 - 50);
        pen.textBaseline = 'middle';
        pen.fillText('Randy\u2019s Gym', 262, cy + 8);
    }, 0, 9.6, d / 2 + 0.75, 0);


    // A ring of light on the floor in front of each lift.
    const rings = {};
    for (const [key, { x, z }] of Object.entries(STATIONS)) {
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.92, 1.02, 56).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: '#ffd05a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        ring.position.set(x, 0.17, z + 3.9);
        group.add(ring);
        rings[key] = ring;
    }


    // One lamp, moved to whichever station you are at.
    const lamp = new THREE.PointLight('#ffe7c4', 0, 26, 1.5);
    lamp.position.set(0, 7, 0);
    group.add(lamp);

    return { group, boards, rings, lamp, strip, windows: glass };
}
