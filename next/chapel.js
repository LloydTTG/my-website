/* ============================================================
   The Unlit Chapel. Everybody in it brought a candle, and nobody brought a
   light. It is as dark as it can be until somebody does something about it,
   and there is a window at the far end with a petal for each of them.
   ============================================================ */

import * as THREE from 'three';
import { NEAR, people } from './crowd.js';
import { folk } from './folk.js';
import { arched, chequers, heap, plaster, surround, turned, view } from './fittings.js';
import { arrived, worn } from './land.js';
import { mason } from './mason.js';
import { person } from './people.js';
import { regalia } from './regalia.js';
import { quality } from './quality.js';
import { firstQuill } from './quill.js';
import { skin, tools } from './rooms.js';
import { dice, discard, drawn, ease, glow } from './stage.js';
import { ACROSS, SEATS } from './vigil.js';

const TAU = Math.PI * 2, HALF = 5.4, TALL = 4.4;

/* Who is sitting where, from the front, and what their coat is washed with. */
const WHO = [NEAR.reader, NEAR.porter, NEAR.lamp, NEAR.veiled, NEAR.scholar, NEAR.clerk, NEAR.nurse, NEAR.reader, NEAR.lamp, NEAR.matron, NEAR.clerk, NEAR.scholar];
const NARROW = window.innerWidth / window.innerHeight < 0.8, SEAT_X = NARROW ? [-1.66, -0.9, 0.9, 1.66] : [-2.5, -1.2, 1.2, 2.5], SEAT_Z = [-3.7, -2.0, -0.3];

/* A pointed arch, as a line to put stone along. */
function gothic(half, rise, steps = 18) {
    const r = (half * half + rise * rise) / (2 * half), points = [], end = Math.asin(rise / r);
    for (let i = 0; i <= steps; i++) { const a = i / steps * end; points.push(new THREE.Vector3(-half + r - Math.cos(a) * r, Math.sin(a) * r, 0)); }
    for (let i = steps - 1; i >= 0; i--) points.push(new THREE.Vector3(-points[i].x, points[i].y, 0));
    return points;
}

const flags = (roll) => drawn(1024, 1024, (b, w) => {
    b.fillStyle = '#5d6660'; b.fillRect(0, 0, w, w);
    for (let j = 0; j < 6; j++) { let x = (j % 2) * -70; while (x < w) { const long = 130 + roll() * 110, l = 30 + roll() * 16; b.fillStyle = `hsl(${110 + roll() * 50}, 6%, ${l}%)`; b.fillRect(x + 3, j * w / 6 + 3, long - 5, w / 6 - 5); for (let n = 0; n < 40; n++) { b.fillStyle = n % 2 ? 'rgba(255, 255, 240, .05)' : 'rgba(0, 10, 6, .1)'; const r = 6 + roll() * 26; b.beginPath(); b.arc(x + roll() * long, (j + roll()) * w / 6, r, 0, TAU); b.fill(); } if (roll() > 0.72) { b.fillStyle = 'rgba(10, 20, 14, .45)'; b.font = '400 25px Alegreya, serif'; b.fillText(['keep it lit', 'he read here', 'somebody', 'not yet'][Math.floor(roll() * 4)], x + 18, (j + 0.56) * w / 6); } x += long; } }
}, { repeat: [3, 6] });

/* Coloured glass, in strips, with somebody holding a lamp in each. */
const stained = (roll, hue) => drawn(256, 512, (b, w, h) => {
    b.fillStyle = '#0d1512'; b.fillRect(0, 0, w, h);
    const cell = (x, y, tone) => { b.fillStyle = tone; b.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + roll() * 0.5, r = 17 + roll() * 9; b.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } b.closePath(); b.fill(); };
    for (let y = 10; y < h; y += 33) for (let x = 10; x < w; x += 33) { const mid = Math.abs(x - w / 2) / (w / 2), figure = mid < 0.36 && y > h * 0.3, face = Math.hypot(x - w / 2, y - h * 0.3) < 34; cell(x + (roll() - 0.5) * 9, y + (roll() - 0.5) * 9, face ? '#f2d2a4' : figure ? `hsl(${hue + 150 + roll() * 20}, 60%, ${36 + roll() * 16}%)` : `hsl(${hue + roll() * 46}, 62%, ${28 + roll() * 26}%)`); }
    b.fillStyle = '#ffe9a8'; b.beginPath(); b.arc(w * 0.68, h * 0.42, 20, 0, TAU); b.fill();
    b.strokeStyle = '#0d1512'; b.lineWidth = 9; b.strokeRect(0, 0, w, h); b.beginPath(); b.moveTo(w / 2, h * 0.02); b.lineTo(w / 2, h * 0.12); b.stroke();
});

/* Whoever is there anyway, for the seats that nobody has come with you to fill. */
const REGULARS = ['mabry', 'gardener', 'grandma', 'baker', 'pupil', 'weaver', 'surveyor', 'reader', 'veiled', 'lamplighter', 'scholar', 'queuer', 'clerk', 'porter'];

/* `came` is who came with you. They sit at the front. */
export function chapel(came = []) {
    const scene = new THREE.Scene(), roll = dice(6173), { many, air } = tools(scene, roll), build = mason(scene);
    scene.background = new THREE.Color('#060b0b');
    scene.fog = new THREE.Fog('#070d0d', 7, 27);

    const stone = worn('#9aa39a', { size: 0.55, bump: 0.8, stain: 0.6 }), pale = worn('#b9bdaf', { size: 0.8, bump: 0.6, stain: 0.5 }), wood = worn('#5a3a26', { size: 1.5, bump: 0.35, stain: 0.6, more: { roughness: 0.6 } }), wax = skin('#f4e8cc', { roughness: 0.5, emissive: '#6a4a20', emissiveIntensity: 0.16 }), brass = skin('#c99a48', { metalness: 0.8, roughness: 0.35 }), cloth = skin('#e8e2d0', { roughness: 1 }), green = skin('#1d5a48', { roughness: 1 }), book = skin('#ffffff');
    const wall = new THREE.MeshStandardMaterial({ map: plaster(roll, '#8f978c'), roughness: 1, side: THREE.DoubleSide }), ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: flags(roll), roughness: 0.62 }));
    ground.position.z = 0;
    ground.receiveShadow = true;
    scene.add(ground);

    /* ---------------- the building ---------------- */

    const lap = (shape, a, b) => { const uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); return shape; }, BAYS = 6, BAY = 24 / BAYS, RISE = 4.6;
    for (const side of [-1, 1]) build.lay(wall, lap(new THREE.PlaneGeometry(24, TALL), 5, 1), [side * HALF, TALL / 2, 0], { turn: -side * Math.PI / 2 });

    // The roof comes to a point, and so does everything under it.
    const line = gothic(HALF, RISE), vault = new THREE.BufferGeometry(), spots = [], maps = [], order = [];
    line.forEach((p, i) => { for (const [k, z] of [[0, -12], [1, 12]]) { spots.push(p.x, TALL + p.y, z); maps.push(i / 8, k * 5); } if (i < line.length - 1) { const n = i * 2; order.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } });
    vault.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); vault.setAttribute('uv', new THREE.Float32BufferAttribute(maps, 2)); vault.setIndex(order); vault.computeVertexNormals();
    build.lay(wall, vault);

    const rib = new THREE.CatmullRomCurve3(line.map((p) => p.clone().multiplyScalar(0.99))), cross = (z, way) => new THREE.CatmullRomCurve3(line.map((p, i) => new THREE.Vector3(p.x * 0.985, p.y * 0.985, z + way * (i / (line.length - 1) - 0.5) * BAY)));
    const glassy = [];
    for (let i = 0; i <= BAYS; i++) {
        const z = 12 - i * BAY;
        build.lay(pale, new THREE.TubeGeometry(rib, 36, 0.15, 7), [0, TALL, z]);
        for (const side of [-1, 1]) {
            // Four thin columns standing close together, which is how you make one thick one look kind.
            for (const [a, b] of [[0, 0], [0.24, 0], [0.12, 0.17], [0.12, -0.17]]) build.lay(pale, new THREE.CylinderGeometry(0.115, 0.115, TALL, 10), [side * (HALF - 0.14 - a), TALL / 2, z + b]);
            build.lay(pale, turned([[0, 0], [0.42, 0], [0.42, 0.16], [0.32, 0.24], [0.3, 0.42]], 12), [side * (HALF - 0.24), 0, z]);
            build.lay(pale, turned([[0.24, 0], [0.28, 0.1], [0.4, 0.28], [0.44, 0.4], [0, 0.4]], 12), [side * (HALF - 0.24), TALL - 0.3, z]);
        }
        if (i === BAYS) continue;

        for (const way of [-1, 1]) build.lay(pale, new THREE.TubeGeometry(cross(z - BAY / 2, way), 36, 0.075, 6), [0, TALL, 0]);
        build.lay(brass, new THREE.SphereGeometry(0.17, 12, 8), [0, TALL + RISE - 0.1, z - BAY / 2]);

        for (const side of [-1, 1]) {
            const pane = new THREE.MeshBasicMaterial({ map: stained(roll, (i * 61 + (side > 0 ? 40 : 0)) % 360), color: '#2a3634' }), one = new THREE.Mesh(arched(1.35, 3), pane);
            one.position.set(side * (HALF - 0.02), 1.5, z - BAY / 2);
            one.rotation.y = -side * Math.PI / 2;
            scene.add(one);
            glassy.push(pane);
            build.lay(pale, surround(1.35, 3, 0.16, 0.2), [side * (HALF - 0.01), 1.5, z - BAY / 2], { turn: -side * Math.PI / 2 });
        }
    }

    /* ---------------- the far end, over the door you came in by ---------------- */

    const gable = new THREE.Shape([[-HALF, 0], [HALF, 0], [HALF, TALL], ...line.slice().reverse().map((p) => [p.x, TALL + p.y]), [-HALF, TALL]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const z of [-12, 12]) build.lay(stone, new THREE.ShapeGeometry(gable), [0, 0, z], { turn: z > 0 ? Math.PI : 0 });
    build.lay(wood, arched(2.2, 3.3), [0, 0, 11.9], { turn: Math.PI }).lay(pale, surround(2.2, 3.3, 0.3, 0.4), [0, 0, 11.96], { turn: Math.PI });
    for (const y of [0.7, 1.6, 2.4]) build.box(brass, 2, 0.07, 0.03, [0, y, 11.86]);

    // The window. One petal each.
    const ROSE = [0, 6.15, 11.9], petals = Array.from({ length: SEATS }, (_, i) => {
        const a = i / SEATS * TAU, shape = new THREE.Shape(); shape.moveTo(0.42, -0.08); shape.quadraticCurveTo(1.0, -0.44, 1.52, -0.22); shape.absarc(1.52, 0, 0.22, -Math.PI / 2, Math.PI / 2, false); shape.quadraticCurveTo(1.0, 0.44, 0.42, 0.08); shape.closePath();
        const one = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), new THREE.MeshBasicMaterial({ color: '#16211f', side: THREE.DoubleSide, fog: false, toneMapped: false })), hot = new THREE.Color().setHSL([0.12, 0.38, 0.07, 0.46][i % 4], 0.8, 0.52);
        one.rotation.set(0, Math.PI, a, 'YXZ'); one.position.set(...ROSE); scene.add(one);
        return { one, hot, much: 0 };
    });
    build.lay(pale, new THREE.TorusGeometry(1.92, 0.17, 10, 60), ROSE).lay(pale, new THREE.TorusGeometry(0.38, 0.07, 8, 30), ROSE);
    for (let i = 0; i < SEATS; i++) { const a = (i + 0.5) / SEATS * TAU; build.box(pale, 1.5, 0.07, 0.12, [ROSE[0] + Math.cos(a) * 1.1, ROSE[1] + Math.sin(a) * 1.1, ROSE[2]], { lean: a }); }
    const middle = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: '#2a2412', side: THREE.DoubleSide, fog: false })); middle.position.set(...ROSE); scene.add(middle);
    const blaze = glow('#ffd98a', 9, 0); blaze.position.set(0, ROSE[1], 11.2); scene.add(blaze);

    /* ---------------- pews ---------------- */

    for (let row = 0; row < 7; row++) for (const side of [-1, 1]) {
        const z = -3.12 + row * 1.7, x = side * 2.05;
        build.box(wood, 2.9, 0.07, 0.4, [x, 0.5, z - 0.24]).box(wood, 2.9, 0.62, 0.06, [x, 0.72, z], { tip: 0.06 }).box(wood, 2.96, 0.06, 0.15, [x, 1.04, z + 0.03]);
        for (let k = 0; k < 6; k++) build.box(wood, 0.36, 0.42, 0.03, [x - 1.14 + k * 0.456, 0.72, z + 0.045], { tip: 0.06, tint: '#d8c8b8' });
        for (const end of [-1.48, 1.48]) { build.box(wood, 0.09, 1.12, 0.6, [x + end, 0.56, z - 0.2]); build.lay(wood, turned([[0, 0], [0.06, 0.02], [0.03, 0.07], [0.065, 0.14], [0, 0.22]], 10), [x + end, 1.12, z + 0.02]); }
        if (row % 2) heap(build, book, roll, [x + side * 1.1, 0.54, z - 0.24], 3, 0.22);
    }

    /* ---------------- where she stands ---------------- */

    for (let n = 0; n < 3; n++) build.box(pale, 7 - n * 0.7, 0.16, 4.6 - n * 0.5, [0, 0.08 + n * 0.16, -9.9 - n * 0.1]);
    build.box(stone, 2.7, 0.95, 0.95, [0, 0.95, -10.7]).box(pale, 3, 0.12, 1.15, [0, 1.47, -10.7]).box(cloth, 1.2, 0.015, 1.17, [0, 1.54, -10.7]).box(cloth, 1.2, 0.8, 0.015, [0, 1.15, -10.11]).box(green, 0.24, 0.8, 0.012, [0, 1.15, -10.1]);
    build.lay(pale, surround(2.6, 5.4, 0.3, 0.4), [0, 0.45, -11.98]);
    build.lay(new THREE.MeshBasicMaterial({ color: '#0a1212' }), arched(2.6, 5.4), [0, 0.45, -11.95]);

    // Wax. There is a great deal of it, because nobody has ever liked to clear it away.
    const stubs = [];
    const melt = (x, y, z, count, wide) => { for (let i = 0; i < count; i++) { const a = roll() * TAU, r = Math.sqrt(roll()) * wide, h = 0.07 + roll() ** 2 * 0.4, thick = 0.022 + roll() * 0.026, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * 0.6; build.lay(wax, new THREE.CylinderGeometry(thick, thick * 1.12, h, 9), [px, y + h / 2, pz]); build.lay(wax, turned([[0, 0.02], [thick * 1.8, 0.015], [thick * 2.8, 0]], 9), [px, y, pz]); stubs.push([px, y + h, pz]); } };
    melt(-0.95, 1.53, -10.7, 13, 0.34); melt(0.95, 1.53, -10.7, 13, 0.34);
    for (const x of [-2.5, 2.5]) { build.lay(brass, turned([[0, 0], [0.3, 0], [0.28, 0.05], [0.06, 0.12], [0.045, 0.7], [0.09, 0.76], [0.045, 0.82], [0.04, 1.35], [0.42, 1.42], [0.44, 1.47], [0, 1.45]], 20), [x, 0.48, -9.9]); melt(x, 1.95, -9.9, 15, 0.32); }
    for (const side of [-1, 1]) for (const z of [-6.9, 2.6, 6.8]) melt(side * 4.85, 0.01, z, 16, 0.34);

    // Two banners, and rings of candles that nobody can reach.
    for (const side of [-1, 1]) { const hung = new THREE.PlaneGeometry(1.1, 3.4, 16, 2), q = hung.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 9) * 0.05); hung.computeVertexNormals(); build.lay(new THREE.MeshStandardMaterial({ map: drawn(256, 768, (b, w, h) => { b.fillStyle = '#174a3b'; b.fillRect(0, 0, w, h); b.strokeStyle = '#d9b260'; b.lineWidth = 8; b.strokeRect(16, 16, w - 32, h - 32); b.beginPath(); b.moveTo(w / 2, 220); b.quadraticCurveTo(w / 2 + 62, 330, w / 2, 410); b.quadraticCurveTo(w / 2 - 62, 330, w / 2, 220); b.fillStyle = '#ffdf96'; b.fill(); b.fillStyle = '#f0e4c0'; b.fillRect(w / 2 - 22, 420, 44, 190); }), roughness: 1, side: THREE.DoubleSide }), hung, [side * 2.6, 4.2, -11.6]); }
    for (const z of [-6.4, 1.6]) { build.lay(brass, new THREE.CylinderGeometry(0.013, 0.013, 3.6, 6), [0, 7.2, z]).lay(brass, new THREE.TorusGeometry(0.95, 0.035, 8, 44), [0, 5.2, z], { tip: Math.PI / 2 }); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; build.lay(wax, new THREE.CylinderGeometry(0.035, 0.035, 0.2, 9), [Math.cos(a) * 0.95, 5.32, z + Math.sin(a) * 0.95]); stubs.push([Math.cos(a) * 0.95, 5.42, z + Math.sin(a) * 0.95]); } }
    build.done();

    /* ---------------- everybody ---------------- */

    const seat = (i) => ({ x: SEAT_X[i % ACROSS] + (Math.floor(i / ACROSS) % 2 ? 0.1 : -0.08), z: SEAT_Z[Math.floor(i / ACROSS)] }), tint = new THREE.Color(), night = new THREE.Color('#2b3f42'), day = new THREE.Color('#ffe9cb');
    const person_ = (i, much) => ({ ...seat(i), y: -0.12, who: WHO[i], pose: i % 3 === 1 ? 'talk' : 'read', tall: 1.68, flip: i % 2 > 0, tint: `#${tint.copy(night).lerp(day, much).getHexString()}` });
    const flock = people(SEATS, (i) => person_(i, 0), { sheet: 'near', light: '#ffffff' });
    scene.add(flock.all);
    // Real ones, in front of the painted ones, as soon as they have come in.
    const names = [...came, ...REGULARS.filter((name) => !came.includes(name))].slice(0, SEATS), real = { high: SEATS, medium: 8, low: 4 }[quality.level] ?? 8;
    const crowd = names.slice(0, real).map((name, i) => { const one = folk(name), { x, z } = seat(i); one.here = false; one.group.position.set(x, -0.1, z - 0.02); one.group.rotation.y = Math.PI; one.pose('hold'); one.ready.then((came_) => { one.here = came_ === true; }); scene.add(one.group); return one; });
    let turned_ = 0, turning = 0, since = 0, noticed = false;

    const others = people(18, (i) => ({ x: (i % 6 < 3 ? -1 : 1) * (1.1 + (i % 3) * 0.95), y: -0.1, z: 1.35 + Math.floor(i / 6) * 1.7, who: (i * 5) % 15, tall: 1.6 + (i % 4) * 0.05, flip: i % 2 > 0 }), { light: '#17201f' });
    scene.add(others.all);

    // A candle each, held where they can look at it.
    const flameSkin = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {}, vertexShader: 'varying vec2 at; void main() { at = uv; vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * p; }', fragmentShader: 'varying vec2 at; void main() { vec2 p = vec2((at.x - .5) * 2., at.y); float w = .62 * sqrt(max(0., p.y * 1.25)) * pow(max(0., 1. - p.y), .8) * 1.6; float body = smoothstep(w, w * .45, abs(p.x)); vec3 c = mix(vec3(1., .42, .1), vec3(1., .92, .62), smoothstep(.0, .55, body) * (1. - p.y * .6)); gl_FragColor = vec4(c * body * 1.6, body); }' });
    const held = Array.from({ length: SEATS }, (_, i) => { const { x, z } = seat(i), group = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.26, 10), wax), cup = new THREE.Mesh(turned([[0.02, 0], [0.085, 0.03], [0.08, 0.04]], 14), brass), flame = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.2).translate(0, 0.1, 0), flameSkin), shine = glow('#ffb45a', 1.5, 0); stick.position.y = 0.13; flame.position.y = shine.position.y = 0.27; if (i < real) group.position.set(x, 1.0, z - 0.4); else group.position.set(x + (i % 2 ? -1 : 1) * (NARROW ? 0.3 : 0.38), 1.02, z - 0.2); group.add(stick, cup, flame, shine); scene.add(group); return { flame, shine, much: 0, want: 0, x, z }; });

    const old = quality.many(stubs.length), lights = many(new THREE.PlaneGeometry(0.06, 0.13).translate(0, 0.065, 0), flameSkin, old, (o, i) => { o.position.set(...stubs[Math.floor(i * stubs.length / old)]); });
    lights.visible = false;

    const priest = person('priestess');
    priest.group.scale.setScalar(0.6);
    priest.group.position.set(0, 0.02, -8.55);
    scene.add(priest.group);

    // The apse is only just big enough for what comes with her.
    const grand = regalia('priestess', { far: false });
    grand.group.scale.setScalar(0.6);
    grand.group.position.copy(priest.group.position);
    priest.group.position.y += grand.step * 0.6;
    scene.add(grand.group);

    const quill = firstQuill();
    quill.group.scale.setScalar(0.14);
    quill.group.position.set(1.05, 1.65, -7.5);
    scene.add(quill.group);

    /* ---------------- light, of which there is not much ---------------- */

    const dusk = new THREE.DirectionalLight('#8fb8c0', 0.5), air_ = new THREE.HemisphereLight('#6f9a9a', '#1c2420', 0.5), mine = new THREE.PointLight('#ffb868', 9, 9, 1.5), rows = [0, 1, 2].map((n) => { const one = new THREE.PointLight('#ffb060', 0, 12, 1.5); one.position.set(0, 1.9, SEAT_Z[n] - 0.7); scene.add(one); return one; }), high = new THREE.PointLight('#ffca80', 0, 26, 1.2), kind = new THREE.DirectionalLight('#ffdcb0', 0.55);
    dusk.position.set(-6, 9, 4); mine.position.set(1.2, 2.1, -6.6); high.position.set(0, 6, -2); kind.position.set(1.5, 3, 6);
    scene.add(dusk, air_, mine, high, kind);
    const dust = air(quality.many(110), '#ffdca0', 0.035, { wide: 9, tall: 7, deep: 20, fall: 0.05 });

    let much = 0, warm = 0;
    const spot = new THREE.Vector3();

    const self = view({
        scene, sun: dusk, exposure: 1.05, first: 'whole', fov: 44, ready: Promise.all([priest.ready, ...crowd.slice(0, ACROSS).map(({ ready }) => ready), Promise.race([Promise.all(['rock', 'soil'].map(arrived)), new Promise((done) => { setTimeout(done, 8000); })])]),
        views: {
            whole: [[0.5, 1.75, 8.6], [0, 2.7, -9], [0.3, 1.8, 9.6]], near: [[-0.35, 1.95, -5.7], [0.06, 1.98, -8.6], [-0.3, 1.95, -4.9]],
            pews: [[0, 2.95, -7.5], [0, 1.42, -1.2], [0, 3.4, -8.2], 74], bright: [[0, 2.8, -7.9], [0, 2.45, 0], [0, 3.3, -8.4], 74], trial: [[0, 2.95, -7.5], [0, 1.42, -1.2], [0, 3.4, -8.2], 74],
        },

        cue(name) {
            if (name === 'altar') { self.look('near', 1.1); noticed = true; }
            if (name === 'pews') self.look('pews', 1.1);
        },

        alive(dt, time) {
            // Every head turns round when the door opens, and then has the manners to turn back.
            since += dt;
            turned_ = since > 1.6 && since < 5.5 && !noticed ? 1 : 0;
            turning = ease(turning, turned_, 2.2, dt);
            crowd.forEach((one, i) => { const much = held[i].much; one.group.rotation.y = Math.PI * (1 - turning * 0.86) + Math.sin(i * 2.4) * 0.1; one.look(Math.sin(time * 0.3 + i * 1.7) * 0.25 * (1 - much), held[i].want > 0 ? -0.05 : 0.22); one.lit(Math.min(1, 0.12 + much * 0.82 + warm * 0.14)); one.step(dt, time); });
            flock.step(time);
            others.step(time);
            dust(time);
            priest.step(dt, time);
            grand.move(time, warm);
            quill.step(dt, time, 8);
            warm = ease(warm, much, 1.6, dt);

            held.forEach((one, i) => {
                one.much = ease(one.much, one.want > 0 ? 0.35 + one.want * 0.65 : 0, one.want > 0 ? 7 : 3, dt);
                const low = one.want > 0 && one.want < 0.3 ? 0.55 + Math.sin(time * 17 + i) * 0.4 : 1, now = one.much * low;
                one.flame.visible = one.much > 0.02;
                one.flame.scale.set(0.8 + now * 0.4, now * (1 + Math.sin(time * 11 + i * 2) * 0.08), 1);
                one.flame.rotation.y = Math.atan2(self.camera.position.x - one.x, self.camera.position.z - one.z);
                one.shine.material.opacity = now * (0.7 - warm * 0.34);
                one.shine.scale.setScalar(1.2 + now * 0.9);
                flock.put(i, crowd[i]?.here ? { y: -99 } : person_(i, Math.min(1, now + warm * 0.12)));
                petals[i].much = ease(petals[i].much, one.want > 0 ? 1 : 0, 3, dt);
                petals[i].one.material.color.set('#16211f').lerp(petals[i].hot, petals[i].much);
            });
            flock.moved();
            others.light(tint.set('#17201f').lerp(day, warm * 0.45));

            rows.forEach((one, n) => { one.intensity = held.slice(n * ACROSS, (n + 1) * ACROSS).reduce((sum, { much: some }) => sum + some, 0) * (2.5 - warm * 0.9) * (1 + Math.sin(time * 9 + n) * 0.03); });
            const whole = Math.max(0, warm - 0.86) / 0.14;
            high.intensity = warm * 5 + whole * 9;
            blaze.material.opacity = warm * 0.12 + whole * 0.4;
            middle.material.color.set('#2a2412').lerp(day, warm);
            air_.intensity = 0.5 + warm * 0.5 + whole * 0.4;
            for (const pane of glassy) pane.color.set('#2a3634').lerp(day, warm * 0.35 + whole * 0.65);

            // When all of them are lit, so is everything that anybody ever left here.
            lights.visible = whole > 0.3;
            mine.intensity = 9 - whole * 3.5 + Math.sin(time * 8) * 0.4;
        },

        more: {
            feel(share) { if (share >= 1 && much < 1) self.look('bright', 0.8); much = share; },
            flames(list) { list.forEach((flame, i) => { held[i].want = flame; }); },

            /* Just over each of their heads. */
            seats(width, height) { return Array.from({ length: SEATS }, (_, i) => { const { x, z } = seat(i); spot.set(x, 1.68, z).project(self.camera); return [(spot.x + 1) / 2 * width, (1 - spot.y) / 2 * height - (NARROW && (i % ACROSS === 0 || i % ACROSS === 3) ? 27 : 0)]; }); },
            leave() { priest.leave(); for (const one of crowd) one.leave(); discard(scene); },
        },
    });

    return self;
}
