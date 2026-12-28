/* ============================================================
   Trees, palms, grass, ferns and mushrooms. They grow wherever the
   ground, the places and the camera leave room for them.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, mix, noise, random } from './maths.js';
import { CABIN, CHIP, FRAME, GYM, PHONE, PLOTS, QUALITY } from './places.js';
import { route } from './flight.js';
import { GRID, heightAt, ISLETS, PATH, steepAt } from './land.js';
import { leafMaterial, weather } from './look.js';


const nearRoute = (x, y, z, room) => route.some((spot) => Math.hypot(x - spot.x, z - spot.z) < room && Math.abs(y - spot.y) < 16);

function free(x, z) {
    const chip = Math.max(Math.abs(x - CHIP.x) - 24, Math.abs(z - CHIP.z) - 43) > 0;
    return chip && Math.hypot(x - CABIN.x, z - CABIN.z) > 13 && Math.hypot(x - 50, z + 160) > 14
        && !(Math.abs(x - GYM.x) < 2.9 && z > GYM.z - 68 && z < GYM.z + 44)
        && !(Math.abs(x - GYM.x) < 21 && Math.abs(z - GYM.z) < 17.5) && !(Math.abs(z - FRAME.z) < 7 && Math.abs(x - FRAME.x) < 20)
        && PATH.every((step) => Math.hypot(x - step.x, z - step.z) > 2.4);
}

/* Cells of the leaf sheet: branch, palm frond, grass and fern. */
const CELL = { branch: [0, 0.5], frond: [0.5, 0.5], grass: [0, 0], fern: [0.5, 0] };

function toCell(shape, name) {
    const uv = shape.attributes.uv, [u, v] = CELL[name];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u + 0.004 + uv.getX(i) * 0.492, v + 0.004 + uv.getY(i) * 0.492);
    return shape;
}

function shade(shape, level) {
    const at = shape.attributes.position, list = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) list.fill(level(at.getX(i), at.getY(i), at.getZ(i)), i * 3, i * 3 + 3);
    shape.setAttribute('color', new THREE.BufferAttribute(list, 3));
    return shape;
}

/* A crown of leafy cards. Each card is lit as part of a round mass, so
   the whole tree shades like a tree rather than like loose paper. */
function crownShape(cards, size) {
    const parts = [], dir = new THREE.Vector3(), turn = new THREE.Quaternion(), front = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i < cards; i++) {
        const y = 1 - (i + 0.5) / cards * 1.45, a = i * 2.39996;
        dir.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));

        const deep = i % 3 === 0 ? 0.55 : 0.82 + random() * 0.22;
        const lump = 0.84 + 0.34 * noise(dir.x * 1.6 + 7, dir.z * 1.6 + dir.y + 7);
        const card = toCell(new THREE.PlaneGeometry(size, size), 'branch');

        turn.setFromUnitVectors(front, dir.clone().add(new THREE.Vector3(random() - 0.5, random() * 0.7, random() - 0.5)).normalize());
        card.rotateZ(random() * 6.28).applyQuaternion(turn);
        card.translate(dir.x * 2.9 * deep * lump, 5.4 + dir.y * 2.1 * deep * lump, dir.z * 2.9 * deep * lump);

        const at = card.attributes.position, up = card.attributes.normal;
        for (let k = 0; k < at.count; k++) {
            const n = new THREE.Vector3(at.getX(k) / 2.9, (at.getY(k) - 5.0) / 2.1 + 0.25, at.getZ(k) / 2.9).normalize();
            up.setXYZ(k, n.x, n.y, n.z);
        }
        parts.push(card);
    }

    return shade(mergeGeometries(parts), (x, y, z) => {
        const out = Math.hypot(x / 2.9, (y - 5.4) / 2.1, z / 2.9);
        return clamp(0.20 + 0.58 * out ** 2 + 0.24 * (y - 5.4) / 2.1, 0.13, 1.1);
    });
}

function trunkShape() {
    const limb = (x, z, y0, y1, r) => {
        const rod = new THREE.CylinderGeometry(r * 0.45, r, 1, 7, 4), at = rod.attributes.position;
        for (let i = 0; i < at.count; i++) {
            const t = at.getY(i) + 0.5;
            at.setXYZ(i, at.getX(i) + x * t * t, mix(y0, y1, t), at.getZ(i) + z * t * t);
        }
        return rod;
    };
    const all = mergeGeometries([limb(0.35, 0.2, -0.8, 5, 0.34), limb(1.7, 0.6, 2.2, 5.4, 0.17), limb(-1.5, 0.9, 2.6, 5.6, 0.16), limb(0.1, -1.7, 2.9, 5.7, 0.15)]);
    all.computeVertexNormals();
    return all;
}

const bendOfPalm = (t) => 1.5 * t * t;

function palmTrunk() {
    const rod = new THREE.CylinderGeometry(0.15, 0.24, 1, 8, 14), at = rod.attributes.position;
    for (let i = 0; i < at.count; i++) {
        const t = at.getY(i) + 0.5, ring = 1 + 0.12 * (Math.round(t * 14) % 2);
        at.setXYZ(i, at.getX(i) * ring + bendOfPalm(t), t * 8.4 - 0.4, at.getZ(i) * ring);
    }
    rod.computeVertexNormals();
    return rod;
}

function palmCrown() {
    const parts = [];

    for (let i = 0; i < 15; i++) {
        const long = 4.6 + (i % 3) * 0.5, rise = [0.5, 1.5, 0.95][i % 3], fall = [3.6, 1.9, 2.9][i % 3];
        const leaf = toCell(new THREE.PlaneGeometry(1, 1, 7, 2), 'frond'), at = leaf.attributes.position;

        for (let k = 0; k < at.count; k++) {
            const u = at.getX(k) + 0.5, side = at.getY(k);
            at.setXYZ(k, u * long * 0.93, rise * Math.sin(u * 2.4) - fall * u * u * 0.8 - Math.abs(side) * 0.75, side * 2.3);
        }
        leaf.rotateY(i * 2.39996);
        leaf.translate(bendOfPalm(1), 8, 0);
        leaf.computeVertexNormals();

        const up = leaf.attributes.normal;
        for (let k = 0; k < up.count; k++) up.setY(k, Math.abs(up.getY(k)) + 0.4);
        leaf.normalizeNormals();
        parts.push(leaf);
    }

    return shade(mergeGeometries(parts), (x, y, z) => clamp(0.42 + 0.17 * Math.hypot(x - 1.5, z), 0, 1));
}

/* Crossed cards standing on the ground, for grass and ferns. */
function tuftShape(cell, count, wide, tall, tip) {
    const parts = [];
    for (let i = 0; i < count; i++) {
        const card = toCell(new THREE.PlaneGeometry(wide, tall).translate(0, tall / 2, 0), cell);
        card.rotateX(tip).rotateY(i / count * Math.PI * (tip ? 2 : 1) + 0.3);
        card.attributes.normal.array.forEach((_, k, list) => { list[k] = k % 3 === 1 ? 1 : 0; });
        parts.push(card);
    }
    return shade(mergeGeometries(parts), (x, y) => clamp(0.4 + y / tall * 0.75, 0, 1.1));
}

/* Trees keep off the field and the lawn in front of it, so that the
   gym can be seen from the sea. They keep off the spare plots too. */
const onField = (x, z) => (z > GYM.z + 6 && x > GYM.x - 14 && x < GYM.x + 64)
    || Object.values(PLOTS).some((plot) => Math.hypot(x - plot.x, z - plot.z) < 15)
    || Math.hypot((x - GYM.x) / 41, (z - GYM.z - 8) / 42) < 1 || PATH.some((step) => Math.hypot(x - step.x, z - step.z) < 7);

function scatter(shape, count, material, tries, place) {
    const plants = new THREE.InstancedMesh(shape, material, count);
    const spot = new THREE.Object3D(), tone = new THREE.Color();
    let n = 0;

    for (let i = 0; i < tries && n < count; i++) {
        spot.rotation.set(0, random() * 6.28, 0);
        if (!place(spot, tone)) continue;
        spot.updateMatrix();
        plants.setMatrixAt(n, spot.matrix);
        plants.setColorAt(n++, tone);
    }

    plants.count = n;
    plants.frustumCulled = false;
    return plants;
}

/* A second mesh standing in exactly the same places, such as trunks. */
function alongside(plants, shape, material) {
    const twin = new THREE.InstancedMesh(shape, material, plants.count);
    twin.instanceMatrix = plants.instanceMatrix;
    twin.frustumCulled = false;
    twin.castShadow = twin.receiveShadow = true;
    return twin;
}


export function buildPlants(scene) {
    const leafy = leafMaterial(0.022), blades = leafMaterial(0.16);
    const bark = weather(new THREE.MeshStandardMaterial({ color: '#6d5a47', roughness: 0.95 }), { size: 0.5, bump: 0.8, stain: 0.9, moss: 0.5 });
    const anywhere = () => [GRID.x0 + random() * GRID.w, GRID.z0 + random() * GRID.d];

    // One leaf colour for the wood, with a few trees in flower.
    const dress = (tone) => {
        tone.set('#8fa860').lerp(new THREE.Color('#d3d27c'), random() ** 2);
        if (random() < 0.05) tone.setRGB(...(random() < 0.6 ? [2.5, 0.42, 4.2] : [3.0, 0.5, 0.7]));
    };

    // Detailed trees near the route, simpler ones in the distance.
    for (const close of [true, false]) {
        const count = Math.round(QUALITY.trees * (close ? 0.36 : 0.64));

        const trees = scatter(close ? crownShape(PHONE ? 26 : 54, 2.5) : crownShape(PHONE ? 10 : 17, 4.1), count, leafy, count * 24, (spot, tone) => {
            const [x, z] = anywhere(), y = heightAt(x, z);
            const open = noise(x * 0.04, z * 0.04) > 0.52 && y < 9;
            if (y < 3.6 || steepAt(x, z) > 1.15 || open || !free(x, z) || onField(x, z)) return false;
            if (route.some((one) => Math.hypot(x - one.x, z - one.z) < 62) !== close || nearRoute(x, y, z, 10)) return false;

            spot.position.set(x, y - 0.3, z);
            spot.scale.setScalar(0.6 + random() ** 1.5 * 0.85);
            dress(tone);
            return true;
        });

        trees.castShadow = trees.receiveShadow = true;
        scene.add(trees, alongside(trees, trunkShape(), bark));
    }

    // The floating pieces keep their woods.
    const high = ISLETS.flatMap((one) => Array.from({ length: Math.round(one.r * 1.3) }, () => {
        const a = random() * 6.28, far = Math.sqrt(random()) * 0.74;
        return { x: one.x + Math.cos(a) * far * one.r, y: one.y + one.r * 0.1 * (1 - far), z: one.z + Math.sin(a) * far * one.r };
    }));
    let next = 0;
    const aloft = scatter(crownShape(PHONE ? 12 : 22, 3.6), high.length, leafy, high.length, (spot, tone) => {
        const one = high[next++];
        spot.position.set(one.x, one.y - 0.5, one.z);
        spot.scale.setScalar(0.45 + random() * 0.55);
        dress(tone);
        return true;
    });
    aloft.castShadow = true;
    scene.add(aloft, alongside(aloft, trunkShape(), bark));

    const palms = scatter(palmCrown(), QUALITY.palms, leafy, 40000, (spot, tone) => {
        const [x, z] = anywhere(), y = heightAt(x, z);
        if (y < 1.1 || y > 4.4 || steepAt(x, z) > 0.8 || !free(x, z) || nearRoute(x, y, z, 9) || onField(x, z)) return false;
        spot.position.set(x, y - 0.3, z);
        spot.rotation.z = (random() - 0.5) * 0.3;
        spot.scale.setScalar(0.75 + random() * 0.6);
        tone.set('#c4c987').multiplyScalar(0.85 + random() * 0.4);
        return true;
    });
    palms.castShadow = palms.receiveShadow = true;
    scene.add(palms, alongside(palms, palmTrunk(), bark));

    // Undergrowth, only where the camera passes close enough to see it.
    const under = (shape, count, spread, top, size, colours) => {
        const plants = scatter(shape, count, blades, count * 7, (spot, tone) => {
            const near = route[Math.floor(random() * route.length)];
            const a = random() * 6.28, far = random() ** 0.7 * spread;
            const x = near.x + Math.cos(a) * far, z = near.z + Math.sin(a) * far, y = heightAt(x, z);
            if (y < 2.2 || y > top || steepAt(x, z) > 0.9 || !free(x, z)) return false;
            spot.position.set(x, y - 0.12, z);
            spot.scale.setScalar(size * (0.6 + random() * 0.8));
            tone.set(colours[0]).lerp(new THREE.Color(colours[1]), noise(x * 0.12, z * 0.12) * 0.7 + random() * 0.3);
            return true;
        });
        plants.receiveShadow = true;
        plants.layers.set(1);   // seen by the camera, left out of the reflections
        scene.add(plants);
    };

    under(tuftShape('grass', 2, 1.7, 1.15, 0), QUALITY.grass, 46, 14, 1, ['#7d9650', '#d2cf85']);
    under(tuftShape('fern', 5, 1.9, 1.9, -0.75), QUALITY.ferns, 40, 24, 1, ['#6f9a58', '#b5c878']);
}


/* Mushrooms that light the banks after dark. */
export function buildMushrooms() {
    const cap = new THREE.SphereGeometry(0.5, 14, 7, 0, 6.29, 0, 1.75).scale(1, 0.72, 1).translate(0, 0.92, 0);
    const stem = new THREE.CylinderGeometry(0.075, 0.12, 1, 7).translate(0, 0.45, 0);
    const material = new THREE.MeshStandardMaterial({ color: '#b9a58c', emissive: '#2ff0e0', emissiveIntensity: 0, roughness: 0.5 });
    const group = scatter(mergeGeometries([cap, stem]), PHONE ? 160 : 520, material, 30000, (spot, tone) => {
        const near = route[Math.floor((0.66 + random() * 0.3) * route.length)];
        const a = random() * 6.28, far = 9 + random() * 36, x = near.x + Math.cos(a) * far, z = near.z + Math.sin(a) * far, y = heightAt(x, z);
        if (nearRoute(x, y, z, 8) || y < 1.9 || y > 13 || steepAt(x, z) > 0.9 || noise(x * 0.16 + 4, z * 0.16) < 0.55) return false;
        spot.position.set(x, y - 0.1, z);
        spot.scale.setScalar(0.28 + random() ** 2 * 0.85);
        tone.setScalar(1);
        return true;
    });
    return { group, material };
}
