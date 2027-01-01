/* ============================================================
   Ordinary people, in three dimensions: whoever speaks to you, or stands
   close enough to look at. Anybody further away is in crowd.js, and flat.

   The faces, hair and hands are the ones in models/. What they wear is cut
   from the same cloth as the Syntis', except at home, where a cardigan is a
   cardigan.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gait } from './gait.js';
import { opened } from './people.js';
import { drawnWith } from './pen.js';
import { dress } from './syntis.js';
import { ease } from './stage.js';

/* ---------------- cloth, and hats ---------------- */

const CLOTH = {
    jade: ['#0c4a3c', '#1f8a68', '#8fe0b8'], cream: ['#b9a878', '#efe6c4', '#fffdf0'], ochre: ['#5a3a10', '#c08a2a', '#ffe09a'], rust: ['#4a1c10', '#b0522c', '#ffc09a'],
    teal: ['#0c3a48', '#2a8296', '#b4ecee'], plum: ['#3a1f3f', '#8a5a8c', '#ecc8e8'], moss: ['#2c3a14', '#728a34', '#d8e49a'], slate: ['#26343a', '#66808a', '#d4e4e6'], white: ['#a9c4b8', '#eef8f2', '#ffffff'],
    gold: ['#7a5a1c', '#d8b04a', '#fff0b8'], sky: ['#1f4a6a', '#5fa0c8', '#dff2fb'], coral: ['#8f1738', '#e0525f', '#ffb596'], peach: ['#d98a66', '#ffd9bd', '#fff6ea'],
};

const cut = (name) => CLOTH[name].map((colour, i) => [i / 2, colour]);

/* What is under, what is over it, the trim, a cape if they have one, and leaves at the hem. */
const wearing = (under, over, trim, cape = null, leaves = 0) => ({ under: cut(under), over: cut(over), dark: cut(over), pale: cut(trim), cape, leaves, eyes: '#ffffff' });

const HATS = {
    cap({ mesh, wear, toon, drawn, wash, sheet }) {
        const cloth = toon(drawn(256, 128, (b, w, h) => {
            wash(b, w, h, [[0, '#ffffff'], [1, '#d8f0e6']]);
            b.strokeStyle = '#1f8a68';
            b.lineWidth = 9;
            b.strokeRect(0, h - 16, w, 8);
            b.fillStyle = '#1f9a74';
            for (const side of [-1, 1]) { b.beginPath(); b.ellipse(w / 2 + side * 14, h * 0.42, 18, 11, -0.5 * side, 0, 7); b.fill(); }
            b.fillRect(w / 2 - 3, h * 0.28, 6, 34);
        }), { both: true, shade: '#a8d0c0' });

        wear(mesh(sheet(30, 8, (u, v) => { const turn = (u - 0.5) * 2.7, r = 0.124 - v * 0.004; return [Math.sin(turn) * r, 1.6 - v * 0.075, Math.cos(turn) * r - 0.012]; }), cloth), 'head');
    },

    scholar({ mesh, wear, toon, drawn, wash, gold, look }) {
        const cloth = toon(drawn(64, 64, (b, w, h) => wash(b, w, h, look.over)), { both: true, shade: '#88aaaa' }), hat = new THREE.Group();
        const base = mesh(new THREE.CylinderGeometry(0.108, 0.114, 0.05, 30), cloth), top = mesh(new THREE.BoxGeometry(0.27, 0.012, 0.27), cloth), tail = mesh(new THREE.CylinderGeometry(0.004, 0.012, 0.12, 8), gold);
        top.position.y = 0.032;
        top.rotation.y = 0.785;
        tail.position.set(0.15, -0.03, 0.08);
        hat.add(base, top, tail);
        hat.position.set(0, 1.548, -0.008);
        hat.rotation.x = -0.12;
        wear(hat, 'head');
    },

    quill({ mesh, wear, leaf, toon, pale }) {
        const feather = mesh(leaf(0.016, 0.2, { out: 0.03, cup: 0.004 }), toon(pale, { both: true }));
        feather.position.set(0.1, 1.44, -0.02);
        feather.rotation.set(0.5, 0.2, Math.PI - 0.35);
        wear(feather, 'head');
    },

    brim({ mesh, wear, toon, drawn, wash, gold, look }) {
        const cloth = toon(drawn(64, 64, (b, w, h) => wash(b, w, h, look.over)), { both: true, shade: '#88aaaa' }), hat = new THREE.Group();
        const edge = mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.012, 40), cloth), top = mesh(new THREE.CylinderGeometry(0.085, 0.112, 0.09, 30), cloth), band = mesh(new THREE.CylinderGeometry(0.113, 0.113, 0.02, 30), gold);
        top.position.y = 0.048;
        band.position.y = 0.014;
        hat.add(edge, top, band);
        hat.position.set(0, 1.535, -0.01);
        hat.rotation.x = -0.1;
        wear(hat, 'head');
    },

    /* Up over the head and down on to the shoulders, because it is always windy up a ladder. */
    hood({ mesh, wear, toon, drawn, wash, sheet, look }) {
        const cloth = toon(drawn(64, 128, (b, w, h) => { wash(b, w, h, look.over); b.fillStyle = '#e9c76a'; b.fillRect(0, h - 9, w, 5); }), { both: true, shade: '#88a89a' });
        wear(mesh(sheet(34, 16, (u, v) => { const turn = (u - 0.5) * 4.1 + Math.PI, r = v < 0.55 ? 0.132 * Math.sin(Math.min(1, v / 0.55 + 0.06) * Math.PI / 2) : 0.132 + (v - 0.55) * 0.16; return [Math.sin(turn) * r, 1.606 - v * 0.36, Math.cos(turn) * r * 1.05 - 0.022]; }), cloth), 'head');
    },

    /* A cloth over all of it, and only the eyes. She has nothing to say. */
    veil({ mesh, wear, toon, drawn, wash, sheet, gold, pale }) {
        const cloth = toon(drawn(128, 256, (b, w, h) => { wash(b, w, h, [[0, '#8a5a8c'], [0.7, '#c79ac8'], [1, '#f0d8ee']]); b.strokeStyle = '#e9c76a'; b.lineWidth = 5; b.strokeRect(3, 3, w - 6, h - 6); }), { both: true, shade: '#9a7aa8' });
        wear(mesh(sheet(34, 18, (u, v) => { const turn = (u - 0.5) * 4.4 + Math.PI, r = v < 0.4 ? 0.126 * Math.sin(Math.min(1, v / 0.4 + 0.06) * Math.PI / 2) : 0.126 + (v - 0.4) * 0.15; return [Math.sin(turn) * r, 1.6 - v * 0.52, Math.cos(turn) * r * 1.05 - 0.024 - v * v * 0.05]; }), cloth), 'head');
        wear(mesh(sheet(20, 8, (u, v) => { const turn = (u - 0.5) * 2.2, r = 0.106 + v * 0.03; return [Math.sin(turn) * r, 1.415 - v * 0.13, Math.cos(turn) * r + 0.004]; }), toon(pale, { both: true, shade: '#c0a0c8' })), 'head');
        const band = mesh(new THREE.TorusGeometry(0.116, 0.006, 8, 40), gold);
        band.position.set(0, 1.53, -0.01);
        band.rotation.x = Math.PI / 2 - 0.12;
        wear(band, 'head');
    },

    /* Straw, and whatever was in season. */
    garden({ mesh, wear, toon, drawn, wash, leaf, gold }) {
        const straw = toon(drawn(128, 128, (b, w, h) => { wash(b, w, h, [[0, '#f4dc98'], [1, '#c99a4a']]); b.strokeStyle = 'rgba(120, 80, 20, .3)'; for (let i = 0; i < 20; i++) { b.beginPath(); b.moveTo(0, i * 7); b.lineTo(w, i * 7 + 3); b.stroke(); } }), { both: true, shade: '#c9a878' }), green = toon(drawn(16, 32, (b, w, h) => wash(b, w, h, [[0, '#3f7a2c'], [1, '#a9d45a']])), { both: true, shade: '#7aa878' }), hat = new THREE.Group();
        const edge = mesh(new THREE.CylinderGeometry(0.2, 0.235, 0.022, 40), straw), top = mesh(new THREE.SphereGeometry(0.113, 26, 12, 0, 6.3, 0, 1.6), straw), band = mesh(new THREE.TorusGeometry(0.113, 0.009, 8, 34), gold);
        band.rotation.x = Math.PI / 2; band.position.y = 0.014;
        hat.add(edge, top, band);
        for (let i = 0; i < 5; i++) { const one = mesh(leaf(0.02, 0.09, { out: 0.02 }), green); one.position.set(0.1 + (i % 2) * 0.012, 0.02, 0.05 - i * 0.022); one.rotation.set(0.3, 1.2 + i * 0.3, 2.4 + i * 0.22); hat.add(one); }
        hat.position.set(0, 1.53, -0.01);
        hat.rotation.x = -0.12;
        wear(hat, 'head');
    },

    /* Tall, dark blue, and with the wrong number of stars on it. */
    stars({ mesh, wear, toon, drawn, wash, gold }) {
        const cloth = toon(drawn(256, 128, (b, w, h) => { wash(b, w, h, [[0, '#142c58'], [1, '#2f62a8']]); b.fillStyle = '#ffe9a0'; for (let i = 0; i < 26; i++) { const x = (i * 97) % w, y = (i * 41) % h, r = 2 + (i % 3) * 2; b.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, q = k % 2 ? r * 0.4 : r; b.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } b.fill(); } }), { both: true, shade: '#7a96b8' }), hat = new THREE.Group();
        const tall = mesh(new THREE.CylinderGeometry(0.03, 0.118, 0.27, 30, 5), cloth), rim = mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 36), gold), tip = mesh(new THREE.SphereGeometry(0.03, 14, 10), gold);
        tall.position.y = 0.12; rim.rotation.x = Math.PI / 2; rim.position.y = -0.01; tip.position.y = 0.262;
        hat.add(tall, rim, tip);
        hat.position.set(0, 1.53, -0.012);
        hat.rotation.set(-0.16, 0, 0.06);
        wear(hat, 'head');
    },

    /* Whoever helps the Medic: a ring of light, and wings that they have only just been given. */
    attendant({ mesh, wear, leaf, toon, pale, gold, moving, lit, drawn }) {
        const ring = mesh(new THREE.TorusGeometry(0.15, 0.0085, 8, 44), gold), shine = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.026, 8, 44), lit(null, { color: '#8dffcb', opacity: 0.35 }));
        for (const one of [ring, shine]) { one.position.set(0, 1.6, -0.1); one.rotation.x = 0.25; wear(one, 'head'); }

        const pane = lit(drawn(128, 256, (b, w, h) => { const g = b.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4ffe8'); g.addColorStop(0.6, '#5fe0b0'); g.addColorStop(1, '#ffe39a'); b.fillStyle = g; b.fillRect(0, 0, w, h); b.strokeStyle = '#ffffff'; b.lineWidth = 3; for (let i = -4; i < 5; i++) { b.beginPath(); b.moveTo(w / 2, 0); b.quadraticCurveTo(w / 2 + i * 7, h * 0.5, w / 2 + i * 17, h); b.stroke(); } }), { opacity: 0.5 });
        for (const side of [-1, 1]) for (const [long, wide, up, lean] of [[0.72, 0.17, 1.28, 2.45], [0.5, 0.15, 1.2, 1.35]]) { const one = new THREE.Mesh(leaf(wide, long, { out: 0.05, cup: 0.01, curl: 0.05 }), pane), holder = new THREE.Group(); holder.add(one); holder.position.set(side * 0.03, up, -0.1); wear(holder, 'upperChest'); moving.push((t) => { holder.rotation.set(0, side * (0.4 + Math.sin(t * 0.9 + lean) * 0.12), side * lean); }); }

        // Nobody has ever seen their faces. It is thought to be politer.
        const veil = mesh(new THREE.SphereGeometry(0.128, 26, 16, 0.35, 2.44, 1.05, 0.95), toon(pale, { both: true, shade: '#8fd0b4' }));
        veil.position.set(0, 1.45, 0.006);
        wear(veil, 'head');
    },

    /* Four small wings, a lick of flame that will not lie flat, and a clasp. */
    spark({ mesh, wear, leaf, toon, drawn, wash, gold, moving, glow, lit }) {
        const wing = lit(drawn(128, 256, (b, w, h) => {
            const g = b.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#ffe9d0'); g.addColorStop(0.5, '#ff9a78'); g.addColorStop(1, '#ff5f5a');
            b.fillStyle = g;
            b.fillRect(0, 0, w, h);
            b.strokeStyle = '#fff6e6';
            b.lineWidth = 3;
            for (let i = -4; i < 5; i++) { b.beginPath(); b.moveTo(w / 2, 0); b.quadraticCurveTo(w / 2 + i * 7, h * 0.5, w / 2 + i * 17, h); b.stroke(); }
        }), { opacity: 0.62 });

        for (const side of [-1, 1]) for (const [long, wide, up, lean] of [[0.36, 0.085, 1.27, 2.2], [0.24, 0.062, 1.2, 1.2]]) {
            const one = new THREE.Mesh(leaf(wide, long, { out: 0.02, cup: 0.006, curl: 0.03 }), wing), holder = new THREE.Group();
            holder.add(one);
            holder.position.set(side * 0.022, up, -0.095);
            wear(holder, 'upperChest');
            moving.push((t) => { holder.rotation.set(0, side * (0.45 + Math.sin(t * 3.1 + lean) * 0.2), side * lean); });
        }

        const flame = toon(drawn(32, 128, (b, w, h) => wash(b, w, h, [[0, '#ff6a4c'], [0.5, '#ffb35e'], [1, '#fff3c0']])), { both: true, shade: '#ff9a78' });
        for (const [x, long, tip] of [[0, 0.085, 0.25], [0.018, 0.055, -0.5], [-0.016, 0.05, 0.8]]) { const lick = mesh(leaf(0.012, long, { out: 0.02, curl: 0.02 }), flame); lick.position.set(x, 1.556, 0.005); lick.rotation.set(Math.PI, 0, tip); wear(lick, 'head'); moving.push((t) => { lick.rotation.z = tip + Math.sin(t * 5 + x * 90) * 0.13; }); }

        // Two roses, from home, and a string of pearls that was somebody's.
        const petals = ['#a3122f', '#c92443', '#ea4a5e'].map((colour) => toon(drawn(16, 32, (b, w, h) => wash(b, w, h, [[0, colour], [1, '#ff9a92']])), { both: true, shade: '#a8506a' }));
        for (const [x, y, z, r, turn] of [[0.092, 1.5, 0.052, 0.03, 0.9], [0.112, 1.468, 0.03, 0.02, 1.2]]) {
            const rose = new THREE.Group(), heaps = [[], [], []];
            for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 3 + ring * 2; k++) { const a = k / (3 + ring * 2) * 6.283 + ring, one = new THREE.Object3D(); one.position.set(Math.cos(a) * r * (0.14 + ring * 0.33), Math.sin(a) * r * (0.14 + ring * 0.33), r * (0.5 - ring * 0.2)); one.rotation.set(1.57 - Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0); one.scale.set(1, 0.45, 1); one.updateMatrix(); heaps[ring].push(new THREE.SphereGeometry(r * (0.42 + ring * 0.16), 10, 5, 0, 6.3, 0, 1.5).applyMatrix4(one.matrix)); }
            heaps.forEach((all, ring) => rose.add(mesh(mergeGeometries(all), petals[ring])));
            rose.position.set(x, y, z);
            rose.rotation.y = turn;
            wear(rose, 'head');
        }

        const pearl = toon(drawn(8, 8, (b, w, h) => wash(b, w, h, [[0, '#ffffff'], [1, '#ffe6da']])), { shade: '#e8b8b0' });
        wear(mesh(mergeGeometries(Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * 0.2; return new THREE.SphereGeometry(0.0062, 8, 6).translate(Math.sin(a) * 0.088, 1.297 - Math.cos(a) * 0.03, 0.03 + Math.cos(a) * 0.086); })), pearl), 'upperChest');

        // Whatever shape that is, she would rather not talk about it.
        const outline = new THREE.Shape();
        outline.moveTo(0, -0.018); outline.bezierCurveTo(-0.03, 0.002, -0.018, 0.022, 0, 0.01); outline.bezierCurveTo(0.018, 0.022, 0.03, 0.002, 0, -0.018);
        const clasp = mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.006, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), gold), warm = glow('#ff9a78', 0.9, 0.3);
        clasp.position.set(0, 1.262, 0.118);
        warm.position.set(0, 1.25, -0.16);
        wear(clasp, 'upperChest');
        wear(warm, 'upperChest');
        moving.push((t) => { warm.material.opacity = 0.26 + Math.sin(t * 2.1) * 0.07; });
    },
};


/* ---------------- who there is ---------------- */

/* `as` is whose face they have. `tall` is in metres. Somebody with no `look`
   wears their own clothes. */
const WHO = {
    librarian: { as: 'librarian', hair: '#ffffff', coat: '#ffffff', glasses: true, tall: 1.66 },
    nurse:     { as: 'folk-a', hair: '#e0b8a0', look: wearing('white', 'white', 'jade'), own: HATS.cap, tall: 1.66 },
    matron:    { as: 'folk-t', hair: '#4a3428', look: wearing('white', 'white', 'teal', [8, 0.22, 0.15]), own: HATS.cap, tall: 1.8 },
    attendant: { as: 'folk-t', hair: '#e8f4e6', look: wearing('white', 'jade', 'white', [9, 0.3, 0.18], 9), own: HATS.attendant, tall: 2.75 },
    porter:    { as: 'folk-c', hair: '#8a5a34', look: wearing('white', 'white', 'jade'), own: HATS.cap, tall: 1.78 },
    scholar:   { as: 'folk-c', hair: '#20242c', look: wearing('slate', 'teal', 'cream'), own: HATS.scholar, tall: 1.76 },
    clerk:     { as: 'folk-b', hair: '#e8e0d4', look: wearing('jade', 'rust', 'ochre', null, 8), own: HATS.scholar, tall: 1.68 },
    reader:    { as: 'folk-t', hair: '#26343a', look: wearing('ochre', 'jade', 'cream', [9, 0.25, 0.16]), own: HATS.quill, tall: 1.72 },
    queuer:    { as: 'folk-c', hair: '#c9a05a', look: wearing('sky', 'slate', 'white'), own: HATS.scholar, tall: 1.7 },
    lamplighter: { as: 'folk-b', hair: '#d8d4cc', look: wearing('ochre', 'moss', 'gold', [8, 0.26, 0.16]), own: HATS.hood, tall: 1.7 },
    veiled:    { as: 'folk-t', hair: '#3a2a3f', look: wearing('plum', 'plum', 'white', [9, 0.28, 0.17]), own: HATS.veil, shade: '#a88ab0', tall: 1.74 },
    surveyor:  { as: 'folk-b', hair: '#6a4a34', look: wearing('sky', 'teal', 'gold', [7, 0.24, 0.15]), own: HATS.stars, tall: 1.8 },
    gardener:  { as: 'folk-a', hair: '#8a4a2a', look: wearing('cream', 'moss', 'ochre', null, 9), own: HATS.garden, tall: 1.6 },
    weaver:    { as: 'folk-a', hair: '#2a2430', look: wearing('sky', 'coral', 'gold', [7, 0.2, 0.14]), own: HATS.quill, tall: 1.63 },
    grandma:   { as: 'folk-t', hair: '#f2efe8', look: wearing('cream', 'plum', 'cream', [8, 0.24, 0.16]), own: HATS.hood, tall: 1.44, head: 1.06 },
    pupil:     { as: 'folk-e', hair: '#e2b45a', look: wearing('white', 'jade', 'gold', null, 7), own: HATS.scholar, tall: 1.3, head: 1.2 },
    baker:     { as: 'folk-c', hair: '#b06a3a', look: wearing('white', 'cream', 'rust'), own: HATS.cap, tall: 1.72 },
    mabry:     { as: 'folk-c', hair: '#d8d4cc', look: wearing('moss', 'ochre', 'cream', [7, 0.28, 0.17]), own: HATS.brim, tall: 1.74 },
    tara:      { as: 'tara', hair: '#ffa583', look: { ...wearing('peach', 'coral', 'peach', [7, 0.2, 0.15], 9), eyes: '#ffb067' }, own: HATS.spark, shade: '#d98a80', trim: ['#8f1738', '#ffc9ab', 'rgba(150,30,50,.16)'], head: 1.16, tall: 1.46 },
};

/* How they hold their arms. Nine numbers each: upper arm, lower arm, hand. */
const DOWN = [0.05, 0.12, 1.28, -0.02, -0.12, 0.12, 0, 0, 0.1];

const POSES = {
    stand:  { left: DOWN, right: DOWN },
    talk:   { left: DOWN, right: [0.42, 0.72, 0.62, -0.1, -0.35, 1.7, 0, 0, 0.1] },
    read:   { left: [0.72, 1, 0.62, -0.1, -0.05, 1.75, 0.2, 0.04, 0.25], right: [0.72, 1, 0.62, -0.1, -0.05, 1.75, 0.2, 0.04, 0.25] },
    folded: { left: [0.42, 0.7, 1.02, -0.2, -0.35, 1.72, 0.1, 0, 0.1], right: [0.5, 0.74, 0.98, -0.2, -0.3, 1.66, 0.1, 0, 0.1] },
    hold:   { left: [0.42, 0.72, 0.98, -0.25, -0.55, 1.78, 0.15, 0, 0.12], right: [0.42, 0.72, 0.98, -0.25, -0.55, 1.78, 0.15, 0, 0.12] },
    heart:  { left: [0.5, 0.78, 0.84, -0.25, -0.62, 1.96, 0.15, 0, 0.12], right: [0.5, 0.78, 0.84, -0.25, -0.62, 1.96, 0.15, 0, 0.12] },
    cast:   { left: [0.1, -1.26, 0.14, 0, -0.1, 0.1, 0, 0, -0.7], right: [0.1, -1.26, 0.14, 0, -0.1, 0.1, 0, 0, -0.7] },
    cup:    { left: [0.1, -0.98, 0.82, 0, -0.5, -0.45, 0, 0, -0.35], right: [0.1, -0.98, 0.82, 0, -0.5, -0.45, 0, 0, -0.35] },
    hide:   { left: DOWN, right: [0.05, 0.62, 1.12, 0, 0.95, 0.35, 0, 0, 0.2] },
    point:  { left: DOWN, right: [0.15, 1.15, 0.42, 0, -0.1, 0.18, 0, 0, 0] },
};

/* The same, for somebody in short sleeves. There is no cloth to hide an elbow
   in, so the upper arm hangs, and only the elbow bends. */
const HANG = [0.03, 0.04, 1.36, -0.16, -0.2, 0.03, 0, 0, 0.06], BARE = {
    stand:  { left: HANG, right: HANG },
    talk:   { left: HANG, right: [0.1, 0.02, 1.32, -0.42, -1.42, 0.02, 0.55, 0, 0.05] },
    folded: { left: [0.16, 0.03, 1.3, -0.92, -1.38, 0.02, 0.1, 0, 0.12], right: [0.2, 0.03, 1.3, -0.92, -1.3, 0.02, 0.1, 0, 0.12] },
};

/* Two round ones, in front of wherever the eyes are. */
function spectacles(vrm) {
    vrm.scene.updateMatrixWorld(true);
    const head = vrm.humanoid.getRawBoneNode('head'), chest = vrm.humanoid.getRawBoneNode('upperChest') ?? vrm.humanoid.getRawBoneNode('chest'), eyes = ['leftEye', 'rightEye'].map((name) => vrm.humanoid.getRawBoneNode(name)?.getWorldPosition(new THREE.Vector3())), wire = new THREE.MeshStandardMaterial({ color: '#b98a3c', metalness: 0.8, roughness: 0.3 });
    if (!eyes[0] || !eyes[1]) return;

    const add = (shape, x, y, z, turn = [0, 0, 0]) => { const part = new THREE.Mesh(shape, wire); part.position.set(x, y, z); part.rotation.set(...turn); part.updateMatrixWorld(true); (y < eyes[0].y - 0.1 ? chest : head).attach(part); return part; };

    for (const { x, y, z } of eyes) {
        const side = Math.sign(x);
        add(new THREE.TorusGeometry(0.0245, 0.0014, 6, 34), x + side * 0.014, y - 0.012, z + 0.078, [0, side * 0.2, 0]);
        add(new THREE.CylinderGeometry(0.0011, 0.0011, 0.075, 6), x + side * 0.044, y - 0.006, z + 0.036, [Math.PI / 2, 0, side * -0.1]);
    }

    add(new THREE.CylinderGeometry(0.0012, 0.0012, 0.02, 6), 0, eyes[0].y - 0.01, eyes[0].z + 0.085, [0, 0, Math.PI / 2]);

    // It is cold in there at night, so there is a scarf as well.
    const neck = vrm.humanoid.getRawBoneNode('neck').getWorldPosition(new THREE.Vector3()), wool = new THREE.MeshStandardMaterial({ color: '#7d2f33', roughness: 1 });
    for (const [r, thick, down, tip] of [[0.062, 0.026, 0.004, 0.16], [0.074, 0.028, -0.03, 0.3]]) { const loop = add(new THREE.TorusGeometry(r, thick, 10, 40), neck.x, neck.y + down, neck.z + 0.012, [Math.PI / 2 + tip, 0, 0]); loop.material = wool; }
    const end = add(new THREE.BoxGeometry(0.058, 0.15, 0.016), neck.x + 0.04, neck.y - 0.115, neck.z + 0.122, [-0.22, 0, 0.08]);
    end.material = wool;
}

const lamp = new THREE.Color(), warm = new THREE.Color('#ffe9cb');

/* `group` can go anywhere at once, with its feet on the ground. */
export function folk(name) {
    const { as, hair, coat = '#ffffff', look = null, own, glasses, shade, trim, head = 1, tall } = WHO[name], group = new THREE.Group(), arms = { left: [...POSES.stand.left], right: [...POSES.stand.right] };
    let vrm = null, clothes = null, gone = false, now = 'stand', speaking = 0, mouth = 0, turn = 0, tip = 0, looking = [0, 0], shone = -1, skins = null, ground = 0, shell = null, blown = null;
    const feet = gait(group, tall);

    const one = {
        group, high: tall,

        /* Whether they came. */

        ready: opened(as).then((made) => {
            if (gone) return;

            vrm = made;
            const inner = new THREE.Group(), body = vrm.scene;
            inner.add(body);

            body.traverse((part) => {
                if (!part.isMesh) return;

                part.frustumCulled = false;

                for (const skin of [].concat(part.material)) {
                    skin.toneMapped = false;
                    drawnWith(skin);
                    if (/HAIR/.test(skin.name)) { const tint = new THREE.Color(hair).multiplyScalar(vrm.meta.metaVersion === '0' ? 0.92 : 1); skin.color?.copy(tint); skin.emissive?.set(0); skin.matcapFactor?.set(0); skin.shadeColorFactor?.copy(tint).multiplyScalar(0.72); }
                    if (/Tops/.test(skin.name)) skin.color?.multiply(new THREE.Color(coat));
                }
            });

            if (look) clothes = dress(vrm, name, { look, own, shade, trim });

            if (glasses) spectacles(vrm);

            // Somebody small has a head that has not been told.
            vrm.humanoid.getRawBoneNode('head').scale.setScalar(head);

            // Whoever is dressed here stands on their hem, and not on their feet.
            const box = clothes ? 1.62 * clothes.high + 0.45 : vrm.humanoid.getRawBoneNode('head').getWorldPosition(new THREE.Vector3()).y + 0.2, size = tall / box;
            inner.scale.setScalar(size);
            ground = clothes ? 0.45 * size : 0;
            inner.position.y = ground;
            shell = inner;
            group.add(inner);
            settle(1);
            vrm.update(0);
            vrm.springBoneManager?.reset();
            return true;
        }).catch((error) => { console.warn(`${name} did not turn up:`, error); return false; }),

        /* Goes there on foot. Everything else about it is in gait.js. */
        walkTo: (x, z, more) => feet.to(x, z, more),
        halt: () => feet.stop(),

        /* Something is blowing at them, along `way`. Their hair goes first. */
        wind(much, way = null) {
            feet.now.wind = much;
            const joints = vrm?.springBoneManager?.joints;
            if (!joints) return;

            blown ??= [...joints].map((joint) => [joint.settings, joint.settings.gravityPower, joint.settings.gravityDir.clone()]);
            for (const [settings, power, down] of blown) { settings.gravityPower = power + much * 0.9; settings.gravityDir.copy(down).normalize(); if (way && much > 0.01) settings.gravityDir.set(-way.x, 0.22, -way.z).normalize().lerp(down, Math.max(0, 1 - much * 2)).normalize(); }
        },
        get walking() { return feet.walking; },
        get going() { return feet.going; },

        pose(next) { now = POSES[next] ? next : 'stand'; },
        say(on) { speaking = on ? 1 : 0; },
        look(side, up = 0) { looking = [side, up]; },

        step(dt, time) {
            feet.step(dt);
            if (!vrm || !group.visible) return;

            const go = feet.now, free = now === 'stand' ? 1 : now === 'hide' || now === 'point' || now === 'talk' ? 0.6 : 0.12;
            shell.position.set(go.side, ground + go.rise, 0);

            settle(1 - Math.exp(-6 * dt));
            const flip = vrm.meta.metaVersion === '0' ? 1 : -1, breath = Math.sin(time * 1.4 + tall * 9) * 0.5, put = (bone, x, y, z) => vrm.humanoid.getNormalizedBoneNode(bone)?.rotation.set(flip * x, y, flip * z);
            turn = ease(turn, looking[0], 3, dt);
            tip = ease(tip, looking[1], 3, dt);
            mouth = ease(mouth, speaking * (0.25 + 0.55 * Math.abs(Math.sin(time * 9.1) * Math.sin(time * 5.3 + 1))), 16, dt);

            for (const side of [-1, 1]) {
                const l = side > 0 ? 'left' : 'right', q = arms[l], much = l === 'right' ? speaking : 0;
                put(`${l}UpperArm`, q[0] + breath * 0.014 + go.arm[side > 0 ? 0 : 1] * free, side * (q[1] + Math.sin(time * 2.3) * 0.05 * much), side * q[2]);
                put(`${l}LowerArm`, q[3], side * (q[4] + Math.sin(time * 2.9) * 0.07 * much - (go.much * 0.16 + go.hurry * 0.75 + Math.max(0, go.arm[side > 0 ? 0 : 1]) * 0.5) * free), side * q[5]);
                put(`${l}Hand`, q[6], side * q[7], side * q[8]);
                for (const finger of ['Index', 'Middle', 'Ring', 'Little']) for (const part of ['Proximal', 'Intermediate', 'Distal']) put(`${l}${finger}${part}`, 0, 0, side * (now === 'point' && l === 'right' && finger === 'Index' ? 0.05 : 0.3));
            }

            // Under a gown there is nothing to see but the gown, and syntis.js looks after that.
            if (!clothes) for (const [l, k] of [['left', 0], ['right', 1]]) {
                put(`${l}UpperLeg`, go.thigh[k], 0, 0);
                put(`${l}LowerLeg`, -go.knee[k], 0, 0);
                put(`${l}Foot`, go.foot[k] + (go.knee[k] - go.thigh[k]) * 0.35, 0, 0);
            }

            // The hips go one way, the shoulders go the other, and the head stays where it was.
            put('hips', 0, go.hips, 0);
            put('spine', 0.02 + breath * 0.008 - go.lean, turn * 0.15 - go.hips * 1.2, 0);
            put('chest', breath * 0.012, turn * 0.15 - go.hips * 0.7, 0);
            put('neck', 0.04 + tip * 0.5 + go.lean * 0.7, turn * 0.35 + go.hips * 0.9 + Math.sin(time * 0.4) * 0.03, 0);
            put('head', 0.03 + tip * 0.5 + mouth * 0.05, turn * 0.35 + Math.sin(time * 0.43) * 0.04, Math.sin(time * 0.37) * 0.025);

            const blink = (time + tall * 7) % 4.3;
            vrm.expressionManager?.setValue('blink', blink < 0.15 ? Math.sin(blink / 0.15 * Math.PI) : 0);
            vrm.expressionManager?.setValue('aa', mouth);
            vrm.expressionManager?.setValue('relaxed', 0.3);
            vrm.update(dt);
            clothes?.step(time, go);
        },

        /* How much light is on them, from 0 to 1, for somewhere that is mostly dark. */
        lit(much, dark = '#2b3f42') {
            if (!vrm || Math.abs(much - shone) < 0.012) return;

            shone = much;
            if (!skins) { skins = []; group.traverse((part) => { if (part.isMesh) for (const skin of [].concat(part.material)) if (!skins.some(([other]) => other === skin)) skins.push([skin, skin.color?.clone(), skin.shadeColorFactor?.clone()]); }); }
            const wash = lamp.set(dark).lerp(warm, much);
            for (const [skin, plain, under] of skins) { if (plain) skin.color.copy(plain).multiply(wash); if (under) skin.shadeColorFactor.copy(under).multiply(wash); }
        },

        leave() { gone = true; },
    };

    function settle(much) { const how = (look ? null : BARE[now]) ?? POSES[now]; for (const l of ['left', 'right']) arms[l] = arms[l].map((was, i) => was + (how[l][i] - was) * much); }

    return one;
}
