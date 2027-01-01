/* ============================================================
   Puts walls up. Everything of one material is made into one thing at the
   end, so that a building of four hundred pieces is drawn as five.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const plain = new THREE.Color('#ffffff');

export function mason(scene, { cast = true, receive = true } = {}) {
    const heaps = new Map(), at = new THREE.Object3D(), tone = new THREE.Color();

    const one = {
        /* `turn`, `tip` and `lean` are round y, x and z. `size` is a number, or one for each way. */
        lay(skin, shape, [x, y, z] = [0, 0, 0], { turn = 0, tip = 0, lean = 0, size = 1, tint = null } = {}) {
            let piece = shape.index ? shape.toNonIndexed() : shape.clone();
            for (const name of Object.keys(piece.attributes)) if (!['position', 'normal', 'uv'].includes(name)) piece.deleteAttribute(name);

            at.position.set(x, y, z);
            at.rotation.set(tip, turn, lean, 'YXZ');
            if (Array.isArray(size)) at.scale.set(...size); else at.scale.setScalar(size);
            at.updateMatrix();
            piece = piece.applyMatrix4(at.matrix);

            const count = piece.attributes.position.count, list = new Float32Array(count * 3), { r, g, b } = tint ? tone.set(tint) : plain;
            for (let i = 0; i < count; i++) list.set([r, g, b], i * 3);
            piece.setAttribute('color', new THREE.BufferAttribute(list, 3));
            if (!piece.attributes.uv) piece.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));

            if (!heaps.has(skin)) heaps.set(skin, []);
            heaps.get(skin).push(piece);
            return one;
        },

        box(skin, wide, tall, deep, at_, more) { return one.lay(skin, new THREE.BoxGeometry(wide, tall, deep), at_, more); },

        /* Everything laid so far, as few things as possible. */
        done() {
            const all = [];

            for (const [skin, pieces] of heaps) {
                skin.vertexColors = true;
                skin.needsUpdate = true;
                const mesh = new THREE.Mesh(mergeGeometries(pieces), skin);
                mesh.castShadow = cast && !skin.transparent && skin.isMeshStandardMaterial === true;
                mesh.receiveShadow = receive;
                scene.add(mesh);
                all.push(mesh);
                pieces.forEach((piece) => piece.dispose());
            }

            heaps.clear();
            return all;
        },
    };

    return one;
}


/* For places that were put together one thing at a time. Whatever does not
   move, and is plain enough, is made into as few things as possible. `keep`
   is everything that does move, or comes and goes, and `colours` is what
   changes colour later on. */
export function gather(scene, keep = [], colours = []) {
    const left = new Set(keep), tinted = new Set(colours), heaps = new Map(), gone = [];
    scene.updateMatrixWorld(true);
    const back = scene.matrixWorld.clone().invert(), spot = new THREE.Matrix4();

    (function look(one) {
        if (left.has(one) || !one.visible) return;

        const skin = one.material;

        if (one.isMesh && !one.isInstancedMesh && !one.isSkinnedMesh && (skin?.isMeshStandardMaterial || skin?.isMeshBasicMaterial) && !skin.transparent && !one.morphTargetInfluences?.length) {
            const plain_ = skin.isMeshBasicMaterial, bare = !tinted.has(skin) && !skin.map && !skin.emissiveMap && !skin.normalMap && !skin.alphaMap;
            const key = [bare && plain_ ? `flat ${skin.side} ${skin.fog} ${skin.toneMapped}` : bare ? `${skin.roughness.toFixed(1)} ${skin.metalness.toFixed(1)} ${skin.side} ${skin.flatShading} ${skin.emissive.getHexString()} ${skin.emissiveIntensity}` : skin.uuid, one.castShadow, one.receiveShadow, one.renderOrder].join();
            if (!heaps.has(key)) heaps.set(key, []);
            heaps.get(key).push([one, bare]);
        }

        one.children.forEach(look);
    })(scene);

    for (const list of heaps.values()) {
        if (list.length < 2) continue;

        const [first, bare] = list[0], pieces = list.map(([one]) => {
            const piece = one.geometry.index ? one.geometry.toNonIndexed() : one.geometry.clone(), { r, g, b } = one.material.color, count = piece.attributes.position.count;
            for (const name of Object.keys(piece.attributes)) if (!['position', 'normal', 'uv'].includes(name)) piece.deleteAttribute(name);
            if (!piece.attributes.uv) piece.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
            if (bare) { const tone = new Float32Array(count * 3); for (let i = 0; i < count; i++) tone.set([r, g, b], i * 3); piece.setAttribute('color', new THREE.BufferAttribute(tone, 3)); }

            // Turned inside out by a mirror, and so turned back again.
            if (one.matrixWorld.determinant() < 0) for (const { array, itemSize } of Object.values(piece.attributes)) for (let i = 0; i < count; i += 3) for (let k = 0; k < itemSize; k++) [array[i * itemSize + k], array[(i + 1) * itemSize + k]] = [array[(i + 1) * itemSize + k], array[i * itemSize + k]];

            return piece.applyMatrix4(spot.multiplyMatrices(back, one.matrixWorld));
        });

        const skin = bare ? first.material.clone() : first.material;
        if (bare) { skin.color.set('#ffffff'); skin.vertexColors = true; }

        const all = new THREE.Mesh(mergeGeometries(pieces), skin);
        Object.assign(all, { castShadow: first.castShadow, receiveShadow: first.receiveShadow, renderOrder: first.renderOrder });
        scene.add(all);
        gone.push(...list.map(([one]) => one));
        pieces.forEach((piece) => piece.dispose());
    }

    // Taken away last, because some of them are holding others.
    for (const one of gone) {
        if (one.children.length) { const empty = new THREE.Group(); empty.position.copy(one.position); empty.quaternion.copy(one.quaternion); empty.scale.copy(one.scale); one.parent.add(empty); empty.add(...one.children); }
        one.removeFromParent();
        one.geometry.dispose();
    }
}
