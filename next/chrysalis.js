/* ============================================================
   The Medic's hall. It is the inside of something that has not finished
   changing, and so is everybody in it. She is the size that she is, here,
   and so are the two who help her.
   ============================================================ */

import * as THREE from 'three';
import { heap, turned, view } from './fittings.js';
import { folk } from './folk.js';
import { blanket, patchwork } from './hospital.js';
import { worn } from './land.js';
import { mason } from './mason.js';
import { person } from './people.js';
import { quality } from './quality.js';
import { firstQuill } from './quill.js';
import { skin, tools } from './rooms.js';
import { dice, discard, drawn, ease, glow } from './stage.js';

const TAU = Math.PI * 2;

/* Silk, wound round and round by somebody who had all year. */
const silk = (roll) => drawn(1024, 1024, (b, w, h) => {
    const g = b.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#d9ffe9'); g.addColorStop(0.3, '#5fd0a0'); g.addColorStop(0.72, '#1c6a50'); g.addColorStop(1, '#0a2f26');
    b.fillStyle = g;
    b.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) { const y = roll() * h * 1.2 - h * 0.1, tip = (roll() - 0.5) * 260, pale = roll(); b.strokeStyle = pale > 0.55 ? `rgba(226, 255, 240, ${0.05 + roll() * 0.2})` : `rgba(2, 40, 30, ${0.06 + roll() * 0.2})`; b.lineWidth = 0.8 + roll() ** 3 * 7; b.beginPath(); b.moveTo(0, y); b.bezierCurveTo(w * 0.33, y + tip, w * 0.66, y - tip, w, y); b.stroke(); }
    for (let i = 0; i < 90; i++) { const x = roll() * w, y = roll() * h * 0.8, r = 2 + roll() * 6; b.fillStyle = 'rgba(255, 244, 196, .5)'; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); }
}, { repeat: [3, 1] });

/* The floor: one wing after another, all of them pointing at the middle. */
const inlaid = (roll) => drawn(2048, 2048, (b, w) => {
    b.fillStyle = '#0d3d30'; b.fillRect(0, 0, w, w);
    b.translate(w / 2, w / 2);
    for (let ring = 5; ring >= 1; ring--) for (let i = 0; i < ring * 6; i++) {
        b.save(); b.rotate((i + (ring % 2) * 0.5) / (ring * 6) * TAU);
        const from = (ring - 1) * 168 + 90, long = 186, wide = TAU * (from + 110) / (ring * 6) * 0.47, g = b.createLinearGradient(0, from, 0, from + long);
        g.addColorStop(0, '#1f7a5c'); g.addColorStop(0.7, ring % 2 ? '#7fd8b0' : '#3fa884'); g.addColorStop(1, '#e8c878');
        b.fillStyle = g; b.beginPath(); b.moveTo(0, from); b.bezierCurveTo(wide, from + long * 0.3, wide * 1.1, from + long * 0.9, 0, from + long); b.bezierCurveTo(-wide * 1.1, from + long * 0.9, -wide, from + long * 0.3, 0, from); b.fill();
        b.strokeStyle = '#e8c878'; b.lineWidth = 4; b.stroke();
        b.fillStyle = '#0d3d30'; b.beginPath(); b.ellipse(0, from + long * 0.68, wide * 0.32, long * 0.13, 0, 0, TAU); b.fill(); b.fillStyle = '#ffe9a8'; b.beginPath(); b.ellipse(0, from + long * 0.68, wide * 0.17, long * 0.07, 0, 0, TAU); b.fill();
        b.restore();
    }
    for (let i = 0; i < 1500; i++) { b.fillStyle = i % 2 ? 'rgba(0, 0, 0, .08)' : 'rgba(255, 255, 255, .05)'; b.fillRect((roll() - 0.5) * w, (roll() - 0.5) * w, 3 + roll() * 30, 2); }
});

export function royal() {
    const scene = new THREE.Scene(), roll = dice(5113), { air } = tools(scene, roll), build = mason(scene), high_ = 30;
    scene.background = new THREE.Color('#0b3a2e');
    scene.fog = new THREE.Fog('#125443', 16, 52);

    const gold = skin('#e3bb62', { metalness: 0.8, roughness: 0.3 }), pale = worn('#cfe8d8', { size: 0.7, bump: 0.3, stain: 0.3 }), jade = worn('#2f7f66', { size: 0.8, bump: 0.4, stain: 0.5 }), cloth = skin('#f3f6ea', { roughness: 1 }), ink = skin('#0b0d18', { roughness: 0.2 }), brass = skin('#d9ad55', { metalness: 0.8, roughness: 0.28 });
    const glass = new THREE.MeshStandardMaterial({ color: '#c9ffe6', roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), lightly = (colour, much, more = {}) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: much, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, ...more });

    /* ---------------- the inside of it ---------------- */

    const outline = new THREE.SplineCurve([[13, -0.4], [15.4, 5], [14.6, 12], [11, 19.5], [6, 25.5], [2.2, high_]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40);
    const wall = new THREE.Mesh(new THREE.LatheGeometry(outline, 72), new THREE.MeshBasicMaterial({ map: silk(roll), side: THREE.BackSide, fog: false, color: '#b4dcc6' }));
    scene.add(wall);

    // What holds it up goes round as it climbs.
    for (let i = 0; i < 14; i++) { const turn = i / 14 * TAU, way = outline.map((q, n) => new THREE.Vector3(Math.cos(turn + n * 0.021) * (q.x - 0.14), q.y, Math.sin(turn + n * 0.021) * (q.x - 0.14))); build.lay(i % 2 ? pale : gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(way), 60, i % 2 ? 0.3 : 0.12, 8)); build.lay(jade, turned([[0, 0], [0.9, 0], [0.8, 0.3], [0.5, 0.5], [0.42, 1.1], [0, 1.2]], 18), [Math.cos(turn) * 13, -0.02, Math.sin(turn) * 13]); }

    const floor = new THREE.Mesh(new THREE.CircleGeometry(15.4, 80), new THREE.MeshStandardMaterial({ map: inlaid(roll), roughness: 0.24, metalness: 0.25 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Two wings behind her, taller than most churches. They open and shut, about as often as you breathe.
    const wingShape = (long, wide, dip) => { const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(wide * 0.28, long * 0.55, wide * 0.66, long * 0.97, wide * 1.05, long); shape.bezierCurveTo(wide * 1.18, long * 0.72, wide * 0.98, long * 0.42, wide * dip, long * 0.2); shape.quadraticCurveTo(wide * 0.3, -long * 0.02, 0, 0); return shape; };
    const leaded = drawn(1024, 1024, (b, w, h) => {
        const g = b.createRadialGradient(0, h, 60, 0, h, w * 1.25); g.addColorStop(0, '#f6ffe0'); g.addColorStop(0.35, '#8ff0c0'); g.addColorStop(0.75, '#2a9a78'); g.addColorStop(1, '#ffe39a'); b.fillStyle = g; b.fillRect(0, 0, w, h);
        b.strokeStyle = '#0e3a2c'; b.lineCap = 'round';
        for (let i = 0; i < 9; i++) { const a = 0.1 + i / 8 * 1.38; b.lineWidth = 11; b.beginPath(); b.moveTo(0, h); b.quadraticCurveTo(Math.sin(a) * w * 0.5 - 40, h - Math.cos(a) * h * 0.6, Math.sin(a) * w * 1.3, h - Math.cos(a) * h * 1.3); b.stroke(); }
        for (let r = 0.2; r < 1.4; r += 0.13) { b.lineWidth = 5; b.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * 1.57, q = r * w * (1 + Math.sin(k * 0.83) * 0.03); b.lineTo(Math.sin(a) * q, h - Math.cos(a) * q); } b.stroke(); }
        for (const [x, y, r] of [[0.7, 0.3, 96], [0.86, 0.66, 58]]) for (const [k, c] of [[1, '#0e3a2c'], [0.84, '#ffe39a'], [0.6, '#1c7a5c'], [0.34, '#f6ffe0']]) { b.fillStyle = c; b.beginPath(); b.arc(x * w, y * h, r * k, 0, TAU); b.fill(); }
    });
    const wings = [-1, 1].map((side) => {
        const both = new THREE.Group();
        for (const [long, wide, dip, lean, up] of [[17, 10.5, 0.8, 0.04, 2.6], [8.6, 9, 0.9, -0.62, 2.2]]) { const shape = new THREE.ShapeGeometry(wingShape(long, wide, dip), 26), p = shape.attributes.position, uv = shape.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (wide * 1.12), p.getY(i) / (long * 1.02)); const one = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: leaded, side: THREE.DoubleSide, transparent: true, opacity: 0.86, fog: false, color: '#c4e6d4' })); one.position.set(0.5, up, 0); one.rotation.z = lean; both.add(one); }
        both.scale.x = side;
        both.position.z = -8.6;
        scene.add(both);
        return { both, side };
    });

    // Everybody else who is staying. They are asleep, and they will be fine.
    // (Anything that mason.js has had wants a colour at every corner, so these have their own.)
    const hoop = gold.clone(), cord = cloth.clone(), shell = glass.clone();
    shell.opacity = 0.24;
    const pods = Array.from({ length: quality.many(12) }, (_, i) => {
        const pod = new THREE.Group(), a = i / 12 * TAU + 0.4, out = 9.4 + (i % 3) * 1.1, y = 5.4 + (i * 5 % 7) * 1.7, inner = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16).scale(0.8, 1.7, 0.8), lightly(i % 3 ? '#7dffc4' : '#ffe7a0', 0.62)), skin_ = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 20).scale(0.92, 1.72, 0.92), shell), thread = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 16, 8).translate(0, 9.6, 0), cord);
        for (let k = 0; k < 6; k++) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.93 * Math.cos((k - 2.5) * 0.32), 0.045, 6, 24), hoop); band.rotation.x = Math.PI / 2; band.position.y = (k - 2.5) * 0.5; pod.add(band); }
        pod.add(inner, skin_, thread);
        pod.position.set(Math.cos(a) * out, y, Math.sin(a) * out - 1);
        scene.add(pod);
        return { pod, inner, start: i * 1.9 };
    });

    /* ---------------- your bed ---------------- */

    // A leaf, more or less, on a stem as thick as a pillar.
    const Z = 5.4, leaf = new THREE.PlaneGeometry(4.2, 5.6, 26, 34).rotateX(-Math.PI / 2), lp = leaf.attributes.position;
    for (let i = 0; i < lp.count; i++) { const v = lp.getZ(i) / 2.8, u = lp.getX(i) / 2.1, k = Math.sqrt(Math.max(0, 1 - v * v)) ** 0.8; lp.setXYZ(i, u * 1.5 * k, 0.12 + u * u * 0.42 * k + v * v * 0.2 - Math.exp(-u * u * 90) * 0.05, lp.getZ(i)); }
    leaf.computeVertexNormals();
    build.lay(new THREE.MeshStandardMaterial({ color: '#3fae82', roughness: 0.45, side: THREE.DoubleSide, emissive: '#0c4a34', emissiveIntensity: 0.5 }), leaf, [0, 0.46, Z]);
    build.lay(jade, turned([[0, 0], [1.1, 0], [0.8, 0.2], [0.4, 0.42], [0, 0.44]], 26), [0, 0, Z]);
    const quilt = new THREE.MeshStandardMaterial({ map: patchwork(roll), roughness: 1, side: THREE.DoubleSide });
    build.lay(quilt, blanket(1, 3), [0, 0.68, Z - 0.7], { size: [1.45, 1.05, 1.35] });
    build.lay(cloth, new THREE.BoxGeometry(1.5, 0.05, 0.42), [0, 0.82, Z + 0.42]);

    // What it has come out of you into. It is dripping full stops.
    const bowl = [-1.75, 1.55, Z - 1.4];
    build.lay(brass, turned([[0, 0], [0.34, 0], [0.3, 0.05], [0.05, 0.1], [0.04, 0.9], [0, 0.92]], 20), [bowl[0], 0, bowl[2]], { size: [1, 1.36, 1] });
    build.lay(glass, new THREE.SphereGeometry(0.42, 28, 20), bowl);
    build.lay(ink, new THREE.SphereGeometry(0.385, 24, 14, 0, TAU, Math.PI * 0.52, Math.PI * 0.48), bowl);
    build.lay(brass, new THREE.TorusGeometry(0.43, 0.035, 10, 40), bowl, { tip: Math.PI / 2 });
    const drops = Array.from({ length: 6 }, () => { const one = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), ink.clone()); scene.add(one); return one; });

    // Somewhere to put a book down, and somebody has.
    build.lay(jade, turned([[0, 0], [0.42, 0], [0.34, 0.08], [0.14, 0.2], [0.12, 0.72], [0.42, 0.84], [0.44, 0.9], [0, 0.9]], 24), [1.72, 0, Z - 0.5]);
    heap(build, skin('#ffffff', { roughness: 0.8 }), roll, [1.72, 0.9, Z - 0.5], 4, 0.4);
    build.done();

    /* ---------------- who is up ---------------- */

    const doctor = person('medic'), nurse = folk('nurse'), helpers = (quality.level === 'low' ? [-1] : [-1, 1]).map((side) => { const one = folk('attendant'); one.group.position.set(side * 3.5, 0, -2.6); one.group.rotation.y = side * -0.42; one.pose(side > 0 ? 'folded' : 'read'); scene.add(one.group); return one; });
    doctor.group.position.set(0.2, 0, -2.4);
    nurse.group.position.set(1.72, 0, 2.5);
    nurse.group.rotation.y = -0.5;
    nurse.pose('folded');
    scene.add(doctor.group, nurse.group);

    const quill = firstQuill();
    quill.group.scale.setScalar(0.13);
    quill.group.visible = false;
    scene.add(quill.group);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 6.8, high_, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 at; varying float edge; void main() { at = uv; vec4 p = modelViewMatrix * vec4(position, 1.); edge = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 at; varying float edge; void main() { gl_FragColor = vec4(.8, 1., .86, .2 * smoothstep(0., .5, at.y) * edge * edge); }' }));
    shaft.position.set(0, high_ / 2, -2.4);
    scene.add(shaft);
    const top = glow('#e6fff0', 22, 0.8), halo_ = glow('#8dffcb', 13, 0.3);
    top.position.set(0, high_ - 1, -2);
    halo_.position.set(0.2, 4.4, -5);
    scene.add(top, halo_);

    const motes = air(quality.many(150), '#d8ffe6', 0.05, { wide: 18, tall: 16, deep: 18, fall: 0.12 });
    const sun = new THREE.DirectionalLight('#f2fff0', 1.7);
    sun.position.set(-4, 16, 9); sun.target.position.set(0, 0, 0); scene.add(sun.target);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -7, near: 1, far: 34 });
    const warm = new THREE.PointLight('#ffe3a8', 7, 7, 1.5);
    warm.position.set(0.9, 2.5, Z - 0.6);
    scene.add(sun, warm, new THREE.HemisphereLight('#dcfff0', '#2a5a4a', 1.7));

    let rising = 0, tea = -1;

    const self = view({
        scene, sun, exposure: 0.95, first: 'under', fov: 48, ready: Promise.all([doctor.ready, nurse.ready, ...helpers.map(({ ready }) => ready)]),
        views: {
            under: [[0, 1.12, Z + 0.7], [0.1, 9.5, -1.5]],
            over:  [[0, 1.22, Z + 0.75], [0.2, 4.0, -2.4], [0, 1.4, Z + 2.4]],
            up:    [[-0.1, 1.85, Z + 1.5], [0.25, 2.9, -2.4], [0, 2, Z + 3.4]],
            quill: [[-0.1, 1.8, Z + 1.1], [0.1, 2.35, -1.2], [0, 1.95, Z + 2.6]],
        },

        cue(name) {
            if (name === 'look up') self.look('over', 0.95);
            if (name === 'sit up') self.look('up', 1.6);
            if (name === 'quill') { self.look('quill', 1.2); rising = 0.01; }
            if (name === 'tea') tea = 0;
        },

        alive(dt, time) {
            motes(time);
            doctor.step(dt, time);
            for (const one of helpers) one.step(dt, time);
            wings.forEach(({ both, side }) => { both.rotation.y = side * (0.3 + Math.sin(time * 0.55) * 0.13); });
            pods.forEach(({ pod, inner, start }) => { pod.rotation.y = time * 0.08 + start; pod.position.x += Math.sin(time * 0.4 + start) * 0.0008; inner.scale.setScalar(1 + Math.sin(time * 0.9 + start) * 0.05); });
            drops.forEach((one, i) => { const far = (time * 0.22 + i / 6) % 1; one.position.set(bowl[0] + Math.sin(i * 2.1) * 0.05, bowl[1] + 1.5 - far ** 2 * 1.4, bowl[2]); one.visible = far < 0.96; });
            top.material.opacity = 0.7 + Math.sin(time * 0.8) * 0.1;

            // She is very quick, for somebody in those shoes.
            if (tea === 0) { tea = 1; nurse.pose('stand'); nurse.walkTo(6.1, -4.5, { pace: 3.1 }); }
            nurse.step(dt, time);

            quill.group.visible = rising > 0;
            if (rising) { rising = Math.min(1, rising + dt * 0.6); quill.group.position.set(-0.55, 1.2 + rising * 0.36 + Math.sin(time * 1.3) * 0.02, Z - 1.2); }
            quill.step(dt, time, 8);
        },

        more: { heard: (who) => nurse.say(who === 'nurse'), leave() { doctor.leave(); nurse.leave(); for (const one of helpers) one.leave(); discard(scene); } },
    });

    return self;
}
