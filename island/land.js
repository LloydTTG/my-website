/* ============================================================
   The ground: cliffs, river, lake, level fields, and the pieces
   that float above. The shape is worked out, not modelled, and it
   makes way for the places, the camera and the view.
   ============================================================ */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, hash, mix, noise, rough, smooth } from './maths.js';
import { CABIN, CHIP, FRAME, GYM, LAKE, PHONE, PLACES, PLOTS, QUALITY } from './places.js';
import { route, SEAT } from './flight.js';
import { landMaterial } from './look.js';


/* The river leaves the lake, runs under the frame, and winds between
   the chip and the gym to the sea. */
const RIVER = new THREE.CatmullRomCurve3([[8, -160], [-34, -124], [-64, -98], [FRAME.x, FRAME.z], [-68, -46], [-28, -14], [2, 22], [10, 66], [26, 112], [44, 160], [58, 230]]
    .map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(90);

function toRiver(x, z) {
    let least = Infinity;
    for (let i = 1; i < RIVER.length; i++) {
        const a = RIVER[i - 1], dx = RIVER[i].x - a.x, dz = RIVER[i].z - a.z;
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
        least = Math.min(least, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
    }
    return least;
}

/* Open ground around each place. The towers begin where it ends. */
const CLEARINGS = [
    ...Object.values(PLACES).filter((one) => one.clear).map(({ at, clear }) => [at[0], at[2], clear]),
    ...Object.values(PLOTS).map(({ x, z }) => [x, z, 26]),
    [-38, -50, 28],   // the first sight of the frame, coming from the chip
    [10, 310, 120],   // the open sea in front of the name
];

/* Limestone towers: steep sides and rounded, wooded tops. */
function towers(x, z) {
    const cell = 48;
    const wx = x + (rough(x * 0.05, z * 0.05) - 0.5) * 26;
    const wz = z + (rough(x * 0.05 + 40, z * 0.05) - 0.5) * 26;
    const cx = Math.floor(wx / cell), cz = Math.floor(wz / cell);
    let top = 0;

    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            const a = cx + i, b = cz + j;
            if (hash(a + 90, b) < 0.16) continue;

            const px = (a + 0.2 + 0.6 * hash(a, b)) * cell;
            const pz = (b + 0.2 + 0.6 * hash(a, b + 50)) * cell;
            const r  = 13 + 15 * hash(a + 20, b);
            const h  = 26 + 58 * hash(a, b + 70) ** 1.4;
            const t  = Math.hypot(wx - px, wz - pz) / r;

            top = Math.max(top, h * (1 - smooth(0.62, 1.06, t)) * (1 - 0.22 * t * t));
        }
    }

    return top;
}

function ground(x, z) {
    // The valley floor, open around each place and along the river.
    const river = toRiver(x, z);
    const off   = Math.min(river - 17, ...CLEARINGS.map(([a, b, r]) => Math.hypot(x - a, z - b) - r));
    const wall  = smooth(0, 24, off);

    // Land fades into the sea towards the edges of the island. The gym
    // has a headland of its own.
    const land = Math.max(1 - smooth(0.74, 1.0, ((x - 5) / 200) ** 2 + ((z + 60) / 238) ** 2),
        1 - smooth(0.74, 1.0, ((x - GYM.x) / 80) ** 2 + ((z - GYM.z - 2) / 49) ** 2));

    let h = 2.6 + 3.2 * rough(x * 0.035, z * 0.035) + wall * 7;
    h = mix(-7, h, land);
    h += towers(x, z) * wall * mix(0.62, 1, land);

    // River, lake, and a level terrace for the chip.
    h = mix(-3.5, h, smooth(5, 13, river));

    const lake = Math.hypot(x - LAKE.x, z - LAKE.z) + 7 * (noise(x * 0.06, z * 0.06) - 0.5);
    h = mix(-4, h, smooth(LAKE.r - 9, LAKE.r + 6, lake));

    const pad = Math.max(Math.abs(x - CHIP.x) - 21, Math.abs(z - CHIP.z) - 40);
    h = mix(CHIP.y + 0.6, h, smooth(0, 9, pad));

    for (const plot of Object.values(PLOTS)) h = mix(4.4, h, smooth(13, 30, Math.hypot(x - plot.x, z - plot.z)));

    const yard = Math.hypot(x - CABIN.x, z - CABIN.z);
    return mix(4.2, h, smooth(15, 34, yard));
}

/* What has to be seen from the seat: x, height, z and half its width. */
const SIGHTS = [
    ...Object.values(PLACES).filter((one) => one.view).map(({ at, view }) => [at[0], 3, at[2], view]),
    ...Object.values(PLOTS).map(({ x, z }) => [x, 4, z, 20]),
];

/* Keeps hills from ever rising into the camera, or into the view of
   the places from across the island. */
function clearOfRoute(x, z, h) {
    for (const spot of route) {
        const d = Math.hypot(x - spot.x, z - spot.z);
        if (d < 26) h = Math.min(h, spot.y - 5 + Math.max(0, d - 9) * 1.5);
    }

    for (const [sx, sy, sz, wide] of SIGHTS) {
        const dx = sx - SEAT[0], dz = sz - SEAT[2], long = Math.hypot(dx, dz);
        const t = ((x - SEAT[0]) * dx + (z - SEAT[2]) * dz) / (long * long);
        if (t <= 0 || t >= 1) continue;
        const side = Math.abs((x - SEAT[0]) * dz - (z - SEAT[2]) * dx) / long;
        h = Math.min(h, Math.max(4.2, mix(SEAT[1], sy, t) - 15) + Math.max(0, side - wide * (0.3 + 0.7 * t)) * 2.2);
    }

    // The gym stands on a level field, just above the grass.
    const field = Math.hypot(Math.max(Math.abs(x - GYM.x) - 24, 0), Math.max(Math.abs(z - GYM.z) - 20, 0));
    return mix(GYM.floor - 0.35, h, smooth(0, 17, field));
}

export const GRID = { x0: -240, z0: -330, step: QUALITY.step, w: 480, d: 660 };
GRID.nx = Math.floor(GRID.w / GRID.step) + 1;
GRID.nz = Math.floor(GRID.d / GRID.step) + 1;

export const heights = new Float32Array(GRID.nx * GRID.nz);

/* Height read back from the finished grid, for standing things on it. */
export function heightAt(x, z) {
    const u = clamp((x - GRID.x0) / GRID.step, 0, GRID.nx - 1.001), v = clamp((z - GRID.z0) / GRID.step, 0, GRID.nz - 1.001);
    const i = Math.floor(u), j = Math.floor(v), k = j * GRID.nx + i;
    return mix(mix(heights[k], heights[k + 1], u - i), mix(heights[k + GRID.nx], heights[k + GRID.nx + 1], u - i), v - j);
}

export function steepAt(x, z) {
    return Math.hypot(heightAt(x + 1.5, z) - heightAt(x - 1.5, z), heightAt(x, z + 1.5) - heightAt(x, z - 1.5)) / 3;
}


/* A blurred copy of the heights. Ground lower than its surroundings
   sees less sky, which is what darkens gullies and cliff feet. */
function blurred(source, radius) {
    const { nx, nz } = GRID, across = new Float32Array(source.length), out = new Float32Array(source.length);

    const pass = (from, to, count, lines, next, line) => {
        for (let l = 0; l < lines; l++) {
            let sum = 0;
            for (let k = -radius; k <= radius; k++) sum += from[l * line + clamp(k, 0, count - 1) * next];
            for (let k = 0; k < count; k++) {
                to[l * line + k * next] = sum / (radius * 2 + 1);
                sum += from[l * line + Math.min(count - 1, k + radius + 1) * next] - from[l * line + Math.max(0, k - radius) * next];
            }
        }
    };

    pass(source, across, nx, nz, 1, nx);
    pass(across, out, nz, nx, nx, 1);
    return out;
}


export function buildLand() {
    const { nx, nz, step } = GRID, spots = new Float32Array(nx * nz * 3), faces = [];

    for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
            const x = GRID.x0 + i * step, z = GRID.z0 + j * step;
            heights[j * nx + i] = clearOfRoute(x, z, ground(x, z));
        }
    }

    const near = blurred(heights, Math.round(5 / step)), wide = blurred(heights, Math.round(16 / step));
    const bake = new Float32Array(nx * nz * 2);

    for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
            const k = j * nx + i, h = heights[k], x = GRID.x0 + i * step, z = GRID.z0 + j * step;

            // Cliffs bulge and undercut, which a plain height map cannot do.
            const dx = heights[j * nx + Math.max(0, i - 1)] - heights[j * nx + Math.min(nx - 1, i + 1)];
            const dz = heights[Math.max(0, j - 1) * nx + i] - heights[Math.min(nz - 1, j + 1) * nx + i];
            const steep = Math.hypot(dx, dz) || 1;
            const push = smooth(1.2, 3, steep / step / 2) * smooth(4, 9, h) * ((noise(x * 0.11 + z * 0.11, h * 0.16) - 0.5) * 5 + (noise(x * 0.3 - z * 0.3, h * 0.4) - 0.5) * 2);

            spots.set([x + dx / steep * push, h, z + dz / steep * push], k * 3);

            const sunk = Math.max(0, near[k] - h) * 0.13 + Math.max(0, wide[k] - h) * 0.026;
            bake[k * 2] = clamp(1 - sunk, 0.22, 1);
            bake[k * 2 + 1] = rough(x * 0.045 + 3, z * 0.045);

            if (i < nx - 1 && j < nz - 1 && Math.max(h, heights[k + 1], heights[k + nx], heights[k + nx + 1]) > -4.5) {
                faces.push(...((i + j) % 2 ? [k, k + nx, k + 1, k + 1, k + nx, k + nx + 1] : [k, k + nx, k + nx + 1, k, k + nx + 1, k + 1]));
            }
        }
    }

    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.BufferAttribute(spots, 3));
    shape.setAttribute('bake', new THREE.BufferAttribute(bake, 2));
    shape.setIndex(faces);
    shape.computeVertexNormals();

    const land = new THREE.Mesh(shape, landMaterial());
    land.castShadow = land.receiveShadow = true;
    return land;
}


/* Pieces of the island that never came down. */
export const ISLETS = [
    { x: -62, y: 74, z: 128, r: 15 }, { x: 88, y: 92, z: 96, r: 19 }, { x: -112, y: 104, z: 24, r: 23 }, { x: 118, y: 84, z: -28, r: 17 },
    { x: -128, y: 84, z: -96, r: 14 }, { x: 120, y: 98, z: -178, r: 18 }, { x: -20, y: 112, z: 60, r: 11 }, { x: 74, y: 70, z: -128, r: 9 },
];

export function buildIslets() {
    const group = new THREE.Group(), material = landMaterial();

    ISLETS.forEach((one, n) => {
        const shape = new THREE.IcosahedronGeometry(1, PHONE ? 10 : 22), at = shape.attributes.position;
        const bake = new Float32Array(at.count * 2);

        for (let i = 0; i < at.count; i++) {
            const x = at.getX(i), y = at.getY(i), z = at.getZ(i), side = Math.atan2(z, x), out = Math.hypot(x, z);
            const rim = 1 + 0.42 * (noise(Math.cos(side) * 1.7 + n * 9 + 5, Math.sin(side) * 1.7 + 5) - 0.5);
            const spike = 0.62 + 0.9 * noise(x * 2.6 + n * 5 + 20, z * 2.6 + 20) + 0.35 * noise(x * 7 + 30, z * 7 + n + 30);

            const px = x * rim * one.r, pz = z * rim * one.r;
            const lift = y > 0
                ? y * one.r * 0.16 + (rough(px * 0.13 + 50, pz * 0.13 + 50) - 0.4) * 3 * Math.max(0, 1 - out ** 6)
                : -(Math.max(0, 1 - out ** 1.6) ** 0.8) * one.r * 1.35 * spike;
            const swell = y > 0 ? 1 : 1 + 0.16 * (noise(side * 5 + 40, y * 6 + n + 40) - 0.5);

            at.setXYZ(i, px * swell, lift, pz * swell);
            bake[i * 2] = y > 0 ? 1 : mix(0.42, 0.95, out ** 2);
            bake[i * 2 + 1] = 0.3 + 0.35 * noise(px * 0.1 + 9, pz * 0.1 + 9);
        }

        shape.deleteAttribute('uv');
        shape.deleteAttribute('normal');
        const whole = mergeVertices(shape, 0.01);   // bake travels with it once merged below
        const spot = whole.attributes.position, kept = new Float32Array(spot.count * 2), find = new Map();
        const key = (a, i) => `${Math.round(a.getX(i) * 20)},${Math.round(a.getY(i) * 20)},${Math.round(a.getZ(i) * 20)}`;
        for (let i = 0; i < at.count; i++) find.set(key(at, i), i);
        for (let i = 0; i < spot.count; i++) kept.set([bake[(find.get(key(spot, i)) ?? 0) * 2], bake[(find.get(key(spot, i)) ?? 0) * 2 + 1]], i * 2);
        whole.setAttribute('bake', new THREE.BufferAttribute(kept, 2));
        whole.computeVertexNormals();

        const rock = new THREE.Mesh(whole, material);
        rock.position.set(one.x, one.y, one.z);
        rock.castShadow = true;
        group.add(rock);
    });

    return group;
}


/* The way from the back door of the gym over to the chip. */
export const PATH = new THREE.QuadraticBezierCurve3(new THREE.Vector3(GYM.x, 0, GYM.z - 16), new THREE.Vector3(GYM.x + 14, 0, GYM.z - 74), new THREE.Vector3(CHIP.x - 24, 0, CHIP.z + 24)).getSpacedPoints(56);
