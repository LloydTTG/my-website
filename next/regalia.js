/* ============================================================
   What comes with being one of the Syntis: the great wheel that turns
   behind each of them, the steps they stand on, the sashes that nobody
   has ever seen touch the floor, and the country that floats a long way
   behind that. Everything here is thick, heavy and slow on purpose.
   ============================================================ */

import * as THREE from 'three';
import { HUES, NATIONS } from './bindings.js';
import { EMBLEMS } from './emblems.js';
import { turned } from './fittings.js';
import { mason } from './mason.js';
import { quality } from './quality.js';
import { dice, drawn, glow } from './stage.js';
import { aged } from './tomes.js';

const TAU = Math.PI * 2, UP = 3.05;

/* It has been polished for a very long time, by people who were not always careful. */
const metal = (colour, more = {}) => aged(new THREE.MeshStandardMaterial({ color: colour, metalness: 0.5, roughness: 0.32, emissive: colour, emissiveIntensity: 0.12, ...more }), { much: more.roughness > 0.5 ? 1 : 0.8, grain: more.roughness > 0.5 ? 1 : 0.35, fine: 1.4 });

/* ---------------- heavy shapes ---------------- */

/* A ring with a step down on either side of it, facing you. */
const band = (radius, thick, deep, round = 96) => new THREE.LatheGeometry([[-1, -1], [-1, 0.55], [-0.66, 1], [-0.34, 1], [-0.24, 0.72], [0.24, 0.72], [0.34, 1], [0.66, 1], [1, 0.55], [1, -1], [-1, -1]].map(([x, y]) => new THREE.Vector2(radius + x * thick, y * deep)), round).rotateX(Math.PI / 2).toNonIndexed();

/* Anything cut out of a plate, with its edges taken off. */
function cut(points, deep = 0.09, bevel = 0.035) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1 }).translate(0, 0, -deep / 2);
}

/* A broad leaf, a blade, and a jewel. Each starts at nothing and points up. */
const leaf = (long, wide) => cut(Array.from({ length: 25 }, (_, i) => { const v = i < 13 ? i / 12 : (24 - i) / 12, side = i < 13 ? 1 : -1; return [side * Math.sin(Math.PI * v ** 0.8) * wide / 2, v * long]; }).slice(0, 24), 0.1, 0.03);
const blade = (long, wide) => cut([[-wide * 0.5, 0], [-wide * 0.42, long * 0.74], [0, long], [wide * 0.42, long * 0.74], [wide * 0.5, 0]], 0.06, 0.05);
const jewel = (size) => new THREE.OctahedronGeometry(size, 0).scale(0.72, 1.15, 0.5);

/* A horn, thick at one end. */
function horn(points, thick, thin = 0.12) {
    const way = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), shape = new THREE.TubeGeometry(way, 44, thick, 12), p = shape.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const v = Math.floor(i / 13) / 44; way.getPointAt(v, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(1 - (1 - thin) * v ** 1.3).add(c); p.setXYZ(i, q.x, q.y, q.z); }
    shape.computeVertexNormals();
    return shape;
}

/* ---------------- one wheel for each of them ---------------- */

/* Each of these fills two groups: `slow` turns one way, and `other` the other. */
const WHEELS = {
    /* Everything that was ever picked, going round again. */
    resource(slow, other) {
        const a = mason(slow), b = mason(other), gold = metal('#e2a83c'), green = metal('#6f8f2c', { metalness: 0.1, roughness: 0.6 }), amber = metal('#ff9a36', { metalness: 0.05, roughness: 0.25, emissiveIntensity: 0.5 });
        a.lay(gold, band(2.35, 0.2, 0.14));
        for (let i = 0; i < 24; i++) { const turn = i / 24 * TAU, big = i % 2; a.lay(big ? gold : green, leaf(big ? 1.5 : 1.02, big ? 0.52 : 0.46), [Math.sin(turn) * 2.45, Math.cos(turn) * 2.45, big ? -0.05 : 0.06], { lean: -turn }); }
        for (let i = 0; i < 12; i++) { const turn = (i + 0.5) / 12 * TAU; a.lay(amber, new THREE.SphereGeometry(0.2, 22, 16), [Math.sin(turn) * 2.35, Math.cos(turn) * 2.35, 0.17]); }
        b.lay(gold, band(1.62, 0.12, 0.1));
        for (let i = 0; i < 8; i++) { const turn = i / 8 * TAU; b.lay(green, leaf(0.62, 0.44), [Math.sin(turn) * 1.55, Math.cos(turn) * 1.55, 0.05], { lean: Math.PI - turn }); }
        a.done(); b.done();
    },

    /* Three frames, and the same on both sides of every one of them. */
    law(slow, other) {
        const a = mason(slow), b = mason(other), white = metal('#e9f4ee', { metalness: 0.05, roughness: 0.4, emissiveIntensity: 0.12 }), gold = metal('#dcb457'), jade = metal('#1c7f74', { metalness: 0.2 });
        const frame = (build, half, thick, skin, line) => { for (let i = 0; i < 4; i++) { const turn = i * Math.PI / 2, x = Math.sin(turn) * half, y = Math.cos(turn) * half; build.box(skin, half * 2 + thick, thick, 0.26, [x, y, 0], { lean: -turn }).box(line, half * 2 - thick, thick * 0.28, 0.32, [x, y, 0], { lean: -turn }); build.box(line, thick * 1.5, thick * 1.5, 0.42, [Math.sin(turn + Math.PI / 4) * half * 1.4142, Math.cos(turn + Math.PI / 4) * half * 1.4142, 0], { lean: -turn }); } };
        frame(a, 2.3, 0.42, white, gold);
        frame(b, 1.86, 0.3, jade, gold);
        for (let i = 0; i < 8; i++) { const turn = i / 8 * TAU; b.box(white, 0.6, 0.94, 0.16, [Math.sin(turn) * 3.55, Math.cos(turn) * 3.55, 0], { lean: -turn }); for (let k = 0; k < 4; k++) b.box(gold, 0.38, 0.055, 0.2, [Math.sin(turn) * (3.82 - k * 0.17), Math.cos(turn) * (3.82 - k * 0.17), 0], { lean: -turn }); }
        a.done(); b.done();
    },

    /* Books, standing guard round somebody who is standing guard over them. */
    guardian(slow, other) {
        const a = mason(slow), b = mason(other), wood = metal('#6d4f2c', { metalness: 0, roughness: 0.85, emissiveIntensity: 0.1 }), gold = metal('#cda24a'), page = metal('#efe3bd', { metalness: 0, roughness: 0.9, emissiveIntensity: 0.1 }), hides = ['#1f6a4a', '#7a4420', '#23503c', '#8a6a24'].map((c) => metal(c, { metalness: 0.05, roughness: 0.7 }));
        for (let i = 0; i < 14; i++) { const turn = i / 14 * TAU, at = (r, z = 0) => [Math.sin(turn) * r, Math.cos(turn) * r, z], how = { lean: -turn, turn: 0 }; a.box(hides[i % 4], 0.86, 1.2, 0.07, at(2.95, 0.17), how).box(hides[i % 4], 0.86, 1.2, 0.07, at(2.95, -0.17), how).box(page, 0.78, 1.12, 0.28, at(2.95), how).box(gold, 0.5, 0.09, 0.1, at(3.22, 0.18), how).box(gold, 0.5, 0.09, 0.1, at(2.68, 0.18), how).lay(gold, jewel(0.17), at(2.95, 0.22), how); }
        b.lay(wood, band(2.02, 0.2, 0.18));
        for (let i = 0; i < 10; i++) { const turn = i / 10 * TAU; b.lay(gold, new THREE.BoxGeometry(0.2, 0.5, 0.44), [Math.sin(turn) * 2.02, Math.cos(turn) * 2.02, 0], { lean: -turn }); }
        a.done(); b.done();
    },

    /* Nine swords. She has only ever needed one of them. */
    warrior(slow, other) {
        const a = mason(slow), b = mason(other), steel = metal('#cfe6d8', { metalness: 0.55, roughness: 0.22, emissiveIntensity: 0.1 }), gold = metal('#d9b13e'), dark = metal('#12543f');
        for (let i = 0; i < 9; i++) { const turn = (i / 8 - 0.5) * 3.5, at = (r) => [Math.sin(turn) * r, Math.cos(turn) * r, -Math.abs(i - 4) * 0.05], how = { lean: -turn }; a.lay(steel, blade(2.7, 0.5), at(2.05), how).lay(gold, blade(1.9, 0.13), [...at(2.1).slice(0, 2), 0.07 - Math.abs(i - 4) * 0.05], how).box(gold, 1.05, 0.2, 0.3, at(1.98), how).box(dark, 0.17, 0.62, 0.2, at(1.62), how).lay(gold, jewel(0.17), at(1.24), how); }
        b.lay(gold, band(1.72, 0.13, 0.12));
        for (let i = 0; i < 12; i++) { const turn = i / 12 * TAU; b.lay(dark, blade(0.52, 0.34), [Math.sin(turn) * 1.8, Math.cos(turn) * 1.8, 0], { lean: -turn }); }
        a.done(); b.done();
    },

    /* A moon that is not finished yet, and a light for everybody who came. */
    priestess(slow, other) {
        const a = mason(slow), b = mason(other), pearl = metal('#eef6e6', { metalness: 0.1, roughness: 0.3, emissiveIntensity: 0.3 }), gold = metal('#dcb765'), flame = new THREE.MeshBasicMaterial({ color: '#ffeab0', fog: false });
        const moon = new THREE.Shape(); moon.absarc(0, 0, 2.95, -0.62, Math.PI + 0.62, false); moon.absarc(0, 0.62, 2.62, Math.PI + 0.86, -0.86, true);
        a.lay(pearl, new THREE.ExtrudeGeometry(moon, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3, curveSegments: 60 }), [0, 0, -0.2], { lean: Math.PI });
        b.lay(gold, band(2.1, 0.11, 0.1));
        for (let i = 0; i < 12; i++) { const turn = i / 12 * TAU, at = (r) => [Math.sin(turn) * r, Math.cos(turn) * r, 0]; b.lay(gold, new THREE.CylinderGeometry(0.2, 0.1, 0.2, 18), at(2.32), { lean: -turn }).lay(pearl, new THREE.CylinderGeometry(0.11, 0.11, 0.42, 16), at(2.6), { lean: -turn }).lay(flame, new THREE.SphereGeometry(0.1, 14, 12).scale(0.9, 1.9, 0.9), at(2.98), { lean: -turn }); }
        a.done(); b.done();
    },

    /* A crown that is much too big for anybody to wear, with all seven in it. */
    leader(slow, other) {
        const a = mason(slow), b = mason(other), gold = metal('#e8c25e'), ivory = metal('#fbf4da', { metalness: 0.05, emissiveIntensity: 0.2 });
        a.lay(gold, band(2.45, 0.24, 0.17));
        NATIONS.forEach((name, i) => { const turn = i / 7 * TAU, at = (r, z = 0) => [Math.sin(turn) * r, Math.cos(turn) * r, z], how = { lean: -turn }; a.lay(ivory, leaf(1.75, 0.92), at(2.5, -0.06), how).lay(gold, leaf(1.35, 0.56), at(2.56, 0.05), how).lay(metal(HUES[name], { metalness: 0.05, roughness: 0.12, emissiveIntensity: 0.65 }), jewel(0.36), at(2.45, 0.24), how); const half = (i + 0.5) / 7 * TAU; a.lay(gold, leaf(0.82, 0.5), [Math.sin(half) * 2.55, Math.cos(half) * 2.55, 0], { lean: -half }); });
        b.lay(ivory, band(1.72, 0.1, 0.1));
        for (let i = 0; i < 14; i++) { const turn = i / 14 * TAU; b.lay(gold, new THREE.SphereGeometry(0.13, 16, 12), [Math.sin(turn) * 1.72, Math.cos(turn) * 1.72, 0.08]); }
        a.done(); b.done();
    },
};

/* What does not turn: something heavy on both sides of the steps. */
const SIDES = {
    resource(build, side) { const gold = metal('#c98a34'), fruit = metal('#ff9a36', { metalness: 0.05, emissiveIntensity: 0.45 }); build.lay(gold, horn([[side * 2.5, 0.75, 0.5], [side * 3.3, 0.6, 0.1], [side * 3.95, 1.3, -0.4], [side * 3.7, 2.5, -0.6], [side * 3, 2.9, -0.5]], 0.62)); for (let i = 0; i < 9; i++) build.lay(i % 3 ? fruit : gold, new THREE.SphereGeometry(0.2 + (i % 4) * 0.03, 18, 14), [side * (2.32 - (i % 3) * 0.24), 0.5 + Math.floor(i / 3) * 0.24, 0.62 + (i * 5 % 7) * 0.07]); },
    law(build, side) { const white = metal('#e9f4ee', { metalness: 0.05, emissiveIntensity: 0.1 }), gold = metal('#dcb457'); build.box(white, 0.9, 5.6, 0.9, [side * 3.6, 2.8, -1.2]).box(gold, 1.12, 0.3, 1.12, [side * 3.6, 5.6, -1.2]).box(gold, 1.12, 0.3, 1.12, [side * 3.6, 0.5, -1.2]).lay(gold, jewel(0.6), [side * 3.6, 6.6, -1.2]); },
    guardian(build, side) { const wood = metal('#7a5a34', { metalness: 0, roughness: 0.9, emissiveIntensity: 0.1 }); build.lay(wood, horn([[side * 2.7, 0, -1], [side * 3.9, 2, -1.3], [side * 4.6, 4.4, -1.6], [side * 3.9, 6.9, -1.7], [side * 2.5, 8.2, -1.6]], 0.42, 0.24)); for (const [y, x, up, out] of [[3.1, 4.3, 5.1, 6], [5, 4.55, 7.4, 6.2], [6.5, 4.1, 9, 5.2]]) build.lay(wood, horn([[side * x, y, -1.5], [side * (x + (out - x) * 0.7), y + (up - y) * 0.4, -1.5], [side * out, up, -1.6]], 0.26, 0.28)); },
    warrior(build, side) { const gold = metal('#d9b13e'), dark = metal('#12543f'); build.lay(dark, cut([[-0.95, 0.3], [-1.05, 1.7], [-0.7, 2.1], [0, 2.3], [0.7, 2.1], [1.05, 1.7], [0.95, 0.3], [0, -0.65]], 0.2, 0.08), [side * 3.3, 1, -0.3], { turn: side * -0.35 }).lay(gold, cut([[-0.24, 0.3], [-0.3, 1.5], [0, 1.95], [0.3, 1.5], [0.24, 0.3], [0, -0.3]], 0.34, 0.06), [side * 3.3, 1, -0.3], { turn: side * -0.35 }); },
    priestess() {},
    leader(build, side) { const gold = metal('#e8c25e'), ivory = metal('#fbf4da', { metalness: 0.05, emissiveIntensity: 0.2 }); for (const [i, long] of [3.1, 2.4, 1.7].entries()) build.lay(i % 2 ? gold : ivory, leaf(long, 0.95 - i * 0.12), [side * (2.35 + i * 0.5), 0.3, -0.9 + i * 0.25], { lean: side * (-0.2 - i * 0.26), tip: -0.1 }); },
};

/* ---------------- what they stand on, and what is behind that ---------------- */

const falling = drawn(64, 512, (b, w, h) => { const g = b.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255, 255, 255, .85)'); g.addColorStop(0.35, 'rgba(255, 255, 255, .34)'); g.addColorStop(1, 'rgba(255, 255, 255, 0)'); b.fillStyle = g; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { b.fillStyle = `rgba(0, 0, 0, ${0.15 + (i % 3) * 0.14})`; b.fillRect((i * 23) % w, 0, 3, h); } });

/* An island with nothing under it, and light coming off the edge. */
function island(build, any, rock, top, x, y, z, big) {
    const stone = new THREE.CylinderGeometry(1, 0.08, 1.9, 22, 7), p = stone.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = (0.95 - p.getY(i)) / 1.9, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (Math.sin(a * 3 + big) * 0.14 + Math.sin(a * 7 + v * 9) * 0.1) * (0.4 + v); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    stone.computeVertexNormals();
    build.lay(rock, stone, [x, y - big * 0.95, z], { size: big }).lay(top, turned([[0.9, -0.12], [1.04, -0.04], [0.92, 0.08], [0.5, 0.17], [0, 0.2]], 26), [x, y, z], { size: big });
    for (let i = 0; i < 4; i++) { const a = any() * TAU, out = big * any() * 0.6; build.lay(top, leaf(1, 0.7), [x + Math.cos(a) * out, y + 0.1 * big, z + Math.sin(a) * out], { size: big * (0.55 + any() * 0.75), turn: any() * 3 }); }
}

const FAR = {
    resource: ['#8a5a30', '#e0a63c', '#ffd27a'], law: ['#dcefe6', '#2f9a8c', '#e4fff8'], guardian: ['#3b3a22', '#2f8a5a', '#8dffb4'], warrior: ['#2f4436', '#9ab03a', '#e6ff9a'], leader: ['#c4a85e', '#4fae86', '#ffe39a'],
};

/* `far` is whether there is any sky for the rest of it to float in. */
export function regalia(kind, { far = true } = {}) {
    if (!WHEELS[kind]) return null;

    const group = new THREE.Group(), slow = new THREE.Group(), other = new THREE.Group(), still = mason(group), any = dice(900 + kind.length * 31), light = EMBLEMS[kind].light;

    slow.position.set(0, UP, -1.75);
    other.position.set(0, UP, -1.45);
    group.add(slow, other);
    WHEELS[kind](slow, other);
    for (const side of [-1, 1]) SIDES[kind](still, side);

    /* ---- the steps ---- */

    const [rock, top, shine] = FAR[kind] ?? ['#2a4a42', '#dcb765', '#ffe7a8'], stone = metal(rock, { metalness: 0.05, roughness: 0.6, emissiveIntensity: 0.12 }), edge = new THREE.MeshBasicMaterial({ color: shine, fog: false }), lip = metal('#dcb457');
    [[2.5, 0], [2.05, 0.14], [1.6, 0.28]].forEach(([r, y]) => { still.lay(stone, turned([[r, 0], [r, 0.1], [r - 0.09, 0.14], [0, 0.14]], 72), [0, y, 0]).lay(lip, new THREE.TorusGeometry(r - 0.02, 0.03, 8, 72), [0, y + 0.115, 0], { tip: Math.PI / 2 }); });
    still.lay(edge, new THREE.TorusGeometry(1.42, 0.022, 8, 72), [0, 0.43, 0], { tip: Math.PI / 2 });

    /* ---- a country, a long way back ---- */

    const falls = [];

    if (far && quality.level !== 'low') {
        const rough = new THREE.MeshStandardMaterial({ color: rock, roughness: 0.95, flatShading: true }), green = metal(top, { metalness: 0, roughness: 0.8, emissiveIntensity: 0.22 });
        for (const [x, y, z, big] of [[-13, 7.5, -21, 2.5], [14.5, 9.5, -25, 3.1], [-22, 14, -34, 4], [23, 3.6, -30, 2.7], [8.5, 16.5, -36, 2.9], [-7.5, 18.5, -40, 3.2]]) {
            island(still, any, rough, green, x, y, z, big);
            const fall = new THREE.Mesh(new THREE.PlaneGeometry(big * 0.5, big * 4.2).translate(0, -big * 2.1, 0), new THREE.MeshBasicMaterial({ map: falling, color: shine, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
            fall.position.set(x + big * (any() - 0.5), y, z + big * 0.95);
            group.add(fall);
            falls.push(fall);
        }
    }

    still.done();

    /* ---- the sashes ---- */

    const cloth = drawn(512, 96, (b, w, h) => { const g = b.createLinearGradient(0, 0, w, 0); g.addColorStop(0, top); g.addColorStop(0.5, '#fff8e0'); g.addColorStop(1, shine); b.fillStyle = g; b.fillRect(0, 0, w, h); b.fillStyle = '#c99a3e'; b.fillRect(0, 0, w, 11); b.fillRect(0, h - 11, w, 11); for (let i = 0; i < 16; i++) { b.beginPath(); b.moveTo(i * 32 + 16, h / 2 - 16); b.lineTo(i * 32 + 25, h / 2); b.lineTo(i * 32 + 16, h / 2 + 16); b.lineTo(i * 32 + 7, h / 2); b.fill(); } });
    const LONG = 46, sashes = [-1, 1].map((side) => {
        const shape = new THREE.PlaneGeometry(1, 1, LONG, 3), one = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map: cloth, side: THREE.DoubleSide, roughness: 0.6, emissive: '#ffffff', emissiveMap: cloth, emissiveIntensity: 0.22 }));
        one.frustumCulled = false;
        group.add(one);
        return { shape, side };
    });

    const back = glow(light, 9.5, 0.34);
    back.position.set(0, UP + 0.3, -2.4);
    group.add(back);

    return {
        group, step: 0.42,

        move(time, feel = 0) {
            slow.rotation.z = kind === 'warrior' ? Math.sin(time * 0.35) * 0.035 : kind === 'law' ? Math.round(time / 7) * Math.PI / 4 + (Math.PI / 4) * Math.min(1, Math.max(0, (time / 7 - Math.round(time / 7)) * 5)) : kind === 'priestess' ? Math.sin(time * 0.2) * 0.06 : time * 0.045;
            other.rotation.z = -time * (kind === 'law' ? 0.05 : 0.09);
            slow.position.y = UP + Math.sin(time * 0.6) * 0.05;
            back.material.opacity = 0.28 + feel * 0.3 + Math.sin(time * 0.9) * 0.05;
            falls.forEach((one, i) => { one.material.opacity = 0.42 + Math.sin(time * 0.8 + i * 2) * 0.1; });

            for (const { shape, side } of sashes) {
                const p = shape.attributes.position;

                for (let i = 0; i < p.count; i++) {
                    const u = (i % (LONG + 1)) / LONG, v = Math.floor(i / (LONG + 1)) / 3 - 0.5, sway = Math.sin(u * 5.2 - time * 0.9 + side) * u, wide = 0.62 * (0.45 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.55);
                    p.setXYZ(i, side * (0.5 + Math.sin(u * 2.5) * 3 + u * 1.6), 3.3 + u * 3.4 + sway * 0.5 - Math.sin(u * Math.PI) * 0.75 + v * wide * Math.cos(u * 4 + time * 0.3), -0.75 - u * 1.1 + Math.cos(u * 4.4 - time * 0.7) * 0.4 * u + v * wide * Math.sin(u * 4 + time * 0.3));
                }

                p.needsUpdate = true;
                shape.computeVertexNormals();
            }
        },
    };
}
