/* ============================================================
   The reading end of the terminal. You stand at it. There are crates on your
   left, and nobody has opened them, and there is a sheet of glass at the
   height of your face. A crate goes on the terminal whole, and the glass
   shows you what is in it. Each book is only light until you point at it.

   Everything here is the size that it would be: a book is thirty
   centimetres tall, and you are looking from a metre and two thirds up.
   ============================================================ */

import * as THREE from 'three';
import { sign } from './bindings.js';
import { fabric } from './future.js';
import { mason } from './mason.js';
import { dice, drawn, ease, halo } from './stage.js';
import { W } from './tomes.js';

const TAU = Math.PI * 2;
const DOCK = 0.75, SCAN = 1, HIGH = 0.245;        // how long a crate takes to get there and be looked at, and how high it is

/* Where everything is, on a screen that is wide, on one that is tall, and on
   one that is tall and not very big. */
const ROOMY = { pane: [1.44, 0.82], up: 1.57, crate: [-0.815, 0.8, 0.2, 0.78], holo: [0, -0.005, 0.15, 0.47], dock: [0, 0.99, 0.24, 0.6], across: 4, foot: 0.085, share: 0.66 };
const NARROW = { pane: [0.72, 0.72], up: 1.45, crate: [-0.165, 0.978, 0.27, 0.4], holo: [0, 0.088, 0.1, 0.29], dock: [0.13, 0.985, 0.28, 0.4], across: 3, foot: 0.07, share: 0.74 };
const LITTLE = { ...NARROW, pane: [0.72, 0.58], up: 1.31, crate: [-0.165, 0.978, 0.3, 0.33], dock: [0.13, 0.985, 0.3, 0.33], holo: [0, 0.082, 0.08, 0.21], share: 0.8 };

const swing = (t) => t * t * (3 - 2 * t), late = (t) => t * t * t, early = (t) => 1 - (1 - t) ** 3;

/* A rectangle with round corners, by how far across and down it is. */
const ROUNDED = `float box(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;

const FLAT = 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

/* The glass. There is always something going on, a long way down in it. */
const paneSkin = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { size: { value: new THREE.Vector2(1, 1) }, clock: { value: 0 }, on: { value: 0 }, fault: { value: 0 }, flash: { value: 0 }, busy: { value: 0 }, middle: { value: new THREE.Vector2() }, ring: { value: 0.3 }, tone: { value: new THREE.Color('#8dffcb') } },
    vertexShader: FLAT,
    fragmentShader: `${ROUNDED}
        varying vec2 at; uniform vec2 size, middle; uniform float clock, on, fault, flash, busy, ring; uniform vec3 tone;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float line(float d, float w) { return exp(-d * d / (w * w)); }
        void main() {
            vec2 p = (at - .5) * size;

            // When something is wrong with it, it tears.
            p.x += fault * .03 * (hash(vec2(floor(p.y * 46.), floor(clock * 24.))) - .5) * step(.55, hash(vec2(floor(p.y * 17.), floor(clock * 17.))));

            // It opens from the middle, like an eye.
            float lid = size.y * .5 * clamp(on * 1.15 - .1, .004, 1.), d = box(p, vec2(size.x * .5 * smoothstep(0., .3, on), lid), min(.035, lid));
            if (d > .012) discard;

            float edge = line(d + .002, .0022), soft = exp(-max(0., -d) * 26.), inside = smoothstep(.001, -.002, d);
            vec3 hue = mix(vec3(.36, 1., .74), vec3(1., .28, .2), fault);

            // Writing, going up. Nobody has ever got to the end of it.
            vec2 g = vec2(p.x * 62., (p.y - clock * .012) * 84.), cell = floor(vec2(g.x, g.y));
            float lane = floor(p.x * 7.), word = step(.42, hash(vec2(floor(g.x * .5 + hash(vec2(cell.y, lane)) * 9.), cell.y))) * step(.34, fract(g.y)) * step(fract(g.y), .66) * step(.25, hash(vec2(lane, cell.y)));
            float away = smoothstep(.1, .5, length((p - middle) / vec2(1., .9)));

            // What it uses to look at things.
            vec2 q = p - middle; float r = length(q), a = atan(q.y, q.x);
            float rings = line(r - ring, .0016) * .7 + line(r - ring * 1.09, .0035) * step(.5, fract(a * 9.549 + clock * .12)) * .55 + line(r - ring * 1.2, .0012) * step(.25, fract(a * 1.2732 - clock * .07)) * .6;
            rings += line(r - ring * (.3 + fract(clock * .9) * .8), .004) * busy;

            float scan = .92 + .08 * sin(p.y * 900.), sweep = line(fract(clock * .13) * 1.5 - .25 - at.y, .05) * .05;
            vec3 back = mix(vec3(.004, .05, .042), vec3(.012, .11, .088), at.y * .7 + .3 * exp(-r * 4.));
            vec3 light = hue * (edge * 1.1 + soft * .16 + word * .055 * away + rings * .36 + sweep) + tone * flash * (.1 + soft * .8 + edge);

            // Brackets, at the corners.
            vec2 c = abs(p) - size * .5 + .024; float near = max(c.x, c.y);
            light += hue * step(-.075, min(c.x, c.y)) * line(near, .0022) * step(near, .004) * .9;

            gl_FragColor = vec4((back * inside + light) * scan, max(inside * .86, edge) * smoothstep(0., .25, on));
        }`,
});

/* The light that carries it from the crate to the glass. */
const beamSkin = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { much: { value: 0 }, clock: { value: 0 }, tone: { value: new THREE.Color('#8dffcb') } },
    vertexShader: 'varying vec2 at; varying float edge; void main() { at = uv; vec4 p = modelViewMatrix * vec4(position, 1.); edge = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 at; varying float edge; uniform float much, clock; uniform vec3 tone; void main() { float streak = .55 + .45 * sin(at.x * 80. + sin(at.x * 23. + clock) * 2.), up = fract(at.y * 2.2 - clock * .9); gl_FragColor = vec4(mix(tone, vec3(1.), .25) * much * edge * edge * (.22 + .2 * exp(-up * 5.)) * streak * smoothstep(1., .55, at.y) * (.35 + .65 * smoothstep(0., .1, at.y)), 1.); }',
});

/* A slab with its corners taken off. */
function slab(wide, deep, thick, round = 0.05, soft = 0.008) {
    const s = new THREE.Shape(), x = wide / 2 - soft, y = deep / 2 - soft, r = Math.min(round, x, y);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return new THREE.ExtrudeGeometry(s, { depth: thick - soft * 2, bevelSize: soft, bevelThickness: soft, bevelSegments: 3, curveSegments: 10 }).rotateX(-Math.PI / 2).translate(0, soft, 0);
}

/* The outline of a box with round corners, as a wall: so wide, so deep, so
   high, and so thick. */
function wall(wide, deep, high, thick, round = 0.06, soft = 0.003) {
    const edge = (path, x, y, r) => { path.moveTo(-x + r, -y); path.lineTo(x - r, -y); path.quadraticCurveTo(x, -y, x, -y + r); path.lineTo(x, y - r); path.quadraticCurveTo(x, y, x - r, y); path.lineTo(-x + r, y); path.quadraticCurveTo(-x, y, -x, y - r); path.lineTo(-x, -y + r); path.quadraticCurveTo(-x, -y, -x + r, -y); return path; };
    const s = edge(new THREE.Shape(), wide / 2 - soft, deep / 2 - soft, round);
    s.holes.push(edge(new THREE.Path(), wide / 2 - thick + soft, deep / 2 - thick + soft, Math.max(0.005, round - thick)));
    return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, high - soft * 2), bevelSize: soft, bevelThickness: soft, bevelSegments: 2, curveSegments: 12 }).rotateX(-Math.PI / 2).translate(0, soft, 0);
}

/* Where a book is not. It is only that the light goes round it. */
const gapSkin = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { clock: { value: 0 }, much: { value: 0 }, call: { value: 0 }, near: { value: 0 } },
    vertexShader: FLAT,
    fragmentShader: `${ROUNDED}
        varying vec2 at; uniform float clock, much, call, near;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main() {
            vec2 p = (at - .5) * vec2(1.5, 1.5); float tear = (hash(vec2(floor(p.y * 40.), floor(clock * 11.))) - .5) * (.03 + call * .03);
            float d = box(p + vec2(tear, 0.), vec2(.34, .5), .03), fill = smoothstep(.02, -.02, d), out_ = exp(-max(0., d) * 9.) * (1. - fill), edge = exp(-d * d * 2200.);
            float beat = .5 + .5 * sin(clock * (1.6 + call * 2.2));
            vec3 light = vec3(.55, .45, 1.) * (edge * (.05 + call * (.6 + beat * .9) + near * .8) + out_ * call * (.25 + beat * .6)) + vec3(.5, 1., .8) * edge * .1 * step(.5, hash(vec2(floor(at.y * 30.), floor(clock * 7.))));
            gl_FragColor = vec4(light, max(fill * .96, max(edge, out_ * call) * .7) * much);
        }`,
});

/* `slots` are books that can be bound as anything. They belong to the Archive. */
export function desk(scene, camera, slots, where = [0, 0, 3]) {
    const group = new THREE.Group(), roll = dice(7411), kit = fabric(), dark = new THREE.MeshStandardMaterial({ color: '#0c2b27', roughness: 0.16, metalness: 0.5, fog: false });
    for (const skin of Object.values(kit)) skin.fog = false;
    group.position.set(...where);
    group.visible = false;
    scene.add(group);

    /* ---------------- the desk ---------------- */

    const base = mason(group, { cast: false, receive: false }), lathe = (points) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 40);
    base.lay(kit.shell, lathe([[0.36, 0], [0.35, 0.03], [0.24, 0.12], [0.15, 0.36], [0.135, 0.62], [0.2, 0.82], [0.36, 0.92], [0.37, 0.935]]), [0, 0, 0.1], { size: [1.15, 1, 0.66] });
    for (const [r, y, thick] of [[0.352, 0.034, 0.008], [0.366, 0.925, 0.006]]) base.lay(kit.gold, new THREE.TorusGeometry(r, thick, 8, 60).rotateX(Math.PI / 2), [0, y, 0.1], { size: [1.15, 1, 0.66] });
    base.lay(kit.seam, new THREE.TorusGeometry(0.139, 0.004, 6, 50).rotateX(Math.PI / 2), [0, 0.6, 0.1], { size: [1.15, 1, 0.66] });
    base.lay(kit.shell, slab(1.02, 0.52, 0.045, 0.12), [0, 0.93, 0.14]).lay(kit.gold, slab(1.032, 0.532, 0.01, 0.125, 0.004), [0, 0.926, 0.14]).lay(dark, slab(0.92, 0.42, 0.014, 0.09, 0.004), [0, 0.968, 0.14]);
    for (const side of [-1, 1]) base.lay(kit.seam, slab(0.012, 0.3, 0.005, 0.005, 0.001), [side * 0.43, 0.98, 0.14]);
    base.done();

    // A line in the floor, from here to the column that all of it comes out of.
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 12.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { clock: { value: 0 }, much: { value: 0 } }, vertexShader: FLAT, fragmentShader: 'varying vec2 at; uniform float clock, much; void main() { float run = pow(fract(at.y * 3. + clock * .5), 6.); gl_FragColor = vec4(vec3(.45, 1., .78) * much * exp(-pow((at.x - .5) * 5., 2.)) * (.45 + run * 1.6), 1.); }' }));
    line.position.set(0, 0.03, -6.6);
    group.add(line);

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.07, 1, 40, 1, true).translate(0, 0.5, 0), beamSkin());
    beam.renderOrder = 4;
    group.add(beam);

    /* ---------------- the glass ---------------- */

    const screen = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paneSkin()), frame = new THREE.Group(), posts = mason(frame, { cast: false, receive: false });
    glass.renderOrder = 1;
    for (const side of [-1, 1]) {
        // Two thin fins that it is held between, which do not look strong enough.
        const fin = new THREE.Shape();
        fin.moveTo(0, -0.5); fin.quadraticCurveTo(0.045, -0.3, 0.03, 0); fin.quadraticCurveTo(0.02, 0.35, 0, 0.56); fin.quadraticCurveTo(-0.022, 0.3, -0.024, 0); fin.quadraticCurveTo(-0.03, -0.35, 0, -0.5);
        const shape = new THREE.ExtrudeGeometry(fin, { depth: 0.012, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.006).rotateY(side * -Math.PI / 2);
        posts.lay(kit.shell, shape, [side * 0.52, 0, 0]).lay(kit.gold, new THREE.BoxGeometry(0.004, 0.84, 0.01), [side * 0.511, 0, 0]);
        posts.lay(kit.seam, new THREE.BoxGeometry(0.003, 0.5, 0.004), [side * 0.5275, 0, 0.006]);
    }
    posts.done();
    screen.add(glass, frame);
    group.add(screen);

    // What holds the fins up.
    const arms = [-1, 1].map((side) => { const one = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#f4f7f2', roughness: 0.36, fog: false })); one.userData.side = side; group.add(one); return one; });

    const lit = new THREE.PointLight('#8dffcb', 0, 4, 1.6);
    lit.position.set(0, 1.5, 0.6);
    group.add(lit);

    /* ---------------- the crate ---------------- */

    // Nobody in Sagacity has used a nail for eight hundred years.
    const WIDE = 0.56, DEEP = 0.46, TOP = 0.2, crate = new THREE.Group(), box = mason(crate, { cast: false, receive: false }), pearl = new THREE.MeshStandardMaterial({ color: '#b9cdc6', roughness: 0.24, metalness: 0.3, emissive: '#123a30', emissiveIntensity: 0.4, fog: false }), pulse = new THREE.MeshBasicMaterial({ color: '#4dffb0', fog: false }), smoke = new THREE.MeshStandardMaterial({ color: '#0a3a33', roughness: 0.08, metalness: 0.6, emissive: '#0f6a55', emissiveIntensity: 0.55, fog: false });
    box.lay(pearl, wall(WIDE, DEEP, TOP - 0.014, 0.018, 0.075), [0, 0.014, 0]).lay(dark, slab(WIDE - 0.03, DEEP - 0.03, 0.014, 0.065, 0.003), [0, 0.012, 0]);
    for (const [y, high, more] of [[0.014, 0.014, 0.01], [TOP - 0.014, 0.012, 0.008]]) box.lay(kit.gold, wall(WIDE + more, DEEP + more, high, 0.024, 0.08), [0, y, 0]);
    box.lay(pulse, wall(WIDE + 0.004, DEEP + 0.004, 0.008, 0.006, 0.0765, 0.001), [0, 0.046, 0]).lay(pulse, wall(WIDE - 0.034, DEEP - 0.034, 0.003, 0.004, 0.06, 0.0008), [0, TOP - 0.03, 0]);

    for (const z of [-1, 1]) for (const x of [-1, 1]) {
        // A dark panel on each side of the middle, set into it, and a strip of light in that.
        box.box(smoke, 0.125, 0.082, 0.006, [x * 0.158, 0.118, z * (DEEP / 2)]).box(kit.gold, 0.131, 0.0035, 0.008, [x * 0.158, 0.16, z * (DEEP / 2)]).box(kit.gold, 0.131, 0.0035, 0.008, [x * 0.158, 0.076, z * (DEEP / 2)]);
        for (let i = 0; i < 4; i++) box.box(pulse, 0.02, 0.0035, 0.002, [x * (0.118 + i * 0.027), 0.092, z * (DEEP / 2 + 0.0035)]);
        // Something to keep it off the floor.
        box.lay(kit.gold, new THREE.CylinderGeometry(0.02, 0.026, 0.016, 20), [x * (WIDE / 2 - 0.07), 0.006, z * (DEEP / 2 - 0.07)]);
    }

    // Somewhere to put your hands.
    for (const x of [-1, 1]) {
        box.box(smoke, 0.006, 0.07, 0.17, [x * WIDE / 2, 0.118, 0]);
        box.lay(kit.gold, new THREE.TorusGeometry(0.045, 0.0058, 10, 30, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), [x * (WIDE / 2 + 0.008), 0.138, 0], { size: [1, 0.8, 1.35] });
    }

    box.lay(kit.gold, new THREE.TorusGeometry(0.046, 0.0055, 12, 48), [0, 0.113, DEEP / 2 + 0.003]).lay(dark, new THREE.CylinderGeometry(0.045, 0.045, 0.008, 40).rotateX(Math.PI / 2), [0, 0.113, DEEP / 2]);
    box.done();

    // Whose it is.
    const badge = drawn(128, 128, () => {});
    sign(badge.image, 'sagacity');
    badge.needsUpdate = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.086), new THREE.MeshBasicMaterial({ map: badge, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    face.position.set(0, 0.113, DEEP / 2 + 0.0055);
    crate.add(face);

    // Whoever did this had one job.
    const stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.112, 0.021), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, map: drawn(512, 96, (b, w, h) => { b.clearRect(0, 0, w, h); b.translate(w / 2, h / 2); b.rotate(Math.PI); b.fillStyle = '#a8ffdc'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.font = '700 72px Alegreya, Georgia, serif'; b.fillText('THIS WAY UP', 0, 4); }) }));
    stamp.position.set(0.158, 0.127, DEEP / 2 + 0.0038);
    crate.add(stamp);

    // The lid is in two halves, and they meet round a lock.
    const lids = [-1, 1].map((x) => {
        const half = new THREE.Group(), made = mason(half, { cast: false, receive: false }), long = WIDE / 2, mid = -x * long / 2, edge = -x * (long - 0.006);
        made.lay(pearl, slab(long - 0.003, DEEP + 0.004, 0.034, 0.03, 0.007), [mid, 0, 0]).lay(kit.gold, slab(long + 0.001, DEEP + 0.01, 0.007, 0.032, 0.002), [mid, 0.004, 0]);
        made.lay(smoke, slab(long - 0.11, DEEP - 0.13, 0.005, 0.03, 0.002), [mid + x * 0.018, 0.0325, 0]).lay(pulse, wall(long - 0.1, DEEP - 0.12, 0.003, 0.0035, 0.034, 0.0008), [mid + x * 0.018, 0.0335, 0]);
        made.box(pulse, 0.003, 0.004, DEEP - 0.03, [edge + x * 0.004, 0.0335, 0]);
        made.lay(kit.gold, new THREE.TorusGeometry(0.052, 0.008, 12, 34, Math.PI).rotateX(Math.PI / 2).rotateY(x * Math.PI / 2), [edge, 0.036, 0]).lay(pulse, new THREE.TorusGeometry(0.034, 0.003, 8, 28, Math.PI).rotateX(Math.PI / 2).rotateY(x * Math.PI / 2), [edge, 0.037, 0]);
        made.done();
        half.position.set(x * WIDE / 2, TOP, 0);
        return half;
    });

    // The ones that are still waiting, underneath.
    const others = [0, 1].map(() => { const one = crate.clone(); for (const half of lids) one.add(half.clone()); one.visible = false; return one; });
    crate.add(...lids);

    // What it is looked at with.
    const hoop = new THREE.Mesh(wall(WIDE + 0.05, DEEP + 0.05, 0.006, 0.006, 0.09, 0.001), new THREE.MeshBasicMaterial({ color: '#c8ffe6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), veil = new THREE.Mesh(new THREE.PlaneGeometry(WIDE + 0.04, DEEP + 0.04).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo, color: '#8dffcb', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    crate.add(hoop, veil);

    // What the crate is standing on, which is nothing.
    const stand = new THREE.Group(), under = mason(stand, { cast: false, receive: false }), lift = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo, color: '#6dffc0', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    under.lay(kit.shell, slab(0.68, 0.56, 0.034, 0.1), [0, -0.036, 0]).lay(kit.gold, slab(0.69, 0.57, 0.008, 0.105, 0.003), [0, -0.03, 0]).lay(kit.seam, slab(0.5, 0.4, 0.008, 0.08, 0.003), [0, -0.046, 0]);
    under.done();
    lift.position.y = -0.1;
    stand.add(lift);
    group.add(stand);
    stand.add(crate, ...others);

    // Where a whole one goes, when the cradle is not out.
    const pad = new THREE.Group(), set_ = mason(pad, { cast: false, receive: false }), well_ = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo, color: '#8dffcb', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    set_.lay(kit.shell, slab(0.64, 0.54, 0.022, 0.1), [0, -0.022, 0]).lay(kit.gold, slab(0.65, 0.55, 0.007, 0.105, 0.002), [0, -0.018, 0]).lay(dark, slab(0.56, 0.46, 0.008, 0.08, 0.002), [0, -0.005, 0]).lay(kit.seam, wall(0.595, 0.495, 0.003, 0.004, 0.09, 0.0008), [0, 0.0005, 0]);
    set_.done();
    well_.position.y = 0.006;
    pad.add(well_);
    group.add(pad);

    // The place where there is nothing.
    const gap = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), gapSkin());
    gap.renderOrder = 3;
    gap.visible = false;
    screen.add(gap);

    // What was in the middle of your book.
    const SCRAPS = 34, torn = new THREE.PlaneGeometry(0.034, 0.05, 3, 3), paper = new THREE.InstancedMesh(torn, new THREE.MeshStandardMaterial({ color: '#fff6dd', roughness: 0.9, side: THREE.DoubleSide, emissive: '#7a6a48', emissiveIntensity: 0.35, fog: false }), SCRAPS), bitten = torn.attributes.position, scraps = Array.from({ length: SCRAPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: [0, 0], big: 1 })), put_ = new THREE.Object3D();
    for (let i = 0; i < bitten.count; i++) { bitten.setX(i, bitten.getX(i) + (roll() - 0.5) * 0.011); bitten.setY(i, bitten.getY(i) + (roll() - 0.5) * 0.013); bitten.setZ(i, (roll() - 0.5) * 0.008); }
    torn.computeVertexNormals();
    paper.visible = false;
    paper.frustumCulled = false;
    group.add(paper);
    let falling = 9;

    /* ---------------- sparks ---------------- */

    const MANY = 420, dust = new THREE.BufferGeometry(), put = new Float32Array(MANY * 3), ink = new Float32Array(MANY * 3), bits = Array.from({ length: MANY }, () => ({ life: 0, long: 1, v: new THREE.Vector3(), c: new THREE.Color(), fall: 0 }));
    dust.setAttribute('position', new THREE.BufferAttribute(put, 3));
    dust.setAttribute('color', new THREE.BufferAttribute(ink, 3));
    const sparks = new THREE.Points(dust, new THREE.PointsMaterial({ size: 0.02, map: halo, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sparks.frustumCulled = false;
    sparks.renderOrder = 6;
    group.add(sparks);
    let next = 0;

    function spray([x, y, z], colour, many, { fast = 0.5, up = 0.2, fall = 0.6, long = 0.7, wide = 0.02 } = {}) {
        for (let i = 0; i < many; i++) {
            const n = next = (next + 1) % MANY, one = bits[n], turn = Math.random() * TAU, tip = Math.random() * 2 - 1, r = Math.sqrt(1 - tip * tip), pace = fast * (0.25 + Math.random() * 0.75);
            put.set([x + (Math.random() - 0.5) * wide, y + (Math.random() - 0.5) * wide, z + (Math.random() - 0.5) * wide * 0.5], n * 3);
            one.v.set(Math.cos(turn) * r * pace, tip * pace + up, Math.sin(turn) * r * pace * 0.7);
            one.c.set(colour);
            one.long = one.life = long * (0.5 + Math.random() * 0.5);
            one.fall = fall;
        }
    }

    /* ---------------- what changes ---------------- */

    let plan = ROOMY, wide = 1366, high = 768, grid = null, far = 1.6, shift = [0, 0], up = 0, want = 0, on = 0, lighting = 0;
    let items = [], hover = -1, reaching = 0, fell = 9, dip = 0, dipping = 0, jolt = 0, flash = 0;
    let step_ = 'none', at_ = 0, stack = 1, empty = -1, calling = 0, then_ = null, lifted = 0, perch = 0;
    const MINE = ['show', 'taken', 'sent'];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), turn = new THREE.Euler(), look = [0, 0], looked = [0, 0];

    const local = (x, y, z) => a.set(x, y, z).add(group.position);
    const spare = () => slots.find((one) => one.is === 'none');
    const clear = (one) => { one.is = 'none'; one.n = -1; one.group.visible = false; };

    /* Binds one of the spare books as something out of the crate. */
    function bind(one, n) {
        const item = items[n];
        one.bind(item.nation, item.title, item.i, item.gone);
        one.wrap(false);
        one.fade(0);
        one.open(0);
        one.real(0);
        one.is = 'show';
        one.n = n;
        one.since = -n * 0.07;
        one.up = one.solid = 0;
        one.torn = one.stay = false;
        one.had = item.had === true;
        one.group.visible = true;
        one.hue ??= new THREE.Color();
        one.hue.copy(one.own.hue.value);
    }

    /* How each part is set out, for the shape of the screen. */
    function arrange() {
        const [pw, ph] = plan.pane, [cx, cy, cz, cs] = plan.crate, [bx, by, bz] = plan.dock;
        screen.position.set(0, plan.up, 0);
        glass.scale.set(pw, ph, 1);
        glass.material.uniforms.size.value.set(pw, ph);
        glass.material.uniforms.middle.value.set(plan.holo[0], plan.holo[1]);
        glass.material.uniforms.ring.value = 0;
        frame.scale.set(pw / 1.02 + 0.012, ph / 0.95, 1);
        frame.position.y = -0.028;
        stand.position.set(cx, cy, cz);
        stand.scale.setScalar(cs);
        pad.position.set(bx, by, bz);
        pad.scale.setScalar(plan.dock[3]);

        for (const arm of arms) {
            const side = arm.userData.side, x = side * (pw / 2 + 0.012), low = plan.up - ph / 2, way = new THREE.CatmullRomCurve3([new THREE.Vector3(side * 0.3, 0.945, -0.06), new THREE.Vector3(side * mixed(0.3, Math.abs(x), 0.75), 0.965, -0.05), new THREE.Vector3(x, low - 0.07, -0.012), new THREE.Vector3(x, low + 0.03, 0)]);
            arm.geometry.dispose();
            arm.geometry = new THREE.TubeGeometry(way, 24, 0.011, 10);
        }

        beam.position.set(bx, by, bz);
        b.set(plan.holo[0] - bx, plan.up + plan.holo[1] - plan.holo[3] * 0.5 - by, plan.holo[2] - bz);
        beam.scale.set(plan.holo[3] / 0.47, b.length(), plan.holo[3] / 0.47);
        beam.quaternion.setFromUnitVectors(c.set(0, 1, 0), b.normalize());
    }

    const mixed = (x, y, t) => x + (y - x) * t;

    /* Where each book is held up, and how big. */
    function laid_(n) {
        const [pw, ph] = plan.pane, { across, foot } = plan, down = Math.max(1, Math.ceil(items.length / across)), head = plan === ROOMY ? 0.125 : 0.105, high_ = ph - head - foot, row = high_ / down, col = (pw - 0.07) / across, size = Math.min(row * 0.84, col * 0.78 / W);
        return [((n % across) - (across - 1) / 2) * col, ph / 2 - head - row * (Math.floor(n / across) + 0.5), size];
    }

    /* Somewhere on the desk, as a place on the screen. */
    function seen(x, y, z) {
        c.set(x, y, z).add(group.position).project(camera);
        return [(c.x * 0.5 + 0.5) * wide, (0.5 - c.y * 0.5) * high];
    }

    const rect = (x, y, z, w, h) => { const [l, t] = seen(x - w / 2, y + h / 2, z), [r, d] = seen(x + w / 2, y - h / 2, z); return [l, t, r - l, d - t]; };

    /* Where the crate is, and the ones underneath it. */
    const resting = (many) => Math.max(0, many - 1) * HIGH;

    const api = {
        /* The camera wants to be here: how far out, how high, and how much of a lens shift. */
        stand(into, towards) {
            if (!grid) return shift;

            const { left, top, width, height } = grid, [pw, ph] = plan.pane, tan = Math.tan(camera.fov * Math.PI / 360), each = Math.max(40, Math.min(width / (pw + 0.06), height * plan.share / ph));
            far = high / (2 * tan * each);
            into.set(group.position.x, plan.up + 0.1, where[2] + far);
            towards.set(group.position.x, plan.up + 0.1, where[2] - 8);
            shift = [wide / 2 - (left + width / 2), high / 2 + 0.1 * each - (top + ph * each / 2)];
            return shift;
        },

        /* Whether you have got there, and can read it. */
        get lit() { return on > 0.75 && Math.abs(camera.position.z - where[2] - far) < 0.16; },
        get far() { return far; },
        get at() { return group.position; },
        get plan() { return plan; },

        /* Everything out of the way, at once. */
        sink(now_ = false) { want = 0; step_ = 'none'; empty = -1; then_ = null; if (now_) { up = on = 0; for (const one of slots) if (!['waiting', 'here', 'leaving', 'held'].includes(one.is)) clear(one); } },

        /* Up out of the floor, with a crate on it. `light` is whether the glass is on. */
        rise(light = false) { if (!want) fell = -0.35; want = 1; lighting = light ? 1 : 0; },

        /* Sealed ones, with `many` still to look in, and what is in the top one. */
        box(list, many = 1) {
            const same = want && ['sealed', 'going'].includes(step_);
            items = list;
            then_ = null;
            empty = list.findIndex((one) => one.ends);
            calling = 0;
            for (const one of slots) if (MINE.includes(one.is) || ['waiting', 'leaving', 'here'].includes(one.is)) clear(one);
            if (same && step_ === 'going') { lifted = many; return; }

            stack = many;
            step_ = 'sealed';
            at_ = 0;
            if (!same && up > 0.6) fell = 0;
            api.rise(true);
        },

        /* The top one goes on the terminal, and `then` is when you can see into it. */
        dock(then) {
            if (step_ !== 'sealed' || up < 0.9) return false;
            step_ = 'docking';
            at_ = 0;
            then_ = then;
            return true;
        },

        /* There was nothing in that one. */
        next() { if (step_ !== 'showing') return; step_ = 'going'; at_ = 0; lifted = Math.max(1, stack - 1); empty = -1; for (const one of slots) if (['show', 'taken'].includes(one.is)) { one.is = 'sent'; one.since = -Math.random() * 0.16; one.from.copy(one.group.position); one.size = one.group.scale.x; } api.heard?.('home', 0); },

        /* You take one of them, and it is that one. `ruined` is for the one that is not all there. */
        take(n, ruined = false) { const one = slots.find((slot) => slot.is === 'show' && slot.n === n); if (!one) return; one.is = 'taken'; one.since = 0; one.ruined = ruined; one.stay = ruined; one.from.copy(one.group.position); one.size = one.group.scale.x; },
        putBack() { for (const one of slots) if (one.is === 'taken' && one.stay) { one.stay = false; one.since = Math.max(one.since, 2); } },

        /* Yours comes apart. */
        tear() {
            const one = slots.find((slot) => slot.is === 'taken');
            if (!one) return;

            one.ruined = true;
            falling = 0;
            paper.visible = true;
            const { x, y, z } = one.group.position, [gx, gy, gz] = group.position;
            scraps.forEach((bit) => { bit.p.set(x - gx + (Math.random() - 0.3) * 0.2, y - gy + (Math.random() - 0.5) * 0.24, z - gz + 0.02 + Math.random() * 0.03); bit.v.set((Math.random() - 0.4) * 0.5, 0.15 + Math.random() * 0.5, 0.05 + Math.random() * 0.3); bit.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); bit.w = [(Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7]; bit.big = 0.6 + Math.random() * 0.9; });
            spray([x - gx, y - gy, z - gz + 0.03], '#ffe6a8', 60, { fast: 0.5, up: 0.16, fall: 0.5, long: 1.4, wide: 0.22 });
        },

        /* The gap, and whether it wants something. */
        call(yes) { calling = yes ? 1 : 0; },
        fill(yes) { if (yes) empty = -1; else empty = items.findIndex((one) => one.ends); },
        gap() { const n = items.findIndex((one) => one.ends), [x, y, size] = laid_(Math.max(0, n)); return [x, plan.up + y, 0.05, size]; },

        /* Where all of them are, on the screen: left, top, width, height. */
        shown() { return slots.map((_, n) => { if (step_ !== 'showing' || !items[n] || !grid) return [0, 0, 0, 0]; const [x, y, size] = laid_(n); return rect(x, plan.up + y, 0.05, size * W, size); }); },
        get showing() { return step_ === 'showing'; },

        hover(i) { hover = i; },
        reach(yes) { reaching = yes ? 1 : 0; },
        look(x, y) { looked[0] = x; looked[1] = y; },
        frame(to) { grid = to; },
        resize(width, height) { wide = width; high = height; plan = width / height >= 0.8 ? ROOMY : height < 720 ? LITTLE : NARROW; arrange(); },

        /* What can be picked up, on the screen: left, top, width, height. */
        first() {
            if (up < 0.9 || !grid || step_ !== 'sealed') return [0, 0, 0, 0];

            const [x, y, z, s] = plan.crate, all_ = stack * HIGH * s;
            return rect(x, y + perch + all_ / 2 + 0.01, z + 0.16 * s, 0.64 * s, all_ + 0.05 * s);
        },

        /* The glass, and everything on it. */
        glass() { return rect(0, plan.up, 0, ...plan.pane); },
        /* A moment for the camera to feel it. */
        shake(into) { into.y -= dip * 0.16; into.x += Math.sin(jolt * 31) * jolt * 0.006; into.x += look[0] * 0.035; into.y -= look[1] * 0.02; },

        step(dt, time, shade = 0) {

            up = want ? Math.min(1, up + dt * 1.15) : Math.max(0, up - dt * 1.8);
            group.visible = up > 0.002;
            if (!group.visible) { for (const one of slots) if (MINE.includes(one.is)) clear(one); return; }

            const rising = early(up);
            group.position.y = where[1] - (1 - rising) * 2.3;
            on = ease(on, want && up > 0.75 && lighting ? 1 : 0, 5.5, dt);
            for (const i of [0, 1]) look[i] = ease(look[i], looked[i], 3.4, dt);
            flash = Math.max(0, flash - dt * 2);
            jolt = Math.max(0, jolt - dt * 3.2);
            // In small steps, or a slow machine would shake itself to pieces.
            for (let left = dt; left > 0; left -= 0.008) { const bit = Math.min(left, 0.008); dipping += (-dip * 420 - dipping * 21) * bit; dip += dipping * bit; }

            /* ---- the parts that are always moving ---- */

            const skin = glass.material.uniforms, has = step_ === 'scanning' || step_ === 'showing';
            skin.clock.value = time; skin.on.value = on; skin.flash.value = flash; skin.busy.value = ease(skin.busy.value, step_ === 'scanning' ? 1 : 0, 9, dt);
            well_.material.opacity = 0.16 + (step_ === 'sealed' ? 0.14 + Math.sin(time * 3) * 0.1 + reaching * 0.4 : has ? 0.5 : 0);
            glass.visible = on > 0.004;
            line.material.uniforms.clock.value = time;
            line.material.uniforms.much.value = rising * (0.5 + flash) * (1 - shade * 0.5);
            lit.intensity = (on * 0.9 + flash * 2.6 + (has ? 0.5 : 0)) * (1 - shade * 0.2);
            lift.material.opacity = 0.34 + Math.sin(time * 1.7) * 0.07;
            perch = ease(perch, plan === ROOMY ? [0, 0.12, 0, -0.12][stack] ?? 0 : 0, 3, dt);      // the last one should not be by your knees
            stand.position.y = plan.crate[1] + perch + Math.sin(time * 1.1) * 0.003;

            beam.material.uniforms.clock.value = time;
            beam.material.uniforms.much.value = ease(beam.material.uniforms.much.value, has ? 1 : 0, has ? 8 : 5, dt);

            dropping(dt);
            sealed_(dt, time);
            books(dt, time);
            tearing(dt);

            // The place where there is nothing, which is only there if you look for it.
            const hole = gap.material.uniforms, lost = empty >= 0 && step_ === 'showing';
            hole.clock.value = time;
            hole.much.value = ease(hole.much.value, lost ? 1 : 0, 6, dt);
            hole.call.value = ease(hole.call.value, calling, 3, dt);
            hole.near.value = ease(hole.near.value, lost && hover === empty ? 1 : 0, 9, dt);
            gap.visible = hole.much.value > 0.01;
            if (lost) { const [x, y, size] = laid_(empty); gap.position.set(x, y, 0.03); gap.scale.setScalar(size); }

            for (let n = 0; n < MANY; n++) {
                const one = bits[n];
                if (one.life <= 0) { ink[n * 3] = ink[n * 3 + 1] = ink[n * 3 + 2] = 0; continue; }

                one.life -= dt;
                one.v.y -= one.fall * dt;
                one.v.multiplyScalar(Math.exp(-1.8 * dt));
                put[n * 3] += one.v.x * dt; put[n * 3 + 1] += one.v.y * dt; put[n * 3 + 2] += one.v.z * dt;
                const much = Math.max(0, one.life / one.long) ** 1.4;
                ink[n * 3] = one.c.r * much; ink[n * 3 + 1] = one.c.g * much; ink[n * 3 + 2] = one.c.b * much;
            }
            dust.attributes.position.needsUpdate = dust.attributes.color.needsUpdate = true;
        },
    };

    /* A crate arrives from a little way up, and the whole desk feels it. */
    function dropping(dt) {
        const was = fell;
        fell = Math.min(9, fell + dt);
        const t = Math.max(0, fell) / 0.34;
        crate.position.x = crate.position.z = 0;
        crate.scale.setScalar(1);
        crate.position.y = resting(stack) + (t < 1 ? (1 - t * t) * 0.9 : Math.abs(Math.sin((t - 1) * 5)) * 0.018 * Math.exp(-(t - 1) * 4));
        others.forEach((one, i) => { one.visible = stack > i + 1 && fell > 0; one.position.y = crate.position.y - (stack - 1 - i) * HIGH; });
        crate.rotation.z = t < 1 ? 0.06 * (1 - t) : Math.sin((t - 1) * 12) * 0.01 * Math.exp(-(t - 1) * 4);
        crate.visible = fell > 0;

        if (was <= 0.34 && fell > 0.34) {
            const [x, y, z, s] = plan.crate;
            dipping += 0.16;
            spray([x, y + 0.03, z + 0.2 * s], '#9dffd8', 46, { fast: 0.55, up: 0.12, fall: 0.3, long: 1.1, wide: 0.5 * s });
            api.heard?.('crate');
        }
    }

    /* A whole crate, on its way to the terminal and off it again. */
    function sealed_(dt, time) {
        pulse.color.set('#4dffb0').multiplyScalar(0.72 + Math.sin(time * 2.1) * 0.16 + (step_ === 'scanning' ? 0.5 : 0) + (step_ === 'sealed' ? reaching * 0.5 : 0));
        hoop.material.opacity = veil.material.opacity = 0;
        at_ += dt;
        const [cx, cy, cz, cs] = plan.crate, [dx, dy, dz, ds] = plan.dock, base = resting(stack), there = (x, y, z, big) => { crate.position.set((x - cx) / cs, (y - stand.position.y) / cs, (z - cz) / cs); crate.scale.setScalar(big / cs); };
        if (step_ === 'sealed') { crate.position.y += Math.max(reaching, 0) * 0.02; return; }

        if (step_ === 'docking') {
            const t = Math.min(1, at_ / DOCK), k = swing(t);
            there(mixed(cx, dx, k), mixed(stand.position.y + base * cs, dy, k) + Math.sin(t * Math.PI) * 0.15, mixed(cz, dz, k) + Math.sin(t * Math.PI) * 0.08, mixed(cs, ds, k));
            crate.rotation.z = -Math.sin(t * Math.PI * 2) * 0.07;
            if (t < 1) return;

            step_ = 'scanning';
            at_ = 0;
            dipping += 0.4;
            flash = 0.6;
            spray([dx, dy + 0.02, dz + 0.1], '#a8ffdc', 70, { fast: 0.6, up: 0.14, fall: 0.4, long: 0.9, wide: 0.5 * ds });
            api.heard?.('set');
            return;
        }

        if (step_ === 'scanning') {
            const t = Math.min(1, at_ / SCAN);
            there(dx, dy - dip * 0.3, dz, ds);
            crate.rotation.z = 0;
            hoop.position.y = veil.position.y = 0.01 + (0.5 - 0.5 * Math.cos(t * TAU * 1.5)) * 0.25;
            hoop.material.opacity = Math.sin(t * Math.PI) ** 0.4;
            veil.material.opacity = 0.55 * hoop.material.opacity;
            spray([dx + (Math.random() - 0.5) * 0.5 * ds, dy + hoop.position.y * ds, dz + 0.2 * ds], '#b9ffe2', 1, { fast: 0.05, up: 0.35, fall: -0.2, long: 0.9, wide: 0.05 });
            if (t < 1) return;

            step_ = 'showing';
            at_ = 0;
            flash = 1;
            items.forEach((item, n) => { if (item.ends) return; const one = spare(); if (!one) return; bind(one, n); });
            const call = then_;
            then_ = null;
            call?.();
            return;
        }

        if (step_ === 'showing') {
            there(dx, dy - dip * 0.3, dz, ds);
            crate.rotation.z = 0;
            hoop.position.y = 0.01;
            hoop.material.opacity = 0.35 + Math.sin(time * 2) * 0.1;
            return;
        }

        if (step_ === 'going') {
            const t = Math.min(1, at_ / 0.85), k = late(t);
            there(dx + k * 1.3, dy + k * 1.9, dz - k * 1.2, ds * (1 - k * 0.4));
            crate.rotation.z = -k * 0.5;
            if (Math.random() < 0.7) spray([dx + k * 1.3, dy + k * 1.9, dz - k * 1.2], '#a8ffdc', 2, { fast: 0.1, up: 0, fall: 0.1, long: 0.8, wide: 0.2 * ds });
            others.forEach((one, i) => { one.visible = stack > i + 1; });
            if (t < 1) return;

            // And the one underneath is the top one now.
            stack = lifted;
            step_ = 'sealed';
            at_ = 0;
            crate.scale.setScalar(1);
            crate.rotation.z = 0;
            crate.position.set(0, resting(stack), 0);
        }
    }

    /* Paper comes down in its own time. */
    function tearing(dt) {
        falling += dt;
        if (falling > 5) { paper.visible = false; return; }

        scraps.forEach((bit, i) => {
            const slow = Math.exp(-1.9 * dt);
            bit.v.y -= 0.62 * dt;
            bit.v.multiplyScalar(slow);
            bit.p.addScaledVector(bit.v, dt);
            bit.p.x += Math.sin(falling * 3 + i) * 0.07 * dt;
            bit.r.x += bit.w[0] * dt * 0.5; bit.r.y += bit.w[1] * dt * 0.5;
            put_.position.copy(bit.p);
            put_.rotation.copy(bit.r);
            put_.scale.setScalar(bit.big * Math.min(1, (5 - falling) * 1.5));
            put_.updateMatrix();
            paper.setMatrixAt(i, put_.matrix);
        });
        paper.instanceMatrix.needsUpdate = true;
    }

    function books(dt, time) {
        slots.forEach((one, i) => {
            if (!MINE.includes(one.is)) return;

            one.since += dt;
            const g = one.group, [dx, dy, dz] = plan.dock;
            g.visible = true;
            one.own.bright.value = 1;
            one.paint.emissive.set('#ffffff');
            one.paint.emissiveIntensity = 0.1;

            if (one.is === 'show') {
                // Light, until you point at it, and then a book.
                const [x, y, size] = laid_(one.n), come = early(Math.min(1, Math.max(0, one.since) / 0.55)), mine = hover === one.n && step_ === 'showing' && one.since > 0.3, item = items[one.n], was = one.solid;
                one.solid = Math.max(0, Math.min(1, one.solid + (mine && !one.had ? dt / 0.5 : -dt / 0.34)));
                one.up = ease(one.up, mine && !one.had ? 1 : 0, 9, dt);
                local(mixed(dx, x * (1 - one.up * 0.07), come), mixed(dy + 0.1, plan.up + y * (1 - one.up * 0.1), come) + Math.sin(time * 1.1 + one.n * 1.7) * 0.004, mixed(dz, 0.07 + one.up * 0.16, come));
                g.position.copy(a);
                g.quaternion.setFromEuler(turn.set(look[1] * 0.12 * (1 + one.up), (1 - come) * -3.6 + look[0] * 0.2 + Math.sin(time * 0.7 + one.n) * 0.1 + one.up * Math.sin(time * 1.4) * 0.12, 0));
                g.scale.setScalar(size * (0.1 + come * 0.9) * (1 + one.up * 0.2));
                if (one.torn) g.scale.z *= 0.35;
                g.visible = one.since > 0;
                one.real(swing(one.solid));
                // Yours has something the matter with it, and it shows.
                one.own.bright.value = (one.had ? 0.34 : 1.15 + one.up * 0.35 + (1 - come) * 1.4) * (item?.mine && Math.sin(time * 41) + Math.sin(time * 17) > 1.25 ? 0.25 : 1);
                one.paint.emissiveIntensity = 0.12 + one.up * 0.12;

                if (one.solid > 0.02 && one.solid < 0.98) spray([g.position.x - group.position.x + (Math.random() - 0.5) * size * W, g.position.y - group.position.y + mixed(-0.5, 0.5, one.solid) * size * 1.2, g.position.z - group.position.z + 0.02], one.hue, dt > 0.03 ? 4 : 2, { fast: 0.16, up: 0.16, fall: 0.05, long: 0.8, wide: 0.03 });
                if (was < 1 && one.solid >= 1) { spray([g.position.x - group.position.x, g.position.y - group.position.y, g.position.z - group.position.z + 0.03], one.hue, 26, { fast: 0.5, up: 0.08, fall: 0.3, long: 0.7, wide: size * 0.8 }); api.heard?.('pick'); }
            } else if (one.is === 'taken') {
                // Off the glass and into your hands. Most of them go back again.
                const [x, y, size] = laid_(one.n), k = early(Math.min(1, one.since / 0.5)), back = one.stay ? 0 : swing(Math.min(1, Math.max(0, one.since - 2) / 0.5)), big = Math.min(plan.pane[1] * 0.43, 0.31);
                local(big * W * 0.32 * Math.min(1, Math.max(0, one.since - 0.3) * 2), plan.up + 0.035, 0.42);
                b.copy(a);
                local(x, plan.up + y, 0.07);
                g.position.lerpVectors(one.from, b, k).lerp(a, back);
                g.position.y += Math.sin(time * 1.2) * 0.004;
                g.quaternion.setFromEuler(turn.set(-0.1 * k * (1 - back), 0.14 * k + Math.sin(time * 0.8) * 0.04, 0));
                g.scale.setScalar(mixed(mixed(one.size, big, k), size, back));
                one.torn = one.ruined && one.since > 0.9;
                one.rip?.(one.torn);
                if (one.torn) g.scale.z *= 0.35;
                one.open(Math.min(1, Math.max(0, one.since - 0.4) * 2.2) * (1 - back) * 0.92);
                one.real(1 - back);
                one.own.bright.value = 1;
                one.paint.emissiveIntensity = 0.16;
                if (back >= 1) { one.is = 'show'; one.since = 1; one.solid = 0; one.up = 0; one.had = true; one.open(0); }
            } else {
                // And what was still on the glass goes up with everything else.
                const t = Math.min(1, Math.max(0, one.since) / 0.85), leave = Math.max(0, (t - 0.1) / 0.9);
                one.real(0);
                one.own.bright.value = 1.2 + leave * 2.4;
                g.position.set(mixed(one.from.x, group.position.x, leave), one.from.y + late(leave) * 7, one.from.z - late(leave) * 9);
                g.quaternion.identity();
                g.rotateY(leave * leave * 9);
                g.scale.setScalar(one.size);
                if (t >= 1) clear(one);
            }

            one.step(time + i * 1.7);
        });
    }

    arrange();
    return api;
}
