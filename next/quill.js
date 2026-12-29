/* ============================================================
   The First Quill, the golden thing that belongs to Sagacity. It comes
   back together out of eight pieces.
   ============================================================ */

import * as THREE from 'three';
import { drawn, ease, glow } from './stage.js';

export const PIECES = 8;

const TALL = 3.4;

/* The feather, painted whole. The pieces are strips of it. */
const paint = () => drawn(512, 1536, (b, w, h) => {
    b.clearRect(0, 0, w, h);
    b.lineCap = 'round';

    for (let i = 0; i < 230; i++) for (const side of [-1, 1]) {
        const at = i / 230, y = h * (0.80 - at * 0.76), long = w * 0.47 * Math.sin(Math.PI * (0.08 + at * 0.86)) ** 0.62 * (side > 0 ? 1 : 0.84);
        if ((i * 7 + side * 3) % 61 < 3) continue;

        b.strokeStyle = `hsl(${40 + (i % 5) * 2}, ${88 - (i % 3) * 6}%, ${50 + at * 24 + (i % 4) * 4}%)`;
        b.lineWidth = 7;
        b.beginPath();
        b.moveTo(w / 2, y);
        b.quadraticCurveTo(w / 2 + side * long * 0.6, y - 34, w / 2 + side * long, y - 104);
        b.stroke();
    }

    b.strokeStyle = '#fff6cf';
    b.lineWidth = 15;
    b.beginPath(); b.moveTo(w / 2, h * 0.93); b.lineTo(w / 2, h * 0.05); b.stroke();
    b.strokeStyle = '#a86f1a';
    b.lineWidth = 4;
    b.beginPath(); b.moveTo(w / 2 + 6, h * 0.93); b.lineTo(w / 2 + 3, h * 0.05); b.stroke();

    // The nib, with a slit in it.
    b.fillStyle = '#ffe9a0';
    b.beginPath(); b.moveTo(w / 2 - 17, h * 0.9); b.lineTo(w / 2 + 17, h * 0.9); b.lineTo(w / 2, h * 0.995); b.fill();
    b.strokeStyle = '#6b4208';
    b.lineWidth = 3;
    b.beginPath(); b.moveTo(w / 2, h * 0.94); b.lineTo(w / 2, h * 0.99); b.stroke();
});

export function firstQuill() {
    const group = new THREE.Group(), map = paint(), shine = glow('#ffc94f', 5, 0), parts = [];

    for (let i = 0; i < PIECES; i++) {
        // From the nib upwards. Every piece bends the way the feather does.
        const low = i / PIECES, high = (i + 1) / PIECES, shape = new THREE.PlaneGeometry(TALL / 3, TALL / PIECES, 6, 5), { position, uv } = shape.attributes;

        for (let n = 0; n < position.count; n++) {
            const v = low + uv.getY(n) * (high - low), x = position.getX(n);
            position.setXYZ(n, x + Math.sin(v * 2.4) * 0.2, (v - 0.5) * TALL, -Math.abs(x) * 0.28 + v * v * 0.3);
            uv.setY(n, v);
        }

        const one = new THREE.Group(), mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
        one.add(mesh);
        one.userData = { much: 0, at: i * 2.4 };
        group.add(one);
        parts.push(one);
    }

    shine.position.z = -0.4;
    group.add(shine);
    group.rotation.z = -0.5;

    let whole = 0;

    return {
        group,

        step(dt, time, found) {
            whole = ease(whole, found >= PIECES ? 1 : 0, 1.4, dt);

            parts.forEach((one, i) => {
                const data = one.userData, turn = data.at + time * 0.35, far = (1 - data.much) * 3 + (1 - whole) * 0.14;
                data.much = ease(data.much, i < found ? 1 : 0, 1.8, dt);
                one.visible = data.much > 0.01;

                // They hang close to where they belong, and never quite touch until the last.
                one.position.set(Math.cos(turn) * far, Math.sin(turn * 1.3) * far * 0.6, Math.sin(turn) * far * 0.5);
                one.rotation.set(0, 0, Math.sin(turn) * (1 - whole) * 0.12 + (1 - data.much) * 3);
                one.children[0].material.opacity = Math.min(1, data.much * 1.4);
            });

            group.rotation.y = Math.sin(time * 0.5) * 0.45;
            shine.material.opacity = Math.min(1, found / PIECES) * (0.26 + whole * 0.22 + Math.sin(time * 1.4) * 0.05);
        },
    };
}
