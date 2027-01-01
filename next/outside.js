/* ============================================================
   What is outside your window: a street, a tree, and houses where the
   lights are on. Your room is upstairs. It is never the same season
   twice, and it only changes while you have your nose in a book.
   ============================================================ */

import * as THREE from 'three';
import { dice, drawn, glow } from './stage.js';
import { gather } from './mason.js';

/* The sky from top to bottom, the leaves and how many there are, the
   ground, and what is in the air. */
const SEASONS = [
    { sky: ['#050a1e', '#1b2d5e', '#41548a'], leaf: ['#1d4a30', '#0f2c1e'], many: 1,    ground: '#1a2a22', roof: '#1b2033' },
    { sky: ['#070d24', '#1f3264', '#4a5c8c'], leaf: ['#2b5a35', '#17351f'], many: 1,    ground: '#1c2e23', roof: '#1b2033' },
    { sky: ['#0b1030', '#3a3560', '#80607a'], leaf: ['#b0622a', '#6b3517'], many: 0.9,  ground: '#33291c', roof: '#20202f', falling: '#b0622a' },
    { sky: ['#0a1028', '#2c3a5c', '#5a6580'], leaf: ['#a8642c', '#5d3216'], many: 0.28, ground: '#553720', roof: '#20222f', falling: '#a8642c' },
    { sky: ['#0d1526', '#36455f', '#65748c'], leaf: ['#7a5128', '#4a2f18'], many: 0.02, ground: '#2c2a25', roof: '#23262f' },
    { sky: ['#152036', '#4b5c78', '#8d9cb4'], leaf: ['#ffffff', '#cfdbea'], many: 0,    ground: '#cdd9e8', roof: '#d8e2ee', falling: '#ffffff', snow: true },
    { sky: ['#0d1738', '#434f86', '#9a7f9c'], leaf: ['#eab0c4', '#a8708c'], many: 0.62, ground: '#24402c', roof: '#1f2336', falling: '#eab0c4' },
    { sky: ['#050a1e', '#1b2d5e', '#41548a'], leaf: ['#1d4a30', '#0f2c1e'], many: 1,    ground: '#1a2a22', roof: '#1b2033' },
];

const FLOOR = -3.1;                               // how far down the street is

export function outside(x) {
    const group = new THREE.Group(), roll = dice(5521), plain = (colour) => new THREE.MeshBasicMaterial({ color: colour });
    group.position.x = x;

    const put = (shape, material, px, py, pz, turn = 0) => { const mesh = new THREE.Mesh(shape, material); mesh.position.set(px, py, pz); mesh.rotation.y = turn; group.add(mesh); return mesh; };

    /* ---------------- sky ---------------- */

    const heaven = drawn(16, 256, () => {});
    put(new THREE.PlaneGeometry(130, 62), new THREE.MeshBasicMaterial({ map: heaven, fog: false }), 0, 15, -58);

    const points = [];
    for (let i = 0; i < 260; i++) points.push((roll() - 0.5) * 92, 3 + roll() * 34, -56);
    const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), new THREE.PointsMaterial({ color: '#eaf0ff', size: 0.2, transparent: true, opacity: 0.85 }));
    group.add(stars);

    const moon = put(new THREE.CircleGeometry(1.5, 40), plain('#f6f1dc'), 9, 14.5, -52), ring = glow('#c9d6ff', 11, 0.5);
    ring.position.copy(moon.position);
    group.add(ring);

    /* ---------------- the street ---------------- */

    const ground = plain('#1a2a22'), road = plain('#22252f'), path = plain('#3a3d48');
    const flat = (wide, deep, material, py, pz) => { const mesh = put(new THREE.PlaneGeometry(wide, deep), material, 0, py, pz); mesh.rotation.x = -Math.PI / 2; };
    flat(120, 60, ground, FLOOR, -30);
    flat(120, 4.6, road, FLOOR + 0.02, -12.5);
    flat(120, 1.1, path, FLOOR + 0.03, -9.6);
    flat(120, 1.1, path, FLOOR + 0.03, -15.4);

    // Houses, and somebody in most of them.
    const roofs = plain('#1b2033'), panes = [];

    const house = (hx, hz, wide, tall, tone, turn) => {
        const home = new THREE.Group(), deep = 5, front = plain(tone), side = plain(new THREE.Color(tone).multiplyScalar(0.62));
        home.position.set(hx, FLOOR, hz);
        home.rotation.y = turn;

        const walls = new THREE.Mesh(new THREE.BoxGeometry(wide, tall, deep), [side, side, front, front, front, side]);
        walls.position.y = tall / 2;

        const gable = new THREE.Shape([new THREE.Vector2(-deep / 2 - 0.35, 0), new THREE.Vector2(deep / 2 + 0.35, 0), new THREE.Vector2(0, 2.1)]);
        const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: wide + 0.5, bevelEnabled: false }), roofs);
        roof.rotation.y = Math.PI / 2;
        roof.position.set(-wide / 2 - 0.25, tall, 0);

        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.5), side);
        stack.position.set(wide * 0.28, tall + 1.7, -0.6);
        home.add(walls, roof, stack);

        for (let floor = 0; floor < Math.floor(tall / 2.5); floor++) for (let i = 0; i < 3; i++) {
            const on = roll() < 0.42, pane = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1), plain(on ? ['#ffcf7d', '#ffb95e', '#ffe0a6'][Math.floor(roll() * 3)] : '#0f1626'));
            const frame = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.17), plain('#0b0f1a'));
            const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 1), frame.material);
            pane.position.set((i - 1) * wide * 0.3, 1.35 + floor * 2.55, deep / 2 + 0.04);
            frame.position.copy(pane.position).setZ(deep / 2 + 0.02);
            bar.position.copy(pane.position).setZ(deep / 2 + 0.05);
            home.add(frame, pane, bar);

            if (!on) continue;

            const spill = glow('#ffb95e', 2.4, 0.3);
            spill.position.copy(pane.position).setZ(deep / 2 + 0.2);
            home.add(spill);
            panes.push(pane);
        }

        group.add(home);
    };

    house(-13.5, -21, 6.6, 5.3, '#2c3350', 0.06);
    house(-5.4, -20.5, 6, 6.1, '#363250', 0);
    house(2.6, -21, 6.4, 5.2, '#2b3a50', -0.03);
    house(10.8, -20.4, 6.2, 6.3, '#39334b', -0.05);
    house(19.4, -21, 7, 5.4, '#2c3350', -0.09);

    // A street lamp, and the light under it.
    const iron = plain('#12151f'), bulb = plain('#ffe2a8'), under = glow('#ffc878', 5.4, 0.62);
    put(new THREE.CylinderGeometry(0.05, 0.08, 4.4, 10), iron, 3.1, FLOOR + 2.2, -9.4);
    put(new THREE.CylinderGeometry(0.12, 0.26, 0.42, 6), bulb, 3.1, FLOOR + 4.55, -9.4);
    put(new THREE.ConeGeometry(0.34, 0.26, 6), iron, 3.1, FLOOR + 4.88, -9.4);
    under.position.set(3.1, FLOOR + 4.5, -9.3);

    const puddle = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshBasicMaterial({ map: under.material.map, color: '#ffbf6e', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(3.1, FLOOR + 0.06, -9.4);
    group.add(under, puddle);

    /* ---------------- the tree ---------------- */

    const bark = plain('#15131a'), frost = plain('#e6eef8'), tips = [], up = new THREE.Vector3(0, 1, 0);

    const grow = (from, aim, long, thick, left) => {
        const to = from.clone().addScaledVector(aim, long), limb = new THREE.Mesh(new THREE.CylinderGeometry(thick * 0.62, thick, long, 7), bark), cap = new THREE.Mesh(new THREE.CylinderGeometry(thick * 0.5, thick * 0.8, long, 5), frost);
        limb.position.copy(from).add(to).multiplyScalar(0.5);
        limb.quaternion.setFromUnitVectors(up, aim);
        cap.position.copy(limb.position).add(new THREE.Vector3(0, thick * 0.55, 0));
        cap.quaternion.copy(limb.quaternion);
        group.add(limb, cap);

        if (left === 0) { tips.push(to); return; }
        if (left < 3) tips.push(to);

        const many = left > 2 ? 3 : 2, start = roll() * 7;

        for (let i = 0; i < many; i++) {
            const turn = start + i / many * Math.PI * 2, spread = 0.42 + roll() * 0.34;
            const next = new THREE.Vector3(Math.cos(turn) * spread, 0.86, Math.sin(turn) * spread).add(aim.clone().multiplyScalar(0.55)).normalize();
            grow(to, next, long * (0.68 + roll() * 0.12), thick * 0.6, left - 1);
        }
    };

    grow(new THREE.Vector3(-1.5, FLOOR, -6.4), new THREE.Vector3(0.04, 1, 0.03).normalize(), 2, 0.19, 4);

    const MOST = 3000, leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.066, 0), new THREE.MeshBasicMaterial(), MOST), at = new THREE.Object3D(), light = new THREE.Color(), shade = new THREE.Color(), one = new THREE.Color(), spots = [];

    for (let i = 0; i < MOST; i++) {
        const tip = tips[Math.floor(roll() * tips.length)];
        at.position.set(tip.x + (roll() - 0.5) * 0.95, tip.y + (roll() - 0.5) * 0.8, tip.z + (roll() - 0.5) * 0.95);
        at.rotation.set(roll() * 6, roll() * 6, roll() * 6);
        at.scale.setScalar(0.7 + roll() * 1.1);
        at.updateMatrix();
        leaves.setMatrixAt(i, at.matrix);
        spots.push([Math.min(1, Math.max(0, (at.position.y + 0.3) / 3.4 + (at.position.x - tip.x) * 0.4)), roll()]);
    }

    leaves.frustumCulled = false;
    group.add(leaves);

    /* ---------------- what is in the air ---------------- */

    const air = new THREE.BufferGeometry(), flecks = [], paces = [];
    for (let i = 0; i < 420; i++) { flecks.push((roll() - 0.5) * 15, FLOOR + roll() * 9, -1.2 - roll() * 13); paces.push(0.35 + roll() * 0.6); }
    air.setAttribute('position', new THREE.Float32BufferAttribute(flecks, 3));
    const falling = new THREE.Points(air, new THREE.PointsMaterial({ color: '#ffffff', size: 0.075, transparent: true, opacity: 0.85 }));
    group.add(falling);

    // A street is a lot of small things, and hardly any of them move.
    gather(group, panes, [ground, road, path, roofs, frost]);
    const snowy = group.children.filter(({ material }) => material === frost);

    let now = null;

    return {
        group,

        set(season) {
            if (now === season) return;

            now = season;
            const { sky, leaf, many, ground: earth, roof, falling: fleck, snow } = SEASONS[season];

            heaven.again((brush, width, height) => {
                const fade = brush.createLinearGradient(0, 0, 0, height);
                sky.forEach((colour, i) => fade.addColorStop([0, 0.52, 0.8][i], colour));
                brush.fillStyle = fade;
                brush.fillRect(0, 0, width, height);
            });

            ground.color.set(earth);
            roofs.color.set(roof);
            path.color.set(snow ? '#b9c6d8' : '#3a3d48');
            road.color.set(snow ? '#7d8a9f' : '#22252f');
            for (const cap of snowy) cap.visible = Boolean(snow);

            leaves.count = Math.round(MOST * many);
            light.set(leaf[0]);
            shade.set(leaf[1]);
            spots.forEach(([high, luck], i) => leaves.setColorAt(i, one.copy(shade).lerp(light, high).multiplyScalar(0.82 + luck * 0.5)));
            leaves.instanceColor.needsUpdate = true;

            falling.visible = Boolean(fleck);
            if (fleck) falling.material.color.set(fleck);
            falling.geometry.setDrawRange(0, snow ? 420 : 46);
            stars.material.opacity = snow ? 0.25 : 0.85;
        },

        step(dt, time) {
            leaves.rotation.z = Math.sin(time * 0.7) * 0.004;
            for (const [i, pane] of panes.entries()) if (i % 4 === 1) pane.material.color.setScalar(1).multiply(one.set('#ffcf7d')).multiplyScalar(0.94 + Math.sin(time * 2 + i) * 0.03);
            if (!falling.visible) return;

            const where = air.attributes.position;
            for (let i = 0; i < where.count; i++) { let y = where.getY(i) - paces[i] * dt; if (y < FLOOR) y += 9; where.setY(i, y); where.setX(i, where.getX(i) + Math.sin(time + i) * dt * 0.16); }
            where.needsUpdate = true;
        },
    };
}
