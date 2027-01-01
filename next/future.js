/* ============================================================
   How Sagacity builds. White shell, dark glass, a gold seam where two
   pieces meet, and one thin line of the same green light in everything, so
   that all of it belongs to the terminal. No two straight walls meet if
   they can help it. The same kit makes a tower that you see from across the
   river, and one that you stand underneath.
   ============================================================ */

import * as THREE from 'three';
import { drawn } from './stage.js';

const TAU = Math.PI * 2;

/* Offices, libraries and flats, all with somebody still up. */
const panes = (bright) => drawn(512, 512, (b, w, h) => {
    let seed = 4409;
    const any = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const g = b.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5fb8b4'); g.addColorStop(0.5, '#1f6470'); g.addColorStop(1, '#123c4a');
    b.fillStyle = bright ? '#000000' : g;
    b.fillRect(0, 0, w, h);

    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const lit = any(), warm = any() > 0.35;
        if (lit > 0.8) { b.globalAlpha = 0.3 + any() * 0.6; b.fillStyle = warm ? '#ffd696' : '#a8ffe0'; b.fillRect(x * 32 + 3, y * 32 + 8, 26, 17); b.globalAlpha = 1; }
        else if (!bright) { b.fillStyle = `rgba(200, 245, 240, ${any() * 0.2})`; b.fillRect(x * 32 + 2, y * 32 + 5, 28, 23); }
    }

    // A floor, and then another one.
    b.fillStyle = bright ? '#000000' : '#e9f2ec';
    for (let y = 0; y < 16; y++) b.fillRect(0, y * 32, w, 5);
    b.fillStyle = bright ? '#000000' : 'rgba(233, 242, 236, .8)';
    for (let x = 0; x < 16; x += 2) b.fillRect(x * 32, 0, 3, h);
});

/* One set for each place, because mason.js marks whatever it is given. */
export function fabric() {
    const glass = new THREE.MeshStandardMaterial({ map: panes(false), emissive: '#ffffff', emissiveMap: panes(true), emissiveIntensity: 0.9, roughness: 0.16, metalness: 0.25 });
    for (const map of [glass.map, glass.emissiveMap]) map.wrapS = map.wrapT = THREE.RepeatWrapping;

    return {
        glass,
        shell: new THREE.MeshStandardMaterial({ color: '#f4f7f2', roughness: 0.36, metalness: 0.04, side: THREE.DoubleSide }),
        gold: new THREE.MeshStandardMaterial({ color: '#e2bd62', roughness: 0.3, metalness: 0.65, emissive: '#6a4a12', emissiveIntensity: 0.35 }),
        seam: new THREE.MeshBasicMaterial({ color: '#8dffcf', fog: false }),
        green: new THREE.MeshStandardMaterial({ color: '#6faf4c', roughness: 1 }),
    };
}

const lap = (shape, across, up) => { const uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * up); return shape; };

/* How wide a tower is, from the ground up. Everything on it follows this. */
const LINES = {
    petal: [[0, 1.12], [0.05, 1.02], [0.28, 0.84], [0.56, 0.93], [0.8, 0.76], [0.94, 0.4], [1, 0.04]],
    spire: [[0, 1.2], [0.08, 0.9], [0.3, 0.66], [0.52, 0.72], [0.74, 0.52], [0.92, 0.2], [1, 0.03]],
};

function along(line, v) {
    let i = 0;
    while (i < line.length - 2 && v > line[i + 1][0]) i += 1;
    const [a, p] = line[i], [b, q] = line[i + 1], t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return p + (q - p) * t * t * (3 - 2 * t);
}

/* A white rib that goes all the way up the outside, and then a little further. */
function fin(line, r, tall, wide, over, steps) {
    const spots = [], maps = [], order = [], thick = 0.075 * r;

    for (let i = 0; i <= steps; i++) {
        const v = i / steps * (1 + over), out = (v < 1 ? along(line, v) : 0.04 + (v - 1) * 0.6) * r, w = wide * r * Math.sin(Math.PI * Math.min(1, 0.16 + v / (1 + over) * 0.84)) ** 0.7 + 0.004, y = v * tall;
        for (const [side, up] of [[-1, 0.02], [-0.6, 1], [0.6, 1], [1, 0.02]]) { spots.push(side * w, y, out + up * thick); maps.push(side, v); }
        if (i < steps) for (let k = 0; k < 3; k++) { const n = i * 4 + k; order.push(n, n + 1, n + 4, n + 1, n + 5, n + 4); }
    }

    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(maps, 2));
    shape.setIndex(order);
    shape.computeVertexNormals();
    return shape;
}

const lathe = (points, round) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), round);

/* Puts one up. `fine` is how close you are going to get to it: 1 is across a
   valley, and 2 is the other side of the street. `r` is how wide, and `tall`
   how high, both in metres. */
export function raise(build, { glass, shell, gold, seam, green }, [x, y, z], { kind = 'petal', r = 1, tall = 4, turn = 0, fine = 1, tone = '#ffffff', lean = 0 } = {}) {
    const round = fine > 1 ? 48 : 18, ribs = fine > 1 ? 24 : 9, tube = fine > 1 ? 10 : 5, at = (u, v, w = 0) => [x + Math.cos(turn) * u + Math.sin(turn) * w, y + v, z - Math.sin(turn) * u + Math.cos(turn) * w], floors = Math.max(1, Math.round(tall / (fine > 1 ? 14 : 3.4) * 2) / 2);
    const ring = (skin, out, up, thick, more = {}) => build.lay(skin, new THREE.TorusGeometry(out, thick, tube, round), at(0, up), { tip: Math.PI / 2, turn, ...more });

    if (kind === 'petal' || kind === 'spire') {
        const line = LINES[kind], many = kind === 'petal' ? 5 : 3;
        build.lay(glass, lap(lathe(Array.from({ length: ribs + 1 }, (_, i) => [along(line, i / ribs) * r * 0.95, i / ribs * tall]), round), 2, floors), [x, y, z], { turn, lean });
        for (let i = 0; i < many; i++) build.lay(shell, fin(line, r, tall, kind === 'petal' ? 0.24 : 0.2, kind === 'petal' ? 0.1 : 0.22, ribs * 2), [x, y, z], { turn: turn + i / many * TAU, tint: tone });
        build.lay(shell, lathe([[r * 1.3, 0], [r * 1.3, 0.05 * r], [r * 1.14, 0.14 * r], [r, 0.14 * r]], round), [x, y, z], { tint: tone });
        ring(seam, r * 1.235, 0.095 * r, 0.018 * r);
        ring(gold, along(line, 0.56) * r * 1.03, tall * 0.56, 0.045 * r);
        ring(seam, r * (kind === 'petal' ? 0.72 : 0.5), tall * (kind === 'petal' ? 1.03 : 0.9), 0.03 * r);
        return;
    }

    if (kind === 'stack') {
        // Plates, put down by somebody who was called away.
        const many = Math.max(2, Math.round(tall / (r * 1.25)));
        for (let i = 0; i < many; i++) {
            const v = i / many, big = r * (1.06 - v * 0.3 + (i % 2) * 0.12), up = v * tall, high = tall / many, dx = Math.sin(i * 2.1) * r * 0.16, dz = Math.cos(i * 1.7) * r * 0.16, spot = at(dx, up, dz);
            build.lay(glass, lap(new THREE.CylinderGeometry(big * 0.8, big * 0.86, high, round, 1, true), 2, 0.25 * Math.max(1, Math.round(high / (fine > 1 ? 3.4 : 0.8)))), [spot[0], spot[1] + high / 2, spot[2]], { turn });
            build.lay(shell, lathe([[0, -0.02 * r], [big * 0.92, -0.02 * r], [big * 1.06, 0.07 * r], [big * 1.04, 0.15 * r], [big * 0.9, 0.18 * r], [0, 0.18 * r]], round), [spot[0], spot[1] + high * 0.92, spot[2]], { tint: tone });
            build.lay(seam, new THREE.TorusGeometry(big * 1.055, 0.016 * r, tube, round), [spot[0], spot[1] + high * 0.92 + 0.1 * r, spot[2]], { tip: Math.PI / 2 });

            // Whatever will grow at that height.
            if (i === many - 1 || i % 2) for (let k = 0; k < (fine > 1 ? 9 : 4); k++) { const a = k * 2.4 + i, out = big * (0.5 + (k % 3) * 0.17), up_ = high * 0.92 + 0.2 * r; build.lay(green, new THREE.IcosahedronGeometry(r * (0.13 + (k % 3) * 0.05), fine > 1 ? 2 : 1), [spot[0] + Math.cos(a) * out, spot[1] + up_, spot[2] + Math.sin(a) * out], { turn: a, size: [1, 0.8, 1], tint: ['#a8dc7c', '#7cc06a', '#d0e68a'][k % 3] }); }
        }
        return;
    }

    if (kind === 'blade') {
        // Two halves of something, leaning together, with everybody in between.
        const shape = new THREE.Shape(); shape.moveTo(-r * 0.95, 0); shape.bezierCurveTo(-r * 1.1, tall * 0.4, -r * 0.5, tall * 0.86, r * 0.3, tall); shape.bezierCurveTo(r * 0.75, tall * 0.7, r * 0.95, tall * 0.3, r * 0.9, 0); shape.closePath();
        const slab = new THREE.ExtrudeGeometry(shape, { depth: r * 0.16, bevelEnabled: true, bevelSize: r * 0.04, bevelThickness: r * 0.05, bevelSegments: fine > 1 ? 3 : 1, curveSegments: fine > 1 ? 18 : 7 });
        for (const side of [-1, 1]) build.lay(shell, slab, at(0, 0, side > 0 ? r * 0.4 : -r * 0.56), { turn, tint: tone });
        const inner = new THREE.ExtrudeGeometry(shape, { depth: r * 0.9, bevelEnabled: false, curveSegments: fine > 1 ? 18 : 7 }), p = inner.attributes.position, uv = inner.attributes.uv;
        for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / r * 0.5, p.getY(i) / tall * floors);
        build.lay(glass, inner, at(0, 0, -r * 0.45), { turn, size: [0.93, 0.965, 1] });
        for (const v of [0.34, 0.62]) build.lay(gold, new THREE.TorusGeometry(r * (1.32 - v * 0.6), 0.045 * r, tube, round), at(0, tall * v), { tip: Math.PI / 2 - 0.2, turn });
        build.lay(seam, new THREE.TorusGeometry(r * 1.2, 0.02 * r, tube, round), at(0, 0.05 * r), { tip: Math.PI / 2 });
        return;
    }

    // Somewhere to live, if you would like to see the stars.
    build.lay(shell, lathe([[r * 1.12, 0], [r * 1.12, 0.12 * r], [r * 1.02, 0.34 * r], [r * 0.92, 0.36 * r]], round), [x, y, z], { tint: tone });
    build.lay(glass, lap(new THREE.SphereGeometry(r * 0.96, round, fine > 1 ? 20 : 8, 0, TAU, 0, Math.PI / 2), 2, 0.5), at(0, 0.3 * r), { turn, size: [1, tall / r - 0.3, 1] });
    for (let i = 0; i < 3; i++) build.lay(shell, new THREE.TorusGeometry(r * 0.99, 0.055 * r, tube, round, Math.PI), at(0, 0.3 * r), { turn: turn + i / 3 * Math.PI, size: [1, tall / r - 0.3, 1], tint: tone });
    ring(seam, r * 1.1, 0.16 * r, 0.02 * r);
    build.lay(gold, new THREE.SphereGeometry(0.1 * r, tube * 2, tube), at(0, tall + 0.03 * r));
    build.lay(shell, new THREE.CylinderGeometry(r * 0.36, r * 0.36, r * 0.5, round, 1, false, 0, Math.PI), at(0, 0.36 * r, r * 0.86), { turn: turn - Math.PI / 2, tip: 0, tint: tone });
}

/* Things that fly from one place to another, with nobody steering. */
export function traffic(count, paths, { size = 1 } = {}) {
    const group = new THREE.Group(), at = new THREE.Object3D(), next = new THREE.Vector3();
    const hull = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2 * size, 0.5 * size, 5, 12).rotateX(Math.PI / 2).scale(1, 0.72, 1), new THREE.MeshStandardMaterial({ color: '#f7faf5', roughness: 0.3 }), count);
    const tail = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11 * size, 1.7 * size, 8, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -1.1 * size), new THREE.MeshBasicMaterial({ color: '#8dffcf', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), count);
    hull.frustumCulled = tail.frustumCulled = false;
    group.add(hull, tail);

    return {
        group,

        step(time) {
            for (let i = 0; i < count; i++) {
                const way = paths[i % paths.length], far = ((time * (0.018 + (i % 5) * 0.003) + i * 0.381) % 1 + 1) % 1;
                way.getPointAt(far, at.position);
                way.getPointAt((far + 0.01) % 1, next);
                at.position.y += Math.sin(time * 1.3 + i) * 0.12 * size;
                at.lookAt(next);
                at.updateMatrix();
                hull.setMatrixAt(i, at.matrix);
                tail.setMatrixAt(i, at.matrix);
            }

            hull.instanceMatrix.needsUpdate = tail.instanceMatrix.needsUpdate = true;
        },
    };
}
