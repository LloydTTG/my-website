/* ============================================================
   The seven Gnophian Syntis, as anime characters.

   Their faces, hair, hands and skeletons start from VRoid's own sample
   characters, repainted. Everything that makes them the Syntis is built
   here and hung on those skeletons.
   ============================================================ */

import * as THREE from 'three';
import { MToonMaterial } from './three-vrm.module.min.js';
import { drawn, glow } from './stage.js';
import { emblem, EMBLEMS } from './emblems.js';

const GOLD = '#e9bd55', PALE = '#fff3bf', TAU = Math.PI * 2;

let seed = 7;
const roll = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };


/* ---------------- paint ---------------- */

function wash(brush, w, h, stops, down = true) {
    const fade = brush.createLinearGradient(0, 0, down ? 0 : w, down ? h : 0);
    for (const [at, colour] of stops) fade.addColorStop(at, colour);
    brush.fillStyle = fade;
    brush.fillRect(0, 0, w, h);
}

function stroke(brush, colour, wide, path) {
    brush.strokeStyle = colour;
    brush.lineWidth = wide;
    brush.lineCap = brush.lineJoin = 'round';
    brush.beginPath();
    path(brush);
    brush.stroke();
}

/* Soft folds, so that cloth never looks like plastic. */
function folds(brush, w, h, many, dark, light) {
    for (let i = 0; i < many; i++) {
        const x = roll() * w, wide = w * (0.012 + roll() * 0.03), top = h * roll() * 0.3;
        const fade = brush.createLinearGradient(x - wide, 0, x + wide, 0);
        fade.addColorStop(0, 'rgba(0,0,0,0)');
        fade.addColorStop(0.45, i % 2 ? dark : light);
        fade.addColorStop(1, 'rgba(0,0,0,0)');
        brush.fillStyle = fade;
        brush.beginPath();
        brush.moveTo(x - wide * 0.2, top);
        brush.lineTo(x + wide * 0.2, top);
        brush.lineTo(x + wide * 1.7, h);
        brush.lineTo(x - wide * 1.7, h);
        brush.fill();
    }
}

/* A leaf of cloth: a gold edge, a spine, and veins that get lighter. */
const leafCloth = (stops, vein = 'rgba(214,255,226,.55)') => drawn(512, 1024, (b, w, h) => {
    wash(b, w, h, stops);
    folds(b, w, h, 9, 'rgba(2,50,42,.22)', 'rgba(220,255,232,.2)');

    for (let i = 1; i < 11; i++) for (const side of [-1, 1]) {
        const y = h * (0.02 + i * 0.08);
        stroke(b, vein, 3.2, () => { b.moveTo(w / 2, y); b.quadraticCurveTo(w / 2 + side * w * 0.26, y + h * 0.05, w / 2 + side * w * 0.44, y + h * 0.15); });
    }

    stroke(b, '#9a6f22', 11, () => { b.moveTo(w / 2, 0); b.lineTo(w / 2, h); });
    stroke(b, GOLD, 7, () => { b.moveTo(w / 2, 0); b.lineTo(w / 2, h); });
    for (const x of [0, w]) { stroke(b, '#8a6420', 58, () => { b.moveTo(x, 0); b.lineTo(x, h); }); stroke(b, GOLD, 46, () => { b.moveTo(x, 0); b.lineTo(x, h); }); stroke(b, PALE, 12, () => { b.moveTo(Math.abs(x - 13), 0); b.lineTo(Math.abs(x - 13), h); }); }
    b.fillStyle = PALE;
    for (let i = 1; i < 8; i++) { b.beginPath(); b.ellipse(w / 2, h * i * 0.12, 9, 17, 0, 0, TAU); b.fill(); }
});

/* Cloth that goes all the way round, with a border along the hem. */
const roundCloth = (stops, { hem = 0.13, stars = 0, many = 16, kind = null } = {}) => drawn(2048, 1024, (b, w, h) => {
    wash(b, w, h, stops);
    folds(b, w, h, 46, 'rgba(2,60,50,.2)', 'rgba(255,255,255,.26)');
    b.fillStyle = 'rgba(255,240,180,.85)';
    for (let i = 0; i < stars; i++) { const x = roll() * w, y = h * (0.25 + roll() * 0.55), r = 2 + roll() * 6; b.beginPath(); b.moveTo(x, y - r * 2.2); b.quadraticCurveTo(x, y, x + r * 1.3, y); b.quadraticCurveTo(x, y, x, y + r * 2.2); b.quadraticCurveTo(x, y, x - r * 1.3, y); b.quadraticCurveTo(x, y, x, y - r * 2.2); b.fill(); }

    const top = h * (1 - hem), wide = w / many;
    b.fillStyle = '#0d5a49';
    b.fillRect(0, top, w, h);
    for (const [y, thick, colour] of [[top, 9, GOLD], [top + 14, 3, PALE], [h - 8, 22, GOLD], [h - 24, 3, PALE]]) { b.fillStyle = colour; b.fillRect(0, y - thick / 2, w, thick); }

    for (let i = 0; i < many; i++) {
        const x = (i + 0.5) * wide, y = (top + h) / 2 - 2, r = h * hem * 0.27;
        if (kind) emblem(b, kind, x, y, Math.min(r * 1.25, wide * 0.3), i % 2 ? PALE : GOLD, { ring: false });
        else for (let k = -2; k <= 2; k++) stroke(b, GOLD, 5, () => { const turn = k * 0.52 - Math.PI / 2; b.moveTo(x, y + r); b.quadraticCurveTo(x + Math.cos(turn) * r * 1.5, y + r * 0.4, x + Math.cos(turn) * r * 1.35, y + r + Math.sin(turn) * r * 1.9); });
        stroke(b, '#58d0a0', 4, () => { b.moveTo(x + wide * 0.5, y - r); b.lineTo(x + wide * 0.62, y); b.lineTo(x + wide * 0.5, y + r); b.lineTo(x + wide * 0.38, y); b.closePath(); });
    }
});

/* A luna moth's wings, painted whole. x runs from the body outwards. */
const wingPaint = (lower) => drawn(1024, 1024, (b, w, h) => {
    const path = () => {
        b.beginPath();

        if (!lower) {
            b.moveTo(10, 860);
            b.bezierCurveTo(60, 640, 300, 210, 690, 70);
            b.bezierCurveTo(800, 34, 930, 10, 1006, 52);
            b.bezierCurveTo(985, 150, 905, 210, 885, 300);
            b.bezierCurveTo(870, 400, 900, 480, 850, 590);
            b.bezierCurveTo(780, 700, 610, 740, 470, 800);
            b.bezierCurveTo(330, 850, 150, 890, 10, 860);
        } else {
            b.moveTo(10, 40);
            b.bezierCurveTo(180, 0, 470, 10, 620, 90);
            b.bezierCurveTo(740, 160, 720, 300, 640, 390);
            b.bezierCurveTo(560, 480, 590, 610, 660, 720);
            b.bezierCurveTo(720, 820, 780, 900, 740, 1000);
            b.bezierCurveTo(640, 1010, 540, 900, 470, 760);
            b.bezierCurveTo(400, 620, 330, 520, 230, 430);
            b.bezierCurveTo(110, 320, 40, 190, 10, 40);
        }
    };

    b.save();
    path();
    b.clip();
    const fade = b.createRadialGradient(0, lower ? 0 : 860, 40, 0, lower ? 0 : 860, 1150);
    for (const [at, colour] of [[0, '#fbfff0'], [0.18, '#c9f7cf'], [0.5, '#7fe3b0'], [0.8, '#36b78c'], [1, '#1b8f78']]) fade.addColorStop(at, colour);
    b.fillStyle = fade;
    b.fillRect(0, 0, w, h);

    // Fine scales, then the veins.
    for (let i = 0; i < 2600; i++) { b.fillStyle = i % 2 ? 'rgba(255,255,236,.13)' : 'rgba(6,96,80,.1)'; b.beginPath(); b.ellipse(roll() * w, roll() * h, 2 + roll() * 3, 7 + roll() * 12, lower ? -0.6 : 0.9, 0, TAU); b.fill(); }

    const root = lower ? [10, 60] : [10, 850], ends = lower ? [[620, 100], [700, 210], [620, 400], [560, 520], [700, 900], [420, 640], [250, 420]] : [[980, 60], [890, 250], [880, 420], [840, 590], [680, 720], [480, 790], [260, 850]];
    for (const [x, y] of ends) for (const [wide, colour] of [[9, 'rgba(8,110,90,.55)'], [4, 'rgba(236,255,226,.85)']]) stroke(b, colour, wide, () => { b.moveTo(...root); b.quadraticCurveTo((root[0] + x) * 0.42, (root[1] + y) * 0.5 + (lower ? -60 : -70), x, y); });

    // A pale band that follows the edge.
    b.save(); b.translate(root[0], root[1]); b.scale(0.84, 0.84); b.translate(-root[0], -root[1]); path(); b.restore();
    b.strokeStyle = 'rgba(12,104,86,.5)'; b.lineWidth = 15; b.stroke(); b.strokeStyle = 'rgba(255,250,206,.8)'; b.lineWidth = 5; b.stroke();

    // The eye.
    const [x, y, r] = lower ? [470, 215, 62] : [610, 405, 80];
    for (const [much, colour] of [[1.5, 'rgba(255,248,196,.5)'], [1.2, '#0b5a4c'], [1.02, GOLD], [0.86, '#fff6cf'], [0.7, '#0f7a63'], [0.46, '#042f2b'], [0.18, '#c9ffdf']]) { b.fillStyle = colour; b.beginPath(); b.ellipse(x + (much < 0.6 ? 5 : 0), y, r * much * 0.82, r * much, 0.4, 0, TAU); b.fill(); }
    b.restore();

    for (const [wide, colour] of [[30, '#8a6420'], [19, GOLD], [6, PALE]]) { path(); b.strokeStyle = colour; b.lineWidth = wide * (lower ? 0.8 : 1); b.save(); path(); b.clip(); b.stroke(); b.restore(); }
});

const plume = drawn(256, 1024, (b, w, h) => {
    for (let i = 0; i < 74; i++) for (const side of [-1, 1]) {
        const at = i / 74, y = h * (0.97 - at * 0.93), long = w * 0.46 * Math.sin(Math.PI * Math.min(1, at * 0.86 + 0.1)) ** 0.7;
        stroke(b, i % 3 ? '#bff5c8' : '#fff0b8', 5, () => { b.moveTo(w / 2, y); b.quadraticCurveTo(w / 2 + side * long * 0.6, y - 8, w / 2 + side * long, y - 42); });
    }
    stroke(b, GOLD, 12, () => { b.moveTo(w / 2, h); b.lineTo(w / 2, 14); });
});


/* ---------------- cloth and gold ---------------- */

const colour = (hex) => new THREE.Color(hex);

function toon(map, { lit = '#ffffff', shade = '#78c2b0', rim = '#7dffcf', much = 0.35, both = false, clear = false, line = 0.0013, shift = -0.05 } = {}) {
    const plain = { color: colour(lit), map, shadeColorFactor: colour(shade), shadeMultiplyTexture: map, shadingToonyFactor: 0.88, shadingShiftFactor: shift, parametricRimColorFactor: colour(rim).multiplyScalar(much), parametricRimFresnelPowerFactor: 3.4, parametricRimLiftFactor: 0, rimLightingMixFactor: 0.4, giEqualizationFactor: 0.9, side: both ? THREE.DoubleSide : THREE.FrontSide };
    const face = new MToonMaterial({ ...plain, transparent: clear, depthWrite: !clear, toneMapped: false });
    if (!line || clear) return [face];

    return [face, new MToonMaterial({ ...plain, side: THREE.BackSide, isOutline: true, outlineWidthMode: 'worldCoordinates', outlineWidthFactor: line, outlineColorFactor: colour('#053a33'), outlineLightingMixFactor: 0, toneMapped: false })];
}

function mesh(shape, materials) {
    if (materials.length === 1) return new THREE.Mesh(shape, materials[0]);

    const count = shape.index ? shape.index.count : shape.attributes.position.count;
    shape.clearGroups();
    shape.addGroup(0, count, 0);
    shape.addGroup(0, count, 1);
    return new THREE.Mesh(shape, materials);
}

/* A sheet made from a rule: `at(u, v)` says where each point of it goes. */
function sheet(across, down, at) {
    const spots = [], maps = [], order = [];

    for (let y = 0; y <= down; y++) for (let x = 0; x <= across; x++) {
        const u = x / across, v = y / down;
        spots.push(...at(u, v));
        maps.push(u, 1 - v);
        if (x < across && y < down) { const n = y * (across + 1) + x; order.push(n, n + across + 1, n + 1, n + 1, n + across + 1, n + across + 2); }
    }

    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(maps, 2));
    shape.setIndex(order);
    shape.computeVertexNormals();
    return shape;
}

const mix = (a, b, t) => a + (b - a) * t;

/* One long leaf that hangs from its top edge, and lifts away at the tip. */
const leaf = (wide, long, { out = 0.2, cup = 0.03, curl = 0.05, top = 0.5 } = {}) => sheet(10, 26, (u, v) => {
    const side = u * 2 - 1, half = wide * (v < 0.55 ? mix(top, 1, Math.sin(v / 0.55 * Math.PI / 2)) : Math.cos((v - 0.55) / 0.45 * Math.PI / 2) ** 0.75 + 0.01);
    return [side * half, -v * long, out * v ** 1.35 + cup * (1 - side * side) * Math.min(1, v * 3) + curl * Math.max(0, v - 0.75) ** 2 * 16];
});

const goldFace = drawn(256, 256, (b, w, h) => { wash(b, w, h, [[0, '#fff6c8'], [0.35, '#f3cc6a'], [0.62, '#c9922f'], [0.8, '#f7dd8f'], [1, '#a87423']]); });


/* ---------------- who wears what ---------------- */

/* Where the first sample character's bones are. Clothes are cut to fit
   those, and stretched for everybody else. */
const CUT = { hips: [0, 0.896, 0.007], upperChest: [0, 1.179, 0.016], neck: [0, 1.282, -0.014], head: [0, 1.352, -0.005], leftUpperArm: [0.082, 1.247, -0.005], leftLowerArm: [0.322, 1.236, -0.003], leftHand: [0.556, 1.235, 0.016] };

const LOOKS = {
    medic: {
        under: [[0, '#8fdcbb'], [0.35, '#d5f7de'], [0.8, '#f8fff0'], [1, '#ffffff']], over: [[0, '#0a4a3e'], [0.5, '#12705a'], [1, '#35b68b']],
        dark: [[0, '#0f6a55'], [0.45, '#2aa57f'], [0.8, '#8be8b4'], [1, '#eaffd9']], pale: [[0, '#5cc79c'], [0.5, '#c0f3cf'], [1, '#fffbe0']],
        cape: [9, 0.25, 0.155], leaves: 9, eyes: '#6dffc4',
    },
    resource: {
        under: [[0, '#a9b95a'], [0.4, '#e8edb4'], [1, '#fffdf0']], over: [[0, '#3c5a1c'], [0.5, '#6d8a2c'], [1, '#c2c65a']],
        dark: [[0, '#4c6a1e'], [0.4, '#8aa63a'], [0.75, '#dbd873'], [1, '#ffe9a0']], pale: [[0, '#c98a4a'], [0.45, '#ffd08a'], [1, '#fff5d6']],
        cape: [7, 0.24, 0.16], leaves: 11, eyes: '#ffd24a',
    },
    priestess: {
        under: [[0, '#cfe9dc'], [0.5, '#f6fff8'], [1, '#ffffff']], over: [[0, '#6fa896'], [0.5, '#b5dccb'], [1, '#f0fff6']],
        dark: [[0, '#9ccbb9'], [0.5, '#d8f3e6'], [1, '#ffffff']], pale: [[0, '#d9efe4'], [0.5, '#fbfff8'], [1, '#fff6d8']],
        cape: [11, 0.22, 0.13], leaves: 0, eyes: '#fff3c8',
    },
    law: {
        under: [[0, '#0b3f36'], [0.6, '#0f5a4b'], [1, '#1d8069']], over: [[0, '#e6f4ea'], [0.7, '#ffffff'], [1, '#ffffff']],
        dark: [[0, '#06302a'], [0.6, '#0f5a4b'], [1, '#2a9a7e']], pale: [[0, '#dcefe4'], [1, '#ffffff']],
        cape: null, leaves: 0, eyes: '#c9f8ff',
    },
    guardian: {
        under: [[0, '#1c3a22'], [0.6, '#2f5a36'], [1, '#5b8a50']], over: [[0, '#0b2a1d'], [0.5, '#174631'], [1, '#2f6a45']],
        dark: [[0, '#0d3022'], [0.5, '#22573a'], [1, '#6a9a58']], pale: [[0, '#3b6a40'], [0.6, '#7ba566'], [1, '#d5dc9c']],
        cape: [8, 0.3, 0.19], leaves: 7, eyes: '#5dffb0',
    },
    warrior: {
        under: [[0, '#0a3a2c'], [0.5, '#13674b'], [1, '#2d9e6e']], over: [[0, '#06281f'], [0.5, '#0c4a37'], [1, '#1b7a58']],
        dark: [[0, '#07382a'], [0.45, '#0f6f4e'], [0.8, '#38c884'], [1, '#d6ff8a']], pale: [[0, '#1d8a60'], [0.5, '#5fdc92'], [1, '#e4ffa0']],
        cape: null, leaves: 8, eyes: '#e6ff4a',
    },
    leader: {
        under: [[0, '#e6e3c4'], [0.5, '#fffdf2'], [1, '#ffffff']], over: [[0, '#1b7a5c'], [0.5, '#3fae84'], [1, '#c6f2cf']],
        dark: [[0, '#13694e'], [0.5, '#49b98c'], [1, '#e9ffd9']], pale: [[0, '#e0c676'], [0.5, '#fff0bd'], [1, '#fffdf0']],
        cape: [7, 0.26, 0.17], leaves: 7, eyes: '#ffe27a',
    },
};

/* Angles for the arms, worked out once for each of them. */
const ARMS = {
    medic:     { both: [0.723, 1.011, 0.556, -0.1, -0.04, 1.93, 0.203, 0.04, 0.298] },
    resource:  { both: [-0.227, 0.053, 1.024, 2.249, 0.849, 1.331, -0.208, -0.045, 0.403] },
    priestess: { both: [0.725, 0.99, 0.554, -0.047, -0.191, 1.922, 0.379, 0.025, 0.317] },
    law:       { left: [-0.463, -0.43, 0.559, -0.202, -0.736, -1.407, 0.131, -0.254, 0.589], right: [-0.272, 0.187, 0.982, -0.322, -0.752, 0.15, 0.403, 0.203, 0.292], fist: 'left' },
    guardian:  { both: [0.354, 0.606, 0.81, -0.48, -1.578, 0.669, 0.599, -0.395, 0.598] },
    warrior:   { left: [-0.862, -0.578, 0.437, -0.431, -2.405, -1.857, -0.049, 0.076, 0.599], right: [0.079, 0.503, 0.857, -0.093, -0.437, 0.696, -0.207, 0.2, 0.168], fist: 'left' },
    leader:    { both: [1.318, 1.014, -0.012, 0.77, 0.96, 1.293, -0.309, -0.059, 0.401] },
};

const spot = (object) => object.getWorldPosition(new THREE.Vector3());

export function dress(vrm, kind) {
    const body = vrm.scene, look = LOOKS[kind], light = EMBLEMS[kind].light, moving = [], bone = (name) => vrm.humanoid.getRawBoneNode(name);
    body.updateMatrixWorld(true);

    const grown = spot(bone('hips')).y / CUT.hips[1], broad = Math.min(1.42, (spot(bone('leftUpperArm')).x + 0.03) / 0.112), reach = (spot(bone('leftHand')).x - spot(bone('leftLowerArm')).x) / 0.234;

    /* Things are placed where they belong on the first character while she
       stands with her arms out, moved to fit this one, then handed to the
       bone that should carry them. */
    const wear = (thing, name, wide = 1, size = null) => {
        const holder = new THREE.Group(), to = spot(bone(name)), from = [...CUT[name.replace('right', 'left')]], k = size ?? (name === 'head' ? 1 : grown);
        if (name.startsWith('right')) from[0] *= -1;
        holder.scale.set(k * wide, k, k * (1 + (wide - 1) * 0.5));
        holder.position.set(to.x - from[0] * holder.scale.x, to.y - from[1] * k, to.z - from[2] * holder.scale.z);
        holder.add(thing);
        body.parent.add(holder);
        holder.updateMatrixWorld(true);
        bone(name).attach(holder);
        return thing;
    };

    const gold = toon(goldFace, { shade: '#b07c34', rim: '#fff2b0', much: 0.6, line: 0.0009, both: true });
    const gem = toon(drawn(64, 64, (b, w, h) => { wash(b, w, h, [[0, '#ffffff'], [0.4, light], [1, '#0a6a52']]); }), { shade: '#8fd8bc', much: 0.9, line: 0.0009 });
    gem[0].emissive = colour(light); gem[0].emissiveIntensity = 0.35;
    const both = (make) => [-1, 1].map(make), dark = leafCloth(look.dark), pale = leafCloth(look.pale, 'rgba(20,130,100,.32)'), shade = { law: '#7fb0b4', guardian: '#4d7d62', leader: '#a9c4a4', resource: '#b0a06a', priestess: '#a3cfc6' }[kind] ?? '#63b7a2';
    const lit = (map, extra = {}) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, ...extra }); return m; };

    body.traverse((one) => {
        if (!one.isMesh) return;

        one.frustumCulled = false;
        for (const m of [].concat(one.material)) {
            m.toneMapped = false;

            // The iris gives off its own light, in its own colour, and breathes.
            if (/EyeIris/.test(m.name)) { m.emissive = colour(look.eyes); m.emissiveMap = m.map; moving.push((t) => { m.emissiveIntensity = 0.85 + Math.sin(t * 1.7) * 0.25; }); }
        }
    });

    /* ---- the skirts ---- */

    const skirt = new THREE.Group(), long = 1.36, slim = { law: 0.8, warrior: 0.9, leader: 1.12, priestess: 1.05 }[kind] ?? 1;
    const wall = (from, to, r0, r1, n, deep, open = 0, tilt = 0, train = 0) => sheet(150, 30, (u, v) => {
        const turn = open + u * (TAU - open * 2), wave = 1 + deep * v ** 0.8 * Math.cos(turn * n) + deep * 0.4 * v * Math.cos(turn * (n * 2 + 1) + 1), r = mix(r0, r1 * slim, v ** 0.82 * 0.72 + v ** 4 * 0.28) * wave, back = Math.max(0, -Math.cos(turn));
        return [Math.sin(turn) * r, mix(from, to, v) + Math.cos(turn * n) * 0.012 * v, Math.cos(turn) * r * 0.86 - tilt * v * v - train * back * v ** 5];
    });
    skirt.add(mesh(wall(0.9, 0.9 - long, 0.1, 0.4, 13, kind === 'law' ? 0.05 : 0.1, 0, 0.07, kind === 'leader' ? 0.35 : 0), toon(roundCloth(look.under, { hem: 0.1, kind }), { both: true, shade })));
    skirt.add(mesh(wall(0.92, kind === 'law' ? -0.3 : -0.2, 0.112, 0.4, 9, kind === 'law' ? 0.04 : 0.09, 0.62, 0.09, kind === 'leader' ? 0.6 : 0), toon(roundCloth(look.over, { hem: 0.12, stars: 70, many: 12, kind }), { both: true, shade: kind === 'law' ? '#a4cfd0' : shade })));

    for (let i = 0; i < look.leaves; i++) {
        const turn = (i + 0.5) / look.leaves * TAU, front = Math.cos(turn), hard = kind === 'warrior', one = mesh(leaf(hard ? 0.098 : 0.088, hard ? 0.46 + (i % 2) * 0.1 : front > 0.8 ? 0.5 : 0.78 - front * 0.12, { out: hard ? 0.15 : 0.25, curl: hard ? 0 : 0.05, cup: hard ? 0.035 : 0.02 }), toon(i % 2 ? dark : pale, { both: true, shade }));
        one.position.set(Math.sin(turn) * 0.118, 0.8, Math.cos(turn) * 0.1);
        one.rotation.y = turn;
        skirt.add(one);
        moving.push((t) => { one.rotation.x = Math.sin(t * 1.1 + i * 1.9) * (hard ? 0.008 : 0.028); });
    }

    // A long panel down the front, with the emblem on it.
    const sharp = kind === 'law', panelCloth = drawn(256, 2048, (b, w, h) => {
        wash(b, w, h, kind === 'law' ? [[0, '#0c4a3f'], [1, '#0f5a4b']] : look.over.map(([at, c]) => [at, c]));
        for (const x of [0, w]) { stroke(b, GOLD, 40, () => { b.moveTo(x, 0); b.lineTo(x, h); }); stroke(b, PALE, 7, () => { b.moveTo(Math.abs(x - 28), 0); b.lineTo(Math.abs(x - 28), h); }); }
        for (let i = 0; i < 6; i++) { const y = 190 + i * 300; emblem(b, kind, w / 2, y, 62 + i * 3, i % 2 ? PALE : light, { ring: false, glow: 18 }); stroke(b, GOLD, 5, () => { b.moveTo(w * 0.3, y + 150); b.lineTo(w / 2, y + 128); b.lineTo(w * 0.7, y + 150); b.lineTo(w / 2, y + 172); b.closePath(); }); }
    });
    const panel = mesh(sheet(8, 34, (u, v) => [(u * 2 - 1) * mix(0.036, 0.07, v) * (sharp ? 1.15 : v > 0.9 ? mix(1, 0.05, ((v - 0.9) / 0.1) ** 1.6) : 1), -v * (sharp ? 1.18 : 0.98), 0.2 * slim * v ** 0.9 + 0.012 * Math.sin(v * 9)]), toon(panelCloth, { both: true, shade: '#4c9c8c' }));
    panel.position.set(0, 0.86, 0.108);
    skirt.add(panel);
    wear(skirt, 'hips', mix(1, broad, 0.45));
    moving.push((t) => { skirt.rotation.z = Math.sin(t * 0.7) * 0.012; });

    const belt = new THREE.Group(), band = mesh(new THREE.TorusGeometry(0.123, 0.009, 10, 60), gold);
    band.rotation.x = Math.PI / 2; band.scale.y = 0.86; belt.add(band);
    for (let i = 0; i < 9; i++) { const turn = i / 9 * TAU, drop = mesh(new THREE.OctahedronGeometry(0.0095), i % 2 ? gold : gem); drop.scale.y = 1.8; drop.position.set(Math.sin(turn) * 0.127, -0.022, Math.cos(turn) * 0.109); belt.add(drop); }
    const clasp = mesh(new THREE.OctahedronGeometry(0.021, 0), gem); clasp.scale.set(0.8, 1.35, 0.45); clasp.position.z = 0.117; belt.add(clasp);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const petal = mesh(leaf(0.012, 0.05, { out: 0.006, cup: 0.004, curl: 0 }), gold); petal.position.set(side * 0.01, 0, 0.116); petal.rotation.z = side * (0.7 + i * 0.72); belt.add(petal); }
    belt.position.y = 0.84;
    wear(belt, 'hips', mix(1, broad, 0.5));

    /* ---- cloth cut to the body ---- */

    // How far out the body goes, all the way round and all the way up.
    function measure(low, high, rows, turns) {
        const far = Array.from({ length: rows }, () => new Float32Array(turns)), p = new THREE.Vector3(), edge = spot(bone('leftUpperArm')).x;

        body.traverse((one) => {
            if (!one.isSkinnedMesh || !/Body.*SKIN/.test([].concat(one.material)[0].name)) return;

            const { position, skinIndex, skinWeight } = one.geometry.attributes, limbs = one.skeleton.bones.map((b) => /Arm|Hand|Leg|Shoulder|Head|Hair/i.test(b.name)), seen = new Set(one.geometry.index.array);

            for (const i of seen) {
                let limb = 0;
                for (let k = 0; k < 4; k++) if (limbs[skinIndex.getComponent(i, k)]) limb += skinWeight.getComponent(i, k);
                p.fromBufferAttribute(position, i);
                one.localToWorld(p);
                if (p.y < low || p.y > high || Math.abs(p.x) > edge * 1.12 || limb > 0.75) continue;

                const row = Math.min(rows - 1, Math.floor((p.y - low) / (high - low) * rows)), turn = Math.floor(((Math.atan2(p.x, p.z) / TAU + 1.5) % 1) * turns) % turns;
                far[row][turn] = Math.max(far[row][turn], Math.hypot(p.x, p.z));
            }
        });

        // Holes and hollows are filled from around them, as cloth would.
        for (let n = 0; n < 3; n++) { const was = far.map((row) => row.slice()); far.forEach((row, y) => row.forEach((r, x) => { let most = r, sum = 0, many = 0; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { const near = was[y + j]?.[(x + i + turns) % turns]; if (near) { most = Math.max(most, near); sum += near; many += 1; } } row[x] = many ? mix(sum / many, most, 0.62) : 0; })); }

        return (turn, y) => { const v = Math.max(0, Math.min(rows - 1.001, (y - low) / (high - low) * rows - 0.5)), u = ((turn / TAU + 1.5) % 1) * turns - 0.5, y0 = Math.floor(v), x0 = Math.floor(u), get = (j, i) => far[Math.min(rows - 1, j)][(i + turns) % turns]; return mix(mix(get(y0, x0), get(y0, x0 + 1), u - x0), mix(get(y0 + 1, x0), get(y0 + 1, x0 + 1), u - x0), v - y0); };
    }

    function fitted(map, loose, dim = shade) {
        const low = spot(bone('hips')).y - 0.05 * grown, high = spot(bone('neck')).y + (look.cape ? -0.064 * grown : 0.012), far = measure(low, high, 26, 40), root = new THREE.Group();
        root.add(mesh(sheet(80, 44, (u, v) => { const turn = (u - 0.5) * TAU, y = mix(high, low, v), r = Math.max(0.035, far(turn, y)) + loose; return [Math.sin(turn) * r, y, Math.cos(turn) * r]; }), toon(map, { both: true, shade: dim })));
        body.parent.add(root); root.updateMatrixWorld(true); bone('chest').attach(root);
    }

    /* ---- the shoulders ---- */

    const around = (map, n, shift) => { const each = map.clone(); each.wrapS = THREE.RepeatWrapping; each.repeat.x = n; each.offset.x = shift; each.needsUpdate = true; return each; };

    if (look.cape) {
        const [n, first, second] = look.cape, cape = new THREE.Group();
        for (const [longest, far, map, lift] of [[first, 1, dark, 0], [second, 0.76, pale, 0.007]]) cape.add(mesh(sheet(144, 16, (u, v) => {
            const turn = u * TAU + (lift ? Math.PI / n : 0), tip = Math.abs(Math.cos(turn * n / 2)) ** 0.8, much = v * mix(0.7, 1, tip), fall = longest * much;
            return [Math.sin(turn) * (0.05 + 0.155 * far * much ** 0.7 + lift), 1.29 - 0.03 * much - fall * much ** 0.9 * 0.86, Math.cos(turn) * (0.045 + 0.1 * far * much ** 0.6 + lift) - 0.008];
        }), toon(around(map, n, lift ? 0 : n % 2 ? 0.5 : 0.5), { both: true, shade })));
        wear(cape, 'upperChest', broad);
    }

    // A tunic, painted with the same leaves, under everything else.
    if (!['medic', 'priestess', 'warrior'].includes(kind)) {
        const weave = drawn(1024, 1024, (b, w, h) => {
            wash(b, w, h, kind === 'law' ? [[0, '#0f5a4b'], [0.6, '#0b463b'], [1, '#083a31']] : look.over);
            folds(b, w, h, 22, 'rgba(0,30,24,.2)', 'rgba(230,255,220,.16)');
            for (const side of [-1, 1]) { stroke(b, GOLD, 13, () => { b.moveTo(w / 2 + side * 26, 0); b.lineTo(w / 2 + side * 26, h); }); stroke(b, PALE, 4, () => { b.moveTo(w / 2 + side * 42, 0); b.lineTo(w / 2 + side * 42, h); }); for (let i = 0; i < 5; i++) stroke(b, i % 2 ? 'rgba(255,240,180,.75)' : GOLD, 7, () => { const y = 190 + i * 150; b.moveTo(w / 2 + side * 26, y + 60); b.bezierCurveTo(w / 2 + side * 90, y + 40, w / 2 + side * 140, y - 30, w / 2 + side * (190 - i * 12), y - 50); }); }
            b.fillStyle = kind === 'law' ? '#ffffff' : look.pale[1][1]; b.fillRect(w / 2 - 20, 0, 40, h);
        });
        fitted(weave, 0.007);
        both((side) => wear(mesh(sheet(40, 12, (u, v) => { const turn = u * TAU, r = mix(0.056, 0.047, v); return [side * (0.06 + v * 0.26), 1.24 + Math.cos(turn) * r, Math.sin(turn) * r * side]; }), toon(around(dark, 3, 0), { both: true, shade })), side > 0 ? 'leftUpperArm' : 'rightUpperArm', 1, reach));
        if (kind === 'law' || kind === 'guardian') wear(mesh(sheet(40, 6, (u, v) => { const turn = 0.32 + u * (TAU - 0.64), r = mix(0.052, 0.049, v); return [Math.sin(turn) * r * 1.02, 1.352 - v * 0.075, Math.cos(turn) * r * 1.06 - 0.008]; }), toon(leafCloth(kind === 'law' ? look.pale : look.dark, 'rgba(0,0,0,0)'), { both: true, shade })), 'neck', 1.1);
    }

    const collar = new THREE.Group(), ring = mesh(new THREE.TorusGeometry(0.05, 0.006, 8, 40), gold); ring.rotation.x = Math.PI / 2; ring.position.set(0, 1.293, -0.008); if (kind !== 'law') collar.add(ring);
    const pin = mesh(new THREE.OctahedronGeometry(0.019), gem); pin.scale.set(0.85, 1.4, 0.5); pin.position.set(0, 1.262, 0.077); collar.add(pin);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const petal = mesh(leaf(0.013, 0.058, { out: 0.004, cup: 0.004, curl: 0 }), gold); petal.position.set(side * 0.008, 1.262, 0.074); petal.rotation.z = side * (0.75 + i * 0.75); collar.add(petal); }
    wear(collar, 'upperChest', mix(1, broad, 0.3));

    // Bell sleeves, from the elbow. Law's are straight.
    if (kind !== 'warrior') both((side) => {
        const straight = kind === 'law' || kind === 'guardian', cloth = mesh(sheet(72, 18, (u, v) => {
            const turn = u * TAU, r = straight ? mix(0.05, 0.068, v) : mix(0.036, 0.115, v ** 1.5) * (1 + 0.07 * v * Math.cos(turn * 7)), out = 0.3 + v * (straight ? 0.2 : 0.21 + 0.05 * Math.max(0, -Math.cos(turn)));
            return [side * out, 1.236 + Math.cos(turn) * r, Math.sin(turn) * r * side];
        }), toon(roundCloth([...look.under].reverse().map(([at, c]) => [1 - at, c]), { hem: 0.2, many: 8, kind }), { both: true, shade })), cuff = mesh(new THREE.TorusGeometry(straight ? 0.052 : 0.038, 0.006, 8, 30), gold), name = side > 0 ? 'leftLowerArm' : 'rightLowerArm';
        cuff.rotation.y = Math.PI / 2; cuff.position.set(side * 0.305, 1.236, 0);
        wear(cloth, name, 1, reach); wear(cuff, name, 1, reach);
    });

    /* ---- what makes each of them who they are ---- */

    const own = {
        medic() {
            const upper = wingPaint(false), lower = wingPaint(true);
            both((side) => {
                const wing = new THREE.Group(), make = (map, wide, high, y, bend) => { const skin = toon(map, { both: true, clear: true, shade: '#a5e6cc', much: 0.5, rim: '#c9ffe0' }); skin[0].emissive = colour('#2f8f70'); skin[0].emissiveMap = map; skin[0].emissiveIntensity = 0.55; return mesh(sheet(18, 18, (u, v) => [side * u * wide, y - v * high, -bend * u * u - 0.03 * Math.sin(u * 3)]), skin); };
                const fore = make(upper, 0.98, 0.98, 0.85, 0.22), tail = new THREE.Group();
                fore.renderOrder = 2; wing.add(fore); tail.add(make(lower, 0.92, 1.12, 0.05, 0.12)); tail.position.set(0, 0.04, -0.012); wing.add(tail);
                wing.position.set(side * 0.03, 1.17, -0.115);
                wear(wing, 'upperChest');
                moving.push((t) => { const beat = Math.sin(t * 1.25) * 0.5 + 0.5; wing.rotation.y = side * (0.1 + beat * 0.3); tail.rotation.z = side * (Math.sin(t * 1.25 - 0.7) * 0.05); });

                const feeler = mesh(sheet(4, 22, (u, v) => { const at = 1 - v, x = 0.028 + 0.12 * at ** 1.3, y = 1.535 + 0.2 * Math.sin(at * 1.75), wide = (u - 0.5) * 0.075; return [side * (x + wide * 0.8), y + wide * 0.62, 0.055 + 0.06 * at - 0.05 * at * at]; }), toon(plume, { both: true, clear: true, shade: '#9fdcc0', much: 0.2 }));
                wear(feeler, 'head');
            });
            pins(gem);
            const orb = held(new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 16), new THREE.MeshBasicMaterial({ color: '#f4ffe4', toneMapped: false })), 0.24);
            const petals = Array.from({ length: 7 }, (_, i) => { const one = mesh(leaf(0.012, 0.042, { out: 0.012, cup: 0.004, curl: 0 }), toon(pale, { both: true, line: 0.0006 })); orb.add(one); return [one, i / 7 * TAU]; });
            moving.push((t) => petals.forEach(([one, at]) => { const turn = at + t * 0.8; one.position.set(Math.sin(turn) * 0.05, Math.sin(turn * 2 + t) * 0.012, Math.cos(turn) * 0.05); one.rotation.set(0.9, turn, 0, 'YXZ'); }));
        },

        resource() {
            // A wreath of flowers, and four more arms that offer what has grown.
            const bloom = (size, map) => { const flower = new THREE.Group(); for (let i = 0; i < 6; i++) { const petal = mesh(leaf(size * 0.4, size, { out: size * 0.3, cup: size * 0.12, curl: size * -0.1, top: 0.3 }), map); petal.rotation.z = i / 6 * TAU; flower.add(petal); } const eye = new THREE.Mesh(new THREE.SphereGeometry(size * 0.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff0a0', toneMapped: false })); eye.position.z = size * 0.12; flower.add(eye); return flower; };
            const cream = toon(drawn(128, 256, (b, w, h) => { wash(b, w, h, [[0, '#ffb347'], [0.4, '#ffe3a8'], [1, '#fffdf2']]); stroke(b, 'rgba(210,120,40,.4)', 5, () => { b.moveTo(w / 2, 0); b.lineTo(w / 2, h * 0.8); }); }), { both: true, shade: '#e0b080', line: 0.0008 }), rose = toon(drawn(128, 256, (b, w, h) => { wash(b, w, h, [[0, '#c9553f'], [0.5, '#ff9d7a'], [1, '#ffe2c9']]); }), { both: true, shade: '#cf8468', line: 0.0008 });
            for (let i = 0; i < 13; i++) { const turn = (i / 12 - 0.5) * 3.7, one = bloom(i % 3 ? 0.03 : 0.045, i % 2 ? cream : rose), high = 1.505 + Math.cos(turn) * 0.03; one.position.set(Math.sin(turn) * 0.118, high, Math.cos(turn) * 0.112 - 0.012); one.rotation.set(-0.3, turn, i, 'YXZ'); wear(one, 'head'); const sprig = mesh(leaf(0.013, 0.048, { out: 0.02 }), toon(dark, { both: true, shade, line: 0.0008 })); sprig.position.copy(one.position); sprig.rotation.set(0.15, turn, (i % 2 ? 1 : -1) * 1.9, 'YXZ'); wear(sprig, 'head'); }
            const hand = [handOf(-1), handOf(1)];
            both((side) => [[1.24, 0.5, 1.2, 0.05, 0.7], [1.26, 0.42, 1.55, -0.02, 1.35]].forEach(([y0, x1, y1, z1, tip], n) => {
                const way = new THREE.QuadraticBezierCurve3(new THREE.Vector3(side * 0.06, y0 - n * 0.02, -0.04), new THREE.Vector3(side * (0.3 + n * 0.02), n ? 1.12 : 0.98, -0.06), new THREE.Vector3(side * x1, y1, z1)), arm = new THREE.Group(), a = new THREE.Vector3(), b2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), across = new THREE.Vector3(), over = new THREE.Vector3();
                const tube = (thick, from, to, map) => mesh(sheet(40, 26, (u, v) => { const at = mix(from, to, v), turn = -u * TAU, r = thick(v, turn); way.getPoint(at, a); way.getTangent(at, b2); across.crossVectors(up, b2).normalize(); over.crossVectors(b2, across); a.addScaledVector(across, Math.cos(turn) * r).addScaledVector(over, Math.sin(turn) * r); return [a.x, a.y, a.z]; }), map);
                const skinny = toon(drawn(8, 8, (b, w, h) => { b.fillStyle = '#d3f0d0'; b.fillRect(0, 0, w, h); }), { shade: '#93cdb2' });
                arm.add(tube((v) => mix(0.034, 0.02, v), 0, 0.97, skinny), tube((v, turn) => mix(0.045, 0.1, v ** 1.6) * (1 + 0.07 * v * Math.cos(turn * 6)), 0.02, 0.72, toon(roundCloth(look.over, { hem: 0.2, many: 8, kind }), { both: true, shade })));
                const palm = hand[side > 0 ? 1 : 0].clone(); way.getPoint(0.97, a); palm.position.copy(a); palm.rotation.set(-0.5, side * -0.5, side * tip, 'YXZ'); palm.scale.setScalar(0.96); arm.add(palm);
                const gift = n ? bloom(0.05, side > 0 ? rose : cream) : mesh(new THREE.IcosahedronGeometry(0.036, 3), toon(drawn(64, 64, (b, w, h) => { wash(b, w, h, [[0, '#ffe58a'], [0.6, '#f0a030'], [1, '#c9622a']]); }), { shade: '#c98a4a' })), warm = glow(light, 0.24, 0.55);
                gift.position.copy(a).add(new THREE.Vector3(side * 0.06, 0.14, 0.05)); warm.position.copy(gift.position); arm.add(gift, warm);
                const rest = gift.position.y; moving.push((t) => { gift.position.y = warm.position.y = rest + Math.sin(t * 1.3 + n * 2 + side) * 0.012; gift.rotation.y = t * 0.5; arm.rotation.z = side * Math.sin(t * 0.9 + n * 1.7) * 0.02; });
                wear(arm, 'upperChest');
            }));
        },

        priestess() {
            // A veil you can almost see through, a gold circlet, and one candle.
            const lace = drawn(2048, 1024, (b, w, h) => {
                b.clearRect(0, 0, w, h);
                wash(b, w, h, [[0, 'rgba(255,255,255,.62)'], [0.3, 'rgba(232,255,244,.34)'], [1, 'rgba(240,255,248,.5)']]);
                folds(b, w, h, 60, 'rgba(120,190,170,.16)', 'rgba(255,255,255,.28)');
                for (let i = 0; i < 24; i++) { emblem(b, kind, (i + 0.5) / 24 * w, h * 0.9, 30, 'rgba(236,196,96,.95)', { ring: false }); for (let k = 0; k < 5; k++) { b.fillStyle = 'rgba(255,240,190,.8)'; b.beginPath(); b.arc((i + ((k % 2) ? 0 : 0.5)) / 24 * w, h * (0.38 + k * 0.1), 3.4, 0, TAU); b.fill(); } }
                for (const [y, thick, c] of [[h - 9, 18, GOLD], [h - 26, 4, PALE], [h * 0.835, 5, GOLD]]) { b.fillStyle = c; b.fillRect(0, y - thick / 2, w, thick); }
            });
            const cloth = (from, to, down, near, order) => { const m = toon(lace, { both: true, clear: true, shade: '#cfe9df', much: 0.4, rim: '#ffffff' }), one = mesh(sheet(90, 30, (u, v) => {
                const turn = from + u * (to - from), top = Math.min(1, v / 0.32), rest = Math.max(0, (v - 0.32) / 0.68), lat = top * Math.PI / 2, fold = 1 + 0.06 * rest * Math.cos(turn * 11), rx = (0.118 + rest * near) * Math.sin(lat) * fold, rz = (0.128 + rest * near * 0.8) * Math.sin(lat) * fold;
                return [Math.sin(turn) * rx, 1.45 + Math.cos(lat) * 0.128 - rest * down, Math.cos(turn) * rz - 0.004];
            }), m); one.renderOrder = order; wear(one, 'head'); return one; };
            cloth(0.95, TAU - 0.95, 0.72, 0.17, 3);
            const front = cloth(-0.98, 0.98, 0.2, 0.012, 4); front.position.z = 0.006;
            const circle = mesh(new THREE.TorusGeometry(0.119, 0.0045, 8, 70), gold); circle.scale.set(1, 1.09, 1); circle.rotation.x = Math.PI / 2 + 0.1; circle.position.set(0, 1.488, 0); wear(circle, 'head');
            for (let i = -3; i <= 3; i++) { const point = mesh(leaf(0.009, 0.06 - Math.abs(i) * 0.008, { out: 0, cup: 0.003, curl: 0 }), gold), turn = i * 0.2; point.position.set(Math.sin(turn) * 0.12, 1.476, Math.cos(turn) * 0.131); point.rotation.set(0, turn, Math.PI); wear(point, 'head'); }
            const third = mesh(new THREE.OctahedronGeometry(0.013), gem); third.scale.set(0.8, 1.5, 0.5); third.position.set(0, 1.472, 0.136); wear(third, 'head');
            const thirdLight = glow(light, 0.13, 0.7); thirdLight.position.set(0, 1.472, 0.15); thirdLight.renderOrder = 6; wear(thirdLight, 'head');
            const wax = mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.09, 20), toon(drawn(64, 64, (b, w, h) => { wash(b, w, h, [[0, '#fff3c0'], [0.4, '#fffdf4'], [1, '#e7efe2']]); }), { shade: '#d8cfa8' })), candle = held(wax, 0.3), flame = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff6c8', toneMapped: false }));
            flame.scale.y = 2.4; flame.position.y = 0.068; candle.add(flame); candle.userData.warm.position.y = 0.07;
            moving.push((t) => { flame.scale.set(1 + Math.sin(t * 17) * 0.06, 2.4 + Math.sin(t * 11) * 0.22, 1); });
        },

        law() {
            // The blindfold, with a line across it that is always level.
            const wrap = drawn(1024, 128, (b, w, h) => { wash(b, w, h, [[0, '#f4fff9'], [0.5, '#ffffff'], [1, '#cfe6dd']]); for (const y of [8, h - 8]) { b.fillStyle = GOLD; b.fillRect(0, y - 5, w, 10); } b.shadowColor = '#7fe9ff'; b.shadowBlur = 26; b.fillStyle = '#4fd2e6'; b.fillRect(w * 0.3, h / 2 - 4, w * 0.4, 8); for (const side of [-1, 1]) emblem(b, 'law', w / 2 + side * w * 0.062, h / 2, 1, 'rgba(0,0,0,0)', { ring: false }); b.save(); b.translate(w / 2, h / 2); b.rotate(Math.PI / 4); b.fillRect(-15, -15, 30, 30); b.restore(); });
            const band = mesh(sheet(70, 6, (u, v) => { const turn = (u - 0.5) * 6.1; return [Math.sin(turn) * 0.0985, 1.436 - v * 0.05, Math.cos(turn) * 0.108 + 0.0085]; }), toon(wrap, { both: true, shade: '#a9d5cf' })); band.material[0].emissive = colour('#ffffff'); band.material[0].emissiveMap = wrap; band.material[0].emissiveIntensity = 0.25; wear(band, 'head');
            const gaze = glow(light, 0.2, 0.6); gaze.scale.set(0.34, 0.05, 1); gaze.position.set(0, 1.411, 0.13); gaze.renderOrder = 6; wear(gaze, 'head');
            moving.push((t) => { gaze.material.opacity = 0.5 + Math.sin(t * 1.2) * 0.2; });
            both((side) => { const tail = mesh(sheet(4, 26, (u, v) => [side * (0.03 + v * 0.05) + (u - 0.5) * 0.04, 1.41 - v * 0.52, -0.125 - 0.12 * Math.sin(v * 2.4)]), toon(leafCloth(look.pale, 'rgba(0,0,0,0)'), { both: true, shade: '#a9d5cf' })); wear(tail, 'head'); moving.push((t) => { tail.rotation.x = Math.sin(t * 0.9 + side) * 0.04; }); });

            // A square mantle with square shoulders.
            both((side) => { for (let i = 0; i < 3; i++) { const plate = mesh(sheet(8, 10, (u, v) => { const x = 0.06 + u * (0.085 - i * 0.008) + v * 0.012; return [side * x, 1.285 - i * 0.034 - (u ** 2) * 0.05 - v * (0.05 + u * 0.04), Math.cos((v - 0.5) * 2.6) * 0.07 * (v < 0.5 ? 1 : 1) - 0.01 + (i * 0.006)]; }), gold); if (i === 0) wear(plate, 'upperChest', broad); } });
            const mantle = mesh(sheet(60, 20, (u, v) => { const turn = 0.75 + u * (TAU - 1.5), r = 0.062 + 0.12 * Math.min(1, v * 3.2) ** 0.7; return [Math.sin(turn) * r * 1.12, 1.292 - Math.max(0, v - 0.1) * 0.62, Math.cos(turn) * r * 0.72 - 0.012 - v * 0.03]; }), toon(roundCloth(look.over, { hem: 0.12, many: 14, kind }), { both: true, shade: '#a4cfd0' })); wear(mantle, 'upperChest', broad);

            // The scales hang from his hand, and are always level.
            const scales = new THREE.Group(), beam = new THREE.Group(), rod = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.36, 10), gold); rod.rotation.z = Math.PI / 2; beam.add(rod);
            both((side) => { const pan = mesh(new THREE.SphereGeometry(0.062, 30, 10, 0, TAU, Math.PI * 0.62, Math.PI * 0.38), gold); pan.position.set(side * 0.17, -0.17, 0); beam.add(pan); for (let i = 0; i < 3; i++) { const turn = i / 3 * TAU, thread = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.2, 4), gold); thread.position.set(side * 0.17 + Math.sin(turn) * 0.028, -0.1, Math.cos(turn) * 0.028); thread.rotation.set(-Math.cos(turn) * 0.28, 0, Math.sin(turn) * 0.28); beam.add(thread); } const soul = glow(side > 0 ? '#fff1c4' : light, 0.15, 0.8); soul.position.set(side * 0.17, -0.17, 0); beam.add(soul); });
            const top = mesh(new THREE.OctahedronGeometry(0.017), gem), grip = mesh(new THREE.TorusGeometry(0.02, 0.0045, 8, 26), gold), stem = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 8), gold); top.scale.y = 1.6; beam.add(top); beam.position.y = -0.135; stem.position.y = -0.073; scales.add(beam, grip, stem);
            gripped(scales, 1, false);
            moving.push((t) => { beam.rotation.z = Math.sin(t * 0.7) * 0.02; });
        },

        guardian() {
            // A mask of pale wood, a hood, and antlers with books caught in them.
            const face = drawn(1024, 1024, (b, w, h) => {
                wash(b, w, h, [[0, '#f4ecc8'], [0.5, '#e3dcae'], [1, '#b9bb86']]);
                for (let i = 0; i < 90; i++) stroke(b, i % 2 ? 'rgba(120,110,60,.13)' : 'rgba(255,255,235,.18)', 2 + roll() * 5, () => { const x = roll() * w; b.moveTo(x, 0); b.bezierCurveTo(x + (roll() - 0.5) * 90, h * 0.35, x + (roll() - 0.5) * 90, h * 0.7, x + (roll() - 0.5) * 60, h); });
                for (const side of [-1, 1]) {
                    b.save(); b.translate(w / 2, 0); b.scale(side, 1);
                    b.fillStyle = '#0b2a1d'; b.beginPath(); b.moveTo(70, 470); b.quadraticCurveTo(170, 385, 330, 420); b.quadraticCurveTo(270, 520, 70, 470); b.fill();
                    b.shadowColor = '#5dffb0'; b.shadowBlur = 46; b.fillStyle = '#b8ffdc'; b.beginPath(); b.moveTo(110, 462); b.quadraticCurveTo(190, 408, 292, 430); b.quadraticCurveTo(240, 492, 110, 462); b.fill(); b.fill(); b.shadowBlur = 0;
                    stroke(b, '#1f5a3a', 20, () => { b.moveTo(60, 330); b.bezierCurveTo(160, 250, 300, 270, 390, 350); });
                    stroke(b, GOLD, 12, () => { b.moveTo(46, 520); b.bezierCurveTo(150, 610, 300, 610, 380, 520); });
                    stroke(b, '#1f5a3a', 14, () => { b.moveTo(70, 640); b.bezierCurveTo(150, 720, 230, 730, 300, 680); });
                    b.fillStyle = GOLD; for (let i = 0; i < 4; i++) { b.beginPath(); b.ellipse(150 + i * 52, 560 + i * i * -7, 9, 16, 0.5, 0, TAU); b.fill(); }
                    b.restore();
                }
                b.fillStyle = '#1f5a3a'; b.beginPath(); b.moveTo(w / 2, 660); b.lineTo(w / 2 + 62, 760); b.lineTo(w / 2, 820); b.lineTo(w / 2 - 62, 760); b.fill();
                emblem(b, 'guardian', w / 2, 210, 95, GOLD, { ring: false });
                stroke(b, '#8a6420', 34, () => { b.rect(0, 0, w, h); }); stroke(b, GOLD, 22, () => { b.rect(0, 0, w, h); });
            });
            const mask = mesh(sheet(40, 40, (u, v) => { const turn = (u - 0.5) * 2.5, high = 1 - v, wide = 0.108 * (v < 0.45 ? mix(0.86, 1, v / 0.45) : mix(1, 0.34, ((v - 0.45) / 0.55) ** 1.5)), ridge = Math.exp(-((u - 0.5) ** 2) * 260) * 0.016 * Math.sin(v * Math.PI); return [Math.sin(turn) * wide, 1.315 + high * 0.225, 0.028 + Math.cos(turn) * 0.105 + ridge - 0.02 * (v - 0.45) ** 2 * 4 - 0.004]; }), toon(face, { both: true, shade: '#9fb58a' }));
            mask.material[0].emissive = colour('#5dffb0'); mask.material[0].emissiveMap = drawn(1024, 1024, (b, w, h) => { b.fillStyle = '#000'; b.fillRect(0, 0, w, h); for (const side of [-1, 1]) { b.save(); b.translate(w / 2, 0); b.scale(side, 1); b.shadowColor = '#fff'; b.shadowBlur = 40; b.fillStyle = '#fff'; b.beginPath(); b.moveTo(110, 462); b.quadraticCurveTo(190, 408, 292, 430); b.quadraticCurveTo(240, 492, 110, 462); b.fill(); b.restore(); } });
            wear(mask, 'head');
            both((side) => { const eye = glow(look.eyes, 0.09, 0.7); eye.scale.set(0.12, 0.05, 1); eye.position.set(side * 0.042, 1.441, 0.15); eye.renderOrder = 6; wear(eye, 'head'); moving.push((t) => { eye.material.opacity = 0.5 + Math.sin(t * 0.9) * 0.22; }); });

            const hood = mesh(sheet(60, 30, (u, v) => { const open = 1.02, turn = open + u * (TAU - open * 2), lat = Math.min(1, v / 0.5) * Math.PI * 0.56, low = Math.max(0, (v - 0.5) / 0.5), r = Math.sin(lat) * 0.142 * (1 - low * 0.12) + low ** 2 * 0.05, peak = Math.max(0, 1 - v * 3) * 0.05; return [Math.sin(turn) * r * 0.98, 1.425 + Math.cos(lat) * 0.158 - low * 0.15 + peak, Math.cos(turn) * r * 1.02 + peak * 0.6]; }), toon(leafCloth(look.dark, 'rgba(150,200,120,.25)'), { both: true, shade })); wear(hood, 'head');
            antlers();
            cloak(1.02, 0.62, 0);
            const book = new THREE.Group(), cover = drawn(512, 640, (b, w, h) => { wash(b, w, h, [[0, '#17593c'], [1, '#0a3022']]); stroke(b, GOLD, 14, () => b.rect(22, 22, w - 44, h - 44)); stroke(b, PALE, 4, () => b.rect(44, 44, w - 88, h - 88)); emblem(b, 'guardian', w / 2, h / 2, 150, '#c8ffe2', { glow: 40 }); });
            const block = mesh(new THREE.BoxGeometry(0.235, 0.3, 0.035), toon(cover, { shade: '#4d8d70' })), pages = mesh(new THREE.BoxGeometry(0.224, 0.29, 0.026), toon(drawn(8, 64, (b, w, h) => { for (let i = 0; i < h; i++) { b.fillStyle = i % 3 ? '#fff5d2' : '#d8c99a'; b.fillRect(0, i, w, 1); } }), { shade: '#c9b98a' })); pages.position.x = 0.012; book.add(block, pages); book.rotation.x = -0.12;
            const bookLight = glow(light, 0.5, 0.35); bookLight.position.z = 0.05; book.add(bookLight);
            float(book, 'leftHand', 0, 0.005, -0.045, true);
        },

        warrior() {
            // Armour grown rather than made, and a spear.
            both((side) => {
                for (let i = 0; i < 4; i++) { const plate = mesh(leaf(0.075 - i * 0.008, 0.19 - i * 0.018, { out: 0.075, cup: 0.035, curl: 0.01, top: 0.7 }), toon(i % 2 ? pale : dark, { both: true, shade })), holder = new THREE.Group(); holder.add(plate); plate.position.set(0, 0.052 - i * 0.026, 0.012 + i * 0.007); holder.position.set(side * (0.098 + i * 0.012), 1.272, -0.004); holder.rotation.y = side * Math.PI / 2; wear(holder, 'upperChest', broad); }
                for (let i = 0; i < 2; i++) { const thorn = mesh(new THREE.ConeGeometry(0.012, 0.1 - i * 0.02, 8), gold); thorn.position.set(side * (0.115 + i * 0.034), 1.325 - i * 0.022, -0.01); thorn.rotation.z = side * (-0.5 - i * 0.4); wear(thorn, 'upperChest', broad); }
                const name = side > 0 ? 'leftLowerArm' : 'rightLowerArm'; for (let i = 0; i < 3; i++) { const guard = mesh(sheet(30, 8, (u, v) => { const turn = u * TAU, r = mix(0.042, 0.05 - i * 0.002, v); return [side * (0.33 + i * 0.062 + v * 0.07), 1.236 + Math.cos(turn) * r, Math.sin(turn) * r * side]; }), toon(around(i % 2 ? pale : dark, 3, 0), { both: true, shade })); wear(guard, name, 1, reach); }
            });
            const plate = drawn(1024, 1024, (b, w, h) => { wash(b, w, h, [[0, '#0f6f4e'], [0.55, '#0a4a36'], [1, '#062a20']]); for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) { const px = (x + (y % 2) * 0.5) * 92, py = 130 + y * 104; b.fillStyle = `rgba(${60 + y * 6},${190 - y * 8},120,.42)`; b.beginPath(); b.moveTo(px - 50, py); b.quadraticCurveTo(px - 40, py + 70, px, py + 112); b.quadraticCurveTo(px + 40, py + 70, px + 50, py); b.fill(); stroke(b, 'rgba(220,255,150,.4)', 3, () => { b.moveTo(px - 50, py); b.quadraticCurveTo(px - 40, py + 70, px, py + 112); b.quadraticCurveTo(px + 40, py + 70, px + 50, py); }); } for (const y of [14, h - 14]) { b.fillStyle = GOLD; b.fillRect(0, y - 14, w, 28); } b.translate(w / 2, h * 0.3); b.scale(0.64, 1); emblem(b, 'warrior', 0, 0, 125, '#e6ff8a', { glow: 40 }); });
            fitted(plate, 0.012, '#3f8f74');
            const spear = new THREE.Group(), shaft = mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 1.98, 12), toon(drawn(16, 512, (b, w, h) => { wash(b, w, h, [[0, '#0f6f4e'], [1, '#063226']]); b.fillStyle = GOLD; for (let i = 0; i < 9; i++) b.fillRect(0, i * 58 + 10, w, 9); }), { shade: '#3f8f74' })); shaft.position.y = 1; spear.add(shaft);
            const blade = mesh(sheet(8, 20, (u, v) => { const wide = 0.046 * Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.8 * (v < 0.7 ? 1 : 0.9); return [(u * 2 - 1) * wide, 2.34 - v * 0.4, 0.007 * (1 - Math.abs(u * 2 - 1))]; }), toon(drawn(128, 256, (b, w, h) => { wash(b, w, h, [[0, '#fbffd8'], [0.6, '#d8ff5e'], [1, '#4fae5a']]); stroke(b, '#5b8a2c', 6, () => { b.moveTo(w / 2, 0); b.lineTo(w / 2, h); }); }), { both: true, shade: '#a0c850' })); blade.material[0].emissive = colour('#bfff40'); blade.material[0].emissiveIntensity = 0.4; spear.add(blade);
            both((side) => { for (let i = 0; i < 2; i++) { const barb = mesh(leaf(0.018, 0.14 - i * 0.04, { out: 0.01, cup: 0.004 }), gold); barb.position.y = 1.97 - i * 0.03; barb.rotation.z = side * (2.2 - i * 0.5); spear.add(barb); } }); const edge = glow(light, 0.5, 0.5); edge.position.y = 2.15; spear.add(edge);
            for (let i = 0; i < 2; i++) { const flag = mesh(leaf(0.022, 0.34 - i * 0.06, { out: 0.03, curl: 0.05 }), toon(i ? pale : dark, { both: true, shade })); flag.position.set(0, 1.92, -0.01); flag.rotation.y = Math.PI + i * 0.7; spear.add(flag); moving.push((t) => { flag.rotation.x = 0.2 + Math.sin(t * 1.4 + i) * 0.12; }); }
            const foot = mesh(new THREE.ConeGeometry(0.017, 0.075, 12), gold); foot.rotation.x = Math.PI; foot.position.y = 0.036; spear.add(foot);
            for (const y of [1.52, 1.62]) { const wrap = mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.035, 12), gold); wrap.position.y = y + 0.05; spear.add(wrap); }
            gripped(spear, 1, true);

            // Her mask has been pushed up: everyone here knows her face.
            const war = mesh(sheet(30, 24, (u, v) => { const turn = (u - 0.5) * 2.3, wide = 0.1 * mix(1, 0.42, Math.max(0, v - 0.35) ** 1.3 * 1.8); return [Math.sin(turn) * wide, 0.075 - v * 0.15, Math.cos(turn) * 0.09 - 0.05]; }), toon(drawn(512, 512, (b, w, h) => { wash(b, w, h, [[0, '#1b7a58'], [1, '#06281f']]); for (const side of [-1, 1]) { b.save(); b.translate(w / 2, 0); b.scale(side, 1); b.shadowColor = light; b.shadowBlur = 20; b.fillStyle = '#e6ff6a'; b.beginPath(); b.moveTo(40, 235); b.lineTo(190, 165); b.lineTo(150, 245); b.fill(); b.shadowBlur = 0; b.fillStyle = '#fff4cf'; for (let i = 0; i < 4; i++) { b.beginPath(); b.moveTo(10 + i * 40, 372 - i * 9); b.lineTo(44 + i * 40, 366 - i * 9); b.lineTo(27 + i * 40, 420 - i * 9); b.fill(); } stroke(b, GOLD, 11, () => { b.moveTo(20, 130); b.quadraticCurveTo(130, 80, 230, 130); b.moveTo(10, 355); b.quadraticCurveTo(110, 350, 200, 300); }); b.restore(); } stroke(b, GOLD, 18, () => b.rect(0, 0, w, h)); }), { both: true, shade: '#3f8f74' })), pushed = new THREE.Group(); pushed.add(war); both((side) => { const horn = mesh(new THREE.ConeGeometry(0.012, 0.1, 10), gold); horn.position.set(side * 0.05, 0.1, 0); horn.rotation.z = side * -0.4; pushed.add(horn); }); pushed.position.set(0.062, 1.51, 0.075); pushed.rotation.set(-0.62, 0.5, -0.32, 'YXZ'); pushed.scale.setScalar(0.8); wear(pushed, 'head');
            cloak(0.8, 0.36, 0);
        },

        leader() {
            // Half a face of gold, and a crown that is still growing.
            const front = drawn(1024, 512, (b, w, h) => {
                b.clearRect(0, 0, w, h);
                const half = () => { b.moveTo(0, 170); b.bezierCurveTo(50, 60, 90, 20, 60, -60); b.bezierCurveTo(170, 40, 330, 60, 470, 10); b.bezierCurveTo(430, 110, 420, 190, 360, 300); b.bezierCurveTo(280, 390, 120, 370, 60, 310); b.quadraticCurveTo(20, 340, 0, 420); };
                b.translate(w / 2, 70);
                for (const side of [-1, 1]) { b.save(); b.scale(side, 1); b.beginPath(); half(); b.closePath(); b.moveTo(118, 228); b.bezierCurveTo(150, 150, 280, 140, 340, 196); b.bezierCurveTo(300, 292, 160, 300, 118, 228); const fade = b.createLinearGradient(0, -60, 0, 400); for (const [at, c] of [[0, '#fff8d2'], [0.4, '#f0c65c'], [0.75, '#b98328'], [1, '#f5dc92']]) fade.addColorStop(at, c); b.fillStyle = fade; b.fill('evenodd'); b.restore(); }
                for (const side of [-1, 1]) { b.save(); b.scale(side, 1); stroke(b, '#fffbe4', 6, () => { b.moveTo(112, 226); b.bezierCurveTo(146, 140, 284, 130, 350, 194); }); stroke(b, '#7a5518', 5, () => { b.moveTo(20, 150); b.bezierCurveTo(90, 100, 200, 110, 400, 60); b.moveTo(60, 60); b.quadraticCurveTo(200, 100, 420, 40); b.moveTo(110, 320); b.quadraticCurveTo(230, 350, 350, 270); }); b.restore(); }
                b.shadowColor = light; b.shadowBlur = 30; b.fillStyle = '#fffbe0'; b.beginPath(); b.moveTo(0, 60); b.lineTo(22, 110); b.lineTo(0, 165); b.lineTo(-22, 110); b.fill();
            });
            const skin = toon(front, { both: true, clear: true, shade: '#c79a55', much: 0.7, rim: '#fff2b0' }), mask = mesh(sheet(50, 20, (u, v) => { const turn = (u - 0.5) * 1.66; return [Math.sin(turn) * 0.108, 1.459 - v * 0.092, Math.cos(turn) * 0.113 + 0.011]; }), skin); mask.renderOrder = 3; wear(mask, 'head');
            const crown = new THREE.Group();
            for (let i = 0; i < 7; i++) {
                const turn = (i - 3) * 0.4, high = 0.3 - Math.abs(i - 3) * 0.035, x = Math.sin(turn), z = Math.cos(turn), way = new THREE.CatmullRomCurve3([[x * 0.1, 0, z * 0.07], [x * 0.15, high * 0.35, z * 0.05], [x * 0.135, high * 0.7, z * 0.02], [x * 0.19, high, 0]].map((q) => new THREE.Vector3(...q)));
                crown.add(mesh(new THREE.TubeGeometry(way, 24, 0.0075, 8), gold)); const bud = mesh(new THREE.OctahedronGeometry(0.015), gem), tip = way.getPoint(1), warm = glow(light, 0.13, 0.75); bud.scale.y = 1.7; bud.position.copy(tip); warm.position.copy(tip); crown.add(bud, warm);
                for (let k = 0; k < 4; k++) { const at = way.getPoint(0.3 + k * 0.18), one = mesh(leaf(0.011, 0.05 - k * 0.005, { out: 0.01, cup: 0.004 }), k % 2 ? gold : toon(dark, { both: true, shade, line: 0.0007 })); one.position.copy(at); one.rotation.set(0, turn, (k % 2 ? 1 : -1) * 2.1, 'YXZ'); crown.add(one); }
                moving.push((t) => { warm.scale.setScalar(0.12 + Math.sin(t * 1.6 + i) * 0.03); });
            }
            const band = mesh(new THREE.TorusGeometry(0.117, 0.008, 10, 70), gold); band.rotation.x = Math.PI / 2; band.scale.y = 1.05; crown.add(band); crown.position.set(0, 1.525, -0.01); crown.rotation.x = -0.08; wear(crown, 'head');
            cloak(1.28, 0.62, 0.75);
            both((side) => { const seed = held2(side); for (let i = 0; i < 7; i++) { const turn = i / 7 * TAU, one = mesh(leaf(0.01, 0.05, { out: 0.02 }), gold); one.position.set(Math.sin(turn) * 0.034, 0, Math.cos(turn) * 0.034); one.rotation.set(-0.9, turn, 0, 'YXZ'); seed.add(one); } moving.push((t) => { seed.rotation.y = t * 0.6 * side; }); });
        },
    };

    /* ---- the pieces they share ---- */

    // Follows a hand, or the space between both, without turning with it.
    function float(thing, name, x, y, z, middle = false) {
        body.parent.add(thing);
        thing.scale.setScalar(grown);
        moving.push((t) => { const at = spot(bone(name)); if (middle) at.lerp(spot(bone('rightHand')), 0.5); body.parent.worldToLocal(at); thing.position.set(at.x + (middle ? 0 : x), at.y + y + Math.sin(t * 1.4) * 0.004, at.z + z); });
        return thing;
    }

    // Held properly, in the palm. Something long stands on the floor.
    function gripped(thing, side, stands) {
        const l = side > 0 ? 'left' : 'right', along = new THREE.Vector3(), across = new THREE.Vector3();
        body.parent.add(thing);
        thing.scale.setScalar(grown);

        moving.push(() => {
            const at = body.parent.worldToLocal(spot(bone(`${l}Hand`))), knuckle = body.parent.worldToLocal(spot(bone(`${l}MiddleProximal`)));
            along.copy(knuckle).sub(at).normalize();
            across.copy(body.parent.worldToLocal(spot(bone(`${l}IndexProximal`)))).sub(body.parent.worldToLocal(spot(bone(`${l}LittleProximal`)))).normalize();
            at.lerp(knuckle, 0.9).addScaledVector(along.cross(across).normalize(), side * 0.022 * grown);
            thing.position.set(at.x, stands ? -0.482 * grown : at.y, at.z);
        });
    }

    function held(core, size) {
        const orb = new THREE.Group(), warm = glow(light, size, 0.6);
        orb.add(core, warm);
        orb.userData.warm = warm;
        moving.push((t) => { warm.scale.setScalar(size + Math.sin(t * 2.2) * 0.02); });
        return float(orb, 'leftHand', 0, 0.09, 0.045, true);
    }

    function held2(side) {
        const orb = new THREE.Group();
        orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff8d8', toneMapped: false })), glow(light, 0.3, 0.7));
        return float(orb, side > 0 ? 'leftHand' : 'rightHand', side * 0.03, 0.09, 0.07);
    }

    // A copy of one of their own hands, for those with arms to spare.
    function handOf(side) {
        const wanted = new Set(), root = bone(side > 0 ? 'leftHand' : 'rightHand'), out = new THREE.Group(), at = spot(root), p = new THREE.Vector3();
        root.traverse((one) => wanted.add(one.name));
        body.traverse((one) => {
            if (!one.isSkinnedMesh || !/Body.*SKIN/.test([].concat(one.material)[0].name)) return;

            const { position, uv, skinIndex, skinWeight } = one.geometry.attributes, order = one.geometry.index, spots = [], maps = [], names = one.skeleton.bones.map((b) => wanted.has(b.name));
            const mine = (i) => { let sum = 0; for (let k = 0; k < 4; k++) if (names[skinIndex.getComponent(i, k)]) sum += skinWeight.getComponent(i, k); return sum > 0.5; };
            for (let i = 0; i < order.count; i += 3) { const three = [0, 1, 2].map((k) => order.getX(i + k)); if (!three.every(mine)) continue; for (const v of three) { p.fromBufferAttribute(position, v); one.localToWorld(p).sub(at); spots.push(p.x, p.y, p.z); maps.push(uv.getX(v), uv.getY(v)); } }
            const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); shape.setAttribute('uv', new THREE.Float32BufferAttribute(maps, 2)); shape.computeVertexNormals();
            const map = [].concat(one.material)[0].map.clone(); map.needsUpdate = true;
            out.add(mesh(shape, toon(map, { shade: '#93cdb2', line: 0.0008 })));
        });
        return out;
    }

    function pins(stoneSkin) {
        both((side) => {
            for (let i = 0; i < 4; i++) { const one = mesh(leaf(0.012, 0.066 - i * 0.006, { out: 0.012, cup: 0.005, curl: 0.004 }), gold); one.position.set(side * 0.083, 1.478, 0.045); one.rotation.set(0.1, side * 0.95, side * (0.5 + i * 0.62), 'YXZ'); wear(one, 'head'); }
            const stone = mesh(new THREE.SphereGeometry(0.0105, 18, 12), stoneSkin); stone.position.set(side * 0.088, 1.478, 0.052); wear(stone, 'head');
            for (let i = 0; i < 3; i++) { const bead = mesh(new THREE.OctahedronGeometry(0.0062 - i * 0.0009), i === 1 ? gold : stoneSkin); bead.scale.y = 1.7; bead.position.set(side * 0.092, 1.452 - i * 0.021, 0.056); wear(bead, 'head'); }
        });
    }

    function antlers() {
        const wood = toon(drawn(64, 512, (b, w, h) => { wash(b, w, h, [[0, '#7a6a3c'], [0.5, '#c9b878'], [1, '#fff3c4']], false); folds(b, w, h, 12, 'rgba(70,50,20,.35)', 'rgba(255,250,220,.3)'); }), { shade: '#8f8a5c' });
        const limb = (side, points, thick) => { const way = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x * side, y, z))), shape = new THREE.TubeGeometry(way, 26, thick, 9), p = shape.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const v = Math.floor(i / 10) / 26; way.getPointAt(Math.min(1, v), c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(1.15 - v * 0.95).add(c); p.setXYZ(i, q.x, q.y, q.z); } shape.computeVertexNormals(); const one = mesh(shape, wood); wear(one, 'head'); return one; };
        both((side) => {
            limb(side, [[0.05, 1.56, 0.02], [0.13, 1.68, -0.01], [0.24, 1.78, 0], [0.27, 1.96, 0.05]], 0.0165);
            limb(side, [[0.16, 1.71, -0.005], [0.27, 1.74, 0.04], [0.37, 1.86, 0.05]], 0.012);
            limb(side, [[0.24, 1.79, 0], [0.19, 1.88, 0.03], [0.17, 2.0, 0.02]], 0.0105);
            limb(side, [[0.09, 1.62, 0.01], [0.1, 1.7, 0.07], [0.08, 1.78, 0.1]], 0.0095);
            const tome = new THREE.Group(), box = mesh(new THREE.BoxGeometry(0.07, 0.095, 0.02), toon(drawn(128, 160, (b, w, h) => { wash(b, w, h, side > 0 ? [[0, '#d8ae4a'], [1, '#8a6420']] : [[0, '#2f8a62'], [1, '#0c3f2c']]); stroke(b, PALE, 6, () => b.rect(8, 8, w - 16, h - 16)); emblem(b, 'guardian', w / 2, h / 2, 40, PALE, { ring: false }); }), { shade: '#8f9a6c' })); tome.add(box, glow(light, 0.2, 0.4)); tome.position.set(side * 0.3, 1.93, 0.05); wear(tome, 'head');
            for (let i = 0; i < 4; i++) { const moss = mesh(leaf(0.013, 0.11 + (i % 2) * 0.05, { out: 0.012, curl: 0.02 }), toon(i % 2 ? dark : pale, { both: true, shade, line: 0.0007 })); moss.position.set(side * (0.14 + i * 0.045), 1.70 + i * 0.03, 0.005); moss.rotation.y = i; wear(moss, 'head'); }
            moving.push((t) => { tome.rotation.set(0.1, Math.sin(t * 0.5 + side) * 0.6, Math.sin(t + side) * 0.12); });
        });
    }

    function cloak(down, wide, train) {
        const cloth = mesh(sheet(110, 34, (u, v) => { const open = 1.25 - v * 0.2, turn = open + u * (TAU - open * 2), back = Math.max(0, -Math.cos(turn)), r = mix(0.075, 0.13 + wide * 0.62, v ** 0.75) * (1 + 0.07 * v * Math.cos(turn * 12)), floor = Math.max(-0.42, 1.27 - v * (down + 0.32)); return [Math.sin(turn) * r * 1.12, v < 0.12 ? 1.285 - v * 0.6 : floor + 0.04, Math.cos(turn) * r * 0.8 - 0.03 - train * back * v ** 3]; }), toon(roundCloth(kind === 'leader' ? [[0, '#e9cf86'], [0.12, '#fff7da'], [0.5, '#ffffff'], [1, '#e6f7dc']] : look.dark, { hem: 0.1, many: 18, stars: 90, kind }), { both: true, shade }));
        wear(cloth, 'upperChest', mix(1, broad, 0.8));
        moving.push((t) => { cloth.rotation.x = Math.sin(t * 0.8) * 0.008; });
    }

    own[kind]();

    /* ---- the emblem ---- */

    const paint = (part) => drawn(1024, 1024, (b, w) => { emblem(b, kind, w / 2, w / 2, w * 0.45, light, { ring: part === 'ring', glyph: part === 'glyph', glow: 34 }); emblem(b, kind, w / 2, w / 2, w * 0.45, '#ffffff', { ring: part === 'ring', glyph: part === 'glyph' }); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = 0.45; b.fillStyle = light; b.fillRect(0, 0, w, w); });
    const outer = paint('ring'), inner = paint('glyph'), sign = new THREE.Group(), high = { medic: 1.84, resource: 1.8, priestess: 1.62, law: 1.62, guardian: 1.7, warrior: 1.62, leader: 1.74 }[kind], big = { medic: 0.5, guardian: 0.8, leader: 0.72, priestess: 0.86, law: 0.86, warrior: 0.8, resource: 0.62 }[kind];
    const wheel = new THREE.Mesh(new THREE.PlaneGeometry(big, big), lit(outer)), mark = new THREE.Mesh(new THREE.PlaneGeometry(big, big), lit(inner)), aura = glow(light, big * 1.9, 0.3);
    aura.position.z = -0.03; wheel.renderOrder = mark.renderOrder = 1; sign.add(aura, wheel, mark);
    sign.position.set(0, high * grown, -0.34);
    body.parent.add(sign);
    moving.push((t) => { wheel.rotation.z = kind === 'priestess' || kind === 'law' ? Math.sin(t * 0.3) * 0.06 : t * 0.16; const beat = 0.88 + Math.sin(t * 1.1) * 0.12; wheel.material.opacity = beat; mark.material.opacity = 0.86 + Math.sin(t * 1.1 + 1) * 0.14; aura.material.opacity = 0.2 + beat * 0.1; sign.position.y = high * grown + Math.sin(t * 0.9) * 0.012; });

    // And the same again on the floor, turning slowly.
    const below = new THREE.Group(), wide = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), lit(outer, { opacity: 0.7 })), spin = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), lit(outer, { opacity: 0.4 }));
    below.add(wide, spin); below.rotation.x = -Math.PI / 2; below.position.y = -0.485 * grown;
    body.parent.add(below);
    moving.push((t) => { wide.rotation.z = t * 0.1; spin.rotation.z = -t * 0.17; wide.material.opacity = 0.5 + Math.sin(t * 1.1) * 0.2; });

    return { step(t) { body.updateWorldMatrix(true, true); for (const move of moving) move(t); }, high: grown };
}


/* ---------------- how they stand ---------------- */

const THUMB = [0.35, 0.7, 0.7];

export function pose(vrm, kind, t) {
    // The two kinds of file count their angles from opposite sides.
    const flip = vrm.meta.metaVersion === '0' ? 1 : -1, arms = ARMS[kind], breath = Math.sin(t * 1.3) * 0.5;
    const at = (name, x, y, z) => vrm.humanoid.getNormalizedBoneNode(name)?.rotation.set(flip * x, y, flip * z);

    for (const side of [-1, 1]) {
        const l = side > 0 ? 'left' : 'right', q = arms[l] ?? arms.both, curl = arms.fist === l ? 1.25 : 0.16;
        at(`${l}UpperArm`, q[0] + breath * 0.012, side * q[1], side * q[2]);
        at(`${l}LowerArm`, q[3], side * q[4], side * q[5]);
        at(`${l}Hand`, q[6], side * q[7], side * q[8]);
        at(`${l}Shoulder`, 0, 0, side * 0.04);
        for (const [n, name] of ['Index', 'Middle', 'Ring', 'Little'].entries()) for (const part of ['Proximal', 'Intermediate', 'Distal']) at(`${l}${name}${part}`, 0, 0, side * (curl + (curl < 1 ? n * 0.06 : 0)));
        if (curl > 1) { at(`${l}ThumbMetacarpal`, 0, side * THUMB[0], 0); at(`${l}ThumbProximal`, 0, side * THUMB[1], 0); at(`${l}ThumbDistal`, 0, side * THUMB[2], 0); }
        at(`${l}UpperLeg`, side > 0 ? 0.04 : -0.1, 0, 0);
        at(`${l}Foot`, 0.6, 0, 0);
    }

    vrm.humanoid.getRawBoneNode('head').scale.setScalar(0.94);
    at('spine', 0.02 + breath * 0.008, 0, 0);
    at('chest', -0.02 + breath * 0.012, 0, 0);
    at('neck', 0.05, Math.sin(t * 0.4) * 0.05, 0);
    at('head', (kind === 'priestess' ? 0.12 : 0.04) + Math.sin(t * 0.5) * 0.015, Math.sin(t * 0.4) * 0.07, Math.sin(t * 0.33) * 0.03);

    const blink = (t + kind.length) % 4.6;
    vrm.expressionManager.setValue('blink', kind === 'priestess' ? 1 : blink < 0.16 ? Math.sin(blink / 0.16 * Math.PI) : 0);
    vrm.expressionManager.setValue('relaxed', { medic: 0.35, resource: 0.5 }[kind] ?? 0);
    vrm.expressionManager.setValue('angry', kind === 'warrior' ? 0.25 : 0);
}
