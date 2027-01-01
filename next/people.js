/* ============================================================
   Somebody to stand in a place: one of the Syntis, or the god of wisdom.
   They are fetched from models/, dressed by syntis.js, and moved about by
   whichever place they are in.
   ============================================================ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from './three-vrm.module.min.js';
import { drawnWith } from './pen.js';
import { dress, pose } from './syntis.js';
import { syntis as plain } from './beings.js';

const SIZE = 2.02;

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


export async function opened(kind) {
    const vrm = (await loader.parseAsync((await expect(kind)).slice(0), new URL('models/', import.meta.url).href)).userData.vrm;
    VRMUtils.rotateVRM0(vrm);
    return vrm;
}

/* Arms for writing at a desk: one hand on the pen, and one on the page. */
const DESK = { left: [0.62, 0.86, 0.72, -0.1, -0.55, 1.62, 0.2, 0.04, 0.2], right: [0.5, 0.78, 0.86, -0.1, -0.35, 1.5, 0.25, 0.05, 0.25] };

/* Somebody ordinary, who has sat down to write. `hair` and `coat` are the
   colours that theirs are washed with. */
export function writer(kind, { hair = '#ffffff', coat = '#ffffff', size = 1.95 } = {}) {
    const group = new THREE.Group(), feather = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.52, 6).translate(0, 0.24, 0), new THREE.MeshBasicMaterial({ color: '#fffdf0' })), at = new THREE.Vector3();
    let gone = false, vrm = null;
    feather.visible = false;
    group.add(feather);

    return {
        group,

        ready: opened(kind).then((made) => {
            if (gone) return;

            vrm = made;
            vrm.scene.scale.setScalar(size);
            vrm.scene.traverse((one) => {
                if (!one.isMesh) return;

                one.frustumCulled = false;
                for (const skin of [].concat(one.material)) { skin.toneMapped = false; drawnWith(skin); if (/HAIR/.test(skin.name) && hair !== '#ffffff') { skin.color?.multiply(new THREE.Color(hair)); skin.emissive?.set(0); skin.matcapFactor?.set(0); } if (/Tops/.test(skin.name)) skin.color?.multiply(new THREE.Color(coat)); }
            });
            group.add(vrm.scene);
            feather.visible = true;
        }).catch((error) => console.warn(`${kind} did not turn up:`, error)),

        /* `busy` is whether they are writing, from 0 to 1. */
        step(dt, time, busy) {
            if (!vrm || !group.visible) return;

            const flip = vrm.meta.metaVersion === '0' ? 1 : -1, turn = (name, x, y, z) => vrm.humanoid.getNormalizedBoneNode(name)?.rotation.set(flip * x, y, flip * z), breath = Math.sin(time * 1.5) * 0.5;

            for (const side of [-1, 1]) {
                const l = side > 0 ? 'left' : 'right', q = DESK[l], pen = side < 0 ? busy : 0;
                turn(`${l}UpperArm`, q[0] + breath * 0.012 + Math.sin(time * 19) * 0.018 * pen, side * (q[1] + Math.sin(time * 3.1) * 0.07 * pen), side * q[2]);
                turn(`${l}LowerArm`, q[3], side * (q[4] + Math.sin(time * 23) * 0.03 * pen), side * q[5]);
                turn(`${l}Hand`, q[6], side * q[7], side * q[8]);
                for (const name of ['Index', 'Middle', 'Ring', 'Little']) for (const part of ['Proximal', 'Intermediate', 'Distal']) turn(`${l}${name}${part}`, 0, 0, side * (side < 0 ? 0.62 : 0.14));
            }

            turn('spine', 0.08 + busy * 0.05, 0, 0);
            turn('chest', 0.04 + breath * 0.014, 0, 0);
            turn('neck', 0.06 + busy * 0.12, Math.sin(time * 0.5) * 0.05, 0);
            turn('head', 0.02 + busy * 0.2, Math.sin(time * 0.43) * 0.08 * (1 - busy), Math.sin(time * 0.37) * 0.03);
            const blink = (time + kind.length * 1.7) % 3.9;
            vrm.expressionManager?.setValue('blink', blink < 0.15 ? Math.sin(blink / 0.15 * Math.PI) : 0);
            vrm.update(dt);

            vrm.humanoid.getRawBoneNode('rightIndexProximal')?.getWorldPosition(at);
            feather.position.copy(group.worldToLocal(at));
            feather.rotation.set(-0.5, 0, -0.5 + Math.sin(time * 19) * 0.12 * busy);
        },

        leave() { gone = true; },
    };
}

/* `group` can be put anywhere at once. Whoever it is turns up in it when
   `ready` is done. Somebody plainer stands in if they cannot be dressed. */
export function person(kind) {
    const group = new THREE.Group();
    let gone = false, them = null;

    const one = {
        group, high: 1,

        /* Anything that they are doing besides standing there. See mercy.js. */
        acts: null, bloom: null,

        ready: (async () => {
            try {
                const vrm = await opened(kind);
                if (gone) return;

                const inner = new THREE.Group();
                inner.add(vrm.scene);
                const dressed = dress(vrm, kind);
                pose(vrm, kind, 0);
                vrm.update(0);
                inner.scale.setScalar(SIZE);
                group.add(inner);
                vrm.springBoneManager?.reset();
                one.high = dressed.high;
                inner.position.y = 1.02 * dressed.high;
                one.bloom = dressed.bloom;
                them = { step(dt, time) { pose(vrm, kind, time, one.acts); vrm.update(dt); dressed.step(time); } };
            } catch (error) {
                console.warn(`${kind} could not be dressed:`, error);
                if (gone) return;

                const being = plain(kind);
                group.add(being.group);
                them = { step: (dt, time) => being.step(time) };
            }
        })(),

        /* Nobody moves while they cannot be seen. */
        step(dt, time) { if (group.visible) them?.step(dt, time); },
        leave() { gone = true; },
    };

    return one;
}
