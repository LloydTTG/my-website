/* ============================================================
   A library, late, with most of the lamps still on. It is a small one, and
   it is not magic. You are at a table by the window. There are seven books
   to find on one shelf, and then there is one more.

   Outside the window it is a different season each time you look, and in
   here there is always a little less than there was.
   ============================================================ */

import * as THREE from 'three';
import { planks, plaster, row, heap, turned } from './fittings.js';
import { folk } from './folk.js';
import { handset } from './hand.js';
import { mason } from './mason.js';
import { outside } from './outside.js';
import { quality } from './quality.js';
import { dice, discard, drawn, ease, glow } from './stage.js';
import { aged, H as TOME, tome, W as BOARD } from './tomes.js';

const TALL = 4.1, STREET = -1.9;                  // the ceiling, and the middle of the window

/* The seven. Where each one stands, counted from the left of the shelf and up from the floor. */
const LOOKS = [
    { cover: '#b4472e', ink: '#ffe9c9', thick: 0.06, tall: 0.27, at: [0.62, 3] },
    { cover: '#2f6f5e', ink: '#e8f6d8', thick: 0.075, tall: 0.29, at: [1.42, 2] },
    { cover: '#c58a2b', ink: '#33200a', thick: 0.055, tall: 0.25, at: [1.0, 4] },
    { cover: '#34508f', ink: '#eef2ff', thick: 0.08, tall: 0.3, at: [2.18, 3] },
    { cover: '#8fa9b5', ink: '#16242c', thick: 0.06, tall: 0.26, at: [0.8, 2] },
    { cover: '#4b356f', ink: '#ffe08a', thick: 0.07, tall: 0.28, at: [1.86, 4] },
    { cover: '#7d2238', ink: '#ffd9d3', thick: 0.085, tall: 0.31, at: [1.12, 3] },
];

/* What cloth looks like after thirty years on a shelf. */
const FADED = ['#6b3a33', '#3e4f5c', '#4a5b45', '#8a7146', '#51425c', '#7d4f38', '#3f5a58', '#857a66', '#5f2f38', '#2f3d4e', '#9a8a6a', '#5b5148'];

const CASE = { x: 1.15, wide: 2.7, deep: 0.3 }, ROWS = [0.12, 0.52, 0.94, 1.36, 1.78, 2.2, 2.62], EIGHTH = [1.66, 3];

/* The same grain that is on everything in tomes.js, at the size of a real book. */
const worn = (skin, how = {}) => aged(skin, { grain: 0.75, fine: 11, ...how });

const wrapped = (b, title, wide, size) => {
    const words = title.split(' ');
    let lines = [];

    for (; size > 12; size *= 0.94) {
        b.font = `700 ${size}px Alegreya, Georgia, serif`;
        lines = [''];
        for (const word of words) { const next = `${lines.at(-1)} ${word}`.trim(); if (b.measureText(next).width > wide && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
        if (lines.every((one) => b.measureText(one).width <= wide)) break;
    }

    return [lines, size];
};

/* Cloth, a little faded, with a number on the spine. */
function volume({ cover, ink, thick, tall }, title, i) {
    const deep = 0.2, roll = dice(331 + i * 97), cloth = (b, w, h) => {
        b.fillStyle = cover;
        b.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 3) { b.fillStyle = `rgba(${y % 2 ? '255, 255, 255' : '0, 0, 0'}, ${0.02 + roll() * 0.05})`; b.fillRect(0, y, w, 1.5); }
        for (let n = 0; n < 9; n++) { const x = roll() * w, y = roll() * h, r = 20 + roll() * 90, g = b.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, n % 2 ? 'rgba(255, 240, 200, .09)' : 'rgba(0, 0, 0, .12)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)'); b.fillStyle = g; b.fillRect(0, 0, w, h); }
    };

    const spine = drawn(128, Math.round(128 * tall / thick), (b, w, h) => {
        cloth(b, w, h);
        const round = b.createLinearGradient(0, 0, w, 0);
        round.addColorStop(0, 'rgba(0, 0, 0, .45)'); round.addColorStop(0.35, 'rgba(255, 255, 255, .14)'); round.addColorStop(1, 'rgba(0, 0, 0, .42)');
        b.fillStyle = round;
        b.fillRect(0, 0, w, h);
        b.fillStyle = ink;
        for (const y of [0.03, 0.045, 0.8, 0.815]) b.fillRect(0, h * y, w, 4);
        b.fillStyle = '#f4efe0';
        b.fillRect(12, h * 0.85, w - 24, h * 0.1);
        b.fillStyle = '#2b241c';
        b.textAlign = 'center';
        b.textBaseline = 'middle';
        b.font = '700 34px Alegreya, Georgia, serif';
        b.fillText(['001', '570', '624', '621', '551', '523', '612'][i], w / 2, h * 0.9);
        b.translate(w / 2, h * 0.42);
        b.rotate(Math.PI / 2);
        b.fillStyle = ink;
        const [lines, size] = wrapped(b, title, h * 0.68, title.length > 20 ? 48 : 66);
        lines.forEach((one, n) => b.fillText(one, 0, (n - (lines.length - 1) / 2) * size * 0.98 + 3));
    });

    const face = drawn(360, Math.round(360 * tall / deep), (b, w, h) => {
        cloth(b, w, h);
        b.strokeStyle = ink;
        b.lineWidth = 4;
        b.strokeRect(24, 24, w - 48, h - 48);
        b.lineWidth = 1.5;
        b.strokeRect(34, 34, w - 68, h - 68);
        b.fillStyle = ink;
        b.textAlign = 'center';
        b.textBaseline = 'middle';
        const [lines, size] = wrapped(b, title, w - 96, 66);
        lines.forEach((one, n) => b.fillText(one, w / 2, h * 0.36 + (n - (lines.length - 1) / 2) * size));
        b.lineWidth = 3;
        for (const [r, from] of [[34, 0], [22, 1], [10, 2]]) { b.beginPath(); b.arc(w / 2, h * 0.75, r, from, from + 5); b.stroke(); }
    });

    const plain = worn(new THREE.MeshStandardMaterial({ color: cover, roughness: 0.8 })), pages = new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.95 });
    const skin = (map) => worn(new THREE.MeshStandardMaterial({ map, roughness: 0.74, emissive: '#ffd896', emissiveMap: map, emissiveIntensity: 0 })), back = skin(spine), front = skin(face);
    const group = new THREE.Group(), book = new THREE.Mesh(new THREE.BoxGeometry(thick, tall, deep), [front, plain, plain, plain, back, plain]), paper = new THREE.Mesh(new THREE.BoxGeometry(thick * 0.8, tall + 0.001, deep * 0.93), pages);
    paper.position.z = -0.008;
    book.castShadow = true;
    group.add(book, paper);
    return { group, thick, tall, deep, lit: [back, front] };
}

/* Every other spine on the shelf in front of you, with whatever [other books]
   says is written on it. They are all one picture, and one thing to draw. */
const CELL = [84, 512], ACROSS = 24;

function atlas(others) {
    const roll = dice(7117), down = Math.max(1, Math.ceil(others.length / ACROSS)), tones = [...FADED, '#7a2f2a', '#24484a', '#6a6f3a', '#3a3350', '#a5763a', '#54616a', '#8c5a5a', '#1f3a34', '#b09a72', '#46302a', '#5d4a6e', '#c7b890'];

    return drawn(CELL[0] * ACROSS, CELL[1] * down, (b, all) => {
        others.forEach(({ title }, n) => {
            const [w, h] = CELL, tone = new THREE.Color(tones[Math.floor(roll() * tones.length)]), pale = tone.getHSL({}).l > 0.5, gold = pale ? '#3a2614' : ['#f0dca4', '#f4ecd8', '#e6c67c'][n % 3], kind = Math.floor(roll() * 4);
            b.save();
            b.translate((n % ACROSS) * w, Math.floor(n / ACROSS) * h);
            b.beginPath(); b.rect(0, 0, w, h); b.clip();
            b.fillStyle = `#${tone.getHexString()}`;
            b.fillRect(0, 0, w, h);
            for (let k = 0; k < 60; k++) { b.fillStyle = k % 2 ? 'rgba(255, 240, 210, .06)' : 'rgba(0, 0, 0, .1)'; b.fillRect(roll() * w, roll() * h, 1.5 + roll() * 3, 6 + roll() * 40); }

            // Raised bands, a label, or a couple of lines.
            b.fillStyle = gold;
            if (kind === 0) for (const y of [0.1, 0.3, 0.72, 0.9]) { b.fillStyle = 'rgba(0, 0, 0, .3)'; b.fillRect(0, h * y + 7, w, 5); b.fillStyle = 'rgba(255, 240, 210, .22)'; b.fillRect(0, h * y - 4, w, 5); }
            if (kind === 1) for (const y of [0.05, 0.065, 0.92, 0.935]) b.fillRect(0, h * y, w, 3);
            if (kind === 2) { b.fillRect(0, h * 0.07, w, 9); b.fillRect(0, h * 0.89, w, 9); }
            if (kind === 3) { b.fillStyle = 'rgba(16, 10, 8, .5)'; b.fillRect(7, h * 0.13, w - 14, h * 0.62); }
            b.fillStyle = '#efe7d0';
            b.fillRect(12, h * 0.94, w - 24, h * 0.035);

            b.translate(w / 2, h * 0.44);
            b.rotate(Math.PI / 2);
            b.fillStyle = kind === 3 ? '#f4ecd8' : gold;
            b.textAlign = 'center';
            b.textBaseline = 'middle';
            const [rows, size] = wrapped(b, title, h * 0.58, title.length > 20 ? 33 : 44);
            rows.forEach((one, k) => b.fillText(one, 0, (k - (rows.length - 1) / 2) * size * 0.94 + 2));
            b.restore();

            const round = b.createLinearGradient((n % ACROSS) * w, 0, (n % ACROSS + 1) * w, 0);
            round.addColorStop(0, 'rgba(0, 0, 0, .55)'); round.addColorStop(0.32, 'rgba(255, 250, 235, .16)'); round.addColorStop(0.7, 'rgba(0, 0, 0, .02)'); round.addColorStop(1, 'rgba(0, 0, 0, .58)');
            b.fillStyle = round;
            b.fillRect((n % ACROSS) * w, Math.floor(n / ACROSS) * h, w, h);
        });
    });
}

function shelfful(others) {
    const roll = dice(4242), rows = Math.max(1, Math.ceil(others.length / ACROSS)), all = [], order = [];
    let hot = -1, was = -1;

    // No two the same within reach of each other.
    const next = () => { if (!order.length) order.push(...others.map((_, i) => [roll(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i)); return order.pop(); };

    return {
        /* From here, for so long. */
        row([x, y, z], long) {
            for (let at = 0; at < long - 0.024;) {
                const wide = Math.min(long - at, 0.034 + roll() * 0.034), tall = 0.235 + roll() * 0.085, deep = 0.17 + roll() * 0.04, tip = roll() > 0.94 ? (roll() - 0.5) * 0.16 : 0;
                all.push({ i: next(), at: new THREE.Vector3(x + at + wide / 2, y + tall / 2, z + (roll() - 0.5) * 0.016 + deep / 2 - 0.095), size: new THREE.Vector3(wide * 0.955, tall, deep), tip, tone: 0.8 + roll() * 0.35, out: 0 });
                at += wide + Math.abs(tip) * tall * 0.6;
            }
        },

        make() {
            const shape = new THREE.BoxGeometry(1, 1, 1), maps = shape.attributes.uv, cells = new Float32Array(all.length * 2), tone = new THREE.Color();
            // Only the back of a book has anything written on it. The rest is the same cloth.
            for (let i = 0; i < maps.count; i++) if (Math.floor(i / 4) !== 4) maps.setXY(i, 0.3 + maps.getX(i) * 0.12, 0.8 + maps.getY(i) * 0.05);
            all.forEach(({ i }, n) => cells.set([i % ACROSS, rows - 1 - Math.floor(i / ACROSS)], n * 2));
            shape.setAttribute('cell', new THREE.InstancedBufferAttribute(cells, 2));

            const skin = worn(new THREE.MeshStandardMaterial({ map: atlas(others), roughness: 0.84 }), { at: '(instanceMatrix * vec4(transformed, 1.)).xyz', also: function cells_(shader) { shader.vertexShader = `attribute vec2 cell;\n${shader.vertexShader}`.replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = (uv + cell) / vec2(${ACROSS}., ${rows}.);`); } });
            const mesh = this.mesh = new THREE.InstancedMesh(shape, skin, all.length);
            mesh.castShadow = mesh.receiveShadow = true;
            all.forEach((_, n) => { this.put(n); mesh.setColorAt(n, tone.setScalar(all[n].tone)); });
            return mesh;
        },

        put(n) { const { at, size, tip, out } = all[n], turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tip); this.mesh.setMatrixAt(n, new THREE.Matrix4().compose(at.clone().setZ(at.z + out * 0.05), turn, size)); this.mesh.instanceMatrix.needsUpdate = true; },

        /* What the ray lands on. */
        find(ray) { const [hit] = ray.intersectObject(this.mesh); if (hit?.instanceId !== hot) { was = hot; hot = hit?.instanceId ?? -1; } return hot < 0 ? null : { ...others[all[hot].i], n: hot }; },
        none() { if (hot >= 0) { was = hot; hot = -1; } },

        step(dt) { for (const n of new Set([hot, was])) if (n >= 0) { const to = n === hot ? 1 : 0; if (Math.abs(all[n].out - to) > 0.002) { all[n].out = ease(all[n].out, to, 12, dt); this.put(n); } } },
    };
}

export function library(titles, last, others = []) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.05, 90), roll = dice(24601), build = mason(scene), low = quality.level === 'low';
    scene.background = new THREE.Color('#0b0a0d');

    const wall = new THREE.MeshStandardMaterial({ map: plaster(roll, '#8d8266', [3, 1.4]), roughness: 0.96 }), floor = new THREE.MeshStandardMaterial({ map: planks(roll, 24, [5, 4]), roughness: 0.5 });
    const oak = new THREE.MeshStandardMaterial({ map: planks(roll, 25, [0.8, 0.8]), roughness: 0.52 }), dark = new THREE.MeshStandardMaterial({ map: planks(roll, 18, [0.6, 0.6]), color: '#8a7468', roughness: 0.6 }), cloth = new THREE.MeshStandardMaterial({ roughness: 0.84 });
    // Every other book: four faded spines, side by side, that nobody will look at twice.
    const spines = worn(new THREE.MeshStandardMaterial({ map: drawn(128, 256, (b, w, h) => { b.fillStyle = '#e8e2d6'; b.fillRect(0, 0, w, h); const round = b.createLinearGradient(0, 0, w, 0); round.addColorStop(0, 'rgba(0, 0, 0, .55)'); round.addColorStop(0.3, 'rgba(255, 255, 255, .25)'); round.addColorStop(0.7, 'rgba(0, 0, 0, .05)'); round.addColorStop(1, 'rgba(0, 0, 0, .6)'); b.fillStyle = round; b.fillRect(0, 0, w, h); for (const [y, tall, tone] of [[18, 5, 'rgba(255, 226, 150, .9)'], [30, 3, 'rgba(255, 226, 150, .8)'], [196, 3, 'rgba(255, 226, 150, .8)'], [206, 5, 'rgba(255, 226, 150, .9)'], [222, 22, 'rgba(255, 250, 234, .95)']]) { b.fillStyle = tone; b.fillRect(8, y, w - 16, tall); } b.fillStyle = 'rgba(30, 20, 10, .5)'; for (let y = 52; y < 178; y += 9) if (y % 4) b.fillRect(w * 0.4, y, w * 0.2, 6); for (let i = 0; i < 260; i++) { b.fillStyle = i % 2 ? 'rgba(255, 255, 255, .07)' : 'rgba(0, 0, 0, .1)'; b.fillRect(roll() * w, roll() * h, 1.5, 4 + roll() * 12); } }), roughness: 0.82 }));
    const brass = new THREE.MeshStandardMaterial({ color: '#c0913f', metalness: 0.72, roughness: 0.32 }), paper = new THREE.MeshStandardMaterial({ color: '#efe8d6', roughness: 0.95 }), carpet = new THREE.MeshStandardMaterial({ map: drawn(256, 512, (b, w, h) => { b.fillStyle = '#5a2226'; b.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { b.fillStyle = i % 2 ? 'rgba(255, 190, 150, .06)' : 'rgba(0, 0, 0, .13)'; b.fillRect(roll() * w, roll() * h, 2, 3); } b.strokeStyle = '#b98a4c'; b.lineWidth = 7; b.strokeRect(16, -20, w - 32, h + 40); b.lineWidth = 2; b.strokeRect(29, -20, w - 58, h + 40); b.fillStyle = '#b98a4c'; for (let y = 32; y < h; y += 64) { b.save(); b.translate(w / 2, y); b.rotate(Math.PI / 4); b.fillRect(-12, -12, 24, 24); b.fillStyle = '#5a2226'; b.fillRect(-6, -6, 12, 12); b.restore(); b.fillStyle = '#b98a4c'; } }, { repeat: [1, 4] }), roughness: 1 });

    /* ---------------- the room ---------------- */

    // The wall has three windows in it, and the street is on the other side.
    const PANES = [-3.3, STREET, -0.5], SILL = 0.86, TOP = 3.2, HALF = 0.55, side = new THREE.Shape([[-7, 0], [6.5, 0], [6.5, TALL], [-7, TALL]].map(([x, y]) => new THREE.Vector2(x, y)));

    for (const x of PANES) {
        const hole = new THREE.Path();
        hole.moveTo(x - HALF, SILL); hole.lineTo(x - HALF, TOP - HALF); hole.absarc(x, TOP - HALF, HALF, Math.PI, 0, true); hole.lineTo(x + HALF, SILL); hole.closePath();
        side.holes.push(hole);
    }

    const front = new THREE.ShapeGeometry(side, 16), maps = front.attributes.uv;
    for (let i = 0; i < maps.count; i++) maps.setXY(i, maps.getX(i) / 13.5, maps.getY(i) / TALL);
    build.lay(wall, front, [0, 0, 0]);
    build.lay(floor, new THREE.PlaneGeometry(13.5, 11), [-0.25, 0, 5.4], { tip: -Math.PI / 2 });
    build.lay(wall, new THREE.PlaneGeometry(13.5, 11), [-0.25, TALL, 5.4], { tip: Math.PI / 2, tint: '#9b8f78' });
    build.lay(carpet, new THREE.PlaneGeometry(1.7, 9), [0.45, 0.006, 4.9], { tip: -Math.PI / 2 });
    for (let i = 0; i < 6; i++) build.box(dark, 13.5, 0.2, 0.17, [-0.25, TALL - 0.1, 0.9 + i * 1.75]);
    build.box(dark, 13.5, 0.16, 0.05, [-0.25, 0.08, 0.025]).box(dark, 13.5, 0.1, 0.08, [-0.25, TALL - 0.3, 0.03]);

    for (const x of PANES) {
        for (const s of [-1, 1]) build.box(oak, 0.07, TOP - HALF - SILL, 0.2, [x + s * (HALF + 0.02), (TOP - HALF + SILL) / 2, -0.03]);
        build.lay(oak, new THREE.TorusGeometry(HALF + 0.02, 0.05, 8, 26, Math.PI), [x, TOP - HALF, -0.01]);
        build.box(oak, HALF * 2 + 0.3, 0.06, 0.34, [x, SILL, 0.06]).box(oak, 0.035, TOP - SILL, 0.05, [x, (TOP + SILL) / 2, -0.04]);
        for (const y of [1.45, 2.05, TOP - HALF]) build.box(oak, HALF * 2, 0.028, 0.045, [x, y, -0.04]);
        build.box(cloth, HALF * 2 + 0.2, 0.1, 0.4, [x, SILL + 0.06, 0.22], { tint: '#7a3a34' });
    }

    const street = outside(STREET);
    street.set(0);
    scene.add(street.group);

    const glass = new THREE.MeshBasicMaterial({ color: '#8fb0ff', transparent: true, opacity: 0.06, depthWrite: false }), pane = new THREE.InstancedMesh(new THREE.PlaneGeometry(HALF * 2, TOP - SILL), glass, 3);
    PANES.forEach((x, i) => pane.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, (TOP + SILL) / 2, -0.05)));
    scene.add(pane);

    /* ---------------- shelves ---------------- */

    /* A bookcase that faces +z, turned. `gaps` are the places to leave empty,
       and `named` is for the ones that are close enough to read. */
    const known = shelfful(others.length ? others : [{ title: '...' }]);

    const bookcase = (x, z, turn, wide, gaps = [], tall = 3, named = false) => {
        const s = Math.sin(turn), c = Math.cos(turn), to = (a, b, d) => [x + c * a + s * d, b, z - s * a + c * d], deep = CASE.deep;
        build.box(dark, wide, tall, 0.02, to(wide / 2, tall / 2, 0.01), { turn });
        for (const a of [0, wide]) build.box(oak, 0.05, tall, deep, to(a, tall / 2, deep / 2), { turn });
        for (const y of [...ROWS, tall]) build.box(oak, wide + 0.02, 0.035, deep, to(wide / 2, y - 0.018, deep / 2), { turn });
        build.box(oak, wide + 0.16, 0.09, deep + 0.09, to(wide / 2, tall + 0.04, deep / 2), { turn }).box(oak, wide + 0.1, 0.11, deep + 0.03, to(wide / 2, 0.05, deep / 2), { turn });

        ROWS.forEach((y, level) => {
            const mine = gaps.filter(([, on]) => on === level).sort((a, b) => a[0] - b[0]);
            let from = 0.05;
            for (const [a, , half] of [...mine, [wide - 0.03, level, 0]]) { if (a - half - from > 0.06 && named) known.row([x + from, y, z + deep * 0.45], a - half - from);
                else if (a - half - from > 0.08) row(build, spines, roll, to(from, y, deep * 0.45), a - half - from, { turn, tall: 0.31, deep: 0.19, tones: FADED }); from = a + half; }
        });
    };

    const gaps = [...LOOKS.map(({ at: [a, level], thick }) => [a, level, thick / 2 + 0.006]), [...EIGHTH, 0.052]];
    bookcase(CASE.x, 0, 0, CASE.wide, gaps, 3, true);
    bookcase(CASE.x + CASE.wide + 0.06, 0, 0, 2.3, [], 3, true);
    scene.add(known.make());
    for (const z of [2.7, 5.4, 8.1]) bookcase(6.2, z, -Math.PI / 2, 2.5);
    for (const z of [0.6, 3.3, 6]) bookcase(-6.3, z + 2.5, Math.PI / 2, 2.5);
    // Two that stand by themselves, with a way through.
    if (!low) { bookcase(4.6, 4.4, Math.PI, 1.5, [], 2.2); bookcase(3.1, 4.42, 0, 1.5, [], 2.2); }

    // A sign, a ladder that nobody is allowed on, and a stool that everybody uses instead.
    const sign = drawn(512, 96, (b, w, h) => { b.fillStyle = '#17352c'; b.fillRect(0, 0, w, h); b.strokeStyle = '#d8b56a'; b.lineWidth = 5; b.strokeRect(8, 8, w - 16, h - 16); b.fillStyle = '#f3dfae'; b.font = '700 50px Alegreya, Georgia, serif'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('Reference only', w / 2, h / 2 + 3); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.206), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6 }));
    board.position.set(CASE.x + CASE.wide / 2, 3.24, 0.33);
    scene.add(board);
    for (const s of [-1, 1]) build.box(oak, 0.05, 3.1, 0.07, [CASE.x + CASE.wide - 0.2 + s * 0.2, 1.5, 0.62], { tip: -0.16 });
    for (let i = 0; i < 9; i++) build.box(oak, 0.38, 0.03, 0.08, [CASE.x + CASE.wide - 0.2, 0.25 + i * 0.31, 0.62 + (4 - i) * 0.05]);

    /* ---------------- tables, chairs, and lamps with green glass ---------------- */

    const shades = [], jade = drawn(64, 64, (b, w, h) => { const g = b.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d5a3c'); g.addColorStop(0.7, '#1f9a63'); g.addColorStop(1, '#9affc4'); b.fillStyle = g; b.fillRect(0, 0, w, h); });

    const lamp = (x, y, z, turn = 0) => {
        build.lay(brass, turned([[0, 0], [0.09, 0], [0.085, 0.02], [0.02, 0.035], [0.012, 0.1], [0.017, 0.16], [0.011, 0.3], [0, 0.31]], 18), [x, y, z]);
        build.box(brass, 0.24, 0.012, 0.012, [x, y + 0.31, z], { turn });
        const skin = new THREE.MeshStandardMaterial({ map: jade, emissive: '#ffffff', emissiveMap: jade, emissiveIntensity: 0.9, roughness: 0.25, side: THREE.DoubleSide }), shade = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.3, 20, 1, true, -Math.PI / 2, Math.PI), skin), shine = glow('#ffdf9e', 0.95, 0.36);
        shade.rotation.set(0, turn, Math.PI / 2, 'YXZ');
        shade.position.set(x, y + 0.31, z);
        shine.position.set(x, y + 0.27, z);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(0.62, 26), new THREE.MeshBasicMaterial({ map: shine.material.map, color: '#ffce82', transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false }));
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(x, y + 0.004, z);
        scene.add(shade, shine, pool);
        shades.push({ skin, shine, pool, on: 1, now: 1 });
        return shades.at(-1);
    };

    const chair = (x, z, turn) => {
        const s = Math.sin(turn), c = Math.cos(turn), to = (a, b, d) => [x + c * a + s * d, b, z - s * a + c * d];
        build.box(oak, 0.44, 0.04, 0.42, to(0, 0.45, 0), { turn }).box(oak, 0.4, 0.11, 0.022, to(0, 0.9, 0.21), { turn }).box(oak, 0.4, 0.05, 0.02, to(0, 0.72, 0.205), { turn });
        for (const [a, d, tall] of [[-0.19, -0.18, 0.45], [0.19, -0.18, 0.45], [-0.2, 0.2, 0.96], [0.2, 0.2, 0.96]]) build.box(dark, 0.036, tall, 0.036, to(a, tall / 2, d), { turn });
    };

    const table = (x, z, wide, deep) => {
        build.box(oak, wide, 0.05, deep, [x, 0.75, z]).box(dark, wide - 0.16, 0.09, deep - 0.14, [x, 0.69, z]);
        for (const a of [-1, 1]) for (const d of [-1, 1]) build.lay(dark, turned([[0, 0], [0.03, 0], [0.036, 0.06], [0.026, 0.1], [0.04, 0.3], [0.028, 0.5], [0.044, 0.6], [0.044, 0.7]], 12), [x + a * (wide / 2 - 0.12), 0, z + d * (deep / 2 - 0.1)]);
    };

    const T = 0.777;                              // the top of any table
    table(-0.6, 4.35, 2.4, 1.05);
    table(-3, 2.5, 2.3, 1);
    table(-3.3, 5.3, 2.2, 1);
    for (const [x, z, turn] of [[-3.5, 3.25, 0.1], [-2.5, 3.2, -0.15], [-3.4, 1.75, Math.PI], [-2.5, 1.7, Math.PI + 0.2], [-3.7, 6, 0], [-2.8, 6.05, 0.2], [0.25, 3.55, Math.PI + 0.4], [-1.3, 3.5, Math.PI]]) chair(x, z, turn);

    lamp(-1.35, T, 4.12, 0.12);
    lamp(-3, T, 2.5);
    lamp(-3.3, T, 5.3);
    lamp(0.75, SILL + 0.03, 0.12);

    // Yours. Four hours of it, if anybody asks.
    const print = drawn(256, 170, (b, w, h) => { b.fillStyle = '#f3ead2'; b.fillRect(0, 0, w, h); b.fillStyle = '#6b6250'; for (const x of [14, 142]) for (let y = 18; y < h - 14; y += 10) b.fillRect(x, y, 74 + ((y * 7) % 26), 3); });
    const open = new THREE.PlaneGeometry(0.46, 0.31, 20, 1), bend = open.attributes.position;
    for (let i = 0; i < bend.count; i++) { const x = Math.abs(bend.getX(i)); bend.setZ(i, 0.012 + Math.sin(Math.min(1, x / 0.23) * Math.PI) * 0.022); }
    open.computeVertexNormals();
    build.lay(new THREE.MeshStandardMaterial({ map: print, roughness: 0.95 }), open, [-0.52, T, 4.62], { tip: -Math.PI / 2, turn: 0.06 });
    heap(build, cloth, roll, [0.2, T, 4.5], 6, 0.27, FADED);
    heap(build, cloth, roll, [-2.3, T, 2.35], 4, 0.27, FADED);
    heap(build, cloth, roll, [-3.9, T, 5.4], 7, 0.27, FADED);
    for (let i = 0; i < 9; i++) build.box(paper, 0.21, 0.0025, 0.297, [-0.98 + roll() * 0.12, T + i * 0.0032, 4.55 + roll() * 0.08], { turn: (roll() - 0.5) * 0.6 });
    build.lay(cloth, new THREE.CylinderGeometry(0.004, 0.004, 0.15, 8), [-0.16, T + 0.006, 4.68], { lean: Math.PI / 2, turn: 0.7, tint: '#2f4a8f' });

    // The desk by the door, with a bell on it, and the returns.
    build.box(dark, 0.7, 1.02, 2.2, [-5.3, 0.51, 0.4 + 9.3]).box(oak, 0.46, 0.05, 0.9, [0.62, 0.62, 1.6]);

    build.done();

    // A trolley, for whatever you have found.
    const trolley = new THREE.Group(), cart = mason(trolley);
    for (const y of [0.24, 0.66]) cart.box(oak, 0.86, 0.03, 0.42, [0, y, 0]);
    for (const a of [-1, 1]) for (const d of [-1, 1]) cart.box(brass, 0.022, 0.9, 0.022, [a * 0.42, 0.5, d * 0.2]).lay(dark, new THREE.CylinderGeometry(0.045, 0.045, 0.025, 14), [a * 0.42, 0.045, d * 0.2], { tip: Math.PI / 2 });
    for (const d of [-1, 1]) cart.box(brass, 0.86, 0.02, 0.02, [0, 0.95, d * 0.2]);
    row(cart, spines, roll, [-0.4, 0.255, 0], 0.62, { tall: 0.27, deep: 0.2, tones: FADED });
    cart.done();
    trolley.position.set(1.02, 0, 1.0);
    trolley.rotation.y = 0.24;
    scene.add(trolley);

    /* ---------------- what is there, and then is not ---------------- */

    // Somebody else's table: a newspaper, a cup, and a coat.
    const theirs = new THREE.Group(), other = mason(theirs), news = new THREE.MeshStandardMaterial({ map: drawn(256, 180, (b, w, h) => { b.fillStyle = '#d9d5c8'; b.fillRect(0, 0, w, h); b.fillStyle = '#3a3833'; b.fillRect(16, 12, w - 32, 20); for (let c = 0; c < 4; c++) for (let y = 44; y < h - 10; y += 7) b.fillRect(16 + c * 58, y, 48, 2.6); }), roughness: 0.95 });
    other.lay(news, new THREE.PlaneGeometry(0.58, 0.4), [-3.45, T + 0.006, 2.72], { tip: -Math.PI / 2, turn: 0.2 });
    other.lay(cloth, turned([[0, 0], [0.034, 0], [0.04, 0.085], [0.035, 0.085], [0.03, 0.01], [0, 0.01]], 18), [-3.08, T, 2.86], { tint: '#d8d0c0' });
    other.box(cloth, 0.46, 0.5, 0.06, [-3.5, 0.72, 3.5], { turn: 0.1, tint: '#4a4438' });
    other.done();
    scene.add(theirs);

    const phone = new THREE.Group(), lit = new THREE.MeshStandardMaterial({ color: '#05070b', emissive: '#bcd8ff', emissiveIntensity: 0, roughness: 0.2 }), shell = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.009, 0.155), new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.35 })), screen = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.002, 0.146), lit);
    screen.position.y = 0.0055;
    phone.add(shell, screen);
    phone.position.set(0.16, 0.688, 0.1);
    phone.rotation.y = 0.5;
    trolley.add(phone);

    const buzz = glow('#bcd8ff', 0.7, 0);
    buzz.position.set(0.16, 0.76, 0.1);
    trolley.add(buzz);

    /* ---------------- the books that matter ---------------- */

    const books = LOOKS.map((look, i) => {
        const one = volume(look, titles[i] ?? '...', i), [a, level] = look.at, home = new THREE.Vector3(CASE.x + a, ROWS[level] + look.tall / 2, 0.165), shine = glow('#ffcf7a', 0.62, 0);
        one.group.position.copy(home);
        shine.position.set(home.x, home.y, 0.32);
        scene.add(one.group, shine);
        return { ...one, home, shine, far: 0, out: 0, done: false, taking: 0 };
    });

    // Emerald leather, and a good deal of gold. It has been here all evening.
    const eighth = tome({ real: 1, dim: true }), SIZE = 0.3, there = new THREE.Vector3(CASE.x + EIGHTH[0], ROWS[EIGHTH[1]] + TOME * SIZE / 2, 0.15);
    eighth.bind('sagacity', last);
    eighth.group.add(eighth.label(last));
    eighth.group.scale.setScalar(SIZE);

    // It has been on the back of it all along, for anybody who was looking.
    const label = drawn(150, 900, (b, w, h) => {
        b.fillStyle = '#062c1f';
        b.fillRect(0, 0, w, h);
        b.strokeStyle = '#d9b45c';
        for (const [inset, thick] of [[7, 7], [20, 2]]) { b.lineWidth = thick; b.strokeRect(inset, inset, w - inset * 2, h - inset * 2); }
        b.translate(w / 2 + 3, h / 2);
        b.rotate(Math.PI / 2);
        b.fillStyle = '#f6dc98';
        b.textAlign = 'center';
        b.textBaseline = 'middle';
        const [rows, size] = wrapped(b, last, h - 90, last.length > 26 ? 56 : 78);
        rows.forEach((one, k) => b.fillText(one, 0, (k - (rows.length - 1) / 2) * size));
    }), plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.78, 0.13), [0, 1, 2, 3, 4, 5].map((side) => worn(new THREE.MeshStandardMaterial(side === 1 ? { map: label, roughness: 0.6 } : { color: '#a98a45', roughness: 0.5, metalness: 0.5 }), { fine: 4, grain: 0.4 })));
    plate.position.set(-BOARD / 2 - 0.066, -0.02, 0);
    eighth.group.add(plate);
    scene.add(eighth.group);

    // Only once it is open.
    const from = new THREE.PointLight('#6dffb8', 0, 3, 1.6), call = glow('#6dffb8', 1.3, 0);
    scene.add(from, call);

    // What you are holding, when you are holding it.
    const hand = handset(), blue = new THREE.PointLight('#b9ccff', 0, 1.4, 1.5);
    hand.group.visible = false;
    scene.add(hand.group, blue);

    /* ---------------- her ---------------- */

    const her = folk('librarian');
    her.group.position.set(-0.28, 0, 3.32);
    scene.add(her.group);
    her.pose('folded');

    /* ---------------- light ---------------- */

    const pendants = [[0.45, 2.6], [0.45, 5.6], [-3, 4], [2.5, 1.75]].map(([x, z], i) => {
        const cup = new THREE.Mesh(turned([[0.02, 0.16], [0.05, 0.14], [0.2, 0.03], [0.21, 0]], 26), new THREE.MeshStandardMaterial({ color: '#d9b26a', emissive: '#ffb75a', emissiveIntensity: 1, side: THREE.DoubleSide, roughness: 0.5 })), cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.1, 6), brass), shine = glow('#ffc070', 1.7, 0.4);
        cup.position.set(x, 2.95, z);
        cord.position.set(x, 3.62, z);
        shine.position.set(x, 2.95, z);
        scene.add(cup, cord, shine);
        return { cup: cup.material, shine, on: 1, now: 1, last: i === 3 };
    });

    const over = new THREE.SpotLight('#ffd6a0', 34, 8, 0.86, 0.8, 1.6), near = new THREE.PointLight('#ffc98c', 5, 6, 1.5), far = new THREE.PointLight('#ffbf80', 7, 9, 1.4), moon = new THREE.DirectionalLight('#7f9fe0', 0.5), sky = new THREE.HemisphereLight('#8a94c0', '#5a3a24', 0.8);
    over.position.set(2.5, 3.1, 2.7);
    over.target.position.set(2.5, 1.2, 0);
    over.castShadow = quality.now.shadow > 0;
    over.shadow.mapSize.setScalar(Math.min(1024, quality.now.shadow || 512));
    over.shadow.bias = -0.0006;
    over.shadow.normalBias = 0.03;
    near.position.set(-0.5, 1.9, 4.9);
    far.position.set(-2.6, 2.4, 3.4);
    moon.position.set(-2.4, 3, -3);
    moon.target.position.set(-1.6, 0, 3);
    scene.add(over, over.target, near, far, moon, moon.target, sky);

    const motes = new THREE.BufferGeometry(), dust = [];
    for (let i = 0; i < 130; i++) dust.push(-3 + roll() * 7, 0.7 + roll() * 2.3, 0.5 + roll() * 4);
    motes.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    const specks = new THREE.Points(motes, new THREE.PointsMaterial({ color: '#ffd9a0', size: 0.009, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(specks);

    /* ---------------- what changes ---------------- */

    /* Where your eyes are, what they are on, how far your head is over, and the same for tall screens. */
    const VIEWS = {
        asleep: [[-0.74, 0.865, 4.92], [0.1, 0.84, 4.5], 1.08],
        up:     [[-0.56, 1.24, 5.24], [-0.3, 1.33, 3.3], 0],
        window: [[-0.7, 1.42, 4.9], [-1.5, 1.95, 0], 0],
        shelf:  [[2.42, 1.52, 2.92], [2.42, 1.4, 0], 0, [2.46, 1.5, 3.45]],
        phone:  [[2.42, 1.52, 2.92], [2.42, 1.3, 0], 0],
        along:  [[1.95, 1.56, 1.7], [1.95, 1.5, 0], 0],
        past:   [[3.5, 1.56, 1.7], [3.5, 1.5, 0], 0],
        eighth: [[CASE.x + EIGHTH[0], 1.54, 1.12], [CASE.x + EIGHTH[0], 1.49, 0], 0],
        held:   [[CASE.x + EIGHTH[0], 1.54, 1.42], [CASE.x + EIGHTH[0], 1.5, 0], 0],
    };

    const ray = new THREE.Raycaster(), spot = new THREE.Vector2(), ahead = new THREE.Vector3(), across = new THREE.Vector3(), up_ = new THREE.Vector3(), tilt = new THREE.Quaternion();
    const base = new THREE.Vector3(), aim = new THREE.Vector3(), to = new THREE.Vector3(), towards = new THREE.Vector3(), corner = new THREE.Vector3();
    let down_now = 0, view = 'shelf', pace = 1.6, tall = false, wide = 1366, high = 768, tip = 0, tipping = 0, hover = -1, found = 0, ringing = 0, start = 0, walking = 0, leaving = 0, holding = 0, opening = 0, reading = 0, lifted = 0, down_ = 0, lit_ = 0, held = 0, opened = 0, settled = 0, shot = 0;

    function where() {
        const [a, b, c, d] = VIEWS[view];
        to.set(...(tall && d ? d : a));
        towards.set(...b);
        tipping = c;
    }

    const lie = (i) => { const step = books.slice(0, i).reduce((sum, one, n) => sum + (books[n].done ? one.thick : 0), 0); return new THREE.Vector3(-0.2, 0.678 + step + books[i].thick / 2, 0).applyMatrix4(trolley.matrixWorld); };

    return {
        scene, camera, exposure: 1.12, ready: Promise.all([her.ready, hand.ready]),

        /* `asleep` puts you at the table. Otherwise you are already looking. */
        begin(asleep) {
            view = asleep ? 'asleep' : 'shelf';
            her.group.visible = asleep;
            where();
            base.copy(to);
            aim.copy(towards);
            tip = tipping;
            scene.updateMatrixWorld(true);
        },

        cue(name) {
            if (name === 'look up') { view = 'up'; pace = 2; }
            if (name === 'window') { view = 'window'; pace = 1.5; }
            if (name === 'panic') start = 1;
            if (name === 'leaves') { leaving = 1; view = 'window'; pace = 0.8; }
            if (name === 'shelf') { view = 'shelf'; pace = 1.5; walking = 2; leaving = 1; }
            if (name === 'phone') { view = 'phone'; pace = 1.5; reading = 1; down_ = 0; }
            if (name === 'face down') { down_ = 1; setTimeout(() => { if (down_) reading = 0; }, 420); }
            if (name === 'put away') { reading = 0; view = 'shelf'; pace = 1.4; }
            // Along the shelf, past it, and then back again.
            if (name === 'along') { reading = 0; view = 'along'; pace = 1.9; }
            if (name === 'past') { view = 'past'; pace = 1.15; }
            if (name === 'notice') { reading = 0; view = 'eighth'; pace = 1.5; }
            if (name === 'take') { reading = 0; view = 'held'; holding = 1; pace = 2; }
            if (name === 'open') opening = 1;

            where();
        },

        set(state) {
            found = state.list.filter(Boolean).length;
            state.list.forEach((done, i) => { if (done && !books[i].done && !settled) books[i].far = 2; books[i].done = done; });
            settled = 1;
            street.set(Math.min(7, found));
            theirs.visible = found < 1;
            shades[1].on = found < 2 ? 1 : 0;
            pendants[2].on = found < 3 ? 1 : 0;
            shades[2].on = found < 4 ? 1 : 0;
            pendants[1].on = found < 5 ? 1 : 0;
            pendants[0].on = found < 6 ? 1 : 0;
            shades[3].on = found < 7 ? 1 : 0;
        },

        hover: (i) => { hover = i; },
        ring: () => { ringing = 2.6; },

        /* Somebody has written to you. */
        message(one) { hand.hear(one); },

        heard: (who) => her.say(who === 'librarian'),

        resize(width, height) {
            wide = width;
            high = height;
            tall = width / height < 0.8;
            camera.fov = tall ? 56 : 42;
            where();
        },

        step(dt, time) {
            start = Math.max(0, start - dt * 1.4);
            walking = Math.max(0, walking - dt);
            tip = ease(tip, tipping, 2.2, dt);
            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }

            const jolt = start * start * 0.02, asleep = view === 'asleep';
            camera.position.set(base.x + Math.sin(time * 0.17) * 0.015 + Math.sin(time * 41) * jolt, base.y + Math.sin(time * (asleep ? 1.5 : 0.23)) * (asleep ? 0.004 : 0.01) + Math.abs(Math.sin(time * 7)) * 0.03 * Math.min(1, walking) + Math.cos(time * 53) * jolt, base.z);
            camera.up.set(Math.sin(tip), Math.cos(tip), 0);
            camera.lookAt(aim);
            // However narrow the screen is, every book on the list has to be on it.
            camera.fov = ease(camera.fov, !tall ? 42 : view === 'shelf' ? 2 * Math.atan(Math.max(Math.tan(28 * Math.PI / 180), 0.335 * high / wide)) * 180 / Math.PI : 56, 3, dt);
            camera.setViewOffset(wide, high, 0, tall && view === 'shelf' ? high * 0.04 : 0, wide, high);

            // She has a lot of doors to see to.
            if (her.group.visible) {
                if (leaving) { her.pose('stand'); if (leaving === 1) { leaving = 2; her.walkTo(-4.6, 5, { pace: 1.05, then: () => { her.group.visible = false; } }); } }
                else her.look(view === 'asleep' ? 0.2 : -0.1, view === 'asleep' ? 0.3 : 0.05);
                her.step(dt, time);
            }

            street.step(dt, time);

            for (const one of [...shades, ...pendants]) one.now = ease(one.now, one.on, 5, dt);
            for (const { skin, shine, pool, now } of shades) { skin.emissiveIntensity = now * 0.9; shine.material.opacity = now * 0.36; pool.material.opacity = now * 0.36; }
            for (const { cup, shine, now } of pendants) { cup.emissiveIntensity = now; shine.material.opacity = now * 0.4; }
            near.intensity = 5 * (0.35 + 0.65 * pendants[1].now);
            far.intensity = 7 * (0.12 + 0.5 * pendants[2].now + 0.38 * shades[1].now);
            sky.intensity = 0.8 - 0.42 * found / LOOKS.length;

            // The last lamp is not what it was.
            const flicker = found >= 7 && Math.sin(time * 1.3) > 0.94 ? 0.55 + Math.random() * 0.3 : 1;
            over.intensity = 34 * flicker * (1 - held * 0.45);
            if (shot < 3 || books.some((one) => one.taking > 0)) { shot += 1; over.shadow.needsUpdate = true; }
            over.shadow.autoUpdate = false;

            const looking = view === 'shelf' ? 1 : 0;

            books.forEach((one, i) => {
                // 0 is on the shelf, 1 is in your hands, and 2 is on the trolley.
                if (one.done && one.far < 2) { one.taking = one.far > 0.96 && one.far < 1 ? one.taking + dt : 0.01; one.far = one.far < 0.999 ? Math.min(0.999, one.far + (1.002 - one.far) * (1 - Math.exp(-5 * dt))) : one.far; if (one.taking > 0.9) one.far = 1; if (one.far >= 1) { one.far = Math.min(2, one.far + dt * 1.7); if (one.far >= 2) one.taking = 0; } }

                one.out = ease(one.out, i === hover && !one.done ? 1 : 0, 11, dt);
                const beat = one.done ? 0 : looking * (0.5 + 0.5 * Math.sin(time * 1.9 + i * 0.9));
                one.shine.material.opacity = beat * 0.12 + one.out * 0.3;
                for (const skin of one.lit) skin.emissiveIntensity = one.done ? 0.1 : beat * 0.34 + one.out * 0.3;

                const p = one.group.position, up = Math.min(1, one.far), down = Math.max(0, one.far - 1), smooth = down * down * (3 - 2 * down);
                corner.set(base.x, base.y - 0.04, base.z - 0.92);
                p.copy(one.home);
                p.z += one.out * 0.06;
                p.lerp(corner, up * up * (3 - 2 * up));
                if (down) p.lerp(lie(i), smooth);
                one.group.rotation.set(0, -Math.PI / 2 * up * (1 - smooth) + smooth * 0.3, smooth * Math.PI / 2, 'YXZ');
            });

            known.step(dt);

            // The one that is not on your list.
            held = ease(held, holding, 2.6, dt);
            opened = ease(opened, opening, 1.1, dt);
            call.position.set(base.x, base.y, base.z - 0.85);
            call.material.opacity = opened * 0.8;
            call.scale.setScalar(0.6 + opened * 4);
            from.position.set(base.x + 0.1, base.y + 0.1, base.z - 0.4);
            from.intensity = opened * 2.2;
            corner.set(base.x + opened * 0.06, base.y - 0.01, base.z - 0.72);
            eighth.group.position.copy(there);
            eighth.group.position.z += (hover === 7 ? 0.05 : 0) * (1 - held);
            eighth.group.position.lerp(corner, held);
            eighth.group.rotation.set(0, Math.PI / 2 * (1 - held) + Math.sin(time * 0.6) * 0.06 * held, 0);
            eighth.open(opened);
            eighth.step(time);

            // Your phone, in front of whatever you were looking at.
            lifted = ease(lifted, reading, reading ? 3.4 : 5, dt);
            lit_ = ease(lit_, reading && !down_ ? 1 : 0, 6, dt);
            hand.group.visible = lifted > 0.01;
            blue.intensity = hand.group.visible ? lit_ * lifted * 0.35 : 0;

            if (hand.group.visible) {
                camera.updateMatrixWorld();
                ahead.set(0, 0, -1).applyQuaternion(camera.quaternion);
                across.set(1, 0, 0).applyQuaternion(camera.quaternion);
                up_.set(0, 1, 0).applyQuaternion(camera.quaternion);
                const far_ = tall ? 0.27 : 0.3, sway = Math.sin(time * 1.1) * 0.0012;
                hand.group.position.copy(camera.position).addScaledVector(ahead, far_).addScaledVector(across, 0.004 + sway + hand.buzz()).addScaledVector(up_, 0.026 + Math.sin(time * 0.8) * 0.0015 - (1 - lifted) * 0.3 - down_now * 0.17);
                hand.group.quaternion.copy(camera.quaternion).multiply(tilt.setFromEuler(new THREE.Euler(-0.14 + (1 - lifted) * -0.9 - down_now * 0.25, down_now * 0.5, 0.05 + sway * 9)));
                down_now = ease(down_now, down_, 4.5, dt);
                blue.position.copy(hand.group.position).addScaledVector(ahead, -0.09);
                hand.step(dt, 0.04 + lit_ * 0.96);
            } else down_now = 0;

            ringing = Math.max(0, ringing - dt);
            const on = ringing > 0 && found < 7 ? Math.min(1, ringing * 2) : 0;
            lit.emissiveIntensity = on * 1.4;
            buzz.material.opacity = on * 0.6;
            specks.position.set(Math.sin(time * 0.11) * 0.08, Math.sin(time * 0.07) * 0.06, 0);
        },

        /* The book at a place on the screen, from -1 to 1 each way, if it is not one of yours. */
        over(x, y) { if (view !== 'shelf' && view !== 'eighth') return null; ray.setFromCamera(spot.set(x, y), camera); return known.find(ray); },
        away: () => known.none(),

        /* Where each book is on the screen: left, top, width, height. Never too small to press. */
        spots(width, height) {
            camera.updateMatrixWorld();

            return [...books.map(({ home, thick, tall: up }) => [home, thick, up]), [there, 0.07, SIZE]].map(([home, thick, up]) => {
                const end = (x, y) => { corner.set(home.x + x, home.y + y, home.z + 0.1).project(camera); return [(corner.x + 1) / 2 * width, (1 - corner.y) / 2 * height]; };
                const [left, top] = end(-thick / 2, up / 2), [right, bottom] = end(thick / 2, -up / 2), pad = Math.max(0, 44 - (right - left)) / 2;
                return [left - pad, top - 4, right - left + pad * 2, bottom - top + 8];
            });
        },

        leave() { her.leave(); hand.leave(); discard(scene); },
    };
}
