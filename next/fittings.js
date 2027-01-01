/* ============================================================
   What rooms are fitted out with: floors, tiles, windows, books and jars,
   and the way that a room looks at you. The hospital and the chapel are both
   made of these.
   ============================================================ */

import * as THREE from 'three';
import { quality } from './quality.js';
import { discard, drawn, ease } from './stage.js';

const TAU = Math.PI * 2;

/* ---------------- things to cover a wall with ---------------- */

/* Two sorts of stone, laid corner to corner, with veins in both. */
export const chequers = (roll, light, dark, repeat, { gap = 'rgba(30, 40, 34, .5)' } = {}) => drawn(1024, 1024, (b, w) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const s = w / 4, x = i * s, y = j * s;
        b.save(); b.beginPath(); b.rect(x, y, s, s); b.clip();
        b.fillStyle = (i + j) % 2 ? light : dark; b.fillRect(x, y, s, s);
        for (let n = 0; n < 26; n++) { const a = x + roll() * s, c = y + roll() * s, r = 14 + roll() * 60, fade = b.createRadialGradient(a, c, 0, a, c, r); fade.addColorStop(0, n % 2 ? 'rgba(255, 255, 255, .10)' : 'rgba(0, 20, 14, .12)'); fade.addColorStop(1, 'rgba(0, 0, 0, 0)'); b.fillStyle = fade; b.fillRect(x, y, s, s); }
        b.strokeStyle = (i + j) % 2 ? 'rgba(120, 130, 112, .4)' : 'rgba(190, 220, 200, .3)';
        for (let n = 0; n < 4; n++) { b.lineWidth = 0.8 + roll() * 1.8; b.beginPath(); let a = x + roll() * s, c = y; b.moveTo(a, c); for (let k = 0; k < 7; k++) { a += (roll() - 0.5) * 66; c += s / 6; b.lineTo(a, c); } b.stroke(); }
        b.restore();
        b.strokeStyle = gap; b.lineWidth = 3; b.strokeRect(x, y, s, s);
    }
}, { repeat });

/* Glazed tiles, none of them quite the same, with a border along the top. */
export const glazed = (roll, hue, repeat) => drawn(512, 512, (b, w, h) => {
    b.fillStyle = '#d9d2b8'; b.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const s = w / 8, x = i * s + 2, y = j * s + 2, l = 26 + roll() * 9 + (j < 1 ? 26 : 0), fade = b.createLinearGradient(x, y, x + s, y + s); fade.addColorStop(0, `hsl(${hue + roll() * 10}, 38%, ${l + 13}%)`); fade.addColorStop(0.4, `hsl(${hue}, 42%, ${l}%)`); fade.addColorStop(1, `hsl(${hue}, 46%, ${l - 6}%)`); b.fillStyle = fade; b.fillRect(x, y, s - 4, s - 4); b.fillStyle = 'rgba(255, 255, 255, .2)'; b.fillRect(x + 5, y + 5, s * 0.36, 3);
        if (j === 0) { b.strokeStyle = '#2f6a55'; b.lineWidth = 3.4; b.beginPath(); b.arc(x + s / 2 - 2, y + s / 2 + 2, s * 0.22, 0, Math.PI); b.moveTo(x + s / 2 - 2, y + s * 0.7); b.quadraticCurveTo(x + s * 0.32, y + s * 0.3, x + s / 2 - 2, y + s * 0.18); b.quadraticCurveTo(x + s * 0.66, y + s * 0.3, x + s / 2 - 2, y + s * 0.7); b.stroke(); } }
}, { repeat });

export const planks = (roll, hue, repeat) => drawn(512, 512, (b, w, h) => {
    for (let i = 0; i < 6; i++) { const x = i * w / 6, l = 26 + roll() * 9; b.fillStyle = `hsl(${hue}, 42%, ${l}%)`; b.fillRect(x, 0, w / 6, h); for (let n = 0; n < 40; n++) { b.strokeStyle = `hsla(${hue - 4}, 50%, ${l - 12 + roll() * 20}%, .4)`; b.lineWidth = 0.6 + roll() * 1.6; b.beginPath(); const a = x + roll() * w / 6; b.moveTo(a, 0); b.bezierCurveTo(a + (roll() - 0.5) * 16, h * 0.3, a + (roll() - 0.5) * 16, h * 0.6, a, h); b.stroke(); } b.fillStyle = 'rgba(0, 0, 0, .5)'; b.fillRect(x, 0, 3, h); }
}, { repeat });

/* Old plaster, a little darker towards the top. */
export const plaster = (roll, tone, repeat = [1, 1]) => drawn(512, 512, (b, w, h) => {
    b.fillStyle = tone; b.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = roll() * w, y = roll() * h, r = 10 + roll() * 70, fade = b.createRadialGradient(x, y, 0, x, y, r); fade.addColorStop(0, i % 2 ? 'rgba(255, 255, 240, .07)' : 'rgba(80, 70, 40, .06)'); fade.addColorStop(1, 'rgba(0, 0, 0, 0)'); b.fillStyle = fade; b.fillRect(x - r, y - r, r * 2, r * 2); }
}, { repeat });

/* An evening with a garden in it, seen through small panes. */
export const outlook = (roll, { sky = ['#4f9a94', '#ffe2a6'], leaf = 128, across = 4, down = 7, lead = '#3f5a4c' } = {}) => drawn(384, 640, (b, w, h) => {
    const fade = b.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, sky[0]); fade.addColorStop(0.72, sky[1]); fade.addColorStop(1, sky[1]); b.fillStyle = fade; b.fillRect(0, 0, w, h);
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 90; i++) { const x = roll() * w, y = h * (0.62 + layer * 0.12) + roll() * h * 0.3, r = 12 + roll() * 34; b.fillStyle = `hsla(${leaf + roll() * 26}, ${20 + layer * 7}%, ${58 - layer * 12 + roll() * 9}%, .7)`; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); }
    b.strokeStyle = lead; b.lineWidth = 7;
    for (let i = 0; i <= across; i++) { b.beginPath(); b.moveTo(i * w / across, 0); b.lineTo(i * w / across, h); b.stroke(); }
    for (let i = 0; i <= down; i++) { b.beginPath(); b.moveTo(0, i * h / down); b.lineTo(w, i * h / down); b.stroke(); }
});


/* ---------------- shapes ---------------- */

const outline = (wide, tall) => { const shape = new THREE.Shape(), r = wide / 2; shape.moveTo(-r, 0); shape.lineTo(-r, tall - r); shape.absarc(0, tall - r, r, Math.PI, 0, true); shape.lineTo(r, 0); shape.closePath(); return shape; };

/* A flat arch, with a picture stretched over it. */
export function arched(wide, tall) {
    const shape = new THREE.ShapeGeometry(outline(wide, tall), 20), p = shape.attributes.position, uv = shape.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / wide + 0.5, p.getY(i) / tall);
    return shape;
}

/* And the stone round the outside of one. */
export function surround(wide, tall, thick = 0.18, deep = 0.22) {
    const shape = outline(wide + thick * 2, tall + thick);
    shape.holes.push(outline(wide, tall));
    return new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 18 });
}

/* A leaf that goes up, and thinks better of it. */
export function frond(wide, long) {
    const shape = new THREE.PlaneGeometry(1, 1, 4, 12), p = shape.attributes.position, tone = new Float32Array(p.count * 3);

    for (let i = 0; i < p.count; i++) {
        const v = p.getY(i) + 0.5, side = p.getX(i) * 2, bend = v * v * 1.75, across = Math.sin(Math.PI * (0.06 + v * 0.93)) ** 0.75;
        p.setXYZ(i, side * wide / 2 * across, long * Math.sin(bend) / 1.75 * 1.1 + v * long * 0.12 - Math.abs(side) * -0.02, long * (1 - Math.cos(bend)) / 1.75 * 0.95);
        tone.fill(0.62 + 0.4 * v - (Math.abs(side) < 0.3 ? -0.16 : 0.05), i * 3, i * 3 + 3);
    }

    shape.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    shape.computeVertexNormals();
    return shape;
}

export const turned = (points, round = 20) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), round);


/* ---------------- things to put on a shelf ---------------- */

const CLOTH = ['#7a2f3a', '#2f5a7a', '#3a7a52', '#b98a3a', '#5a3f7a', '#a85a34', '#2f6a68', '#8a7a5a'];

/* A row of books, standing up more or less. Gives back how far along it got. */
export function row(build, skin, roll, [x, y, z], long, { turn = 0, tall = 0.3, deep = 0.2, lean = 0.12, tones = CLOTH } = {}) {
    let at = 0;

    while (at < long) {
        const wide = 0.03 + roll() * 0.045, high = tall * (0.72 + roll() * 0.3), tip = roll() > 0.86 ? (roll() - 0.5) * lean * 3 : 0, s = Math.sin(turn), c = Math.cos(turn), k = at + wide / 2;
        build.box(skin, wide * 0.94, high, deep * (0.8 + roll() * 0.2), [x + c * k, y + high / 2, z - s * k], { turn, lean: tip, tint: tones[Math.floor(roll() * tones.length)] });
        at += wide + Math.abs(tip) * high * 0.5;
        if (roll() > 0.93) at += 0.08;
    }
}

/* A pile of them. */
export function heap(build, skin, roll, [x, y, z], many, size = 0.34, tones = CLOTH) {
    for (let i = 0; i < many; i++) { const thick = 0.045 + roll() * 0.05; build.box(skin, size * (0.8 + roll() * 0.3), thick, size * 0.74, [x + (roll() - 0.5) * 0.05, y + thick / 2, z + (roll() - 0.5) * 0.05], { turn: roll() * 0.9 - 0.4, tint: tones[Math.floor(roll() * tones.length)] }); y += thick; }
    return y;
}


/* ---------------- the way a room looks at you ---------------- */

/* Everything that a place has to have. `views` are where to stand and what to
   look at, by name, with an extra one for tall screens. `alive` runs every frame. */
export function view({ scene, exposure = 1, views, first, fov = 42, ready = Promise.resolve(), alive, cue = () => {}, sun = null, more = {} }) {
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 120), base = new THREE.Vector3(), aim = new THREE.Vector3(), to = new THREE.Vector3(), towards = new THREE.Vector3();
    let now = first, pace = 1.2, tall = false, wide = 1366, deep = 768, sway = 1, settled = 0, zoom = fov;

    function where() {
        const [a, b, c] = views[now] ?? views[first];
        to.set(...(tall && c ? c : a));
        towards.set(...b);
        zoom = tall ? views[now]?.[3] ?? fov + 12 : fov;
    }

    if (sun && quality.now.shadow) {
        sun.castShadow = true;
        sun.shadow.mapSize.setScalar(quality.now.shadow);
        sun.shadow.normalBias = 0.03;
        sun.shadow.bias = -0.0004;
        sun.shadow.autoUpdate = false;
    }

    const one = {
        scene, camera, exposure, ready, spots: () => [],

        begin() { now = first; where(); base.copy(to); aim.copy(towards); one.arrive?.(base, aim); },
        look(name, quick = 1.6) { if (views[name]) now = name; pace = quick; where(); },
        cue(name) { cue(name, one); },
        feel() {}, set() {}, hover() {},
        still(much) { sway = much; },
        resize(width, height) { wide = width; deep = height; tall = width / height < 0.8; where(); camera.fov = zoom; },

        step(dt, time) {
            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }
            camera.position.set(base.x + Math.sin(time * 0.31) * 0.03 * sway, base.y + Math.sin(time * 0.43) * 0.02 * sway, base.z);
            camera.lookAt(aim);
            if (Math.abs(camera.fov - zoom) > 0.05) { camera.fov = ease(camera.fov, zoom, pace, dt); camera.updateProjectionMatrix(); }
            camera.rotation.z += Math.sin(time * 0.37) * 0.006 * (sway - 1);
            camera.setViewOffset(wide, deep, 0, 0, wide, deep);
            camera.updateMatrixWorld();

            // Nothing that throws a shadow moves, so once or twice is enough.
            if (sun && settled < 3) { settled += 1; sun.shadow.needsUpdate = true; }

            alive(dt, time);
        },

        leave() { discard(scene); },
        ...more,
    };

    where();
    return one;
}
