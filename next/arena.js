/* ============================================================
   The colosseum, from the sand. Your desk is in front of you, somebody
   else's is across from it, and everybody you can see has a cushion.
   ============================================================ */

import * as THREE from 'three';
import { people, TOWNSFOLK } from './crowd.js';
import { person, writer } from './people.js';
import { quality } from './quality.js';
import { firstQuill } from './quill.js';
import { skin, tools } from './rooms.js';
import { aurora, dice, discard, drawn, ease, glow, halo } from './stage.js';

const TAU = Math.PI * 2;

/* Who sits across from you: which model, and what their hair and coat are
   washed with. The three you have to beat come first, and the rest are for
   whoever else is on the board. */
const LOOKS = [
    { who: [['osk', {}]], light: '#ff8a4a', cloth: '#a8482a' },
    { who: [['twins', { hair: '#ff9a78', coat: '#6fd0cc', size: 2.25 }], ['twins', { hair: '#5fc8d0', coat: '#ff9a94', size: 2.25 }]], light: '#6fe0e8', cloth: '#1f6a72' },
    { who: [['mirrin', { size: 2.04 }]], light: '#d8ff7a', cloth: '#4a5a34' },
    { who: [['mirrin', { hair: '#ffb070', coat: '#ffc890' }]], light: '#ffc86a', cloth: '#7a4a2a' },
    { who: [['osk', { hair: '#8a8a94', coat: '#8fb0a0' }]], light: '#bfe6d0', cloth: '#3a5a4c' },
    { who: [['mirrin', { hair: '#ff9a8a', coat: '#ff8a7a', size: 2.1 }]], light: '#ff7a6a', cloth: '#7a2430' },
    { who: [['twins', { hair: '#b0a0ff', coat: '#c0b0ff' }], ['osk', { hair: '#ffffff', coat: '#b0a8d8' }], ['mirrin', { hair: '#c0b0ff', coat: '#b0a0e8' }]], light: '#b8a8ff', cloth: '#4a3f7a' },
    { who: [], light: '#eafff5', cloth: '#0b1512' },
    { who: [['osk', { hair: '#5a5a62', coat: '#7aa0d8' }]], light: '#8fc0ff', cloth: '#274468' },
];

export function arena() {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(44, 1, 0.1, 400), roll = dice(5521), { add, many, air } = tools(scene, roll);
    scene.fog = new THREE.Fog('#1b3a30', 34, 120);
    const dome = aurora();
    scene.add(dome);

    /* ---------------- the sand ---------------- */

    const rake = drawn(1024, 1024, (b, w) => {
        b.fillStyle = '#d9b36f'; b.fillRect(0, 0, w, w);
        for (let i = 0; i < 5200; i++) { b.fillStyle = i % 2 ? 'rgba(120, 80, 30, .16)' : 'rgba(255, 240, 200, .2)'; b.fillRect(roll() * w, roll() * w, 2, 2); }
        b.translate(w / 2, w / 2);
        for (let i = 0; i < 46; i++) { b.strokeStyle = i % 2 ? 'rgba(110, 72, 28, .2)' : 'rgba(255, 236, 190, .22)'; b.lineWidth = 4; b.beginPath(); b.arc(0, 0, 40 + i * 10.4, 0, TAU); b.stroke(); }
        b.strokeStyle = '#f4e3b0'; b.lineWidth = 7; b.beginPath(); b.arc(0, 0, 92, 0, TAU); b.stroke();
    });
    const sand = add(new THREE.CircleGeometry(16.4, 80), new THREE.MeshStandardMaterial({ map: rake, roughness: 1 }));
    sand.rotation.x = -Math.PI / 2;

    /* ---------------- the stands ---------------- */

    const stone = skin('#62796a', { side: THREE.DoubleSide, flatShading: true }), rows = 13, step = [];
    for (let i = 0; i < rows; i++) step.push([17.4 + i * 1.45, 4 + i * 1.12], [18.85 + i * 1.45, 4 + i * 1.12]);
    const arches = drawn(2048, 128, (b, w, h) => { b.fillStyle = '#5f7564'; b.fillRect(0, 0, w, h); for (let i = 0; i < 36; i++) { b.fillStyle = i % 3 ? '#2a4236' : '#d8a24a'; const x = (i + 0.5) * w / 36; b.beginPath(); b.moveTo(x - 14, h); b.lineTo(x - 14, 52); b.arc(x, 52, 14, Math.PI, 0); b.lineTo(x + 14, h); b.fill(); } b.fillStyle = '#c9d8b4'; b.fillRect(0, 0, w, 10); });
    add(new THREE.CylinderGeometry(16.4, 16.4, 4, 72, 1, true), new THREE.MeshStandardMaterial({ map: arches, side: THREE.BackSide, roughness: 0.9 }), 0, 2, 0);
    add(new THREE.LatheGeometry([[16.4, 4], ...step, [36.6, 20], [36.9, 24], [37.6, 24]].map(([x, y]) => new THREE.Vector2(x, y)), 72), stone);

    // Everybody. Most of them have been here since the morning.
    const watching = people(quality.many(2800), () => {
        const row = Math.floor(roll() * (rows - 1)), turn = roll() * TAU, out = 18 + row * 1.45 + roll() * 0.4, tones = ['#ffffff', '#ffe9c4', '#d6f5e2', '#ffd9c0', '#e2e8ff'];
        return { x: Math.sin(turn) * out, y: 4 + row * 1.12, z: Math.cos(turn) * out, who: Math.floor(roll() * TOWNSFOLK), tall: 1.5 + roll() * 0.25, flip: roll() > 0.5, tint: tones[Math.floor(roll() * tones.length)] };
    }, { light: '#b9cdb6', fog: { color: '#1b3a30', near: 34, far: 120 } });
    scene.add(watching.all);

    // Banners, and fire.
    const flags = Array.from({ length: 12 }, (_, i) => { const turn = (i + 0.5) / 12 * TAU, one = add(new THREE.PlaneGeometry(2.1, 5.2, 6, 10).translate(0, -2.6, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, color: i % 2 ? '#c9e04a' : '#14694c' }), Math.sin(turn) * 36.4, 24, Math.cos(turn) * 36.4); one.rotation.y = turn + Math.PI; return one; });
    const fires = Array.from({ length: 10 }, (_, i) => { const turn = (i + 0.5) / 10 * TAU, one = glow('#ffb04a', 4.6, 0.9); one.position.set(Math.sin(turn) * 16, 5, Math.cos(turn) * 16); scene.add(one); return one; });

    // Where they come in, and what is shut underneath.
    const mouth = add(new THREE.PlaneGeometry(4.4, 3.6), new THREE.MeshBasicMaterial({ color: '#06120d', fog: false }), 0, 1.8, -16.2), tunnel = add(new THREE.CylinderGeometry(2.7, 2.7, 12, 24, 1, true), skin('#22382e', { side: THREE.BackSide }), 0, 1.6, 22.2);
    tunnel.rotation.x = Math.PI / 2;
    mouth.renderOrder = 1;

    /* ---------------- two desks ---------------- */

    const wood = skin('#7a4f2c'), paper = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffe9b8', emissiveIntensity: 0.25, roughness: 0.9 });
    const desk = (z, turn, up = 0) => { const group = new THREE.Group(); for (const [w, h, d, x, y, k] of [[2.5, 0.14, 1.2, 0, 1.3, 0], [0.16, 1.3, 1, -1.05, 0.65, 0], [0.16, 1.3, 1, 1.05, 0.65, 0]]) { const one = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); one.position.set(x, y, k); group.add(one); } const page = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.8), paper); page.position.y = 1.39; group.add(page); group.position.set(0, up, z); group.rotation.y = turn; scene.add(group); return group; };
    desk(5.4, 0);
    desk(-5.4, Math.PI, 0.5);

    const quill = firstQuill();
    quill.group.scale.setScalar(0.34);
    scene.add(quill.group);

    // Two lines of light on the sand. Whoever reaches the ring first has it.
    const line = (tint, side) => { const one = add(new THREE.PlaneGeometry(0.42, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.95, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.03, side * 4.6); one.rotation.x = -Math.PI / 2; one.rotation.z = side > 0 ? 0 : Math.PI; const head = glow(tint, 1.7, 0.9); scene.add(head); return { one, head, side, at: 0, want: 0 }; };
    const ours = line('#ffd25e', 1), theirs = line('#ff7a5a', -1), ring = add(new THREE.RingGeometry(1.35, 1.5, 50), new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.5, fog: false }), 0, 0.02, 0);
    ring.rotation.x = -Math.PI / 2;

    /* ---------------- whoever is across from you ---------------- */

    let across = [], who = -1, him = null;

    const drape = new THREE.MeshStandardMaterial({ color: '#14694c', roughness: 0.95, side: THREE.DoubleSide }), cover = add(new THREE.PlaneGeometry(2.6, 1.86, 14, 1), drape, 0, 0.93, -4.76), hem = add(new THREE.PlaneGeometry(2.6, 0.12), skin('#e9bd55', { metalness: 0.6, roughness: 0.4 }), 0, 0.16, -4.74), fold = cover.geometry.attributes.position;
    for (let i = 0; i < fold.count; i++) fold.setZ(i, fold.getY(i) < 0 ? Math.sin(fold.getX(i) * 9) * 0.05 : 0);
    cover.geometry.computeVertexNormals();

    /* Somebody new sits down. Gives back when they are there. */
    async function seat(i) {
        if (i === who) return;

        who = i;
        for (const one of across) { one.leave(); scene.remove(one.group); discard(one.group); }
        across = [];
        if (him) him.group.visible = false;
        if (i < 0) return;

        const { who: these, light, cloth } = LOOKS[i];
        theirs.one.material.color.set(light);
        theirs.head.material.color.set(light);
        drape.color.set(cloth);

        // One of them is not from round here.
        if (!these.length) {
            him ??= person('wisdom');
            him.group.position.set(0, 0, -7.4);
            him.group.scale.setScalar(0.92);
            him.group.visible = true;
            scene.add(him.group);
            await him.ready;
            return;
        }

        across = these.map(([kind, look], n) => { const one = writer(kind, look); one.group.position.set((n - (these.length - 1) / 2) * 1.2, 0, -6.12 - (these.length > 2 && n !== 1 ? 0.5 : 0)); scene.add(one.group); return one; });
        await Promise.all(across.map((one) => one.ready));
    }

    /* ---------------- somebody in the stands ---------------- */

    const HIM = new THREE.Vector3(-11.5, 18.6, -32.2);
    let watcher = null;

    /* ---------------- light, and paper in the air ---------------- */

    // Bright on the sand, and dim where everybody is watching from.
    const key = new THREE.DirectionalLight('#ffe9c0', 0.95), above = new THREE.PointLight('#fff0cc', 120, 24, 1.5), front = new THREE.PointLight('#ffe2b0', 13, 14, 1.4);
    key.position.set(-8, 16, 14);
    above.position.set(2, 11, 1.5);
    front.position.set(-2.4, 4.6, 0);
    scene.add(key, above, front, new THREE.AmbientLight('#7fc8b4', 0.3), new THREE.HemisphereLight('#7fc0b0', '#3a3220', 0.6));

    const sparks = air(120, '#ffd27a', 0.09, { fall: 0.4, wide: 30, tall: 14, deep: 28 });
    const scraps = many(new THREE.PlaneGeometry(0.16, 0.22), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 240, (o, i, r) => ['#ffd25e', '#8dffcb', '#fffdf0', '#d8ff5e'][Math.floor(r() * 4)]), loose = Array.from({ length: 240 }, () => [(roll() - 0.5) * 26, roll() * 14, 6 - roll() * 20, roll() * TAU, 0.7 + roll()]), put = new THREE.Object3D();
    scraps.visible = false;

    /* ---------------- what changes ---------------- */

    let view = 'sand', pace = 1.4, tall = false, wide = 1366, deep = 768, loud = 0.25, roar = 0.25, party = 0, fell = 0, knock = 0, nextKnock = 3, writing = 0, zoom = 44;
    const base = new THREE.Vector3(0, 2.2, 21), aim = new THREE.Vector3(0, 2.6, 0), to = new THREE.Vector3(), towards = new THREE.Vector3();

    const VIEWS = {
        gates: [[0, 2.1, 20.5], [0, 2.7, 0]],
        sand:  [[0, 3.7, 11.8], [0, 4.2, -8]],
        rival: [[-0.7, 3.05, -1.9], [0, 2.78, -6.2]],
        duel:  [[0, 6.2, 12.4], [0, 0.7, -2.4]],
        near:  [[-0.7, 3.05, -1.9], [0, 2.78, -6.2]],
    };

    function where() {
        if (view === 'stands') { to.set(0, 3.4, 9); towards.copy(HIM).add(new THREE.Vector3(1.2, 2.4, 0)); zoom = tall ? 15 : 10; return; }

        const [a, b] = VIEWS[view] ?? VIEWS.sand;
        to.set(...a);
        towards.set(...b);
        zoom = tall ? 58 : 44;
        if (who === 7 && (view === 'rival' || view === 'near')) { to.set(-0.7, 3.4, 0.4); towards.set(0, 3.5, -7); }
        if (tall && view === 'sand') to.z += 2;
        if (tall && (view === 'rival' || view === 'near')) to.z += 1.4;
    }

    where();

    return {
        scene, camera, ready: Promise.resolve(), exposure: 1.05, spots: () => [],

        begin(first) { view = first ? 'gates' : 'sand'; where(); base.copy(to); aim.copy(towards); if (!first) base.z += 6; pace = 1; },
        look(name) { view = name === 'trial' ? 'duel' : name; pace = 1.7; where(); },
        cue(name) {
            if (name === 'gates') { view = 'gates'; pace = 1; roar = 0.3; }
            if (name === 'sand') { view = 'sand'; pace = 1.1; roar = 0.5; if (watcher) watcher.group.visible = false; }
            if (name === 'rival') { view = 'rival'; pace = 1.9; roar = 0.7; }
            if (name === 'knock') { knock = 1; roar = 0.1; }
            if (name === 'stands') { view = 'stands'; pace = 1.7; roar = 0.05; if (watcher) watcher.group.visible = true; }

            where();
        },
        rival: seat,

        /* He takes a moment to arrive, so he is sent for early. */
        expect() {
            if (watcher) return watcher.ready;

            watcher = person('wisdom');
            watcher.group.position.copy(HIM);
            watcher.group.rotation.y = 0.34;
            watcher.group.visible = false;
            scene.add(watcher.group);
            return watcher.ready;
        },

        /* How far along the line each of you is, from 0 to 1. */
        race(mine, other) { ours.want = mine; theirs.want = other; writing = other > 0 && other < 1 ? 1 : 0; roar = 0.45 + Math.max(mine, other) * 0.5; },
        cheer(much) { party = much; if (much > 0) fell = 0; roar = 0.4 + much * 0.6; },
        shake() { knock = 1; },
        feel() {}, set() {}, hover() {},
        resize(width, height) { wide = width; deep = height; tall = width / height < 0.8; where(); },
        leave() { for (const one of [watcher, him, ...across]) one?.leave(); discard(scene); },

        step(dt, time) {
            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }
            knock = Math.max(0, knock - dt * 1.6);
            const jolt = knock * knock * 0.09;
            camera.position.set(base.x + Math.sin(time * 0.13) * 0.12 + Math.sin(time * 47) * jolt, base.y + Math.sin(time * 0.19) * 0.06 + Math.cos(time * 53) * jolt, base.z);
            camera.lookAt(aim);
            camera.fov = ease(camera.fov, zoom, pace * 1.1, dt);
            camera.setViewOffset(wide, deep, 0, tall && view === 'duel' ? -deep * 0.12 : 0, wide, deep);
            camera.updateProjectionMatrix();
            dome.material.uniforms.time.value = time;

            loud = ease(loud, roar, 1.6, dt);
            watching.step(time, 0.2 + loud * 0.8);
            flags.forEach((one, i) => { const p = one.geometry.attributes.position; for (let n = 0; n < p.count; n++) p.setZ(n, Math.sin(p.getY(n) * 1.1 + time * 2 + i) * 0.16 * (-p.getY(n) / 5.2)); p.needsUpdate = true; });
            fires.forEach((one, i) => { one.scale.setScalar(4.4 + Math.sin(time * 11 + i * 2) * 0.4); });
            sparks(time);

            for (const one of [ours, theirs]) {
                one.at = one.want < one.at ? ease(one.at, one.want, 6, dt) : ease(one.at, one.want, 14, dt);
                one.one.scale.y = Math.max(0.001, one.at * 3.2);
                one.head.position.set(0, 0.2, one.side * (4.6 - one.at * 3.2));
                one.head.material.opacity = one.at > 0.01 ? 0.9 : 0;
            }
            ring.material.opacity = 0.4 + Math.sin(time * 2) * 0.1;

            quill.step(dt, time, 8);
            quill.group.position.set(0.5 + Math.sin(time * 9) * 0.1 * (ours.want > 0 && ours.want < 1 ? 1 : 0.1), 1.95, 5.3);

            // Twins take a word each.
            across.forEach((one, i) => one.step(dt, time, writing && (across.length < 2 || Math.floor(time * 2.2) % across.length === i) ? 1 : 0));
            him?.step(dt, time);
            watcher?.step(dt, time);

            scraps.visible = party > 0;
            if (party > 0) {
                fell += dt;
                loose.forEach(([x, y, z, turn, speed], i) => { put.position.set(x + Math.sin(time + turn) * 0.6, Math.max(0.03, 15 + y - fell * 3.4 * speed), z); put.rotation.set(time * 2 * speed + turn, time + turn, turn); put.updateMatrix(); scraps.setMatrixAt(i, put.matrix); });
                scraps.instanceMatrix.needsUpdate = true;
                if (fell > 9) party = 0;
            }
        },
    };
}
