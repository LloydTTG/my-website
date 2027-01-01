/* ============================================================
   The clinic, in the town: the front desk, where nobody has ever seen
   anything like you, and a ward with beds in it, which is only used if
   chrysalis.js does not come. Both of them are made
   once and lit once, so there is room for a lot of things on the shelves.
   ============================================================ */

import * as THREE from 'three';
import { NEAR, people, TOWNSFOLK } from './crowd.js';
import { arched, chequers, frond, glazed, heap, outlook, planks, plaster, row, surround, turned, view } from './fittings.js';
import { folk } from './folk.js';
import { arrived, worn } from './land.js';
import { mason } from './mason.js';
import { person } from './people.js';
import { quality } from './quality.js';
import { firstQuill } from './quill.js';
import { skin, tools } from './rooms.js';
import { dice, discard, drawn, ease, glow } from './stage.js';

const TAU = Math.PI * 2;

/* What both of the rooms are made of. */
function stuff(roll) {
    return {
        floor: new THREE.MeshStandardMaterial({ map: chequers(roll, '#f2f7f2', '#d3e6dc', [5, 6], { gap: 'rgba(110, 230, 180, .95)' }), roughness: 0.32 }),
        tile: new THREE.MeshStandardMaterial({ map: glazed(roll, 158, [1, 1]), roughness: 0.22 }),
        wall: new THREE.MeshStandardMaterial({ map: plaster(roll, '#f3f7f1'), roughness: 0.6 }),
        stone: new THREE.MeshStandardMaterial({ color: '#f1f5ef', roughness: 0.38 }),
        wood: new THREE.MeshStandardMaterial({ color: '#e6f0ea', roughness: 0.3 }),
        dark: new THREE.MeshStandardMaterial({ color: '#3f8f78', roughness: 0.32, metalness: 0.15 }),
        brass: skin('#d9ad55', { metalness: 0.8, roughness: 0.28 }),
        iron: skin('#e8ece2', { metalness: 0.15, roughness: 0.35 }),
        cloth: skin('#f3f1e4', { roughness: 1 }),
        green: skin('#3f8a72', { roughness: 0.9 }),
        book: skin('#ffffff', { roughness: 0.8 }),
        paper: skin('#fbf6e2', { roughness: 0.95 }),
        glass: new THREE.MeshStandardMaterial({ color: '#dff6ec', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false }),
        lit: new THREE.MeshBasicMaterial({ color: '#ffe3ac' }),
        ink: skin('#0b0d18', { roughness: 0.2 }),
    };
}

/* A long room with a round ceiling, ribs, and windows down both sides. */
function shell(scene, build, m, roll, { wide, tall, long, windows, far = 0 }) {
    const half = wide / 2, floor = new THREE.Mesh(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), m.floor);
    floor.position.z = far - long / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const lap = (shape, a, b) => { const uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); return shape; };

    for (const side of [-1, 1]) {
        build.lay(m.tile, lap(new THREE.PlaneGeometry(long, 1.5), long / 1.5, 1), [side * half, 0.75, far - long / 2], { turn: -side * Math.PI / 2 });
        build.lay(m.wall, lap(new THREE.PlaneGeometry(long, tall - 1.5), long / 5, 1), [side * (half + 0.001), 1.5 + (tall - 1.5) / 2, far - long / 2], { turn: -side * Math.PI / 2 });
        build.box(m.stone, 0.12, 0.12, long, [side * (half - 0.05), 1.53, far - long / 2]);
        build.box(m.dark, 0.05, 0.2, long, [side * (half - 0.025), 0.1, far - long / 2]);
        build.box(m.stone, 0.26, 0.2, long, [side * (half - 0.1), tall - 0.05, far - long / 2]);
    }

    build.lay(m.tile, lap(new THREE.PlaneGeometry(wide, 1.5), wide / 1.5, 1), [0, 0.75, far - long]);
    const end = arched(wide, tall + half);
    build.lay(m.wall, end, [0, 0, far - long - 0.01]);
    build.box(m.stone, wide, 0.12, 0.12, [0, 1.53, far - long + 0.05]);

    // The ceiling, and the ribs that hold it up.
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(half, half, long, 40, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: plaster(roll, '#f4f8f4', [3, 7]), roughness: 1, side: THREE.BackSide, emissive: '#6d6a58', emissiveIntensity: 0.55 }));
    roof.position.set(0, tall, far - long / 2);
    roof.rotation.set(-Math.PI / 2, 0, 0);
    scene.add(roof);

    const many = windows.count, gap = long / many, look = outlook(roll, windows), pane = new THREE.MeshBasicMaterial({ map: look });
    for (let i = 0; i <= many; i++) { const z = far - i * gap; build.lay(m.stone, new THREE.TorusGeometry(half - 0.04, 0.13, 8, 36, Math.PI), [0, tall, z]); for (const side of [-1, 1]) { build.box(m.stone, 0.3, tall, 0.36, [side * (half - 0.1), tall / 2, z]); build.box(m.stone, 0.42, 0.24, 0.48, [side * (half - 0.14), 0.12, z]); build.box(m.stone, 0.44, 0.22, 0.5, [side * (half - 0.14), tall - 0.12, z]); } }
    for (let i = 0; i < many; i++) for (const side of [-1, 1]) {
        const z = far - (i + 0.5) * gap, turn = -side * Math.PI / 2, wide_ = Math.min(1.5, gap * 0.62), tall_ = tall - 2.1;
        build.lay(pane, arched(wide_, tall_), [side * (half - 0.03), 1.85, z], { turn });
        build.lay(m.stone, surround(wide_, tall_, 0.16, 0.18), [side * (half - 0.02), 1.85, z], { turn });
        build.box(m.stone, 0.4, 0.1, wide_ + 0.5, [side * (half - 0.14), 1.8, z]);
    }

    return gap;
}

/* A glass jar, with whatever is in it. */
function jar(build, m, x, y, z, big, tint) {
    build.lay(m.glass, turned([[0, 0], [0.1, 0], [0.11, 0.03], [0.11, 0.2], [0.07, 0.25], [0.07, 0.28]], 12), [x, y, z], { size: big });
    build.lay(m.book, new THREE.CylinderGeometry(0.095, 0.095, 0.14, 12), [x, y + 0.09 * big, z], { size: big, tint });
    build.lay(m.brass, new THREE.CylinderGeometry(0.078, 0.078, 0.04, 12), [x, y + 0.29 * big, z], { size: big });
}

/* Something green that wants watering. */
function plant(scene, build, m, many, [x, y, z], big, leaves = 26) {
    build.lay(m.stone, turned([[0, 0], [0.26, 0], [0.34, 0.42], [0.38, 0.46], [0.36, 0.5], [0.3, 0.46], [0, 0.44]], 22), [x, y, z], { size: big, tint: '#d98f62' });
    const all = many(frond(0.2, 1.15), skin('#ffffff', { side: THREE.DoubleSide, roughness: 0.55, vertexColors: true }), leaves * 2, (o, i, r) => { const turn = i * 2.4, out = (i / leaves / 2); o.position.set(x + Math.sin(turn) * 0.1 * out, y + 0.42 * big, z + Math.cos(turn) * 0.1 * out); o.rotation.set(-0.12 + out * 0.95 + (r() - 0.5) * 0.2, turn, (r() - 0.5) * 0.3, 'YXZ'); o.scale.setScalar(big * (1.15 - out * 0.5) * (0.8 + r() * 0.35)); return `hsl(${116 + r() * 34}, ${30 + r() * 16}%, ${46 + r() * 22}%)`; });
    all.castShadow = true;
    return all;
}

/* Something pinned up, with writing on it too small to be anybody's business. */
const notices = (roll) => drawn(768, 512, (b, w, h) => {
    b.fillStyle = '#8a6a44'; b.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { b.fillStyle = `rgba(${60 + roll() * 60}, 40, 20, .3)`; b.fillRect(roll() * w, roll() * h, 3, 3); }
    const say = [['PLEASE DO NOT', 'FALL ASLEEP HERE', 'unless you came', 'here to'], ['LOST', 'one glove', 'one shoe', 'one Tuesday'], ['HAVE YOU HAD', 'LUNCH?'], ['BEDS: 40', 'IN USE: 40', 'reading: 38'], ['VISITING', 'any time', '(please)'], ['A COUGH IS NOT', 'AN OPINION']];
    say.forEach((lines, i) => { const x = 40 + (i % 3) * 242, y = 34 + Math.floor(i / 3) * 236; b.save(); b.translate(x + 100, y + 95); b.rotate((roll() - 0.5) * 0.14); b.fillStyle = ['#fff8e0', '#e8f4e6', '#fdeecb'][i % 3]; b.fillRect(-100, -95, 200, 196); b.fillStyle = '#b8402e'; b.beginPath(); b.arc(0, -84, 7, 0, TAU); b.fill(); b.textAlign = 'center'; b.fillStyle = '#26332c'; lines.forEach((line, n) => { b.font = `${n ? 400 : 700} ${n ? 24 : 23}px "Alegreya Sans", sans-serif`; b.fillText(line, 0, -36 + n * 34); }); b.restore(); });
});

const sign = (text, small = '') => drawn(1024, 200, (b, w, h) => { b.fillStyle = '#1e5a48'; b.fillRect(0, 0, w, h); b.strokeStyle = '#e8c878'; b.lineWidth = 7; b.strokeRect(14, 14, w - 28, h - 28); b.fillStyle = '#f7e6b4'; b.textAlign = 'center'; b.font = `700 ${small ? 76 : 96}px Alegreya, serif`; b.fillText(text, w / 2, small ? 98 : 132); if (small) { b.font = '400 40px Alegreya, serif'; b.fillText(small, w / 2, 158); } });


/* The stone is a picture, and it is worth waiting a moment for. */
const here = () => Promise.race([Promise.all(['rock', 'soil'].map(arrived)), new Promise((done) => { setTimeout(done, 8000); })]);


/* ---------------- the front desk ---------------- */

export function desk() {
    const scene = new THREE.Scene(), roll = dice(3107), { many, air } = tools(scene, roll), build = mason(scene), m = stuff(roll);
    scene.background = new THREE.Color('#dfe8cf');
    scene.fog = new THREE.Fog('#dfe4c4', 14, 40);
    shell(scene, build, m, roll, { wide: 10.4, tall: 4.1, long: 18, windows: { count: 5 }, far: 6 });

    // The end wall: a window as tall as they could get, and the way through to the ward.
    const big = new THREE.MeshBasicMaterial({ map: outlook(roll, { across: 6, down: 7 }) });
    build.lay(big, arched(3.8, 4.7), [0, 2.4, -11.96]);
    build.lay(m.stone, surround(3.8, 4.7, 0.26, 0.3), [0, 2.4, -11.98]);
    for (const side of [-1, 1]) {
        build.lay(m.stone, surround(1.5, 2.9, 0.2, 0.3), [side * 3.6, 0, -11.95]);
        build.lay(m.wood, arched(1.5, 2.9), [side * 3.6, 0, -11.9], { tint: '#7fb09c' });
        build.lay(m.lit, new THREE.CircleGeometry(0.26, 20), [side * 3.6, 2.1, -11.86]);
        build.lay(m.brass, new THREE.SphereGeometry(0.05, 10, 8), [side * 3.6 - side * 0.5, 1.15, -11.82]);
    }

    /* ---- the desk itself, which goes round whoever is behind it ---- */

    const Z = -5.4;
    for (let i = 0; i < 15; i++) { const a = -1.18 + i / 14 * 2.36, x = Math.sin(a) * 2.7, z = Z - 1.6 + Math.cos(a) * 1.75; build.box(m.wood, 0.47, 1.06, 0.12, [x, 0.55, z], { turn: a * 0.86 }); build.box(m.dark, 0.5, 0.09, 0.5, [x, 1.12, z - 0.12], { turn: a * 0.86 }); build.box(m.dark, 0.05, 1, 0.18, [x + 0.22 * Math.cos(a), 0.54, z - 0.18 * Math.sin(a) + 0.03], { turn: a * 0.86 }); build.box(m.dark, 0.5, 0.14, 0.2, [x, 0.08, z], { turn: a * 0.86 }); }
    const top = 1.165, front = Z + 0.02;

    // A book that everybody has signed, a bell, and a great deal of paperwork.
    build.box(m.dark, 0.74, 0.05, 0.5, [-0.1, top + 0.03, front - 0.04], { turn: 0.04 });
    for (const side of [-1, 1]) build.box(m.paper, 0.34, 0.05, 0.45, [-0.1 + side * 0.175, top + 0.075, front - 0.04], { turn: 0.04, lean: side * 0.06 });
    for (let i = 0; i < 9; i++) for (const side of [-1, 1]) build.box(m.ink, 0.2 + roll() * 0.07, 0.003, 0.008, [-0.1 + side * 0.17, top + 0.106, front - 0.2 + i * 0.04], { turn: 0.04, lean: side * 0.06 });
    build.lay(m.brass, turned([[0, 0.09], [0.02, 0.09], [0.025, 0.07], [0.07, 0.05], [0.085, 0.01], [0.1, 0]], 18), [0.68, top, front + 0.02]).lay(m.dark, new THREE.CylinderGeometry(0.11, 0.11, 0.02, 18), [0.68, top + 0.005, front + 0.02]);
    for (const [x, z, n] of [[-1.72, front - 0.5, 19], [-2.05, front - 0.8, 27], [1.3, front - 0.3, 14]]) for (let i = 0; i < n; i++) build.box(m.paper, 0.3, 0.012, 0.4, [x + (roll() - 0.5) * 0.05, top + 0.008 + i * 0.0125, z + (roll() - 0.5) * 0.05], { turn: x * -0.3 + (roll() - 0.5) * 0.3 });
    build.lay(m.ink, turned([[0, 0], [0.07, 0], [0.075, 0.07], [0.03, 0.09], [0.035, 0.11]], 14), [0.42, top, front - 0.06]);
    heap(build, m.book, roll, [1.66, top, front - 0.66], 4);

    // A lamp with a green shade.
    build.lay(m.brass, turned([[0, 0], [0.12, 0], [0.11, 0.02], [0.02, 0.04], [0.018, 0.36]], 14), [-1.36, top, front - 0.2]);
    build.lay(skin('#2f8a63', { side: THREE.DoubleSide, emissive: '#2f9a68', emissiveIntensity: 0.7 }), new THREE.CylinderGeometry(0.07, 0.2, 0.15, 22, 1, true), [-1.36, top + 0.42, front - 0.2]);
    const lamp = glow('#ffe2a0', 1.5, 0.45); lamp.position.set(-1.36, top + 0.34, front - 0.1); scene.add(lamp);
    build.box(m.wood, 0.62, 0.22, 0.03, [1.02, top + 0.11, front + 0.03], { turn: -0.24, tip: -0.2 });
    build.lay(new THREE.MeshStandardMaterial({ map: drawn(256, 96, (b, w, h) => { b.fillStyle = '#fff6da'; b.fillRect(0, 0, w, h); b.fillStyle = '#22302a'; b.textAlign = 'center'; b.font = '700 36px "Alegreya Sans", sans-serif'; b.fillText('Back in 5', w / 2, 42); b.font = '400 28px "Alegreya Sans", sans-serif'; b.fillText('(we are not)', w / 2, 78); }) }), new THREE.PlaneGeometry(0.56, 0.18), [1.015, top + 0.115, front + 0.05], { turn: -0.24, tip: -0.2 });

    // Shelves behind, with everything that has ever helped.
    for (const side of [-1, 1]) {
        const x0 = side * 2.55 - 0.95;
        build.box(m.dark, 2.1, 3.1, 0.06, [side * 2.55, 1.55, -9.36]);
        for (let k = 0; k < 6; k++) { build.box(m.dark, 2.1, 0.05, 0.42, [side * 2.55, 0.2 + k * 0.56, -9.16]); if (k === 5) continue; if ((k + (side > 0 ? 1 : 0)) % 2) row(build, m.book, roll, [x0, 0.23 + k * 0.56, -9.2], 1.8, { tall: 0.42 }); else for (let n = 0; n < 8; n++) jar(build, m, x0 + 0.1 + n * 0.24, 0.23 + k * 0.56, -9.12, 0.9 + roll() * 0.4, ['#4f8f6a', '#c98a3a', '#8a4a6a', '#e8dcb0', '#3a6a8a', '#0b0d18'][Math.floor(roll() * 6)]); }
        for (const end of [-1.05, 1.05]) build.box(m.dark, 0.07, 3.2, 0.46, [side * 2.55 + end, 1.6, -9.16]);
        build.lay(m.dark, new THREE.CylinderGeometry(0.05, 0.05, 2.2, 10), [side * 2.55, 3.18, -9.02], { lean: Math.PI / 2 });
    }
    build.lay(new THREE.MeshStandardMaterial({ map: sign('The Clinic', 'Please ring. Please do not ring twice'), roughness: 0.6 }), new THREE.BoxGeometry(3.4, 0.66, 0.06), [0, 3.02, -7.1]);
    for (const side of [-1.4, 1.4]) build.lay(m.brass, new THREE.CylinderGeometry(0.014, 0.014, 4, 6), [side, 5.3, -7.1]);

    /* ---- where people wait ---- */

    for (const side of [-1, 1]) for (const z of [2.6, -0.2, -3]) {
        build.box(m.wood, 0.56, 0.08, 2.1, [side * 4.55, 0.5, z]);
        build.box(m.wood, 0.07, 0.6, 2.1, [side * 4.83, 0.84, z], { lean: side * -0.13 });
        for (const end of [-0.94, 0.94]) { build.box(m.dark, 0.54, 0.5, 0.09, [side * 4.55, 0.25, z + end]); build.box(m.dark, 0.1, 0.9, 0.1, [side * 4.82, 0.7, z + end]); }
    }
    heap(build, m.book, roll, [-4.5, 0.54, 3.3], 9); heap(build, m.book, roll, [4.4, 0.54, -0.9], 5); heap(build, m.book, roll, [4.1, 0, 1.2], 14, 0.42);
    build.lay(new THREE.MeshStandardMaterial({ map: notices(roll), roughness: 0.95 }), new THREE.PlaneGeometry(1.9, 1.26), [-4.86, 2.25, -4.8], { turn: Math.PI / 2 });

    // Something with wheels on. Nobody has put it away.
    const cart = [2.9, 0, -2.1];
    for (const y of [0.32, 0.86]) build.box(m.iron, 0.94, 0.04, 0.56, [cart[0], y, cart[2]], { turn: 0.3 });
    for (const [a, b] of [[-0.42, -0.24], [0.42, -0.24], [-0.42, 0.24], [0.42, 0.24]]) { const x = cart[0] + a * Math.cos(0.3) + b * Math.sin(0.3), z = cart[2] - a * Math.sin(0.3) + b * Math.cos(0.3); build.lay(m.iron, new THREE.CylinderGeometry(0.02, 0.02, 0.92, 8), [x, 0.52, z]); build.lay(m.ink, new THREE.TorusGeometry(0.05, 0.02, 6, 14), [x, 0.06, z], { turn: 0.9 }); }
    for (let n = 0; n < 5; n++) jar(build, m, cart[0] - 0.32 + n * 0.16, 0.88, cart[2] + 0.06 - n * 0.05, 0.62, ['#0b0d18', '#c98a3a', '#e8dcb0', '#4f8f6a', '#8a4a6a'][n]);
    for (let n = 0; n < 4; n++) build.lay(m.cloth, new THREE.CylinderGeometry(0.07, 0.07, 0.34, 14), [cart[0] - 0.2 + n * 0.13, 0.41, cart[2]], { tip: Math.PI / 2 });

    // The plant.
    plant(scene, build, m, many, [3.05, 0, -4.75], 1.25, 30);
    plant(scene, build, m, many, [-4.5, 0, 0.98], 0.95, 22);
    plant(scene, build, m, many, [4.55, 0, -4.9], 1.1, 24);

    // Lamps on long chains, and a clock that has given up.
    const lamps = [];
    for (const z of [2.6, -1, -4.6]) { build.lay(m.brass, new THREE.CylinderGeometry(0.012, 0.012, 4.6, 6), [0, 6.8, z]); build.lay(m.brass, new THREE.TorusGeometry(0.62, 0.028, 8, 36), [0, 4.5, z], { tip: Math.PI / 2 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, x = Math.cos(a) * 0.62, y = 4.6, w = z + Math.sin(a) * 0.62; build.lay(m.lit, new THREE.SphereGeometry(0.075, 12, 10), [x, y, w]); build.lay(m.brass, new THREE.CylinderGeometry(0.01, 0.01, 1.05, 5), [x / 2, 5.0, z + Math.sin(a) * 0.31], { turn: -a, lean: 0.64 }); } const one = glow('#ffe0a0', 2.5, 0.3); one.position.set(0, 4.6, z); scene.add(one); lamps.push(one); }
    build.lay(m.brass, new THREE.TorusGeometry(0.42, 0.045, 10, 40), [0, 7.55, -11.9]);

    build.done();

    /* ---- who is in ---- */

    const queue = people(4, (i) => [
        { x: -3.9, z: 2.2, who: NEAR.reader, pose: 'read' }, { x: 3.8, z: 2.9, who: NEAR.clerk, pose: 'read', flip: true }, { x: 3.95, z: -0.6, who: NEAR.scholar, pose: 'talk', flip: true }, { x: -3.8, z: -0.7, who: NEAR.lamp, pose: 'talk' },
    ][i], { sheet: 'near', light: '#fff6e2' });
    scene.add(queue.all);

    // The three who do the talking are there in person.
    const staff = { nurse: folk('nurse'), matron: folk('matron'), porter: folk('porter') };
    staff.nurse.group.position.set(0.24, 0, -6.15);
    staff.nurse.pose('folded');
    for (const one of Object.values(staff)) scene.add(one.group);

    const back = people(6, (i) => ({ x: [-4.3, -3.9, 3.8, 4.4, -4.2, 4.1][i], z: [-6.6, -8.4, -8.1, -6.2, -10.6, -10.8][i], who: i % 3 === 0 ? TOWNSFOLK + i % 3 : i * 2, tall: 1.68, flip: i % 2 > 0 }), { light: '#efe9d2' });
    scene.add(back.all);

    const motes = air(quality.many(70), '#fff3c4', 0.035, { wide: 9, tall: 5, deep: 14, fall: 0.03 });
    const sun = new THREE.DirectionalLight('#ffe2ae', 2.5);
    sun.position.set(9, 9, 3); sun.target.position.set(0, 0, -4); scene.add(sun.target);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -8, near: 1, far: 30 });
    const low = new THREE.PointLight('#ffd79a', 9, 7, 1.6); low.position.set(-0.6, 2.1, -4.4);
    scene.add(sun, low, new THREE.HemisphereLight('#fbfaf0', '#a8a794', 1.7));

    // They walk in from one side, and stop.
    const coming = { matron: { from: -4.4, to: -0.72, z: -6.35, far: -1 }, porter: { from: 4.6, to: 1.2, z: -6.05, far: -1 } };
    staff.matron.group.visible = staff.porter.group.visible = false;
    let faint = 0;

    const self = view({
        scene, sun, exposure: 0.92, first: 'door', fov: 44, ready: Promise.all([here(), ...Object.values(staff).map(({ ready }) => ready)]),
        views: { door: [[0.7, 1.72, 4.9], [0, 1.9, -7]], desk: [[0.22, 1.64, -3.7], [0.16, 1.5, -6.2], [0.1, 1.72, -1.9]], floor: [[0.6, 0.45, -3.4], [1.3, 3.6, -6]] },

        cue(name) {
            if (name === 'desk') self.look('desk', 0.95);
            if (name === 'faint') { self.look('floor', 1.5); faint = 0.01; }
            if (coming[name]) coming[name].far = 0;
        },

        alive(dt, time) {
            queue.step(time);
            back.step(time);
            motes(time);
            if (faint) { faint = Math.min(1, faint + dt * 0.8); self.still(1 + faint * 14); }

            for (const [name, one] of Object.entries(coming)) {
                if (one.far < 0 || one.there > 3) continue;

                const { group } = staff[name], way = Math.sign(one.to - one.from);
                if (!one.off) { one.off = true; group.visible = true; group.position.set(one.from, 0, one.z); group.rotation.y = way * Math.PI / 2; staff[name].walkTo(one.to, one.z, { turn: way * -0.12, pace: 2, then: () => { one.far = 1; } }); }

                // They turn round to look at you, and then they are in the way.
                if (one.far >= 1) { if (!one.there) staff[name].pose(name === 'matron' ? 'folded' : 'stand'); one.there = (one.there ?? 0) + dt; }
            }

            for (const one of Object.values(staff)) one.step(dt, time);
            lamps.forEach((one, i) => { one.material.opacity = 0.28 + Math.sin(time * 1.4 + i) * 0.03; });
        },

        more: {
            heard(who) { for (const [name, one] of Object.entries(staff)) { one.say(name === who); if (name === who && one.group.visible) one.pose('talk'); } },
            leave() { for (const one of Object.values(staff)) one.leave(); discard(scene); },
        },
    });

    return self;
}


/* ---------------- the ward ---------------- */

/* A blanket that somebody has sewn out of whatever there was. */
export const patchwork = (roll) => drawn(512, 512, (b, w) => {
    const tones = ['#7fae97', '#e7d7a8', '#c98f6a', '#a9c4a0', '#efe7cc', '#6f9a94', '#d9b26a'];
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
        const s = w / 7, x = i * s, y = j * s;
        b.fillStyle = tones[Math.floor(roll() * tones.length)]; b.fillRect(x, y, s, s);
        b.strokeStyle = 'rgba(60, 50, 30, .35)'; b.lineWidth = 2; b.setLineDash([6, 5]); b.strokeRect(x + 5, y + 5, s - 10, s - 10); b.setLineDash([]);
        if (roll() > 0.55) { b.fillStyle = 'rgba(255, 255, 240, .3)'; for (let n = 0; n < 9; n++) { b.beginPath(); b.arc(x + 14 + (n % 3) * 22, y + 14 + Math.floor(n / 3) * 22, 5, 0, TAU); b.fill(); } }
    }
});

/* `shape` is how whoever is under it is lying, and is 0 where there is nobody. */
export function blanket(lump, seed) {
    const cover = new THREE.PlaneGeometry(1.06, 1.62, 22, 34).rotateX(-Math.PI / 2), p = cover.attributes.position;

    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), side = Math.abs(x) / 0.53, over = Math.max(0, side - 0.82) / 0.18;
        const body = lump * Math.exp(-((x - 0.03 * Math.sin(z * 4 + seed)) ** 2) / 0.05) * (0.7 + 0.3 * Math.cos(z * 3.1 + seed)) * (z > 0.66 ? 0.8 : 1), fold = Math.sin(x * 21 + z * 7 + seed) * 0.008 + Math.sin(z * 15 - x * 9 + seed * 2) * 0.009;
        p.setXYZ(i, x * (1 - over * 0.06), body * 0.24 + fold - over ** 1.4 * 0.3 + (z < -0.72 ? 0.035 : 0), z);
    }

    cover.computeVertexNormals();
    return cover;
}

export function ward() {
    const scene = new THREE.Scene(), roll = dice(4211), { many, air } = tools(scene, roll), build = mason(scene), m = stuff(roll);
    scene.background = new THREE.Color('#cfdcc4');
    scene.fog = new THREE.Fog('#d3dcc0', 9, 32);
    shell(scene, build, m, roll, { wide: 9.2, tall: 3.4, long: 24, windows: { count: 8, sky: ['#5fa6a0', '#ffe9b8'] }, far: 6 });
    build.lay(new THREE.MeshBasicMaterial({ map: outlook(roll, { across: 6, down: 7 }) }), arched(3.4, 4.2), [0, 1.9, -17.96]);
    build.lay(m.stone, surround(3.4, 4.2, 0.26, 0.3), [0, 1.9, -17.98]);

    const quilt = [patchwork(roll), patchwork(roll)].map((map) => new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide })), puffed = new THREE.SphereGeometry(0.5, 24, 16), pp = puffed.attributes.position;
    for (let i = 0; i < pp.count; i++) { const f = (v) => Math.sign(v) * Math.abs(v * 2) ** 0.55 / 2; pp.setXYZ(i, f(pp.getX(i)), pp.getY(i), f(pp.getZ(i))); }
    puffed.computeVertexNormals();

    /* A bed with its head against the wall. `way` is 1 on the left, and -1 on the right. */
    function bed(x, z, way, { lump = 1, asleep = true } = {}) {
        const turn = way * Math.PI / 2, at = (along, side) => [x + way * along, z - way * side * way], put = (skin_, shape, along, y, side, more = {}) => { const [a, b] = at(along, side); build.lay(skin_, shape, [a, y, b], { turn, ...more }); };
        const post = new THREE.CylinderGeometry(0.028, 0.028, 1, 10);

        // Iron, painted white too many times.
        for (const [along, tall] of [[0, 1.16], [2.04, 0.86]]) {
            for (const side of [-0.5, 0.5]) { put(m.iron, post, along, tall / 2, side, { size: [1, tall, 1] }); put(m.brass, new THREE.SphereGeometry(0.045, 12, 10), along, tall + 0.02, side); }
            for (const y of [tall - 0.08, 0.5]) put(m.iron, post, along, y, 0, { lean: Math.PI / 2, size: [0.8, 1, 0.8] });
            for (let k = -3; k <= 3; k++) put(m.iron, post, along, (tall - 0.08 + 0.5) / 2, k * 0.13, { size: [0.42, tall - 0.58, 0.42] });
        }

        put(m.iron, new THREE.BoxGeometry(1, 0.07, 2.04), 1.02, 0.42, 0);
        put(m.cloth, new THREE.BoxGeometry(0.96, 0.17, 1.98), 1.02, 0.54, 0);
        put(m.cloth, puffed, 0.32, 0.7, 0, { size: [0.76, 0.24, 0.42], tip: -0.22 });
        put(quilt[Math.floor(roll() * 2)], blanket(lump, roll() * 9), 1.24, 0.665, 0);
        put(m.cloth, new THREE.BoxGeometry(1.0, 0.03, 0.28), 0.52, 0.72 + (lump ? 0.03 : 0), 0);

        // Everybody here was reading when it happened.
        if (asleep) { put(skin('#e9c3a4', { roughness: 0.9 }), new THREE.SphereGeometry(0.115, 18, 14), 0.3, 0.88, 0, { size: [0.9, 1, 1.12] }); put(skin(['#5a3a28', '#2f2a34', '#b08a4a', '#8a8a86'][Math.floor(roll() * 4)]), new THREE.SphereGeometry(0.128, 18, 12, 0, TAU, 0, 1.9), 0.265, 0.885, 0, { tip: -1.05 }); const tint = ['#7a2f3a', '#2f5a7a', '#3a7a52', '#b98a3a'][Math.floor(roll() * 4)]; for (const side of [-1, 1]) { put(m.book, new THREE.BoxGeometry(0.17, 0.018, 0.24), 0.32, 0.985, side * 0.075, { lean: side * 0.42, tint }); put(m.paper, new THREE.BoxGeometry(0.16, 0.02, 0.225), 0.32, 0.97, side * 0.072, { lean: side * 0.42 }); } }

        // Somewhere to put a glass of water down.
        const [a, b] = at(0.24, -0.86);
        build.box(m.wood, 0.42, 0.62, 0.42, [a, 0.31, b]);
        build.box(m.dark, 0.48, 0.04, 0.48, [a, 0.64, b]);
        build.box(m.dark, 0.36, 0.16, 0.02, [a + way * 0.215, 0.46, b], { turn });
        build.lay(m.brass, new THREE.SphereGeometry(0.02, 8, 6), [a + way * 0.24, 0.46, b]);
        return [a, 0.66, b];
    }

    const MINE = [-4.35, 0], mine = bed(...MINE, 1, { asleep: false });
    for (const [x, z, way] of [[-4.35, -3, 1], [-4.35, -6, 1], [-4.35, -9, 1], [-4.35, -12, 1], [-4.35, -15, 1], [4.35, 1.4, -1], [4.35, -1.6, -1], [4.35, -4.6, -1], [4.35, -7.6, -1], [4.35, -10.6, -1], [4.35, -13.6, -1], [4.35, 4.4, -1], [-4.35, 3, 1]]) { const [a, y, b] = bed(x, z, way); if (roll() > 0.4) heap(build, m.book, roll, [a, y, b], 2 + Math.floor(roll() * 5), 0.26); else jar(build, m, a, y, b, 0.8, '#c98a3a'); }

    // On your own table: what it was, a spoon, and a card with your name on.
    const [tx, ty, tz] = mine;
    build.lay(m.glass, turned([[0, 0], [0.09, 0], [0.1, 0.03], [0.1, 0.19], [0.055, 0.24], [0.06, 0.28]], 16), [tx + 0.08, ty, tz + 0.02]);
    for (let i = 0; i < 90; i++) { const a = roll() * TAU, r = Math.sqrt(roll()) * 0.082; build.lay(m.ink, new THREE.SphereGeometry(0.0115, 8, 6), [tx + 0.08 + Math.cos(a) * r, ty + 0.014 + roll() * 0.1, tz + 0.02 + Math.sin(a) * r]); }
    build.lay(m.brass, new THREE.SphereGeometry(0.03, 10, 8), [tx - 0.1, ty + 0.01, tz + 0.14], { size: [1, 0.35, 1.4] }).box(m.brass, 0.012, 0.008, 0.17, [tx - 0.1, ty + 0.014, tz + 0.03]);
    build.lay(new THREE.MeshStandardMaterial({ map: drawn(256, 150, (b, w, h) => { b.fillStyle = '#fff8e2'; b.fillRect(0, 0, w, h); b.fillStyle = '#26332c'; b.textAlign = 'center'; b.font = '400 25px "Alegreya Sans", sans-serif'; b.fillText('Patient', w / 2, 38); b.font = '700 52px Alegreya, serif'; b.fillText('. . .', w / 2, 88); b.font = '400 23px "Alegreya Sans", sans-serif'; b.fillText('(ink)', w / 2, 126); }), side: THREE.DoubleSide }), new THREE.PlaneGeometry(0.2, 0.118), [tx + 0.03, ty + 0.07, tz + 0.21], { turn: 1.1, tip: -0.2 });

    // The drip. It is dripping full stops.
    const dx = MINE[0] + 0.34, dz = MINE[1] + 0.82;
    build.lay(m.brass, new THREE.CylinderGeometry(0.016, 0.016, 2.1, 8), [dx, 1.05, dz]).lay(m.brass, new THREE.TorusGeometry(0.16, 0.014, 8, 20, Math.PI), [dx + 0.16, 2.1, dz]).lay(m.brass, turned([[0, 0.05], [0.03, 0.05], [0.24, 0.01], [0.25, 0]], 18), [dx, 0, dz]);
    build.lay(m.glass, turned([[0.02, 0], [0.09, 0.05], [0.09, 0.27], [0.04, 0.31], [0.04, 0.35]], 16), [dx + 0.32, 1.74, dz]);
    build.lay(m.ink, new THREE.CylinderGeometry(0.082, 0.05, 0.15, 16), [dx + 0.32, 1.87, dz]);
    const drops = Array.from({ length: 5 }, () => { const one = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), m.ink); scene.add(one); return one; }), hose = new THREE.CatmullRomCurve3([[dx + 0.32, 1.74, dz], [dx + 0.34, 1.4, dz + 0.02], [dx + 0.5, 1.02, dz - 0.16], [dx + 0.62, 0.86, dz - 0.44]].map((q) => new THREE.Vector3(...q)));
    build.lay(m.glass, new THREE.TubeGeometry(hose, 24, 0.017, 8), [0, 0, 0]);

    // Curtains, for when somebody would like to be asleep more privately.
    const drape = new THREE.MeshStandardMaterial({ color: '#a9d0bb', roughness: 1, side: THREE.DoubleSide });
    for (const [x, z, wide] of [[-3.1, -4.5, 1.1], [3.1, -6.1, 1.6], [-3.1, -10.5, 1.9], [3.15, -0.1, 0.9]]) { const cloth = new THREE.PlaneGeometry(wide, 2.05, 60, 4), q = cloth.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 26) * 0.055 * (1.1 - q.getY(i) * 0.2)); cloth.computeVertexNormals(); build.lay(drape, cloth, [x, 1.22, z]); build.lay(m.brass, new THREE.CylinderGeometry(0.014, 0.014, 2.6, 8), [Math.sign(x) * 3.3, 2.27, z], { lean: Math.PI / 2 }); }

    plant(scene, build, m, many, [-1.9, 0, 2], 0.9, 20);
    plant(scene, build, m, many, [3.3, 0, 0.02], 0.8, 18);
    build.box(m.wood, 0.07, 1.5, 0.07, [1.9, 0.75, -3.4]);
    for (const [x, z] of [[0, -2.4], [0, -8.4], [0, -14.4]]) { build.lay(m.brass, new THREE.CylinderGeometry(0.012, 0.012, 4.6, 6), [x, 6.1, z]); build.lay(m.lit, new THREE.SphereGeometry(0.17, 18, 14), [x, 3.8, z]); build.lay(m.brass, new THREE.TorusGeometry(0.19, 0.02, 8, 26), [x, 3.8, z], { tip: Math.PI / 2 }); }

    // Along the middle: a runner that has been walked on by worried people.
    build.lay(new THREE.MeshStandardMaterial({ map: drawn(256, 1024, (b, w, h) => { b.fillStyle = '#2f6f5b'; b.fillRect(0, 0, w, h); b.strokeStyle = '#e2c47a'; b.lineWidth = 6; b.strokeRect(14, 4, w - 28, h - 8); for (let i = 0; i < 12; i++) { b.strokeStyle = i % 2 ? '#e2c47a' : '#a9d0bb'; b.lineWidth = 4; const y = (i + 0.5) * h / 12; b.beginPath(); b.moveTo(w / 2, y - 34); b.lineTo(w / 2 + 48, y); b.lineTo(w / 2, y + 34); b.lineTo(w / 2 - 48, y); b.closePath(); b.stroke(); } }), roughness: 1 }), new THREE.PlaneGeometry(1.5, 22).rotateX(-Math.PI / 2), [0, 0.006, -6]);
    build.done();

    /* ---- who is up ---- */

    const about = people(3, (i) => [{ x: 1.9, z: -6.2, who: NEAR.matron, pose: 'read', flip: true }, { x: -1.3, z: -9.4, who: NEAR.nurse, pose: 'read' }, { x: 0.6, z: -13, who: NEAR.porter, pose: 'talk' }][i], { sheet: 'near', light: '#fbf3dc' });
    scene.add(about.all);

    const nurse = folk('nurse');
    nurse.group.position.set(0.75, 0, -1.9);
    nurse.group.rotation.y = -1.1;
    scene.add(nurse.group);

    const doctor = person('medic');
    doctor.group.scale.setScalar(0.56);
    doctor.group.position.set(-2.05, -0.42, -1.28);
    doctor.group.rotation.y = -0.86;
    scene.add(doctor.group);

    const quill = firstQuill();
    quill.group.scale.setScalar(0.12);
    quill.group.visible = false;
    scene.add(quill.group);

    const motes = air(quality.many(80), '#fff6cc', 0.03, { wide: 8, tall: 4, deep: 15, fall: 0.02 });
    const sun = new THREE.DirectionalLight('#fff3df', 1.95);
    sun.position.set(8, 7.5, 3); sun.target.position.set(-1.5, 0, -3); scene.add(sun.target);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 26 });
    const by = new THREE.PointLight('#ffd9a0', 5, 6, 1.7); by.position.set(-3.7, 1.9, 0.7);
    scene.add(sun, by, new THREE.HemisphereLight('#fbfaf4', '#b4ada0', 1.7));

    let rising = 0, tea = -1;

    const self = view({
        scene, sun, exposure: 0.9, first: 'under', fov: 46, ready: Promise.all([here(), doctor.ready, nurse.ready]),
        views: { under: [[-3.95, 0.98, 0.06], [-3.1, 3.3, -0.6]], over: [[-3.92, 1.0, 0.06], [-2.35, 1.72, -1.06]], up: [[-3.9, 1.34, 0.22], [-2.2, 1.28, -1.5], [-4.1, 1.4, 0.5]], quill: [[-3.86, 1.36, 0.22], [-2.35, 1.16, -1.08], [-4.1, 1.4, 0.5]] },

        cue(name) {
            if (name === 'look up') self.look('over', 1.1);
            if (name === 'sit up') self.look('up', 1.9);
            if (name === 'quill') { self.look('quill', 1.2); rising = 0.01; }
            if (name === 'tea') tea = 0;
        },

        alive(dt, time) {
            about.step(time);
            motes(time);
            doctor.step(dt, time);
            drops.forEach((one, i) => { const far = (time * 0.13 + i / 5) % 1; hose.getPointAt(far ** 1.3, one.position); });

            // She is very quick, for somebody in those shoes.
            if (tea === 0) { tea = 1; nurse.pose('stand'); nurse.walkTo(1.25, -13.9, { pace: 3.1 }); }
            nurse.step(dt, time);

            quill.group.visible = rising > 0;
            if (rising) { rising = Math.min(1, rising + dt * 0.6); quill.group.position.set(-3.02, 0.95 + rising * 0.16 + Math.sin(time * 1.3) * 0.012, -0.36); }
            quill.step(dt, time, 8);
        },

        more: { heard: (who) => nurse.say(who === 'nurse'), leave() { doctor.leave(); nurse.leave(); discard(scene); } },
    });

    return self;
}
