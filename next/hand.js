/* ============================================================
   Your own hand, with your phone in it, seen from where you are. It is the
   hand of somebody in models/, with everybody else's face put away.

   What is on the screen comes from [messages] in script.txt.
   ============================================================ */

import * as THREE from 'three';
import { opened } from './people.js';
import { drawn, ease } from './stage.js';

const WIDE = 0.074, TALL = 0.156, THICK = 0.0085, PX = 720, PY = 1518;

/* How the fingers go round it. How far each joint is bent, and how far apart they are. */
const FINGERS = { Index: [0.12, 0.5, 0.95, 0.1], Middle: [0.1, 0.5, 1, 0.02], Ring: [0.14, 0.6, 1, -0.06], Little: [0.3, 0.8, 0.95, -0.16] };
const THUMB = { Metacarpal: [0, -0.12, 0.25], Proximal: [0, 0.4, 0.1], Distal: [0, 0.75, 0.1] };

/* A card with round corners. */
const card = (b, x, y, w, h, r) => { b.beginPath(); b.roundRect(x, y, w, h, r); };

const lines = (b, text, wide) => { const all = ['']; for (const word of text.split(' ')) { const next = `${all.at(-1)} ${word}`.trim(); if (b.measureText(next).width > wide && all.at(-1)) all.push(word); else all[all.length - 1] = next; } return all; };

export function handset() {
    const group = new THREE.Group(), phone = new THREE.Group(), rig = new THREE.Group();
    let gone = false, shown = [], clock = '23:52', asked = false, since = 9;

    const screen = drawn(PX, PY, () => {}), glass = new THREE.MeshBasicMaterial({ map: screen, toneMapped: false, transparent: true }), body = new THREE.Shape(), r = 0.0095, x = WIDE / 2 - 0.0012, y = TALL / 2 - 0.0012;
    body.moveTo(-x + r, -y); body.lineTo(x - r, -y); body.absarc(x - r, -y + r, r, -Math.PI / 2, 0); body.lineTo(x, y - r); body.absarc(x - r, y - r, r, 0, Math.PI / 2); body.lineTo(-x + r, y); body.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); body.lineTo(-x, -y + r); body.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);

    const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(body, { depth: THICK - 0.0024, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 3, curveSegments: 10 }), new THREE.MeshStandardMaterial({ color: '#1b1e25', roughness: 0.42, metalness: 0.5 })), front = new THREE.Mesh(new THREE.PlaneGeometry(WIDE - 0.004, TALL - 0.004), glass);
    shell.position.z = -THICK / 2 + 0.0012;
    front.position.z = THICK / 2 + 0.0002;
    phone.add(shell, front);
    group.add(phone, rig);

    /* The screen that you see when you have not unlocked it. */
    function paint() {
        screen.again((b, w, h) => {
            b.clearRect(0, 0, w, h);
            b.save();
            card(b, 0, 0, w, h, 86);
            b.clip();

            const night = b.createLinearGradient(0, 0, w * 0.4, h);
            night.addColorStop(0, '#0d1a34'); night.addColorStop(0.55, '#28345e'); night.addColorStop(1, '#6b4a66');
            b.fillStyle = night;
            b.fillRect(0, 0, w, h);

            // It was a good photograph. There are four people in it.
            b.fillStyle = 'rgba(10, 12, 26, .55)';
            b.beginPath(); b.moveTo(0, h); b.lineTo(0, h * 0.86); b.quadraticCurveTo(w * 0.4, h * 0.79, w, h * 0.88); b.lineTo(w, h); b.fill();
            for (const [px, tall] of [[0.3, 118], [0.42, 138], [0.54, 124], [0.66, 142]]) { b.beginPath(); b.arc(w * px, h * 0.862 - tall, 23, 0, 7); b.fill(); card(b, w * px - 27, h * 0.862 - tall + 25, 54, tall, 26); b.fill(); }

            b.textAlign = 'center';
            b.fillStyle = '#ffffff';
            b.font = '400 168px "Alegreya Sans", sans-serif';
            b.fillText(clock, w / 2, 262);
            b.fillStyle = '#1b1e25';
            card(b, w / 2 - 74, 26, 148, 40, 20);
            b.fill();

            // The newest is at the top, and pushes the others down.
            let at = 330;
            b.textAlign = 'left';

            [...shown].reverse().forEach(({ from, text }, i) => {
                const come = i ? 1 : Math.min(1, since * 3.4), ease_ = 1 - (1 - come) ** 3;
                b.font = '400 50px "Alegreya Sans", sans-serif';
                const rows = lines(b, text, w - 146), high = 92 + rows.length * 56;
                b.globalAlpha = ease_;
                b.fillStyle = i ? 'rgba(236, 240, 252, .82)' : '#ffffff';
                card(b, 28, at, w - 56, high, 36);
                b.fill();
                b.fillStyle = '#4a5a86';
                b.font = '700 42px "Alegreya Sans", sans-serif';
                b.fillText(from, 86, at + 56);
                b.fillStyle = '#141824';
                b.font = '400 50px "Alegreya Sans", sans-serif';
                rows.forEach((one, k) => b.fillText(one, 86, at + 112 + k * 56));
                b.globalAlpha = 1;
                at += (high + 20) * (i ? 1 : ease_);
            });

            b.restore();
        });
    }

    paint();

    return {
        group,

        ready: Promise.all([
            Promise.all(['400', '700'].map((one) => document.fonts.load(`${one} 20px "Alegreya Sans"`))).then(() => paint()).catch(() => {}),
            opened('hand').then((vrm) => {
                if (gone) return;

                const flip = vrm.meta.metaVersion === '0' ? 1 : -1, turn = (bone, [bx, by, bz]) => vrm.humanoid.getNormalizedBoneNode(bone)?.rotation.set(flip * bx, by, flip * bz);

                vrm.scene.traverse((part) => {
                    if (!part.isMesh) return;

                    part.frustumCulled = false;
                    for (const skin of [].concat(part.material)) { skin.toneMapped = false; skin.visible = /Body|Tops/.test(skin.name); skin.color?.multiply(new THREE.Color(/Tops/.test(skin.name) ? '#2a3140' : '#7d7470')); skin.shadeColorFactor?.multiplyScalar(0.5); }
                });

                for (const [name, [a, c, d, apart]] of Object.entries(FINGERS)) { turn(`left${name}Proximal`, [0, apart, a]); turn(`left${name}Intermediate`, [0, 0, c]); turn(`left${name}Distal`, [0, 0, d]); }
                for (const [part, how] of Object.entries(THUMB)) turn(`leftThumb${part}`, how);

                vrm.update(0);
                vrm.springBoneManager?.reset();
                vrm.scene.updateMatrixWorld(true);

                // Wherever the hand is, that is where the phone has to be.
                const wrist = vrm.humanoid.getRawBoneNode('leftHand').getWorldPosition(new THREE.Vector3()), along = new THREE.Vector3(0.8, 0.6, 0).normalize(), back = new THREE.Vector3(0, 0, -1), side = new THREE.Vector3().crossVectors(along, back);
                const how = new THREE.Matrix4().makeBasis(along, back, side), put = new THREE.Matrix4().makeTranslation(-0.041, -0.084, -0.027).multiply(how).multiply(new THREE.Matrix4().makeTranslation(-wrist.x, -wrist.y, -wrist.z));
                rig.matrixAutoUpdate = false;
                rig.matrix.copy(put);
                rig.add(vrm.scene);
                rig.updateMatrixWorld(true);
            }).catch((error) => console.warn('No hand to hold it with:', error)),
        ]),

        /* One more of them. */
        hear(message) { shown.push(message); since = 0; asked = true; },
        clear() { shown = []; paint(); },

        /* `lit` is how bright the screen is. */
        step(dt, lit) {
            since += dt;
            if (since < 0.6 || asked) { paint(); asked = since < 0.6; }
            glass.color.setScalar(ease(glass.color.r, lit, 7, dt));
        },

        /* It buzzes for a moment when something comes. */
        buzz: () => since < 0.45 ? Math.sin(since * 190) * (0.45 - since) * 0.004 : 0,

        leave() { gone = true; },
    };
}
