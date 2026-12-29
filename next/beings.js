/* ============================================================
   Those who are not people. The god of wisdom, who is only a hologram
   for now, and the seven Gnophian Syntis, who are not.
   ============================================================ */

import * as THREE from 'three';
import { hologram } from './light.js';
import { ease, glow } from './stage.js';

const curve = (points, turns = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(36), turns);

/* ---------------- the god of wisdom ---------------- */

/* A robe, a hood with nobody in it, and rings of writing that never stop. */
export function keeper() {
    const group = new THREE.Group(), skin = hologram('#a9ffd9'), dim = hologram('#4fd9a4'), light = new THREE.MeshBasicMaterial({ color: '#eafff5', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const add = (shape, material, y = 0, z = 0) => { const mesh = new THREE.Mesh(shape, material); mesh.position.set(0, y, z); group.add(mesh); return mesh; };

    add(curve([[1.15, 0.25], [0.95, 0.5], [0.66, 1.5], [0.56, 2.5], [0.62, 3], [0.8, 3.3], [0.66, 3.55], [0.2, 3.66]], 14), skin);
    add(curve([[0.86, 0.35], [0.7, 0.9], [0.45, 2], [0.4, 3.1]], 9), dim);

    // The hood is open at the front, and there is nobody in it but two lights.
    const cowl = new THREE.LatheGeometry(new THREE.SplineCurve([[0.66, -0.62], [0.52, -0.3], [0.5, 0.05], [0.44, 0.42], [0.26, 0.78], [0.03, 1.12]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26), 30, Math.PI * 0.23, Math.PI * 1.54), bent = cowl.attributes.position;
    for (let i = 0; i < bent.count; i++) { const up = Math.max(0, bent.getY(i)); bent.setZ(i, bent.getZ(i) - up * up * 0.42); }
    cowl.computeVertexNormals();
    add(cowl, skin, 4.05);

    const nobody = add(new THREE.SphereGeometry(0.4, 22, 16), new THREE.MeshBasicMaterial({ color: '#020806', transparent: true, opacity: 0, fog: false }), 4.12, -0.02);
    nobody.scale.set(0.98, 1.2, 0.9);
    const eyes = [-1, 1].map((side) => { const one = add(new THREE.SphereGeometry(0.05, 14, 10), light, 4.14, 0.34); one.position.x = side * 0.14; one.scale.set(1.45, 0.42, 0.5); one.rotation.z = side * 0.16; return one; });

    // Tablets that he is reading while he talks to you.
    const tablets = Array.from({ length: 5 }, (_, i) => { const one = add(new THREE.BoxGeometry(0.42, 0.58, 0.04), dim); one.add(new THREE.LineSegments(new THREE.EdgesGeometry(one.geometry), new THREE.LineBasicMaterial({ color: '#c8ffe6', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); one.userData.at = i / 5 * Math.PI * 2; return one; });

    // Sleeves, folded. He did not bring hands.
    for (const side of [-1, 1]) {
        const sleeve = add(new THREE.CylinderGeometry(0.16, 0.36, 1.35, 12, 1, true), skin, 2.75, 0.34);
        sleeve.position.x = side * 0.5;
        sleeve.rotation.set(-0.72, 0, side * -0.86);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 64;
    const brush = canvas.getContext('2d');
    brush.fillStyle = '#ffffff';
    for (let x = 0; x < 1010;) { const long = 6 + (x * 7919 % 31); brush.fillRect(x, 22, long, 7); if (x * 31 % 7 < 4) brush.fillRect(x, 38, long * 0.7, 7); x += long + 9; }
    const words = new THREE.CanvasTexture(canvas);
    words.wrapS = THREE.RepeatWrapping;
    words.repeat.x = 2;

    const rings = [[1.75, 3.3, 0.3], [2.25, 2.3, -0.2], [1.35, 4.35, 0.5]].map(([wide, y, pace]) => {
        const ring = add(new THREE.CylinderGeometry(wide, wide, 0.34, 70, 1, true), new THREE.MeshBasicMaterial({ map: words, color: '#8dffcb', transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), y);
        ring.userData.pace = pace;
        return ring;
    });

    const shine = glow('#8dffcb', 8, 0), foot = new THREE.Mesh(new THREE.CircleGeometry(1.7, 50), new THREE.MeshBasicMaterial({ map: shine.material.map, color: '#8dffcb', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    shine.position.y = 2.8;
    foot.rotation.x = -Math.PI / 2;
    foot.position.y = 0.05;
    group.add(shine, foot);

    let want = 0, here = 0, broken = 0;

    return {
        group,
        show: (on) => { want = on; if (!on && here < 0.02) broken = 0; },
        break: (how) => { broken = how; here = Math.max(here, 0.9); },

        step(dt, time) {
            here = ease(here, want, want ? 2.2 : 3.4, dt);
            group.visible = here > 0.012;
            if (!group.visible) return;

            // When he is losing himself, he does it in pieces.
            const slip = broken ? Math.max(0, Math.sin(time * 13) * Math.sin(time * 31)) : 0, much = here * (1 - slip * 0.85);
            for (const material of [skin, dim]) { material.uniforms.time.value = time * (broken ? 4 : 1); material.uniforms.much.value = much * (material === dim ? 0.6 : 0.95); }
            light.opacity = much * (Math.sin(time * 0.37) > 0.985 ? 0 : 1);
            for (const eye of eyes) eye.visible = here > 0.5;
            nobody.material.opacity = here * 0.82;
            tablets.forEach((one, i) => { const turn = one.userData.at + time * 0.22; one.position.set(Math.cos(turn) * 2.35, 3 + Math.sin(time * 0.7 + i * 2) * 0.55, Math.sin(turn) * 1.6); one.rotation.y = -turn + Math.PI / 2; one.children[0].material.opacity = much * 0.8; });
            group.scale.set(1 + slip * 0.22, 0.86 + here * 0.14, 1);
            group.position.x = slip * 0.35 * Math.sin(time * 57);
            rings.forEach((ring, i) => { ring.rotation.set(Math.sin(time * 0.3 + i) * 0.16, time * ring.userData.pace * (broken ? 5 : 1), Math.cos(time * 0.24 + i) * 0.12); ring.material.opacity = much * 0.85; });
            shine.material.opacity = here * 0.36;
            foot.material.opacity = here * 0.7;
        },
    };
}

/* ---------------- the Gnophian Syntis ---------------- */

/* One body to begin with: a tall robe like folded leaves, and a mask.
   Everything that makes each of them who they are is added after. */
export function syntis(kind) {
    const group = new THREE.Group(), jade = new THREE.MeshStandardMaterial({ color: '#2f9f6c', roughness: 0.42, metalness: 0.15 }), deep = new THREE.MeshStandardMaterial({ color: '#12573c', roughness: 0.55 }), pale = new THREE.MeshStandardMaterial({ color: '#c6f3d6', roughness: 0.38 }), gold = new THREE.MeshStandardMaterial({ color: '#e3c069', roughness: 0.3, metalness: 0.8 }), lit = new THREE.MeshBasicMaterial({ color: '#c9ffe0' });
    const moving = [];
    const add = (shape, material, x = 0, y = 0, z = 0, into = group) => { const mesh = new THREE.Mesh(shape, material); mesh.position.set(x, y, z); into.add(mesh); return mesh; };
    const both = (make) => [-1, 1].map(make);

    const stout = { warrior: 1.28, resource: 1.12, leader: 1.12 }[kind] ?? 1, tall = { law: 1.12, leader: 1.14, medic: 0.94, resource: 0.95 }[kind] ?? 1;

    add(curve([[0.95, 0], [0.82, 0.35], [0.5, 1.4], [0.36, 2.2], [0.44, 2.75], [0.58, 3], [0.3, 3.22], [0.12, 3.3]], 11), jade);

    // Leaves laid over the robe, all the way down.
    const petal = new THREE.ConeGeometry(0.17, 0.72, 5).scale(1, 1, 0.32), at = new THREE.Object3D();

    for (const [material, odd] of [[jade, 0], [deep, 1]]) {
        const leaves = new THREE.InstancedMesh(petal, material, 27);
        let n = 0;

        for (let row = odd; row < 5; row += 2) for (let i = 0; i < 9; i++) {
            const turn = (i + odd * 0.5) / 9 * Math.PI * 2, out = 0.44 + (4 - row) * 0.09;
            at.position.set(Math.sin(turn) * out, 2.5 - (4 - row) * 0.5, Math.cos(turn) * out);
            at.rotation.set(Math.PI - 0.24, turn, 0, 'YXZ');
            at.updateMatrix();
            leaves.setMatrixAt(n, at.matrix);
            n += 1;
        }

        leaves.count = n;
        leaves.frustumCulled = false;
        group.add(leaves);
    }

    const head = new THREE.Group();
    head.position.y = 3.62;
    group.add(head);
    add(new THREE.SphereGeometry(0.31, 26, 20), pale, 0, 0, 0, head).scale.set(0.84, 1.22, 0.86);
    if (kind !== 'law') both((side) => { const eye = add(new THREE.SphereGeometry(0.036, 12, 8), new THREE.MeshBasicMaterial({ color: '#0b3a28' }), side * 0.105, 0.02, 0.246, head); eye.scale.set(1.5, kind === 'priestess' ? 0.22 : 0.8, 0.5); return eye; });
    add(new THREE.ConeGeometry(0.03, 0.2, 5), jade, 0, 0.2, 0.25, head).rotation.x = -0.3;

    const arm = (side, x, y, z) => {
        const from = new THREE.Vector3(side * 0.44, 2.92, 0), to = new THREE.Vector3(x, y, z), way = to.clone().sub(from), limb = add(new THREE.CapsuleGeometry(0.075, way.length(), 5, 12), jade);
        limb.position.copy(from).add(to).multiplyScalar(0.5);
        limb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
        add(new THREE.SphereGeometry(0.1, 14, 10), pale, x, y, z);
    };

    const branch = (into, side, points, thick, material = deep) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x * side, y, z))), 18, thick, 6), material, 0, 0, 0, into);

    if (kind === 'medic') {
        // Moth wings, and feelers.
        both((side) => {
            const wing = new THREE.Group(), shape = new THREE.Shape();
            shape.moveTo(0, 0);
            shape.bezierCurveTo(0.6, 1.1, 1.9, 1.5, 2.1, 0.9);
            shape.bezierCurveTo(2.2, 0.3, 1.5, -0.1, 1.1, -0.15);
            shape.bezierCurveTo(1.7, -0.6, 1.4, -1.6, 0.9, -1.5);
            shape.bezierCurveTo(0.5, -1.4, 0.15, -0.6, 0, 0);
            const sheet = add(new THREE.ShapeGeometry(shape, 18), new THREE.MeshStandardMaterial({ color: '#8fe6b4', side: THREE.DoubleSide, roughness: 0.6, emissive: '#1d6b48', emissiveIntensity: 0.5 }), 0, 0, 0, wing);
            sheet.scale.x = side;
            for (const [x, y, wide] of [[1.45, 0.62, 0.26], [0.95, -0.9, 0.18]]) { add(new THREE.CircleGeometry(wide, 26), deep, x * side, y, 0.012, wing); add(new THREE.CircleGeometry(wide * 0.6, 26), lit, x * side, y, 0.02, wing); add(new THREE.CircleGeometry(wide * 0.26, 20), deep, x * side, y, 0.028, wing); }
            wing.position.set(side * 0.12, 2.75, -0.32);
            group.add(wing);
            branch(head, side, [[0.08, 0.3, 0.1], [0.2, 0.62, 0.16], [0.46, 0.84, 0.12]], 0.018, pale);
            moving.push((time) => { wing.rotation.y = side * (0.24 + Math.sin(time * 1.1) * 0.16); });
        });
        arm(-1, -0.22, 2.2, 0.62); arm(1, 0.22, 2.2, 0.62);
        moving.push((time) => { warm.scale.setScalar(1.3 + Math.sin(time * 2) * 0.12); });
        const warm = glow('#c9ffe0', 1.3, 0.8);
        warm.position.set(0, 2.32, 0.74);
        group.add(warm);
    }

    if (kind === 'resource') {
        // Six arms, and something growing over every hand.
        for (const [y, z, out] of [[2.3, 0.5, 0.75], [2.95, 0.35, 1.12], [3.6, 0.15, 1.05]]) both((side) => {
            arm(side, side * out, y, z);
            const fruit = add(new THREE.IcosahedronGeometry(0.15, 1), y > 3 ? gold : lit, side * out, y + 0.3, z);
            moving.push((time) => { fruit.position.y = y + 0.32 + Math.sin(time * 1.3 + y * 3 + side) * 0.07; fruit.rotation.y = time; });
        });
        for (let i = 0; i < 16; i++) { const turn = i / 16 * Math.PI * 2; add(new THREE.ConeGeometry(0.045, 0.4, 5), gold, Math.sin(turn) * 0.24, 0.32, Math.cos(turn) * 0.2, head).rotation.set(Math.cos(turn) * 0.4, 0, -Math.sin(turn) * 0.4); }
    }

    if (kind === 'priestess') {
        // A veil, and a halo with one flame in it.
        const veil = add(curve([[0.34, 0.42], [0.42, 0.1], [0.5, -0.6], [0.74, -1.9]], 18), new THREE.MeshStandardMaterial({ color: '#dffbe8', transparent: true, opacity: 0.34, side: THREE.DoubleSide, roughness: 0.4, depthWrite: false }), 0, 0, -0.06, head);
        veil.scale.z = 0.85;
        const halo = add(new THREE.TorusGeometry(0.72, 0.026, 8, 60), gold, 0, 0.24, -0.3, head), flame = glow('#ffe7a8', 0.9, 0.95);
        flame.position.set(0, 2.42, 0.72);
        group.add(flame);
        add(new THREE.CylinderGeometry(0.055, 0.065, 0.34, 12), pale, 0, 2.18, 0.72);
        arm(-1, -0.12, 2.06, 0.66); arm(1, 0.12, 2.06, 0.66);
        moving.push((time) => { halo.rotation.z = time * 0.2; flame.scale.setScalar(0.85 + Math.sin(time * 9) * 0.05 + Math.sin(time * 23) * 0.04); });
    }

    if (kind === 'law') {
        // A blindfold, and a pair of scales that is always level.
        add(new THREE.CylinderGeometry(0.275, 0.275, 0.13, 26), deep, 0, 0.03, 0, head);
        arm(-1, -0.34, 2.1, 0.5); arm(1, 0.72, 3.5, 0.42);
        const beam = new THREE.Group();
        beam.position.set(0.72, 3.72, 0.42);
        group.add(beam);
        add(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), gold, 0, 0, 0, beam).rotation.z = Math.PI / 2;
        both((side) => { add(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 5), gold, side * 0.66, -0.35, 0, beam); add(new THREE.CylinderGeometry(0.26, 0.12, 0.09, 24), gold, side * 0.66, -0.72, 0, beam); });
        both((side) => branch(head, side, [[0.16, 0.3, 0], [0.24, 0.62, 0], [0.1, 0.98, 0]], 0.036, gold));
        moving.push((time) => { beam.rotation.z = Math.sin(time * 0.7) * 0.02; });
    }

    if (kind === 'guardian') {
        // Antlers with books caught in them.
        both((side) => {
            branch(head, side, [[0.14, 0.28, 0], [0.5, 0.72, 0], [0.62, 1.34, 0.1]], 0.05);
            branch(head, side, [[0.42, 0.62, 0], [0.84, 0.82, 0.08], [1.08, 1.22, 0]], 0.036);
            branch(head, side, [[0.56, 0.96, 0], [0.4, 1.24, 0.1], [0.36, 1.6, 0]], 0.03);
            const book = add(new THREE.BoxGeometry(0.26, 0.34, 0.08), side > 0 ? gold : pale, side * 0.9, 1.42, 0.1, head);
            moving.push((time) => { book.rotation.set(0.1, time * 0.5 * side, Math.sin(time + side) * 0.14); });
        });
        arm(-1, -0.3, 2.15, 0.62); arm(1, 0.3, 2.15, 0.62);
        add(new THREE.BoxGeometry(0.72, 0.94, 0.16), deep, 0, 2.2, 0.66).rotation.x = -0.12;
        add(new THREE.TorusGeometry(0.15, 0.022, 8, 24), gold, 0, 2.28, 0.76);
    }

    if (kind === 'warrior') {
        // Shoulders like doors, and a spear taller than the throne.
        both((side) => { const plate = add(new THREE.SphereGeometry(0.42, 18, 12, 0, 7, 0, 1.7), deep, side * 0.66, 2.86, 0); plate.scale.set(1, 0.8, 1.05); plate.rotation.z = side * -0.4; for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(0.075, 0.44, 6), gold, side * (0.62 + i * 0.16), 3.26 - i * 0.13, 0).rotation.z = side * (-0.25 - i * 0.3); });
        arm(-1, -0.5, 2, 0.42); arm(1, 1.02, 2.4, 0.42);
        add(new THREE.CylinderGeometry(0.035, 0.035, 5.2, 10), deep, 1.02, 2.5, 0.42);
        const tip = add(new THREE.ConeGeometry(0.14, 0.78, 4), lit, 1.02, 5.45, 0.42);
        tip.scale.z = 0.35;
        for (let i = 0; i < 9; i++) add(new THREE.ConeGeometry(0.05, 0.42, 5), jade, 0, 0.36 - i * 0.02, 0.18 - i * 0.055, head).rotation.x = -0.3 - i * 0.16;
    }

    if (kind === 'leader') {
        // A crown that is still growing.
        for (let i = 0; i < 7; i++) {
            const turn = (i - 3) * 0.36, high = 1.35 - Math.abs(i - 3) * 0.16;
            branch(head, 1, [[Math.sin(turn) * 0.2, 0.26, 0], [Math.sin(turn) * 0.62, 0.28 + high * 0.5, 0.04], [Math.sin(turn) * 0.95, 0.24 + high, -0.04]], 0.036, gold);
            const bud = add(new THREE.OctahedronGeometry(0.085), lit, Math.sin(turn) * 0.95, 0.34 + high, -0.04, head);
            moving.push((time) => { bud.rotation.y = time + i; bud.scale.setScalar(1 + Math.sin(time * 1.6 + i) * 0.14); });
        }
        arm(-1, -0.62, 2.1, 0.5); arm(1, 0.62, 2.1, 0.5);
        const cloak = add(curve([[0.6, 3.05], [0.86, 2.2], [1.25, 0.9], [1.7, 0.02]], 24), new THREE.MeshStandardMaterial({ color: '#0f4a33', side: THREE.DoubleSide, roughness: 0.7 }), 0, 0, -0.22);
        cloak.scale.z = 0.7;
    }

    group.scale.set(stout, tall, stout);

    return { group, step(time) { for (const move of moving) move(time); head.rotation.y = Math.sin(time * 0.31 + stout * 9) * 0.12; group.position.y = Math.sin(time * 0.6 + tall * 7) * 0.05 + 0.12; } };
}
