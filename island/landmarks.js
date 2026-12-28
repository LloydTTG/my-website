/* ============================================================
   The things that stand on the island: the frame, the piano, the
   cabin, the chip, the name and the stone path. The gym has a file
   of its own.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash, random } from './maths.js';
import { CABIN, CHIP, FRAME, GYM, LETTER, PIANO, PORTRAIT } from './places.js';
import { heightAt, PATH } from './land.js';
import { weather } from './look.js';


export const shiny = [];   // materials that also need a sky to reflect

export function solid(color, roughness = 0.7, metalness = 0) {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (metalness || roughness < 0.3) shiny.push(material);
    if (metalness < 0.5 && roughness > 0.45) weather(material, { bump: 0.35, stain: 0.45, moss: roughness > 0.7 ? 0.45 : 0.15 });
    return material;
}

function add(group, shape, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
}


/* Stepping stones up from the beach, and on towards the chip. */
export function buildPath() {
    const slabs = [];
    const lay = (x, z) => {
        const slab = new THREE.CylinderGeometry(1, 1.06, 0.4, 9), at = slab.attributes.position;
        for (let i = 0; i < at.count; i++) { const k = 0.85 + 0.3 * hash(Math.round(at.getX(i) * 9), Math.round(at.getZ(i) * 9 + z)); at.setXYZ(i, at.getX(i) * k * 1.5, at.getY(i), at.getZ(i) * k * 1.05); }
        slab.computeVertexNormals();
        slabs.push(slab.rotateY(random() * 3).translate(x + (random() - 0.5) * 0.7, heightAt(x, z) - 0.06, z));
    };
    for (let z = GYM.z + 16; z < GYM.z + 40; z += 2.5) for (const x of [-1.5, 1.6]) if (heightAt(GYM.x + x, z) > 0.8) lay(GYM.x + x, z + x * 0.4);
    for (const step of PATH) if (heightAt(step.x, step.z) > 0.8) lay(step.x, step.z);

    const path = new THREE.Mesh(mergeGeometries(slabs), solid('#b9ae9b', 0.92));
    path.castShadow = path.receiveShadow = true;
    return path;
}


export function buildFrame() {
    const group = new THREE.Group();
    const wood = solid('#f7f1e4', 0.55);
    wood.emissive.set('#f7e6c8');
    wood.emissiveIntensity = 0.14;   // the sun is behind it when you arrive
    const inner = solid('#c99a55', 0.5, 0.25);
    const { w, h } = FRAME;

    const ring = (material, size, thick, deep) => {
        for (const side of [-1, 1]) {
            add(group, new THREE.BoxGeometry(w + size * 2 + thick * 2, thick, deep), material, 0, side * (h / 2 + size + thick / 2));
            add(group, new THREE.BoxGeometry(thick, h + size * 2, deep), material, side * (w / 2 + size + thick / 2));
        }
    };

    ring(inner, 0, 0.45, 2.3);
    ring(wood, 0.45, 1.9, 1.9);

    // Two feet, one on each bank.
    for (const side of [-1, 1]) add(group, new THREE.BoxGeometry(2.6, 9, 3.2), wood, side * (w / 2 - 1), -h / 2 - 6);

    group.position.set(FRAME.x, FRAME.y + 1.5, FRAME.z);
    group.rotation.y = -FRAME.turn;
    group.userData.wood = wood;
    return group;
}


export function buildPiano() {
    const group = new THREE.Group();
    const black = solid('#0d0e12', 0.16, 0.1), gold = solid('#d9a441', 0.3, 0.8), ivory = solid('#fbf6ea', 0.4);

    // Seen from above, with the keyboard along the front edge.
    const body = new THREE.Shape();
    body.moveTo(-0.75, 0);
    body.lineTo(0.75, 0);
    body.lineTo(0.75, 0.62);
    body.bezierCurveTo(0.75, 1.02, 0.34, 1.02, 0.24, 1.42);
    body.bezierCurveTo(0.16, 1.78, 0.06, 2.0, -0.28, 2.0);
    body.bezierCurveTo(-0.62, 2.0, -0.75, 1.86, -0.75, 1.55);
    body.closePath();

    const slab = (thick) => new THREE.ExtrudeGeometry(body, { depth: thick, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 28 }).rotateX(-Math.PI / 2);

    add(group, slab(0.27), black, 0, 0.66, 0);
    add(group, slab(0.012).scale(0.95, 1, 0.94), gold, -0.01, 0.945, -0.05);

    const strings = [];
    for (let i = 0; i < 30; i++) {
        const long = 1.55 - i * 0.034;
        strings.push(new THREE.BoxGeometry(0.004, 0.004, long).translate(-0.62 + i * 0.043, 0.985, -0.3 - long / 2));
    }
    add(group, mergeGeometries(strings), solid('#fff1c9', 0.3, 0.7));

    // The lid is hinged along the long straight side.
    const hinge = new THREE.Group();
    hinge.position.set(-0.76, 0.97, 0);
    hinge.rotation.z = 0.62;
    add(hinge, slab(0.022), black, 0.76, 0, -0.02);
    group.add(hinge);

    const prop = add(group, new THREE.CylinderGeometry(0.012, 0.012, 0.78, 8), black, 0.47, 1.3, -0.72);
    prop.rotation.z = 0.32;

    for (const [x, z] of [[-0.62, -0.18], [0.62, -0.18], [-0.32, -1.7]]) {
        add(group, new THREE.CylinderGeometry(0.06, 0.035, 0.64, 12), black, x, 0.34, z);
        add(group, new THREE.SphereGeometry(0.045, 12, 8), gold, x, 0.03, z);
    }

    add(group, new THREE.BoxGeometry(1.5, 0.09, 0.32), black, 0, 0.66, 0.14);
    for (const side of [-1, 1]) add(group, new THREE.BoxGeometry(0.09, 0.2, 0.32), black, side * 0.705, 0.74, 0.14);
    add(group, new THREE.BoxGeometry(0.72, 0.27, 0.02), black, 0, 1.12, -0.16).rotation.x = -0.24;

    // Four octaves of keys that play themselves.
    const keys = [];
    const size = 1.31 / 28;

    for (let i = 0; i < 28; i++) {
        const x = -0.655 + (i + 0.5) * size;
        const white = add(group, new THREE.BoxGeometry(size * 0.92, 0.03, 0.21).translate(0, 0, 0.105), ivory, x, 0.735, 0.06);
        keys.push(white);

        if (![2, 6].includes(i % 7) && i < 27) {
            keys.push(add(group, new THREE.BoxGeometry(size * 0.52, 0.035, 0.13).translate(0, 0, 0.065), black, x + size / 2, 0.762, 0.06));
        }
    }

    add(group, new THREE.BoxGeometry(0.78, 0.07, 0.34), black, 0, 0.47, 0.62);
    for (const x of [-0.33, 0.33]) for (const z of [0.5, 0.74]) add(group, new THREE.BoxGeometry(0.04, 0.44, 0.04), black, x, 0.22, z);

    group.scale.setScalar(PIANO.scale);
    group.position.set(PIANO.x, PIANO.y, PIANO.z);
    group.rotation.y = -PIANO.turn;

    const centre = new THREE.Group();
    add(centre, new THREE.CylinderGeometry(15, 16.5, 4, 72), solid('#d8cfbf', 0.8), PIANO.x, PIANO.y - 2, PIANO.z);
    add(centre, new THREE.CylinderGeometry(17.5, 19, 3, 72), solid('#b9ae9c', 0.85), PIANO.x, PIANO.y - 2.4, PIANO.z);
    centre.add(group);

    // Turn the piano about its own middle rather than its keyboard.
    group.position.x += Math.sin(-PIANO.turn) * 0.8 * PIANO.scale;
    group.position.z += Math.cos(-PIANO.turn) * 0.8 * PIANO.scale;

    return { group: centre, keys };
}


export function buildCabin() {
    const group = new THREE.Group();
    const wood = solid('#8a5a3a', 0.85), dark = solid('#4a3226', 0.9), roof = solid('#33404a', 0.8);
    const glow = new THREE.MeshStandardMaterial({ color: '#ffd89a', emissive: '#ffb14a', emissiveIntensity: 0 });

    for (const x of [-4.4, 0, 4.4]) for (const z of [-3, 3, 6.2]) add(group, new THREE.CylinderGeometry(0.28, 0.28, 4, 8), dark, x, 0, z);
    add(group, new THREE.BoxGeometry(11, 0.4, 11), dark, 0, 2, 1.4);

    for (let i = 0; i < 9; i++) add(group, new THREE.BoxGeometry(9.4 + (i % 2) * 0.12, 0.54, 7.2 + (i % 2) * 0.12), wood, 0, 2.5 + i * 0.55, 0);

    const gable = new THREE.Shape([new THREE.Vector2(-4.7, 0), new THREE.Vector2(4.7, 0), new THREE.Vector2(0, 3.7)]);
    add(group, new THREE.ExtrudeGeometry(gable, { depth: 7.1, bevelEnabled: false }), wood, 0, 7.15, -3.55);

    for (const side of [-1, 1]) {
        const half = add(group, new THREE.BoxGeometry(7, 0.35, 11.6), roof, side * 2.75, 8.95, 1);
        half.rotation.z = -side * 0.667;
    }

    add(group, new THREE.BoxGeometry(1.9, 3.6, 0.2), dark, -2.6, 4.1, 3.72);
    add(group, new THREE.BoxGeometry(3.4, 2.3, 0.16), glow, 1.6, 5, 3.72);
    add(group, new THREE.BoxGeometry(0.16, 2.1, 2.8), glow, -4.8, 5, 0);
    add(group, new THREE.BoxGeometry(0.16, 2.1, 2.8), glow, 4.8, 5, 0);
    for (const x of [0.5, 1.6, 2.7]) add(group, new THREE.BoxGeometry(0.12, 2.4, 0.12), dark, x, 5, 3.84);
    add(group, new THREE.BoxGeometry(3.5, 0.12, 0.12), dark, 1.6, 5, 3.84);
    add(group, new THREE.BoxGeometry(1.4, 3.4, 1.4), solid('#8d857b', 0.95), 2.6, 10.6, -1.6);

    // A chair and a small table on the deck.
    add(group, new THREE.BoxGeometry(1.5, 0.12, 1.1), wood, 3.4, 3.4, 5.4);
    add(group, new THREE.BoxGeometry(0.16, 1.2, 0.16), dark, 3.4, 2.8, 5.4);

    const lamp = new THREE.PointLight('#ffc48a', 0, 46, 1.7);
    lamp.position.set(1.2, 6.2, 9.5);
    group.add(lamp);

    group.position.set(CABIN.x, heightAt(CABIN.x, CABIN.z), CABIN.z);
    group.rotation.y = CABIN.turn;
    return { group, glow, lamp };
}


const CHIP_COLORS = {
    substrate: ['#46525f', 0.8], nwell: ['#7f95ae', 0.8], n_diffusion: ['#17906a', 0.6], p_diffusion: ['#ee6a30', 0.6], poly: ['#d2203a', 0.45],
    licon: ['#8c877f', 0.5], li1: ['#2a62d8', 0.45], mcon: ['#8c877f', 0.5], met1: ['#f4f5f6', 0.35],
};

export function buildChip(gltf) {
    const chip = gltf.scene, lit = [];

    chip.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const [color, roughness] = CHIP_COLORS[mesh.name];
        mesh.material = weather(new THREE.MeshStandardMaterial({ color, roughness, emissive: color, emissiveIntensity: 0 }), { size: 0.09, bump: 0.42, stain: 0.6, moss: mesh.name === 'met1' ? 0.25 : 0.55 });
        mesh.castShadow = mesh.receiveShadow = true;
        if (['poly', 'li1', 'met1'].includes(mesh.name)) lit.push(mesh.material);
    });

    chip.scale.setScalar(CHIP.scale);
    chip.rotation.y = Math.PI;
    chip.position.set(CHIP.x, CHIP.y, CHIP.z);

    return { group: chip, lit };
}


/* Sparks of charge running along the gate while the camera is inside. */
export function buildCharge() {
    const group = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 1), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false }), 150);
    const lamp = new THREE.PointLight('#fff0d8', 0, 34, 1.3);
    group.frustumCulled = false;
    group.userData.list = Array.from({ length: group.count }, () => ({ x: (random() - 0.5) * 2.2, y: 5.2 + random() ** 2 * 1.6, shift: random(), speed: 0.6 + random() }));
    return { group, lamp };
}


export function buildName(gltf) {
    const group = new THREE.Group();
    const face = weather(new THREE.MeshStandardMaterial({ color: '#fff4e2', roughness: 0.8, emissive: '#ffe6c8', emissiveIntensity: 0, fog: false }), { size: 0.075, bump: 0.5, stain: 0.32, moss: 0.7 });
    const [first, last] = ['RANDY', 'NGUI'].map((word) => gltf.scene.getObjectByName(word));
    const stacked = PORTRAIT;
    const size = stacked ? LETTER.size * 0.74 : LETTER.size;

    for (const word of [first, last]) {
        word.geometry.computeBoundingBox();
        word.material = face;
        word.castShadow = word.receiveShadow = true;
        word.scale.setScalar(size);
        group.add(word);
    }

    const w1 = first.geometry.boundingBox.max.x * size, w2 = last.geometry.boundingBox.max.x * size;

    if (stacked) {
        first.position.set(-w1 / 2, size * 1.12, 0);
        last.position.set(-w1 / 2, 0, 0);
        group.position.set(9, 3, LETTER.z + 8);
    } else {
        first.position.x = -LETTER.gap / 2 - w1;
        last.position.x = LETTER.gap / 2;
        group.position.set(17, -1.2, LETTER.z);
    }

    return { group, face, stacked, w1, w2, ground: group.position.y, middle: group.position.x };
}
