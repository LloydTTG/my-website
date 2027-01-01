/* ============================================================
   The Asking Square, in the town. It is market day, and everybody in it
   has stopped in the middle of something. Three of them have to be talked
   into coming up to the chapel.
   ============================================================ */

import * as THREE from 'three';
import { column } from './column.js';
import { people, TOWNSFOLK } from './crowd.js';
import { arched, heap, surround, turned, view } from './fittings.js';
import { folk } from './folk.js';
import { fabric, raise, traffic } from './future.js';
import { arrived, crown, evening, leafSkin, trunk, worn } from './land.js';
import { mason } from './mason.js';
import { quality } from './quality.js';
import { skin, tools } from './rooms.js';
import { dice, discard, drawn, ease, glow } from './stage.js';

const TAU = Math.PI * 2;

/* Where each of them has stopped, which way they are facing, and how they are
   standing. In the same order as [met 1], [met 2] and so on. */
const STOPS = [
    { x: 2.3, z: -2.3, turn: -0.5, pose: 'point' },     // the reader, under the tree
    { x: 0, z: 5.1, turn: 1.5, pose: 'folded' },        // the nurse, who is never in one place
    { x: -6.3, z: -0.9, turn: 1.1, pose: 'talk' },      // the scholar, at a table
    { x: 6.3, z: 1.1, turn: -0.9, pose: 'folded' },     // the porter, and a bed
    { x: -2.9, z: 2.7, turn: 0.2, pose: 'stand' },      // the first in the queue
    { x: 7.9, z: -3.7, turn: -0.4, pose: 'hold' },      // the lamplighter
    { x: 3.7, z: 3.1, turn: -0.35, pose: 'folded' },    // the woman with the jars
    { x: -8, z: 2.7, turn: 0.75, pose: 'point' },       // the surveyor, and what is left of a signpost
];

/* Pale stone, cut by somebody who enjoyed it, with light let into the joints. */
const paved = (bright) => drawn(2048, 2048, (b, w) => {
    let seed = 611;
    const any = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    b.fillStyle = bright ? '#000000' : '#b9c4bb'; b.fillRect(0, 0, w, w);
    b.translate(w / 2, w / 2);

    if (!bright) for (let ring = 0; ring < 17; ring++) { const from = ring * 62, many = Math.max(6, ring * 6); for (let i = 0; i < many; i++) { const a = (i + (ring % 2) * 0.5) / many * TAU, b_ = a + TAU / many, gap = 2.4 / (from + 40); b.fillStyle = `hsl(${140 + any() * 30}, ${6 + any() * 8}%, ${78 + any() * 13}%)`; b.beginPath(); b.arc(0, 0, from + 59, a + gap, b_ - gap); b.arc(0, 0, Math.max(0, from + 2), b_ - gap, a + gap, true); b.fill(); } }

    // One star, from one side of the square to the other. It is a map of the terminal, or the other way round.
    b.lineCap = 'round';
    for (const [colour, wide] of bright ? [['#0f7a55', 13], ['#7dffca', 5]] : [['#5fae90', 13], ['#d8fff0', 5]]) {
        b.strokeStyle = colour; b.lineWidth = wide;
        for (const r of [310, 620, 930]) { b.beginPath(); b.arc(0, 0, r, 0, TAU); b.stroke(); }
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.beginPath(); b.moveTo(Math.cos(a) * 310, Math.sin(a) * 310); b.lineTo(Math.cos(a) * 930, Math.sin(a) * 930); b.stroke(); }
        b.beginPath(); for (let i = 0; i <= 7; i++) { const a = i * 3 / 7 * TAU + 0.22; b.lineTo(Math.cos(a) * 620, Math.sin(a) * 620); } b.stroke();
    }
});

const striped = (one, two) => drawn(256, 64, (b, w, h) => { for (let i = 0; i < 8; i++) { b.fillStyle = i % 2 ? one : two; b.fillRect(i * w / 8, 0, w / 8, h); } });

/* A cloth roof that is held up at the back, and hopes for the best at the front. */
function awning(wide, deep) {
    const shape = new THREE.PlaneGeometry(wide, deep, 16, 8).rotateX(-Math.PI / 2), p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = p.getZ(i) / deep + 0.5, u = p.getX(i) / wide * 16; p.setY(i, -v * v * 0.62 - (v > 0.99 ? 0.16 * Math.abs(Math.cos(u * Math.PI / 2)) : 0)); }
    shape.computeVertexNormals();
    return shape;
}

export function square(names = []) {
    const scene = new THREE.Scene(), roll = dice(8821), { many } = tools(scene, roll), build = mason(scene), low = quality.level === 'low';
    scene.fog = new THREE.Fog('#dfc49a', 26, 120);
    const dome = evening({ low: '#ffe2b0', middle: '#9fd8d0', high: '#2f7f98' });
    dome.scale.setScalar(0.36);
    scene.add(dome);

    const kit = fabric(), stone = kit.shell, beam = kit.shell, wood = new THREE.MeshStandardMaterial({ color: '#dfeae3', roughness: 0.32 }), brass = skin('#d0a04c', { metalness: 0.7, roughness: 0.35 }), iron = skin('#2b3a34', { metalness: 0.4, roughness: 0.6 }), white = skin('#f6f1e2', { roughness: 1 }), book = skin('#ffffff'), lit = new THREE.MeshBasicMaterial({ color: '#ffd68a', fog: false }), hallway = new THREE.MeshBasicMaterial({ fog: false, map: drawn(128, 224, (b, w, h) => { const g = b.createRadialGradient(w / 2, h * 0.62, 6, w / 2, h * 0.62, h * 0.7); g.addColorStop(0, '#fff7df'); g.addColorStop(0.45, '#ffdc9c'); g.addColorStop(1, '#8a6a4a'); b.fillStyle = g; b.fillRect(0, 0, w, h); b.fillStyle = 'rgba(90, 70, 50, .35)'; for (const [x, y, wide, tall] of [[14, 110, 20, 70], [94, 100, 20, 80], [52, 128, 24, 52]]) b.fillRect(x, y, wide, tall); b.fillStyle = 'rgba(235, 250, 242, .9)'; b.fillRect(w / 2 - 2, 0, 4, h); b.fillRect(0, h * 0.44, w, 4); }) });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paved(false), emissive: '#ffffff', emissiveMap: paved(true), emissiveIntensity: 1.1, roughness: 0.28, metalness: 0.05 })), field = new THREE.Mesh(new THREE.CircleGeometry(150, 60).rotateX(-Math.PI / 2), skin('#7f9a58'));
    ground.receiveShadow = true;
    field.position.y = -0.06;
    scene.add(ground, field);

    /* ---------------- the houses ---------------- */

    // What you can see from down here: the ones round the edge, and then the ones behind those.
    const homes = [], TONES = ['#ffffff', '#e8f5ee', '#fbf3e4', '#e2f1f3'];
    for (let i = 0; i < 11; i++) {
        const a = Math.PI * (1.04 + i / 10 * 0.92), out = 15.8 + (i % 2) * 1.5, x = Math.cos(a) * out, z = Math.sin(a) * out + 2.4, turn = Math.atan2(-x, -z + 2.4), kind = ['stack', 'petal', 'stack', 'blade', 'petal'][i % 5], r = kind === 'petal' ? 2.35 : 2.15, tall = [8.5, 13, 7.4, 15, 11, 9.4][(i * 5) % 6];
        homes.push([x, z]);
        raise(build, kit, [x, 0, z], { kind, r, tall, turn, fine: 2, tone: TONES[i % 4] });

        // The bottom of each of them is open. There is not a lot of crime.
        const at = (u, y, v) => [x + Math.cos(turn) * u + Math.sin(turn) * v, y, z - Math.sin(turn) * u + Math.cos(turn) * v], front = r * 1.12;
        build.lay(kit.shell, surround(1.5, 2.6, 0.2, 0.6), at(0, 0.05, front - 0.3), { turn }).lay(hallway, arched(1.5, 2.6), at(0, 0.05, front - 0.05), { turn }).lay(kit.gold, new THREE.TorusGeometry(0.86, 0.035, 8, 30, Math.PI), at(0, 1.9, front + 0.34), { turn });
        build.lay(kit.shell, new THREE.CylinderGeometry(1.5, 1.4, 0.12, 30, 1, false, -Math.PI / 2, Math.PI), at(0, 3, front - 0.2), { turn }).lay(kit.seam, new THREE.TorusGeometry(1.47, 0.02, 6, 30, Math.PI), at(0, 3, front - 0.2), { turn, tip: Math.PI / 2 });
    }

    // Further off, and a good deal higher.
    for (const [x, z, kind, r, tall] of [[-19, -21, 'spire', 3.4, 40], [-7.5, -27, 'petal', 3.6, 27], [9, -29, 'spire', 3.8, 46], [21, -20, 'petal', 3.6, 30], [-29, -10, 'blade', 3.4, 24], [30, -9, 'spire', 3, 33], [1, -36, 'blade', 4, 30], [-26, -32, 'petal', 4, 34], [26, -34, 'blade', 4, 38]]) raise(build, kit, [x, -0.3, z], { kind, r, tall, turn: x, fine: 1.5, tone: TONES[Math.abs(x) % 4] });

    // What is on. None of it is for sale.
    const signs = Array.from({ length: 6 }, (_, i) => {
        const [x, z] = homes[[1, 3, 4, 6, 7, 9][i]], turn = Math.atan2(-x, -z + 2.4), wide = 1.3, one = new THREE.Mesh(new THREE.PlaneGeometry(wide, 2.5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: drawn(128, 256, (b, w, h) => {
            b.fillStyle = ['#0a5a48', '#0a4a5a', '#5a4210'][i % 3]; b.fillRect(0, 0, w, h);
            b.strokeStyle = b.fillStyle = ['#a8ffe0', '#a8ecff', '#ffe6a0'][i % 3]; b.lineWidth = 3; b.strokeRect(5, 5, w - 10, h - 10);
            b.beginPath(); b.arc(w / 2, 62, 32, 0, TAU); b.stroke();
            if (i % 3 === 0) { b.beginPath(); for (let k = 0; k <= 7; k++) { const a = k * 3 / 7 * TAU - 1.57; b.lineTo(w / 2 + Math.cos(a) * 30, 62 + Math.sin(a) * 30); } b.stroke(); } else if (i % 3 === 1) { b.fillRect(w / 2 - 16, 44, 32, 5); b.fillRect(w / 2 - 16, 58, 24, 5); b.fillRect(w / 2 - 16, 72, 32, 5); } else { b.beginPath(); b.moveTo(w / 2, 40); b.quadraticCurveTo(w / 2 + 22, 62, w / 2, 86); b.quadraticCurveTo(w / 2 - 22, 62, w / 2, 40); b.fill(); }
            for (let k = 0; k < 9; k++) b.fillRect(20, 116 + k * 14, 26 + (k * 37 + i * 19) % 60, 5);
        }) }));
        one.position.set(x + Math.sin(turn) * 3.4 + Math.cos(turn) * 2.1, 4.4 + (i % 3) * 0.7, z + Math.cos(turn) * 3.4 - Math.sin(turn) * 2.1);
        one.rotation.y = turn + (i % 2 ? 0.25 : -0.25);
        scene.add(one);
        return { one, up: one.position.y };
    });

    /* ---------------- the tree that everybody asks ---------------- */

    const saplings = [], leaves = leafSkin(0.02), bark = worn('#6b5138', { size: 1.1, bump: 0.9 }), TREE = [0, -4.6];
    build.lay(stone, turned([[2.3, 0], [2.3, 0.4], [2.45, 0.46], [2.45, 0.56], [1.75, 0.56], [1.75, 0.2], [0, 0.2]], 48), [TREE[0], 0, TREE[1]]).lay(skin('#4a3a24', { roughness: 1 }), new THREE.CircleGeometry(1.76, 40).rotateX(-Math.PI / 2), [TREE[0], 0.44, TREE[1]]);
    many(trunk(1.7), bark, 1, (o) => { o.position.set(TREE[0], 0.4, TREE[1]); o.scale.set(3.4, 2.3, 3.4); });
    many(crown(low ? 30 : 70, { size: 1.05, tall: 1.05, low: 1.75 }), leaves, 1, (o) => { o.position.set(TREE[0], 0.4, TREE[1]); o.scale.set(3.3, 2.35, 3.1); return 'hsl(88, 46%, 70%)'; });
    build.lay(kit.seam, new THREE.TorusGeometry(2.46, 0.03, 6, 70), [TREE[0], 0.5, TREE[1]], { tip: Math.PI / 2 });
    many(crown(16, { size: 1.6 }), leaves, 9, (o, i) => { const [x, z] = homes[(i * 5 + 2) % homes.length]; o.position.set(x * 0.86 + (i % 3) - 1, -0.5, z * 0.86 - 0.6); o.scale.setScalar(0.8 + (i % 3) * 0.12); saplings.push([o.position.x, o.position.y, o.position.z, o.scale.x]); return `hsl(${70 + i * 9}, 40%, ${56 + i % 3 * 5}%)`; });

    many(trunk(1.5), bark, saplings.length, (o, i) => { const [x, y, z, big] = saplings[i]; o.position.set(x, y + 0.5, z); o.scale.setScalar(big); });
    for (const [x, , z] of saplings) build.lay(kit.shell, turned([[0.62, 0], [0.66, 0.34], [0.6, 0.4], [0.46, 0.4], [0.46, 0.2], [0, 0.2]], 24), [x, 0, z]);

    // Other people's questions. They come down in it, and somebody has to answer them.
    const kites = Array.from({ length: 7 }, (_, i) => {
        const a = i * 0.93 + 0.2, one = new THREE.Group(), tone = ['#ff9a6a', '#8fd8ff', '#ffe07a', '#c9a8ff', '#8df0b8'][i % 5], cloth = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, map: drawn(128, 128, (b, w) => { b.fillStyle = tone; b.fillRect(0, 0, w, w); b.fillStyle = 'rgba(30, 40, 40, .55)'; for (let k = 0; k < 4; k++) b.fillRect(34, 44 + k * 13, 34 + (k * 17 % 28), 4); }) }), shape = new THREE.BufferGeometry();
        shape.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.42, 0, 0.3, 0.1, 0.03, 0, -0.42, 0, -0.3, 0.1, 0.03], 3)); shape.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 1, 1, 0.6, 0.5, 0, 0, 0.6], 2)); shape.setIndex([0, 3, 1, 1, 3, 2]); shape.computeVertexNormals();
        one.add(new THREE.Mesh(shape, cloth));
        for (let k = 0; k < 4; k++) { const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0).scale(1.6, 0.7, 0.5), cloth); bow.position.y = -0.55 - k * 0.15; one.add(bow); }
        one.position.set(TREE[0] + Math.sin(a) * 3.2, 3.2 + (i * 5 % 4) * 0.62, TREE[1] + Math.cos(a) * 2.9);
        one.rotation.set(0.1, a, 0.5 - (i % 3) * 0.5);
        one.scale.setScalar(1.25);
        scene.add(one);
        return { one, a, up: one.position.y };
    });

    /* ---------------- what everybody is in the middle of ---------------- */

    // A table that has had the same argument at it for eleven years.
    build.lay(wood, new THREE.CylinderGeometry(0.72, 0.72, 0.07, 36), [-5.35, 0.78, -0.35]).lay(iron, turned([[0, 0], [0.4, 0], [0.34, 0.05], [0.06, 0.1], [0.05, 0.76], [0, 0.78]], 20), [-5.35, 0, -0.35]);
    heap(build, book, roll, [-5.6, 0.815, -0.5], 5, 0.34); heap(build, book, roll, [-5.05, 0.815, -0.2], 3, 0.32);
    for (const [x, z] of [[-6.5, 0.4], [-4.3, -1.2]]) build.lay(wood, new THREE.CylinderGeometry(0.27, 0.25, 0.08, 20), [x, 0.5, z]).lay(wood, new THREE.CylinderGeometry(0.09, 0.2, 0.5, 14), [x, 0.25, z]);

    // Somebody's bed, with somebody in it.
    const bed = [5.1, 0.3];
    build.box(wood, 1.15, 0.16, 2.15, [bed[0], 0.52, bed[1]], { turn: 0.35 }).box(white, 1.05, 0.22, 2.05, [bed[0], 0.7, bed[1]], { turn: 0.35 }).lay(skin('#5f9fae', { roughness: 1 }), new THREE.SphereGeometry(1, 30, 16, 0, TAU, 0, Math.PI / 2), [bed[0] + 0.1, 0.78, bed[1] + 0.27], { turn: 0.35, size: [0.54, 0.3, 0.8] }).box(white, 0.76, 0.17, 0.42, [bed[0] - 0.27, 0.86, bed[1] - 0.74], { turn: 0.35 });
    build.lay(skin('#eec9a8'), new THREE.SphereGeometry(0.17, 20, 16), [bed[0] - 0.24, 1.02, bed[1] - 0.68]).lay(skin('#8a5a3a', { roughness: 1 }), new THREE.SphereGeometry(0.182, 20, 12, 0, TAU, 0, 1.5), [bed[0] - 0.26, 1.045, bed[1] - 0.71], { tip: -0.5 });
    for (const [u, v] of [[-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1]]) build.lay(wood, turned([[0, 0], [0.07, 0], [0.05, 0.4], [0.08, 0.5], [0.05, v < 0 ? 1.15 : 0.85], [0.08, v < 0 ? 1.22 : 0.92], [0, v < 0 ? 1.32 : 1.02]], 14), [bed[0] + Math.cos(0.35) * u + Math.sin(0.35) * v, 0, bed[1] - Math.sin(0.35) * u + Math.cos(0.35) * v]);

    // The front of a queue. There is nothing at it.
    for (const x of [-4, -1.9]) build.lay(brass, turned([[0, 0], [0.24, 0], [0.22, 0.05], [0.04, 0.1], [0.035, 0.92], [0.075, 0.97], [0.075, 1.04], [0, 1.09]], 24), [x, 0, 3.45]);
    build.lay(new THREE.MeshBasicMaterial({ color: '#ff8fa0', fog: false }), new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-4, 0.92, 3.45), new THREE.Vector3(-2.95, 0.42, 3.5), new THREE.Vector3(-1.9, 0.92, 3.45)), 30, 0.045, 10));

    // Silence, by the jar.
    const jars = [3.8, 4.02];
    build.box(wood, 1.9, 0.08, 0.72, [jars[0], 0.86, jars[1]], { turn: -0.35 }).box(skin('#6a4a78', { roughness: 1 }), 1.94, 0.7, 0.02, [jars[0] - 0.13, 0.52, jars[1] + 0.35], { turn: -0.35 });
    const glassy = new THREE.MeshStandardMaterial({ color: '#cfeef0', roughness: 0.1, transparent: true, opacity: 0.4, depthWrite: false }), inside = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 });
    for (let i = 0; i < 9; i++) { const u = -0.76 + i * 0.19, big = 0.75 + (i * 7 % 5) * 0.13, px = jars[0] + Math.cos(-0.35) * u - Math.sin(0.35) * (i % 2 ? 0.14 : -0.1), pz = jars[1] - Math.sin(-0.35) * u * -1 * -1 + (i % 2 ? 0.14 : -0.1); build.lay(glassy, turned([[0, 0], [0.085, 0], [0.095, 0.03], [0.095, 0.17], [0.06, 0.21], [0.06, 0.24]], 18), [px, 0.9, pz], { size: big }).lay(wood, new THREE.CylinderGeometry(0.066, 0.06, 0.05, 16), [px, 0.9 + 0.255 * big, pz], { size: big }); const puff = glow(['#bff4ff', '#ffe9b8', '#e4c8ff'][i % 3], 0.3 * big, 0.55); puff.position.set(px, 0.99, pz); scene.add(puff); }

    // The last lamp in the square, and a ladder that somebody ought to be holding.
    const POST = [8.7, -4.5], lamp = (x, z) => { build.lay(kit.shell, turned([[0, 0], [0.3, 0], [0.24, 0.1], [0.09, 0.4], [0.045, 2.7], [0, 2.75]], 22), [x, 0, z]).lay(kit.seam, new THREE.TorusGeometry(0.27, 0.018, 6, 30), [x, 0.1, z], { tip: Math.PI / 2 }).lay(lit, new THREE.SphereGeometry(0.2, 22, 16), [x, 3.15, z]).lay(kit.gold, new THREE.TorusGeometry(0.33, 0.022, 8, 40), [x, 3.15, z], { tip: 1.2 }).lay(kit.gold, new THREE.TorusGeometry(0.33, 0.022, 8, 40), [x, 3.15, z], { tip: 1.9 }); const one = glow('#ffdf9a', 2.6, 0.5); one.position.set(x, 3.15, z); scene.add(one); return one; };
    const lamps = [lamp(...POST), lamp(-8.9, -4.6), lamp(-9.6, 5.4), lamp(9.8, 5.2)];
    for (const side of [-1, 1]) build.box(wood, 0.07, 3.3, 0.07, [POST[0] - 0.42 + side * 0.24, 1.6, POST[1] + 0.42], { tip: -0.2, turn: -0.4 });
    for (let i = 0; i < 9; i++) build.box(wood, 0.5, 0.05, 0.05, [POST[0] - 0.42, 0.3 + i * 0.34, POST[1] + 0.42 + 0.29 - i * 0.068], { turn: -0.4 });

    // A signpost. All of its arms are still there, and none of the words.
    const sign = [-8.9, 1.7];
    build.lay(beam, new THREE.CylinderGeometry(0.075, 0.1, 2.7, 12), [sign[0], 1.35, sign[1]]);
    const inky = new THREE.MeshStandardMaterial({ color: '#0b0d18', roughness: 0.25 }), light_ = new THREE.MeshBasicMaterial({ color: '#7dffca', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, fog: false });
    for (const [y, turn, long] of [[2.45, 0.5, 1.3], [2.1, -0.6, 1.15], [1.75, 2.4, 1.2]]) { const x = sign[0] + Math.cos(turn) * long * 0.44, z = sign[1] - Math.sin(turn) * long * 0.44; build.box(light_, long, 0.27, 0.02, [x, y, z], { turn }).box(kit.seam, long, 0.014, 0.03, [x, y + 0.135, z], { turn }).box(kit.seam, long, 0.014, 0.03, [x, y - 0.135, z], { turn }); for (let k = 0; k < 4; k++) build.lay(inky, new THREE.SphereGeometry(0.1, 12, 8), [x + Math.cos(turn) * (k - 1.5) * 0.2, y + Math.sin(k * 2) * 0.03, z - Math.sin(turn) * (k - 1.5) * 0.2], { turn, size: [1.2, 0.8 + (k % 2) * 0.4, 0.42] }); build.lay(inky, new THREE.CylinderGeometry(0.018, 0.026, 0.34, 8), [x, y - 0.24, z]); }

    /* ---------------- stalls ---------------- */

    const stalls = [[-3.6, -6.6, 0.35, '#c9503f', 'books'], [4.4, -6.6, -0.4, '#2f8f6a', 'bread'], [-9.9, -1.9, 1.15, '#d99a2f', 'greens']];
    for (const [x, z, turn, tone, kind] of stalls) {
        const at = (u, y, v) => [x + Math.cos(turn) * u + Math.sin(turn) * v, y, z - Math.sin(turn) * u + Math.cos(turn) * v];
        build.lay(kit.shell, new THREE.CapsuleGeometry(0.5, 1.6, 8, 24).rotateZ(Math.PI / 2), at(0, 0.62, 0), { turn, size: [1, 0.72, 1] }).box(wood, 2.5, 0.08, 1, at(0, 0.93, 0), { turn }).box(kit.seam, 2.5, 0.025, 0.02, at(0, 0.93, 0.51), { turn });
        const under = glow('#8dffcf', 2.4, 0.3); under.position.set(...at(0, 0.15, 0)); scene.add(under);
        for (const u of [-1.2, 1.2]) for (const v of [-0.55, 0.62]) build.lay(beam, new THREE.CylinderGeometry(0.05, 0.05, v < 0 ? 2.75 : 2.2, 10), at(u, v < 0 ? 1.37 : 1.1, v));
        build.lay(new THREE.MeshStandardMaterial({ map: striped(tone, '#fff6e2'), side: THREE.DoubleSide, roughness: 1 }), awning(2.8, 1.7), at(0, 2.82, 0.16), { turn });
        if (kind === 'books') for (let i = 0; i < 6; i++) heap(build, book, roll, at(-1 + i * 0.4, 0.97, (i % 2) * 0.3 - 0.1), 2 + i % 4, 0.32);
        if (kind === 'bread') for (let i = 0; i < 17; i++) build.lay(skin('#ffffff', { roughness: 0.8 }), new THREE.SphereGeometry(0.15, 16, 10), at(-1 + (i % 6) * 0.4, 1.03 + (i > 11 ? 0.14 : 0), -0.24 + Math.floor(i / 6) % 2 * 0.34), { turn: i, size: [1.25, 0.72, 0.9], tint: ['#c98a48', '#a8662c', '#dca860'][i % 3] });
        if (kind === 'greens') for (let i = 0; i < 18; i++) build.lay(skin('#ffffff', { roughness: 0.8 }), new THREE.IcosahedronGeometry(0.15, 2), at(-1 + (i % 6) * 0.4, 1.06 + (i > 11 ? 0.13 : 0), -0.24 + Math.floor(i / 6) % 2 * 0.34), { turn: i, size: [1, 0.9, 1], tint: ['#7fb04a', '#d9683a', '#8a4f8a', '#b8cc5a'][i % 4] });
    }

    // Flags, from one roof to the next. They were for something.
    const lines = [[[-11, 5.2, -7], [0, 4.6, 0.5], [11, 5.4, -6.6]], [[-12.5, 4.8, 0], [-3, 5.6, -8], [5, 6.6, -13]], [[12.4, 4.8, 0], [4, 5.4, -7], [-5, 6.6, -13]]].map((points) => new THREE.QuadraticBezierCurve3(...points.map((q) => new THREE.Vector3(...q))));
    for (const line of lines) build.lay(beam, new THREE.TubeGeometry(line, 50, 0.014, 5));
    const flag = new THREE.Shape(); flag.moveTo(-0.17, 0); flag.lineTo(0.17, 0); flag.lineTo(0, -0.42);
    many(new THREE.ShapeGeometry(flag), skin('#ffffff', { side: THREE.DoubleSide, roughness: 1 }), 72, (o, i) => { const line = lines[i % 3], t = (Math.floor(i / 3) + 0.5) / 24, q = line.getPointAt(t), ahead = line.getTangentAt(t); o.position.copy(q); o.rotation.y = Math.atan2(-ahead.z, ahead.x); return ['#e0644a', '#ffd76a', '#4fb08a', '#6aa8d8', '#f4efe0'][i % 5]; });

    // The terminal, from down here. It is the only thing that is taller than the Medic.
    const far = column({ wide: 6, tall: 320 });
    far.group.position.set(-30, 0, -74);
    scene.add(far.group);
    const loop = (points) => new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)), true), flying = traffic(quality.many(16), [loop([[-26, 9, -12], [0, 11, -17], [26, 9.5, -12], [34, 13, -26], [0, 15, -32], [-34, 13, -26]]), loop([[-30, 15, -14], [6, 17, -20], [30, 15, -16], [6, 19, -24]]), loop([[-14, 7.6, -11.5], [2, 8.6, -12.4], [16, 7.4, -10.5], [2, 9.8, -21]])], { size: 1.5 });
    scene.add(flying.group);
    many(new THREE.SphereGeometry(1, 26, 14), skin('#6f9468', { roughness: 1 }), 9, (o, i) => { const a = Math.PI * (1.02 + i * 0.12); o.position.set(Math.cos(a) * 88, -7, Math.sin(a) * 78); o.scale.set(26 + i % 3 * 7, 15 + (i * 5 % 4) * 5, 20); return ['#6f9468', '#5f8a74', '#83a06a'][i % 3]; });
    build.done();

    /* ---------------- who is there ---------------- */

    const crowd = people(quality.many(34), (i) => { const a = i * 2.4, at_ = i / quality.many(34), out = 11.6 + (i * 7 % 5) * 0.35, b = Math.PI * (1.12 + at_ * 0.76), x = Math.cos(b) * out, near_ = Math.hypot(x - 8.7, Math.sin(b) * out + 2.4 + 4.5) < 2.6; return { x, y: near_ ? -9 : 0, z: Math.sin(b) * out + 2.4 + (a % 1) * 0.5, who: (i * 5) % TOWNSFOLK, tall: 1.62 + (i % 4) * 0.05, flip: i % 2 > 0 }; }, { light: '#ffe9cc' });
    scene.add(crowd.all);

    const put = (name, { x, z, turn = 0, pose = 'stand' }) => { const one = folk(name); one.group.position.set(x, 0, z); one.group.rotation.y = turn; one.pose(pose); scene.add(one.group); return { one, x, z, turn, pose, name }; };
    const them = STOPS.map((stop, i) => put(names[i] ?? 'reader', stop)), mabry = put('mabry', { x: -0.9, z: 7.4, turn: -0.15, pose: 'talk' });
    const besides = [put('clerk', { x: -4.35, z: -0.6, turn: -1.2, pose: 'folded' }), ...(quality.level === 'high' ? [put('baker', { x: 4.7, z: -7.4, turn: -0.3, pose: 'folded' }), put('weaver', { x: -3.3, z: -7.5, turn: 0.3 }), put('gardener', { x: -10.7, z: -2.3, turn: 1.2, pose: 'folded' }), put('pupil', { x: 1.3, z: -1.1, turn: -2.6 }), put('grandma', { x: -7.6, z: -2.2, turn: 0.7, pose: 'folded' })] : [])], all = [...them, mabry, ...besides];

    /* ---------------- light ---------------- */

    const sun = new THREE.DirectionalLight('#ffdcae', 2.7);
    sun.position.set(-13, 15, 12);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -14, near: 1, far: 52 });
    scene.add(sun, new THREE.HemisphereLight('#dff0ea', '#8a7a58', 1.55));

    const views = { whole: [[2.2, 3.6, 15.8], [2.2, 2, -3], [0, 5.6, 21]], in: [[0.6, 7.5, 22], [0, 2.4, -5], [0, 9, 27]], mabry: [[-0.35, 1.72, 10.6], [-0.35, 1.36, 6], [-0.6, 1.8, 11.8]] }, near = new THREE.Vector3();
    them.forEach(({ x, z }, i) => { const from = Math.atan2(-x * 0.5, 13 - z), away = i === 2 || i === 4 ? 3.5 : 3.1; views[`at ${i}`] = [[x + Math.sin(from) * away - 0.3, 1.66, z + Math.cos(from) * away], [x + (i === 2 ? 0.9 : -0.1), 1.24, z], [x + Math.sin(from) * away * 1.25, 1.7, z + Math.cos(from) * away * 1.25]]; });
    const lifts = them.map(() => 0);
    let who = -1, errand = 0, wait_ = 0;
    const ERRANDS = [[2.6, 5.2], [6.2, 5.9], [1.5, 6.1], [-3.2, 5.3], [-6.2, 5.9], [-1.8, 6.1]];

    const self = view({
        scene, sun, exposure: 0.95, first: 'in', fov: 42, views,
        ready: Promise.race([Promise.all([mabry.one.ready, ...them.slice(0, 4).map(({ one }) => one.ready), ...['rock', 'soil', 'leaves'].map(arrived)]), new Promise((done) => { setTimeout(done, 12000); })]),

        cue(name) {
            if (name === 'square') self.look('whole', 0.9);
            if (name === 'mabry') { who = -1; self.look('mabry', 1.5); }
            if (name === 'rest') { who = -1; self.look('whole', 1.4); }
        },

        alive(dt, time) {
            dome.position.copy(self.camera.position);
            dome.material.uniforms.time.value = time;
            leaves.userData.time.value = time;
            far.step(time, 0.8);
            crowd.step(time);
            flying.step(time);
            signs.forEach(({ one, up }, i) => { one.position.y = up + Math.sin(time * 0.8 + i) * 0.08; one.material.opacity = 0.7 + Math.sin(time * 2.1 + i * 1.9) * 0.1; });
            kites.forEach(({ one, a, up }, i) => { one.position.y = up + Math.sin(time * 1.1 + i) * 0.06; one.rotation.z = 0.5 - (i % 3) * 0.5 + Math.sin(time * 1.6 + a) * 0.13; });
            lamps.forEach((one, i) => { one.material.opacity = 0.42 + Math.sin(time * 7 + i * 2) * 0.05; });

            // The nurse has somewhere to be, and it is not here.
            const run = them[1];
            if (who === 1) run.one.halt();
            else if (!run.one.going && (wait_ -= dt) < 0) { const [x, z] = ERRANDS[errand]; errand = (errand + 1) % ERRANDS.length; wait_ = errand % 2 ? 0 : 0.7; run.one.walkTo(x, z, { pace: 1.9 }); }
            ({ x: run.x, z: run.z } = run.one.group.position);

            for (const [i, { one, x, z, turn, pose }] of all.entries()) {
                // Whoever you are talking to looks at you, and everybody else gets on.
                const mine = i === who, want = mine ? Math.atan2(self.camera.position.x - x, self.camera.position.z - z) : turn, off = Math.atan2(Math.sin(want - one.group.rotation.y), Math.cos(want - one.group.rotation.y));
                if (!one.going) one.group.rotation.y += off * (1 - Math.exp(-4 * dt));
                one.pose(mine ? 'talk' : pose);
                one.look(mine ? 0 : Math.sin(time * 0.35 + i * 2.1) * 0.35, 0.02);
                one.group.visible = !(who >= 0 && !mine && Math.hypot(x - self.camera.position.x, z - self.camera.position.z) < 1.5);
                one.step(dt, time);
            }

            mabry.one.group.visible = who !== 1 && self.camera.position.z > 8.6;
        },

        more: {
            /* Goes over to one of them, or back to where you can see everybody. */
            visit(i) { who = i; if (i === 1) { const { x, z } = them[1].one.group.position; views['at 1'] = [[x - 0.4, 1.66, z + 3.1], [x - 0.1, 1.24, z], [x, 1.7, z + 3.9]]; } self.look(i < 0 ? 'whole' : `at ${i}`, 1.7); },

            heard(name) { for (const { one, name: called } of all) one.say(called === name); },

            /* Where each of them is, for something to press: left, top, width, height. */
            people(width, height) {
                const tight = width <= 800;
                const boxes = them.map(({ x, z }) => { const tall = 2; near.set(x, tall, z).project(self.camera); const cx = (near.x + 1) / 2 * width, top = (1 - near.y) / 2 * height; near.set(x, 0, z).project(self.camera); const foot = (1 - near.y) / 2 * height, wide = Math.max(44, (foot - top) * 0.46), at = Math.min(width - wide / 2 - 58, Math.max(wide / 2 + 58, cx)); return [at - wide / 2, Math.max(74, top), wide, Math.max(44, foot - top)]; });

                // Nobody's name goes on top of anybody else's.
                const names_ = [], apart = tight ? 104 : 168, over = tight ? 34 : 38;
                for (const i of boxes.map((_, n) => n).sort((a, b) => boxes[b][1] - boxes[a][1])) { const box = boxes[i], x = box[0] + box[2] / 2; let y = box[1]; for (let go = 0; go < 6; go++) { const hit = names_.find(([a, b]) => Math.abs(a - x) < apart && Math.abs(b - y) < over); if (!hit) break; y = hit[1] - over; } names_.push([x, y]); lifts[i] = ease(lifts[i], box[1] - y, 0.2, 1); box[4] = lifts[i]; }
                return boxes;
            },

            leave() { for (const { one } of all) one.leave(); discard(scene); },
        },
    });

    return self;
}
