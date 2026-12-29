/* ============================================================
   The seven rooms, one for each of the Syntis. In here they are not
   signs over a door any more. Each room is built when you walk in, and
   taken down again when you leave.
   ============================================================ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from './three-vrm.module.min.js';
import { dress, pose } from './syntis.js';
import { syntis as plain } from './beings.js';
import { EMBLEMS } from './emblems.js';
import { dice, discard, drawn, ease, glow, halo } from './stage.js';

const SIZE = 2.02, TAU = Math.PI * 2;

const loader = new GLTFLoader();

// Pictures come in as pictures, because some hosts allow nothing else.
loader.register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'plain pictures' }; });
loader.register((parser) => new VRMLoaderPlugin(parser));

const files = new Map();

/* Starts fetching somebody before you have knocked. */
export function expect(kind) {
    if (!files.has(kind)) files.set(kind, fetch(new URL(`models/${kind}.glb`, import.meta.url)).then((answer) => { if (!answer.ok) throw new Error(`${kind}: ${answer.status}`); return answer.arrayBuffer(); }).catch((error) => { files.delete(kind); throw error; }));

    return files.get(kind);
}


/* ---------------- things the rooms are built with ---------------- */

const skin = (colour, more = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.75, ...more });

function tools(scene, roll) {
    const at = new THREE.Object3D();

    return {
        add(shape, material, x = 0, y = 0, z = 0) { const one = new THREE.Mesh(shape, material); one.position.set(x, y, z); scene.add(one); return one; },

        /* The same thing many times. `place` puts each one where it goes, and may give it a colour. */
        many(shape, material, count, place) {
            const all = new THREE.InstancedMesh(shape, material, count), tint = new THREE.Color();

            for (let i = 0; i < count; i++) {
                at.position.set(0, 0, 0); at.rotation.set(0, 0, 0); at.scale.setScalar(1);
                const colour = place(at, i, roll);
                at.updateMatrix();
                all.setMatrixAt(i, at.matrix);
                if (colour) all.setColorAt(i, tint.set(colour));
            }

            all.frustumCulled = false;
            scene.add(all);
            return all;
        },

        /* Specks in the air. Give back a function that moves them. */
        air(count, colour, size, { wide = 18, tall = 10, deep = 16, fall = -0.3, sway = 0.4 } = {}) {
            const shape = new THREE.BufferGeometry(), spots = new Float32Array(count * 3), from = Array.from({ length: count }, () => [(roll() - 0.5) * wide, roll() * tall, 3 - roll() * deep, roll() * TAU]);
            shape.setAttribute('position', new THREE.BufferAttribute(spots, 3));
            const all = new THREE.Points(shape, new THREE.PointsMaterial({ color: colour, size: size * 2.4, map: halo, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
            all.frustumCulled = false;
            scene.add(all);

            return (time) => {
                from.forEach(([x, y, z, start], i) => { spots[i * 3] = x + Math.sin(time * 0.5 + start) * sway; spots[i * 3 + 1] = (((y + time * fall) % tall) + tall) % tall; spots[i * 3 + 2] = z + Math.cos(time * 0.4 + start) * sway; });
                shape.attributes.position.needsUpdate = true;
            };
        },

        /* The floor. Everybody's is different. */
        ground(size, material, y = 0) { const one = new THREE.Mesh(new THREE.CircleGeometry(size, 72), material); one.rotation.x = -Math.PI / 2; one.position.y = y; scene.add(one); return one; },

        sky(stops) { scene.background = drawn(8, 512, (b, w, h) => { const fade = b.createLinearGradient(0, 0, 0, h); for (const [n, c] of stops) fade.addColorStop(n, c); b.fillStyle = fade; b.fillRect(0, 0, w, h); }); },
    };
}

const leafShape = (wide, long) => { const shape = new THREE.PlaneGeometry(wide, long, 2, 4), p = shape.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + long / 2) / long; p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * (0.12 + v * 0.86)), p.getY(i) + long / 2, Math.abs(p.getX(i)) * -0.4 + v * v * long * 0.3); } shape.computeVertexNormals(); return shape; };


/* ---------------- the rooms ---------------- */

/* Each one builds itself and gives back what happens every frame. `feel`
   is how far the trial has got, from 0 to 1. */
const BUILD = {
    /* A glass house, where everything is hanging up to change. */
    medic(scene, { add, many, air, ground, sky }, roll) {
        sky([[0, '#0b3d38'], [0.45, '#1d8a74'], [0.62, '#9ae6c0'], [0.7, '#2a7a62'], [1, '#0d3a30']]);
        scene.fog = new THREE.Fog('#3aa287', 13, 40);
        ground(30, skin('#7fc4a0', { map: drawn(512, 512, (b, w) => { b.fillStyle = '#8fd0a8'; b.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { b.fillStyle = `hsl(${140 + roll() * 30}, 45%, ${35 + roll() * 35}%)`; b.beginPath(); b.ellipse(roll() * w, roll() * w, 4 + roll() * 14, 3 + roll() * 8, roll() * 3, 0, TAU); b.fill(); } }, { repeat: [7, 7] }) }));
        const pool = add(new THREE.RingGeometry(2.4, 4.4, 60), new THREE.MeshStandardMaterial({ color: '#7ff0d0', roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.75 }), 0, 0.02, 0); pool.rotation.x = -Math.PI / 2;

        // Ribs and panes.
        const rib = skin('#d9efe0', { roughness: 0.4 });
        for (let i = 0; i < 7; i++) { const hoop = add(new THREE.TorusGeometry(8.4, 0.12, 8, 60, Math.PI), rib, 0, 0, 4 - i * 3.2); hoop.scale.y = 1.12; }
        for (const turn of [0.35, 0.8, 1.2, Math.PI - 1.2, Math.PI - 0.8, Math.PI - 0.35]) { const bar = add(new THREE.CylinderGeometry(0.06, 0.06, 21, 6), rib, Math.cos(turn) * 8.4, Math.sin(turn) * 9.4, -5.6); bar.rotation.x = Math.PI / 2; }

        // Cocoons, each with something lit inside it.
        const shell = new THREE.SphereGeometry(0.42, 18, 14).scale(0.72, 1.7, 0.72), hung = Array.from({ length: 22 }, (_, i) => { const group = new THREE.Group(), x = (i % 2 ? 1 : -1) * (2.7 + roll() * 4.6), z = 1.5 - roll() * 13, y = 4.4 + roll() * 3; const body = new THREE.Mesh(shell, new THREE.MeshStandardMaterial({ color: '#dffbe4', emissive: i % 3 ? '#3fd6a0' : '#e8d27a', emissiveIntensity: 0.55, roughness: 0.5 })), thread = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 5, 4), rib); body.position.y = -0.7; thread.position.y = 2.5; group.add(body, thread, Object.assign(glow(i % 3 ? '#7dffcf' : '#ffe39a', 1.9, 0.3), {})); group.children[2].position.y = -0.7; group.position.set(x, y, z); group.userData = { start: roll() * 7, body }; scene.add(group); return group; });
        many(leafShape(0.5, 2.2), skin('#2f8a5f', { side: THREE.DoubleSide }), 150, (o, i, r) => { const side = i % 2 ? 1 : -1; o.position.set(side * (3.6 + r() * 4.4), 0, 3 - r() * 15); o.rotation.set(-0.35 - r() * 0.6, r() * TAU, 0, 'YXZ'); o.scale.setScalar(0.5 + r() * 0.8); return `hsl(${145 + r() * 25}, 50%, ${26 + r() * 26}%)`; });

        // Moths.
        const half = drawn(128, 128, (b) => { b.fillStyle = '#c9ffe0'; b.beginPath(); b.moveTo(4, 64); b.bezierCurveTo(40, 0, 122, 4, 118, 44); b.bezierCurveTo(110, 76, 90, 70, 74, 74); b.bezierCurveTo(98, 100, 70, 126, 48, 112); b.bezierCurveTo(24, 100, 10, 80, 4, 64); b.fill(); b.fillStyle = '#0c5a49'; b.beginPath(); b.arc(86, 38, 8, 0, 7); b.fill(); }), moths = Array.from({ length: 18 }, () => { const one = new THREE.Group(), wings = [-1, 1].map((side) => { const shape = new THREE.PlaneGeometry(0.3, 0.3).translate(0.15, 0, 0), wing = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: half, transparent: true, side: THREE.DoubleSide, depthWrite: false })); wing.scale.x = side; one.add(wing); return wing; }); one.userData = { wings, a: roll() * 7, b: 0.2 + roll() * 0.3, out: 2 + roll() * 4, y: 1.4 + roll() * 4 }; scene.add(one); return one; });
        const drift = air(130, '#d8ffe6', 0.08, { fall: 0.12 });

        return (dt, time, feel) => {
            drift(time);
            hung.forEach((one, i) => { one.rotation.z = Math.sin(time * 0.6 + one.userData.start) * 0.05; one.userData.body.material.emissiveIntensity = 0.5 + (i / hung.length < feel ? 0.8 : 0) + Math.sin(time * 1.3 + i) * 0.12; });
            moths.forEach((one) => { const { a, b, out, y, wings } = one.userData, turn = a + time * b; one.position.set(Math.cos(turn) * out, y + Math.sin(time * 0.9 + a) * 0.5, Math.sin(turn) * out - 1); one.rotation.y = -turn; const beat = Math.sin(time * 9 + a) * 0.9; wings[0].rotation.y = -beat; wings[1].rotation.y = beat; });
        };
    },

    /* The last warm evening of the year. */
    resource(scene, { add, many, air, ground, sky }, roll) {
        sky([[0, '#2c5a58'], [0.3, '#7fa66a'], [0.5, '#f5cf74'], [0.6, '#ff9d4f'], [0.66, '#8a7a34'], [1, '#33401a']]);
        scene.fog = new THREE.Fog('#d9a14f', 14, 52);
        ground(44, skin('#8a8a34'));
        const sun = add(new THREE.CircleGeometry(3.4, 48), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false }), -6.5, 5.4, -46), haze = glow('#ffb65a', 34, 0.6); haze.position.set(-6.5, 5.4, -44); scene.add(haze); sun.renderOrder = -1;

        const trees = []; for (let row = 0; row < 7; row++) for (const side of [-1, 1]) for (const lane of [0, 1]) trees.push([side * (4.3 + lane * 4.6 + (roll() - 0.5) * 0.5), 3 - row * 4.2 - lane * 1.6]);
        many(new THREE.CylinderGeometry(0.16, 0.34, 3.2, 7), skin('#6a4a2a'), trees.length, (o, i, r) => { o.position.set(trees[i][0], 1.6, trees[i][1]); o.rotation.z = (r() - 0.5) * 0.2; });
        many(new THREE.IcosahedronGeometry(1, 2), skin('#ffffff', { flatShading: true, roughness: 0.9 }), trees.length * 7, (o, i, r) => { const [x, z] = trees[Math.floor(i / 7)]; o.position.set(x + (r() - 0.5) * 2.3, 3.5 + r() * 1.7, z + (r() - 0.5) * 2.1); o.scale.setScalar(0.62 + r() * 0.62); return `hsl(${42 + r() * 45}, 62%, ${34 + r() * 24}%)`; });
        many(new THREE.SphereGeometry(0.14, 12, 9), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#a8480c', emissiveIntensity: 0.55, roughness: 0.4 }), trees.length * 13, (o, i, r) => { const [x, z] = trees[Math.floor(i / 13)], turn = r() * TAU, out = 1.1 + r() * 0.8; o.position.set(x + Math.cos(turn) * out, 2.7 + r() * 2.4, z + Math.sin(turn) * out); return r() > 0.4 ? '#ff9c3a' : '#ffd45e'; });
        const wheat = many(new THREE.ConeGeometry(0.035, 0.9, 4).translate(0, 0.45, 0), skin('#ffffff', { roughness: 0.6 }), 1500, (o, i, r) => { const side = i % 2 ? 1 : -1; o.position.set(side * (2.3 + r() ** 1.5 * 12), 0, 4.5 - r() * 30); o.rotation.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.5); o.scale.setScalar(0.7 + r() * 0.7); return `hsl(${40 + r() * 14}, 78%, ${48 + r() * 24}%)`; });
        for (const [x, z] of [[-2.4, 1.6], [2.5, 1.2], [-3.1, -0.9]]) { add(new THREE.CylinderGeometry(0.52, 0.4, 0.55, 16, 1, true), skin('#9a6a34', { side: THREE.DoubleSide }), x, 0.28, z); many(new THREE.SphereGeometry(0.16, 12, 9), skin('#ffffff', { emissive: '#8a3a08', emissiveIntensity: 0.4 }), 12, (o, i, r) => { const turn = r() * TAU; o.position.set(x + Math.cos(turn) * r() * 0.36, 0.5 + r() * 0.12, z + Math.sin(turn) * r() * 0.36); return r() > 0.5 ? '#ff8f36' : '#ffd05a'; }); }

        // Fruit and leaves that never stop coming down.
        const falling = Array.from({ length: 26 }, (_, i) => { const leaf = i % 3, one = new THREE.Mesh(leaf ? leafShape(0.16, 0.3) : new THREE.SphereGeometry(0.13, 12, 9), new THREE.MeshStandardMaterial({ color: leaf ? '#f0b84a' : '#ff8a30', emissive: '#8a4208', emissiveIntensity: 0.4, side: THREE.DoubleSide })); one.userData = { x: (roll() - 0.5) * 11, z: 2 - roll() * 9, start: roll(), pace: leaf ? 0.07 : 0.16 }; scene.add(one); return one; }), dust = air(170, '#ffe7a8', 0.09, { fall: 0.08 });

        return (dt, time) => {
            dust(time);
            wheat.rotation.z = Math.sin(time * 0.7) * 0.012;
            for (const one of falling) { const { x, z, start, pace } = one.userData, down = (start + time * pace) % 1; one.position.set(x + Math.sin(time + start * 9) * 0.4, 6 * (1 - down), z); one.rotation.set(time + start * 5, time * 0.7, 0); }
        };
    },

    /* Almost nothing, and four hundred candles. */
    priestess(scene, { add, many, air, ground, sky }, roll) {
        sky([[0, '#010504'], [0.55, '#04110e'], [1, '#020807']]);
        scene.fog = new THREE.Fog('#030b09', 9, 30);
        ground(26, new THREE.MeshStandardMaterial({ color: '#16302a', roughness: 0.24, metalness: 0.35 }));
        const stone = skin('#2a4a42');
        for (let i = 0; i < 6; i++) for (const side of [-1, 1]) { add(new THREE.CylinderGeometry(0.4, 0.5, 13, 10), stone, side * 5.8, 6.5, 2.5 - i * 3.6); add(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 10), stone, side * 5.8, 0.2, 2.5 - i * 3.6); }
        for (let i = 0; i < 5; i++) { const rose = add(new THREE.TorusGeometry(1.1 + i * 0.7, 0.045, 6, 60), new THREE.MeshBasicMaterial({ color: '#6a5a34', fog: false }), 0, 7.6, -17); rose.renderOrder = -1; }

        const spots = Array.from({ length: 400 }, (_, i) => { const side = i % 2 ? 1 : -1, tier = Math.floor(roll() * 5); return i < 320 ? [side * (2.3 + tier * 0.62 + roll() * 0.4), tier * 0.34, 2.6 - roll() * 13, 0.22 + roll() * 0.42] : [(roll() - 0.5) * 6, 0, -4.6 - roll() * 4, 0.22 + roll() * 0.6]; });
        for (let tier = 0; tier < 5; tier++) for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.64, 0.34, 16), stone, side * (2.5 + tier * 0.62 + 0.62), tier * 0.34 + 0.17, -4.5);
        many(new THREE.CylinderGeometry(0.052, 0.06, 1, 8), new THREE.MeshStandardMaterial({ color: '#e9e2c8', roughness: 0.6 }), 400, (o, i) => { const [x, y, z, tall] = spots[i]; o.position.set(x, y + tall / 2 + (i < 320 ? 0.02 : 0), z); o.scale.y = tall; });
        const flames = many(new THREE.SphereGeometry(0.05, 8, 6).scale(0.8, 2.1, 0.8), new THREE.MeshBasicMaterial({ color: '#ffe7a8', toneMapped: false, fog: false }), 400, (o, i) => { const [x, y, z, tall] = spots[i]; o.position.set(x, y + tall + 0.12, z); }), order = spots.map(([x, , z], i) => [Math.hypot(x, z - 1), i]).sort((a, b) => a[0] - b[0]), warm = new THREE.PointLight('#ffd38a', 6, 24, 1.1), at = new THREE.Object3D();
        warm.position.set(0, 4.4, -3.5);
        scene.add(warm);
        const smoke = air(60, '#ffdf9a', 0.06, { fall: 0.2, wide: 12 });
        let lit = 0.05;

        return (dt, time, feel) => {
            smoke(time);
            lit = ease(lit, 0.05 + feel * 0.95, 1.2, dt);
            const many_ = Math.floor(lit * 400);
            order.forEach(([, i], n) => { const [x, y, z, tall] = spots[i]; at.position.set(x, y + tall + 0.12, z); at.scale.setScalar(n < many_ ? 0.9 + Math.sin(time * 11 + i) * 0.12 : 0.0001); at.updateMatrix(); flames.setMatrixAt(i, at.matrix); });
            flames.instanceMatrix.needsUpdate = true;
            warm.intensity = 4 + lit * 14 + Math.sin(time * 9) * 0.4;
        };
    },

    /* The same above and below, to the inch. */
    law(scene, { add, many, ground, sky }) {
        sky([[0, '#03211f'], [0.42, '#1f7a78'], [0.4999, '#e4fff8'], [0.5, '#e4fff8'], [0.58, '#1f7a78'], [1, '#03211f']]);
        scene.fog = new THREE.Fog('#8fd8cf', 16, 62);
        const pale = skin('#e6f5ee', { roughness: 0.35 }), dark = skin('#0f4a40', { roughness: 0.3 });
        for (const up of [1, -1]) {
            many(new THREE.BoxGeometry(1.1, 9, 1.1), pale, 24, (o, i) => { o.position.set((i % 2 ? 1 : -1) * (i < 12 ? 5.4 : 9.4), up * 4.5, 3 - Math.floor((i % 12) / 2) * 5.2); });
            many(new THREE.BoxGeometry(1.7, 0.4, 1.7), dark, 24, (o, i) => { o.position.set((i % 2 ? 1 : -1) * (i < 12 ? 5.4 : 9.4), up * 9.1, 3 - Math.floor((i % 12) / 2) * 5.2); });
            for (const [x, w] of [[0, 9.2]]) for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(w * 1.36, 0.3, 0.5), pale, x, up * 9.5, 3 - i * 5.2);
        }

        // You can see through the floor, and it is the same down there.
        ground(60, new THREE.MeshStandardMaterial({ color: '#0f5248', roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.78 }));
        const grid = new THREE.GridHelper(80, 50, '#e9fff8', '#4fb0a2'); grid.position.y = 0.01; grid.material.transparent = true; grid.material.opacity = 0.4; scene.add(grid);
        const gold = skin('#e3c069', { metalness: 0.8, roughness: 0.3 }), beam = new THREE.Group(), rod = new THREE.Mesh(new THREE.BoxGeometry(17, 0.28, 0.28), gold); beam.add(rod); beam.position.set(0, 8.4, -21); scene.add(beam);
        for (const side of [-1, 1]) { const pan = new THREE.Mesh(new THREE.SphereGeometry(2.1, 34, 12, 0, TAU, Math.PI * 0.62, Math.PI * 0.38), gold); pan.material = skin('#e3c069', { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }); pan.position.set(side * 8, -3.6, 0); beam.add(pan); for (let i = 0; i < 4; i++) { const turn = i / 4 * TAU + 0.4, thread = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 5.2, 4), gold); thread.position.set(side * 8 + Math.cos(turn) * 0.9, -2.3, Math.sin(turn) * 0.9); thread.rotation.set(Math.sin(turn) * 0.34, 0, -Math.cos(turn) * -0.34); beam.add(thread); } }
        const cubes = Array.from({ length: 24 }, (_, i) => { const one = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), i % 2 ? pale : gold); one.userData = { x: ((i >> 1) % 6 - 2.5) * 2.4, z: -3 - Math.floor(i / 12) * 5, up: i % 2 ? 1 : -1, start: (i >> 1) * 0.9 }; scene.add(one); return one; });

        return (dt, time) => {
            beam.rotation.z = Math.sin(time * 0.35) * 0.05;
            for (const one of cubes) { const { x, z, up, start } = one.userData; one.position.set(x, up * (4.4 + Math.sin(time * 0.6 + start) * 0.7), z); one.rotation.set(time * 0.4 * up, time * 0.3, 0); }
        };
    },

    /* A wood where the trees are shelves. */
    guardian(scene, { add, many, air, ground, sky }, roll) {
        sky([[0, '#031510'], [0.5, '#0d3526'], [0.64, '#1f5a3a'], [1, '#04140d']]);
        scene.fog = new THREE.Fog('#0e3626', 8, 30);
        ground(34, skin('#7a9a78', { map: drawn(512, 512, (b, w) => { b.fillStyle = '#7a8a5a'; b.fillRect(0, 0, w, w); for (let i = 0; i < 700; i++) { b.fillStyle = `hsl(${60 + roll() * 60}, 30%, ${22 + roll() * 34}%)`; b.save(); b.translate(roll() * w, roll() * w); b.rotate(roll() * 7); b.fillRect(-9, -6, 18, 12); b.restore(); } }, { repeat: [6, 6] }) }));

        const spines = drawn(1024, 1024, (b, w, h) => {
            b.fillStyle = '#241a10'; b.fillRect(0, 0, w, h);
            for (let row = 0; row < 8; row++) {
                let x = 8; const y = row * h / 8;
                while (x < w - 20) { const wide = 14 + roll() * 26, tall = h / 8 * (0.62 + roll() * 0.25); b.fillStyle = `hsl(${[95, 140, 160, 40, 20][Math.floor(roll() * 5)]}, ${24 + roll() * 26}%, ${17 + roll() * 22}%)`; b.fillRect(x, y + h / 8 - tall - 9, wide - 2, tall); b.fillStyle = 'rgba(227, 192, 105, .7)'; b.fillRect(x + 3, y + h / 8 - tall + 6, wide - 8, 3); b.fillRect(x + 3, y + h / 8 - 26, wide - 8, 3); x += wide; }
                b.fillStyle = '#4a3820'; b.fillRect(0, y + h / 8 - 9, w, 9);
            }
        }, { repeat: [2, 2] });
        const spots = Array.from({ length: 26 }, (_, i) => { const side = i % 2 ? 1 : -1; return [side * (3.7 + roll() * 7.5), 3 - Math.floor(i / 2) * 1.5 - roll(), 0.7 + roll() * 0.55]; });
        many(new THREE.CylinderGeometry(0.72, 1.02, 11, 10, 1), skin('#ffffff', { map: spines, roughness: 0.85 }), spots.length, (o, i, r) => { const [x, z, big] = spots[i]; o.position.set(x, 5.5, z); o.scale.set(big, 1, big); o.rotation.set((r() - 0.5) * 0.06, r() * TAU, (r() - 0.5) * 0.07); });
        many(new THREE.ConeGeometry(0.24, 2.6, 6), skin('#3a2c18'), spots.length * 5, (o, i, r) => { const [x, z, big] = spots[Math.floor(i / 5)], turn = i % 5 / 5 * TAU + r(); o.position.set(x + Math.cos(turn) * big * 1.35, 0.12, z + Math.sin(turn) * big * 1.35); o.rotation.set(0, -turn, -Math.PI / 2 + 0.2, 'YXZ'); });
        many(leafShape(0.7, 1.5), skin('#ffffff', { side: THREE.DoubleSide }), 620, (o, i, r) => { const [x, z] = spots[i % spots.length], turn = r() * TAU, out = r() * 3.4; o.position.set(x + Math.cos(turn) * out, 8.4 + r() * 3 - out * 0.4, z + Math.sin(turn) * out); o.rotation.set(r() * 2 + 1.2, turn, 0, 'YXZ'); return `hsl(${95 + r() * 55}, 42%, ${14 + r() * 20}%)`; });

        // Books that have got away, and are keeping quiet about it.
        const loose = Array.from({ length: 16 }, (_, i) => { const one = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.12), skin(['#1f6a48', '#8a6420', '#2f4a3a', '#5a2f22'][i % 4])), edge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.53, 0.09), skin('#efe4bf')); edge.position.x = 0.025; one.add(edge); one.userData = { x: (i % 2 ? 1 : -1) * (2.1 + roll() * 3), y: 1.2 + roll() * 4.4, z: 1 - roll() * 7, start: roll() * 7 }; scene.add(one); return one; });
        const flies = air(110, '#8dffb4', 0.12, { fall: 0.05, sway: 1.1, tall: 7 });

        return (dt, time, feel) => {
            flies(time);
            loose.forEach((one, i) => { const { x, y, z, start } = one.userData; one.position.set(x, y + Math.sin(time * 0.6 + start) * 0.25, z); one.rotation.set(Math.sin(time * 0.4 + start) * 0.3, time * 0.2 + start, i / 16 < feel ? 0.3 : 0); });
        };
    },

    /* A wall with one gate in it, and something on the other side. */
    warrior(scene, { add, many, air, ground, sky }, roll) {
        sky([[0, '#07130f'], [0.4, '#1f3a2c'], [0.58, '#6a7a34'], [0.66, '#26351c'], [1, '#0a140e']]);
        scene.fog = new THREE.Fog('#2f4326', 13, 46);
        ground(40, skin('#c4d0b4', { map: drawn(512, 512, (b, w) => { b.fillStyle = '#6a7560'; b.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { b.fillStyle = `hsl(${90 + roll() * 40}, 12%, ${36 + roll() * 18}%)`; b.fillRect(x * 64 + (y % 2) * 32 + 2, y * 64 + 2, 60, 60); } }, { repeat: [9, 9] }) }));
        const block = skin('#ffffff', { roughness: 0.92 }), size = [2.1, 1.05, 1.4], rows = 13;
        many(new THREE.BoxGeometry(...size), block, rows * 26, (o, i, r) => { const row = Math.floor(i / 26), n = i % 26, x = (n - 12.5) * 2.16 + (row % 2) * 1.05; if (Math.abs(x) < 4.6 && row < 11) { o.scale.setScalar(0); return; } o.position.set(x, row * 1.09 + 0.5, -11 + (r() - 0.5) * 0.24); return `hsl(${110 + r() * 40}, 14%, ${24 + r() * 14}%)`; });
        many(new THREE.BoxGeometry(1.5, 1.4, 1.7), block, 18, (o, i) => { o.position.set((i - 8.5) * 3.1, 14.9, -11); return '#33463a'; });

        // The gate. It has been shut for so long that it has forgotten how to open.
        const wood = drawn(512, 1024, (b, w, h) => { b.fillStyle = '#23402f'; b.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { b.fillStyle = `hsl(150, 28%, ${15 + (i % 3) * 3}%)`; b.fillRect(i * w / 7 + 2, 0, w / 7 - 4, h); } for (let i = 0; i < 150; i++) { b.fillStyle = 'rgba(0, 0, 0, .18)'; b.fillRect(roll() * w, roll() * h, 2, 40 + roll() * 160); } b.fillStyle = '#c79a3c'; for (const y of [0.08, 0.36, 0.64, 0.9]) { b.fillRect(0, y * h, w, 34); for (let x = 20; x < w; x += 60) { b.fillStyle = '#fff0b8'; b.beginPath(); b.arc(x, y * h + 17, 7, 0, 7); b.fill(); b.fillStyle = '#c79a3c'; } } }), leaves = [-1, 1].map((side) => { const one = add(new THREE.BoxGeometry(4.4, 11.6, 0.7), skin('#ffffff', { map: wood }), side * 2.22, 5.8, -11.2); return one; }), bar = add(new THREE.BoxGeometry(9.6, 0.9, 0.9), skin('#8a6420', { metalness: 0.4, roughness: 0.5 }), 0, 5.2, -10.4), leak = glow('#8a4dff', 6, 0.5), seam = add(new THREE.PlaneGeometry(0.16, 11.4), new THREE.MeshBasicMaterial({ color: '#b07dff', transparent: true, opacity: 0.8, fog: false }), 0, 5.7, -10.8);
        leak.position.set(0, 4.6, -10); leak.scale.set(5, 13, 1); scene.add(leak);
        for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const pole = add(new THREE.CylinderGeometry(0.07, 0.07, 6.4, 7), skin('#8a6420', { metalness: 0.4 }), side * (4.4 + i * 0.6), 3.2, 1 - i * 4.2), flag = add(new THREE.PlaneGeometry(1.3, 2.9, 8, 10).translate(0.65, -1.45, 0), skin(i % 2 ? '#c9e04a' : '#1b7a58', { side: THREE.DoubleSide }), pole.position.x, 6.2, pole.position.z); flag.scale.x = side; flag.userData.flag = i + side; }
        const flags = scene.children.filter((one) => one.userData.flag !== undefined), torches = [-1, 1].map((side) => { const one = glow('#ffc45a', 2.6, 0.9); one.position.set(side * 5.4, 4.4, -9.8); scene.add(one); return one; });
        const embers = air(150, '#e4ff7a', 0.09, { fall: 0.5, tall: 11 });

        return (dt, time, feel, near) => {
            embers(time);

            // It leans, and the closer it is to you the harder it leans.
            const shove = Math.max(0, Math.sin(time * 1.1)) ** 9 * (0.1 + near * 0.22);
            leaves.forEach((one, i) => { one.position.z = -11.2 + shove * 1.6; one.rotation.y = (i ? -1 : 1) * shove * 0.35; });
            bar.position.z = -10.4 + shove * 1.4;
            leak.material.opacity = 0.35 + shove * 3 + near * 0.3;
            seam.material.opacity = 0.5 + shove * 3;
            for (const flag of flags) { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3 - time * 3 + flag.userData.flag) * p.getX(i) * 0.16); p.needsUpdate = true; }
            torches.forEach((one, i) => { one.scale.setScalar(2.5 + Math.sin(time * 13 + i * 2) * 0.2); });
        };
    },

    /* The top of one tree, with seven branches and the whole sky. */
    leader(scene, { add, many, air, sky }, roll) {
        sky([[0, '#03081a'], [0.45, '#0b2f3c'], [0.62, '#2f7a62'], [0.72, '#e0c27a'], [0.8, '#2a5a48'], [1, '#0a241e']]);
        scene.fog = new THREE.Fog('#2f6a58', 20, 80);
        many(new THREE.SphereGeometry(0.06, 5, 4), new THREE.MeshBasicMaterial({ color: '#fff7dc', fog: false }), 420, (o, i, r) => { const turn = Math.PI + r() * Math.PI, up = 0.12 + r() * 1.2; o.position.set(Math.cos(turn) * 60 * Math.cos(up), 8 + Math.sin(up) * 46, Math.sin(turn) * 60 * Math.cos(up)); o.scale.setScalar(0.6 + r() * 2.2); });
        const bark = skin('#ffffff', { map: drawn(512, 512, (b, w, h) => { b.fillStyle = '#d8c48a'; b.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { b.strokeStyle = i % 2 ? 'rgba(110, 80, 30, .35)' : 'rgba(255, 246, 206, .4)'; b.lineWidth = 1 + roll() * 5; b.beginPath(); const x = roll() * w; b.moveTo(x, 0); b.bezierCurveTo(x + (roll() - 0.5) * 50, h / 3, x + (roll() - 0.5) * 50, h / 1.5, x, h); b.stroke(); } }, { repeat: [3, 2] }), roughness: 0.7 });

        // Cut flat a very long time ago, and ringed.
        const rings = drawn(1024, 1024, (b, w) => { b.fillStyle = '#e9d9a4'; b.fillRect(0, 0, w, w); b.translate(w / 2, w / 2); for (let i = 1; i < 60; i++) { b.strokeStyle = `rgba(130, 92, 34, ${0.12 + (i * 7 % 5) * 0.06})`; b.lineWidth = 2 + (i * 3 % 4); b.beginPath(); for (let k = 0; k <= 90; k++) { const a = k / 90 * TAU, r = i * 8.4 + Math.sin(a * 5 + i * 0.3) * 4; b.lineTo(Math.cos(a) * r, Math.sin(a) * r); } b.stroke(); } b.strokeStyle = '#c79a3c'; b.lineWidth = 7; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + i / 7 * TAU; b.beginPath(); b.moveTo(Math.cos(a) * 90, Math.sin(a) * 90); b.lineTo(Math.cos(a) * 470, Math.sin(a) * 470); b.stroke(); } });
        const top = add(new THREE.CylinderGeometry(7.4, 5.6, 9, 60), [bark, new THREE.MeshStandardMaterial({ map: rings, roughness: 0.6 }), bark], 0, -4.5, 0); top.renderOrder = 0;

        const tips = [];
        for (let i = 0; i < 7; i++) {
            const turn = -Math.PI / 2 + (i - 3) * 0.5, x = Math.cos(turn), z = Math.sin(turn), high = 13 - Math.abs(i - 3) * 1.7, way = new THREE.CatmullRomCurve3([[x * 5.2, -2, z * 5.2], [x * 7.6, 1.6, z * 7.6], [x * 8.4, high * 0.5, z * 8.4], [x * 6.6, high, z * 6.8]].map((p) => new THREE.Vector3(...p)));
            const limb = new THREE.TubeGeometry(way, 40, 0.75, 10), p = limb.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3(); for (let n = 0; n < p.count; n++) { const v = Math.floor(n / 11) / 40; way.getPointAt(v, c); q.fromBufferAttribute(p, n).sub(c).multiplyScalar(1 - v * 0.85).add(c); p.setXYZ(n, q.x, q.y, q.z); } limb.computeVertexNormals(); add(limb, bark);
            for (let k = 0; k < 9; k++) tips.push(way.getPointAt(0.42 + k * 0.072));
        }
        many(leafShape(0.6, 1.3), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.5, emissive: '#5a4a10', emissiveIntensity: 0.5 }), 900, (o, i, r) => { const at = tips[i % tips.length], out = 0.3 + r() * 1.5, turn = r() * TAU, up = (r() - 0.4) * 2; o.position.set(at.x + Math.cos(turn) * out, at.y + up * 0.8, at.z + Math.sin(turn) * out); o.rotation.set(r() * 3, turn, r()); o.scale.setScalar(0.6 + r() * 0.7); return r() > 0.45 ? `hsl(${44 + r() * 10}, 86%, ${56 + r() * 20}%)` : `hsl(${130 + r() * 30}, 45%, ${32 + r() * 24}%)`; });
        many(new THREE.IcosahedronGeometry(3.4, 1).scale(1.6, 0.45, 1), skin('#ffffff', { roughness: 1 }), 46, (o, i, r) => { const turn = r() * TAU, out = 15 + r() * 32; o.position.set(Math.cos(turn) * out, -5 - r() * 3, Math.sin(turn) * out); o.scale.setScalar(0.7 + r() * 1.1); return `hsl(160, 24%, ${46 + r() * 26}%)`; });
        const lights = tips.filter((_, i) => i % 9 === 8).map((at) => { const one = glow('#ffe39a', 3.4, 0.4); one.position.copy(at); scene.add(one); return one; }), leaves = air(130, '#ffe08a', 0.14, { fall: -0.35, sway: 1.2, tall: 12 });

        return (dt, time, feel) => { leaves(time); lights.forEach((one, i) => { one.material.opacity = 0.3 + (feel * 7 > i ? 0.55 : 0) + Math.sin(time * 1.4 + i) * 0.08; }); };
    },
};

/* How each room is lit: the main light, what fills the shadows, and how bright. */
const LIT = {
    medic: ['#f2fff0', 2.5, '#9fe8cc', 0.5, '#c4ffe4', '#1b5a45', 1], resource: ['#ffe2ac', 2.7, '#ffd9a0', 0.42, '#ffe3a4', '#5a5a24', 1.1], priestess: ['#ffe9c4', 1.5, '#9fc8bc', 0.32, '#8fb8a8', '#0a1a16', 0.18],
    law: ['#ffffff', 2.5, '#c4f0ea', 0.5, '#ffffff', '#3f8a80', 1.2], guardian: ['#e4ffd8', 2.1, '#8fd0a8', 0.42, '#a8e8b8', '#0f2a1a', 0.85], warrior: ['#f4ffd0', 2.4, '#a8c890', 0.42, '#d8e8a8', '#1f2f1c', 0.9], leader: ['#fff2cc', 2.6, '#d8f0dc', 0.45, '#fff0c4', '#2f5a48', 1.1],
};


/* ---------------- and who is in them ---------------- */

export function room(kind) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160), roll = dice(1700 + kind.length * 97 + kind.charCodeAt(0)), kit = tools(scene, roll), alive = BUILD[kind](scene, kit, roll);
    const [sunny, bright, fill, soft, above, below, sheen] = LIT[kind], sun = new THREE.DirectionalLight(sunny, bright);
    sun.position.set(3, 5, 6);
    scene.add(sun, new THREE.AmbientLight(fill, soft), new THREE.HemisphereLight(above, below, sheen));

    const stand = new THREE.Group();
    scene.add(stand);

    let gone = false, them = null, high = 1, view = 'whole', feel = 0, near = 0, pace = 1.1, tall = false, wide = 1366, deep = 768;
    const base = new THREE.Vector3(0, 1.2, 15), aim = new THREE.Vector3(0, 5, 0), to = new THREE.Vector3(), towards = new THREE.Vector3();

    function where() {
        // Whole when you walk in, close when they speak, and with room for the panel after that.
        if (view === 'whole') { to.set(0.5, 2.9 * high, tall ? 15.5 : 10.4).multiplyScalar(1); towards.set(0, 2.5 * high, 0); }
        if (view === 'near') { to.set(-0.5, 3.9 * high, tall ? 7.4 : 5.2); towards.set(0, (tall ? 3.3 : 3.35) * high, 0); }
        if (view === 'trial') { to.set(0, 3.5 * high, tall ? 8.6 : 6.5); towards.set(0, (tall ? 4.3 : 2.75) * high, 0); }
    }

    const ready = (async () => {
        try {
            const file = await loader.parseAsync((await expect(kind)).slice(0), new URL('models/', import.meta.url).href), vrm = file.userData.vrm;
            if (gone) return;

            const group = new THREE.Group();
            VRMUtils.rotateVRM0(vrm);
            group.add(vrm.scene);
            const dressed = dress(vrm, kind);
            pose(vrm, kind, 0);
            vrm.update(0);
            group.scale.setScalar(SIZE);
            stand.add(group);
            vrm.springBoneManager?.reset();
            high = dressed.high;
            group.position.y = 1.02 * high;
            them = { step(dt, time) { pose(vrm, kind, time); vrm.update(dt); dressed.step(time); } };
        } catch (error) {
            // Somebody plainer stands in for them.
            console.warn(`${kind} could not be dressed:`, error);
            if (gone) return;

            const being = plain(kind);
            stand.add(being.group);
            them = { step: (dt, time) => being.step(time) };
        }

        where();
    })();

    where();

    return {
        scene, camera, ready, kind, exposure: 1.05, light: EMBLEMS[kind].light,

        begin() { view = 'whole'; where(); base.set(0, 1.5, tall ? 20 : 15); aim.set(0, 4.4, 0); pace = 0.9; },
        look(name) { view = name; pace = name === 'whole' ? 1.1 : 1.7; where(); },
        feel(much, close) { feel = much; near = close; },
        cue() {}, set() {}, hover() {}, spots: () => [],
        resize(width, height) { wide = width; deep = height; tall = width / height < 0.8; camera.fov = tall ? 46 : 40; where(); },

        step(dt, time) {
            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }
            camera.position.set(base.x + Math.sin(time * 0.13) * 0.14, base.y + Math.sin(time * 0.19) * 0.06, base.z);
            camera.lookAt(aim);
            camera.setViewOffset(wide, deep, 0, 0, wide, deep);
            alive(dt, time, feel, near);
            them?.step(dt, time);
        },

        leave() { gone = true; discard(scene); },
    };
}
