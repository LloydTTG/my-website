/* ============================================================
   Sagacity. A round hall with shelves on every side and no ceiling that
   anybody has found, and the terminal in the middle of it, going up. What you
   do there happens at the desk, which is in desk.js. Tara stands beside you.
   What the Archive has can be seen at work above. Whatever is in the air, and
   whatever anybody throws, is in magic.js.
   ============================================================ */

import * as THREE from 'three';
import { mercy } from './mercy.js';
import { chime } from './chime.js';
import { column } from './column.js';
import { desk } from './desk.js';
import { folk } from './folk.js';
import { air, flood, gleam, spell, ward } from './magic.js';
import { person } from './people.js';
import { dice, drawn, ease, glow, halo } from './stage.js';
import { firstQuill } from './quill.js';
import { sealed, tome } from './tomes.js';

const ROUND = 42, TIER = 3.7, TIERS = 25, BAYS = 50, SWEEP = Math.PI * 1.36;    // the hall itself, in metres
const MOST = 8;                                   // books in a crate

/* One bay of shelves. Four are drawn, and nobody has noticed yet. */
function bay(seed) {
    return drawn(512, 384, (brush, width, height) => {
        const roll = dice(seed);
        brush.fillStyle = '#04110d';
        brush.fillRect(0, 0, width, height);

        for (let row = 0; row < 3; row++) {
            const floor = (row + 1) * 128 - 9;

            for (let x = 10; x < width - 12;) {
                const thick = 7 + roll() * 15, tall = 66 + roll() * 46, lamp = roll();

                if (roll() > 0.07) {
                    brush.fillStyle = `hsl(${148 + roll() * 34} ${22 + roll() * 30}% ${lamp > 0.985 ? 62 : 9 + roll() * 17}%)`;
                    if (lamp > 0.994) brush.fillStyle = '#ffd98c';
                    brush.fillRect(x, floor - tall, thick, tall);
                    brush.fillStyle = 'rgba(190, 255, 220, .2)';
                    brush.fillRect(x + 1, floor - tall + 9, thick - 2, 2);
                    brush.fillRect(x + 1, floor - 15, thick - 2, 2);
                    brush.fillStyle = 'rgba(0, 0, 0, .4)';
                    brush.fillRect(x + thick - 2, floor - tall, 2, tall);
                }

                x += thick + 1.4;
            }

            const ledge = brush.createLinearGradient(0, floor, 0, floor + 9);
            ledge.addColorStop(0, '#4fae83');
            ledge.addColorStop(0.3, '#1b4a38');
            ledge.addColorStop(1, '#071a14');
            brush.fillStyle = ledge;
            brush.fillRect(0, floor, width, 9);
        }
    });
}

/* The floor: rings, spokes, and a star with seven points in the middle. */
const paving = () => drawn(2048, 2048, (brush, size) => {
    const middle = size / 2, roll = dice(77);
    brush.fillStyle = '#0a2c22';
    brush.fillRect(0, 0, size, size);
    brush.translate(middle, middle);

    for (let ring = 1; ring < 17; ring++) {
        const out = ring * 62, many = Math.max(7, ring * 7);

        for (let i = 0; i < many; i++) {
            brush.fillStyle = `rgba(${90 + roll() * 60}, 220, 170, ${0.02 + roll() * 0.07})`;
            brush.beginPath();
            brush.arc(0, 0, out, i / many * Math.PI * 2 + 0.004, (i + 1) / many * Math.PI * 2 - 0.004);
            brush.arc(0, 0, out - 58, (i + 1) / many * Math.PI * 2 - 0.004, i / many * Math.PI * 2 + 0.004, true);
            brush.fill();
        }

        brush.strokeStyle = ring % 4 === 3 ? 'rgba(150, 255, 210, .5)' : 'rgba(120, 230, 185, .16)';
        brush.lineWidth = ring % 4 === 3 ? 4 : 2;
        brush.beginPath();
        brush.arc(0, 0, out, 0, 7);
        brush.stroke();
    }

    brush.strokeStyle = 'rgba(160, 255, 215, .34)';
    brush.lineWidth = 3;
    brush.beginPath();
    for (let i = 0; i <= 7; i++) { const turn = -Math.PI / 2 + i * 3 / 7 * Math.PI * 2; brush.lineTo(Math.cos(turn) * 182, Math.sin(turn) * 182); }
    brush.stroke();
});

/* A sheet of writing that hangs in the air. */
const script = (seed) => drawn(200, 260, (brush) => {
    const roll = dice(seed);
    brush.strokeStyle = 'rgba(150, 255, 210, .9)';
    brush.strokeRect(3, 3, 194, 254);
    brush.fillStyle = 'rgba(120, 255, 200, .13)';
    brush.fillRect(3, 3, 194, 254);
    brush.fillStyle = 'rgba(190, 255, 226, .85)';
    for (let y = 26; y < 236; y += 15) { let x = 20; while (x < 170) { const long = 8 + roll() * 30; brush.fillRect(x, y, Math.min(long, 178 - x), 3.4); x += long + 7; } if (roll() < 0.18) y += 13; }
});

/* `ends` is what the book from Mortem is called, and `some` is a few books
   for the top of the first crate that has to be sorted. */
export function archive(ends = 'How It Ends') {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 170), roll = dice(1187);
    const deep = new THREE.Color('#0c4a3b'), black = new THREE.Color('#020706');
    scene.background = deep.clone();
    scene.fog = new THREE.FogExp2(deep.clone(), 0.0165);

    /* ---------------- the hall ---------------- */

    const angle = (i) => -Math.PI / 2 + ((i + 0.5) / BAYS - 0.5) * SWEEP, at = new THREE.Object3D(), panels = [];
    const sheet = new THREE.PlaneGeometry(ROUND * SWEEP / BAYS * 0.93, TIER * 0.86);

    for (let kind = 0; kind < 4; kind++) {
        const mine = [];
        for (let tier = 0; tier < TIERS; tier++) for (let i = 0; i < BAYS; i++) if ((tier * 7 + i * 3 + (tier * i) % 5) % 4 === kind) mine.push([tier, i]);

        const skin = new THREE.MeshBasicMaterial({ map: bay(301 + kind * 77) }), mesh = new THREE.InstancedMesh(sheet, skin, mine.length), tone = new THREE.Color();

        mine.forEach(([tier, i], n) => {
            const turn = angle(i);
            at.position.set(Math.cos(turn) * ROUND, TIER * (tier + 0.5), Math.sin(turn) * ROUND);
            at.rotation.set(0, -turn - Math.PI / 2, 0);
            at.updateMatrix();
            mesh.setMatrixAt(n, at.matrix);
            mesh.setColorAt(n, tone.setScalar(0.8 + roll() * 0.75));
        });

        mesh.frustumCulled = false;
        scene.add(mesh);
        panels.push(skin);
    }

    // Pillars between the bays, and a walkway round every floor.
    const stone = new THREE.MeshBasicMaterial({ color: '#12382c' }), ledge = new THREE.MeshBasicMaterial({ color: '#1d6a50', side: THREE.DoubleSide }), rail = new THREE.MeshBasicMaterial({ color: '#8affc9' });
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, TIERS * TIER, 1), stone, BAYS + 1);

    for (let i = 0; i <= BAYS; i++) {
        const turn = angle(i - 0.5);
        at.position.set(Math.cos(turn) * (ROUND - 0.2), TIERS * TIER / 2, Math.sin(turn) * (ROUND - 0.2));
        at.rotation.set(0, -turn - Math.PI / 2, 0);
        at.updateMatrix();
        posts.setMatrixAt(i, at.matrix);
    }

    const walk = new THREE.RingGeometry(ROUND - 2.1, ROUND, 90, 1, -Math.PI / 2 - SWEEP / 2, SWEEP).rotateX(Math.PI / 2), bar = new THREE.TorusGeometry(ROUND - 2.1, 0.035, 4, 120, SWEEP).rotateX(Math.PI / 2).rotateY(Math.PI / 2 + SWEEP / 2);
    const floors = new THREE.InstancedMesh(walk, ledge, TIERS), rails = new THREE.InstancedMesh(bar, rail, TIERS);

    for (let tier = 0; tier < TIERS; tier++) {
        at.rotation.set(0, 0, 0);
        at.position.set(0, TIER * (tier + 1), 0);
        at.updateMatrix();
        floors.setMatrixAt(tier, at.matrix);
        rails.setMatrixAt(tier, at.matrix);
    }

    posts.frustumCulled = floors.frustumCulled = rails.frustumCulled = false;
    scene.add(posts, floors, rails);

    const ground = new THREE.MeshBasicMaterial({ map: paving() }), floor = new THREE.Mesh(new THREE.CircleGeometry(ROUND, 90), ground);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Light falling from wherever the top is, and where it lands.
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(7, 15, 96, 48, 1, true), new THREE.ShaderMaterial({
        uniforms: { much: { value: 1 }, time: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 spot; void main() { spot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying vec2 spot; uniform float much, time; void main() { float streak = .5 + .5 * sin(spot.x * 62. + sin(spot.x * 17. + time * .1) * 3.); gl_FragColor = vec4(.6, 1., .8, much * .2 * (.45 + streak * .55) * smoothstep(-.1, .9, spot.y) * smoothstep(1., .93, spot.y)); }',
    }));
    shaft.position.set(0, 48, -14);
    scene.add(shaft);

    const above = glow('#b9ffdd', 96, 0.55), pool = new THREE.Mesh(new THREE.CircleGeometry(11, 60), new THREE.MeshBasicMaterial({ map: glow('#fff', 1).material.map, color: '#5fd8a4', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    above.position.set(0, 60, -30);
    above.material.depthTest = false;
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.02, -1);
    scene.add(above, pool, new THREE.HemisphereLight('#c9ffe6', '#0a3a2c', 1.3));

    const sun = new THREE.DirectionalLight('#d9fff0', 1.5);
    sun.position.set(-3, 8, 6);
    scene.add(sun);

    // Words on their way up, and whatever else is in the air. There is a great
    // deal of it far away, and a little of it that goes past your face.
    const airs = [air({ many: 6500, wide: 21, tall: 32, hollow: 3, middle: [0, 0, -9], rise: 0.55, size: 0.105 }), air({ many: 2400, seed: 23, wide: 4.6, tall: 4.4, hollow: 0.5, middle: [0, 0.1, 2.4], rise: 0.13, size: 0.02, letters: 0.06 }), air({ many: 3000, seed: 71, wide: 4.9, tall: 34, hollow: 3.5, middle: [0, 0, -15], rise: 3.4, size: 0.1, letters: 0.4 })];
    for (const one of airs) scene.add(one.all);

    /* ---------------- what you own ---------------- */

    // Quills: feathers of light that go about their business.
    const feather = new THREE.PlaneGeometry(0.2, 1.1, 2, 12), bend = feather.attributes.position;
    for (let i = 0; i < bend.count; i++) { const up = bend.getY(i) / 1.1 + 0.5; bend.setX(i, bend.getX(i) * (up < 0.2 ? 0.1 : Math.sin(Math.PI * Math.min(1, (up - 0.14) * 1.12)) * 1.05) + up * up * 0.2); bend.setZ(i, up * up * 0.12); }
    const quills = Array.from({ length: 18 }, (_, i) => { const one = new THREE.Mesh(feather, new THREE.MeshBasicMaterial({ color: i % 4 ? '#c9ffe4' : '#ffe6a8', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); one.userData = { out: 5 + roll() * 6.5, up: 3.4 + roll() * 7, start: roll() * 7, pace: 0.1 + roll() * 0.13 }; scene.add(one); return one; });

    // Desks: a lamp lit somewhere on the walkways.
    const lamps = Array.from({ length: 34 }, (_, i) => { const turn = angle(11 + (i * 7.3) % (BAYS - 22)), one = glow('#ffc870', 4.4, 1); one.position.set(Math.cos(turn) * (ROUND - 1.6), TIER * (((i * 5) % 11) + 0.35), Math.sin(turn) * (ROUND - 1.6)); scene.add(one); return one; });

    // Halls: a ring of sound that climbs.
    const rings = Array.from({ length: 7 }, () => { const one = new THREE.Mesh(new THREE.TorusGeometry(ROUND - 9, 0.1, 5, 110), new THREE.MeshBasicMaterial({ color: '#9affd4', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); one.rotation.x = Math.PI / 2; scene.add(one); return one; });

    // Catalogues: sheets that turn themselves.
    const sheets = Array.from({ length: 12 }, (_, i) => { const one = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.5), new THREE.MeshBasicMaterial({ map: script(50 + (i % 4) * 9), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })), turn = -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.42 + (i >> 1) * 0.15); one.position.set(Math.cos(turn) * 14, 3.4 + ((i * 3) % 7) * 1.4, Math.sin(turn) * 14); one.userData = { turn: -turn - Math.PI / 2, start: roll() * 7 }; scene.add(one); return one; });

    // Orreries: a sky each, kept high up.
    const orreries = Array.from({ length: 3 }, (_, i) => {
        const one = new THREE.Group(), silver = new THREE.MeshBasicMaterial({ color: '#e6fff4', transparent: true, opacity: 0.85 });
        for (let ring = 0; ring < 4; ring++) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.75 + ring * 0.38, 0.018, 6, 70), silver), moon = new THREE.Mesh(new THREE.SphereGeometry(0.09 + (ring % 2) * 0.05, 14, 10), silver); moon.position.x = 0.75 + ring * 0.38; hoop.add(moon); hoop.rotation.set(ring * 0.7, ring * 1.1, 0); one.add(hoop); }
        one.add(glow('#fff0b8', 1.7, 0.95));
        one.position.set([0, -9.5, 9.5][i], [12.5, 13, 12][i], [-15, -16, -16][i]);
        scene.add(one);
        return one;
    });

    /* ---------------- books, and a light for them ---------------- */

    const marble = new THREE.MeshStandardMaterial({ color: '#8fc9b4', roughness: 0.5, metalness: 0.1, fog: false }), lamp = new THREE.DirectionalLight('#fff6e6', 0), slots = Array.from({ length: MOST }, () => ({ ...tome(), from: new THREE.Vector3(), is: 'none', since: 0, up: 0, n: -1 }));
    for (const one of slots) { one.group.visible = false; scene.add(one.group); }
    lamp.position.set(-1.4, 4.2, 7);
    lamp.target.position.set(0, 1, 3);
    scene.add(lamp, lamp.target);

    /* ---------------- the terminal ---------------- */

    const tower = column({ wide: 6.4, tall: 420, from: 0 }), terminal = new THREE.Group(), plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 1.1, 8), marble), label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), new THREE.MeshBasicMaterial({ color: '#fff6da' })), hum = glow('#ffe39a', 2.2, 0.35);
    tower.group.position.set(0, 0, -15);
    scene.add(tower.group);

    // A step all the way round it, to stop people from leaning on it.
    for (const [r, y, tall_] of [[5.4, 0.12, 0.24], [4.7, 0.34, 0.2]]) { const step_ = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.12, tall_, 64), marble); step_.position.set(0, y, -15); scene.add(step_); }

    // The stand for the quill, which is empty for now.
    plinth.position.y = 0.55;
    label.position.set(0, 0.86, 0.53);
    label.rotation.x = -0.16;
    hum.position.y = 1.4;
    terminal.add(plinth, label, hum);
    scene.add(terminal);

    /* ---------------- whoever keeps this place ---------------- */

    const him = person('guardian'), hole = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#05020c', transparent: true, opacity: 0, depthWrite: false, fog: false }));
    hole.visible = false;
    hole.renderOrder = 5;
    scene.add(hole);
    let gone = 0;
    him.group.position.set(0, 0, -3.4);
    scene.add(him.group);

    // What it does when it has decided about somebody.
    const charge = new THREE.Group(), heat = glow('#fff3cf', 1, 0), hoops = [0, 1, 2].map((i) => { const one = new THREE.Mesh(new THREE.TorusGeometry(0.7 + i * 0.34, 0.014, 6, 90), new THREE.MeshBasicMaterial({ color: ['#fff6da', '#ffcf6a', '#ff8f5a'][i], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); charge.add(one); return one; }), glare = new THREE.PointLight('#ffd98a', 0, 12, 1.4);
    charge.add(heat, glare);
    charge.position.set(0, 2.5, -1.2);
    charge.visible = false;
    scene.add(charge);

    // Tara. She brings some of the light with her.
    const tara = folk('tara'), warm = new THREE.PointLight('#ffb48c', 0, 5, 1.5);
    tara.group.visible = false;
    warm.position.set(0.3, 1.3, 0.9);
    tara.group.add(warm);
    scene.add(tara.group);

    /* ---------------- where you look for a book ---------------- */

    const bench = desk(scene, camera, slots, [0, 0, 3]);
    bench.heard = (what, n) => chime.play(what, n);

    const shut = sealed(ends), cold = new THREE.PointLight('#cfc8ff', 0, 9, 1.3), gold = glow('#fff0b8', 1, 0);
    shut.group.visible = false;
    scene.add(shut.group, cold, gold);

    /* ---------------- what gets thrown about ---------------- */

    const feeling = spell(), caught = gleam(), shield = ward(1.7), tide = flood(1.7), rosy = new THREE.PointLight('#ff8f7a', 0, 9, 1.3), HANDS = new THREE.Vector3(), CHEST = new THREE.Vector3(), BOOK_AT = new THREE.Vector3(0, 1.62, 3.3), GUARD = new THREE.Vector3(0, 0, 4.72);
    scene.add(feeling.group, caught.group, shield.group, tide.all, rosy);

    // And the one time that all of it is a film.
    const film = mercy({ scene, camera, him, tara });

    // The First Quill comes back together over the middle, a piece at a time.
    const quill = firstQuill();
    scene.add(quill.group);

    /* ---------------- what changes ---------------- */

    // Every lamp there is, from the bottom to wherever the top is.
    const wicks = Array.from({ length: 6 }, (_, n) => {
        const spots = [], shape = new THREE.BufferGeometry();
        for (let i = 0; i < 90; i++) { const turn = -Math.PI / 2 + (roll() - 0.5) * SWEEP * 0.98, out = 25 + roll() * 15; spots.push(Math.cos(turn) * out, n * 7 + roll() * 7, Math.sin(turn) * out); }
        shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
        const all = new THREE.Points(shape, new THREE.PointsMaterial({ color: ['#ff9a5a', '#ffb878', '#ff8a6a'][n % 3], size: 2.6, map: halo, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        all.visible = false;
        scene.add(all);
        return all;
    }), warmth = new THREE.PointLight('#ff9a5a', 0, 60, 1.2);
    warmth.position.set(0, 9, -2);
    scene.add(warmth);

    // Where everybody stands. They turn round, but they do not wander off. She
    // only ever leaves her place to get in front of you.
    const MET = new THREE.Vector3(0, 0, -2.7), HERS = new THREE.Vector3(-1.75, 0, 2.3), PAGE = new THREE.Vector3();
    let light = 0, lighting = 0, hurt = 0, leaving = 0, warded = 0, warding = 0, strained = 0, straining = 0, pouring = 0, poured = 0, stirred = 0, castIn = -1;
    let present = 0, dimmed = 0, dimming = 0, found = 0, owned = [0, 0, 0, 0, 0], showing = false, undone = 0, opening = 0, opened = 0, dark = 0, night = 0, awake = 0, there = 1, shown = [0, 0, 0, 0, 0], drift = 0, wide = 1366, high = 768, tall = false;
    let shift = [0, 0], forced = false, hers = false, herTurn = 0, writing = 0, landing = 0, copy = false, off = 0, offing = 0, threat = 0, threatening = 0, out = false, shutIn = 'none', shutBig = 1, opening_ = 0;
    let filmed = false, view = 'hall', pace = 1.6, screen = 0, asking = 0, grid = null, turning = 0, tipped = 0;
    const base = new THREE.Vector3(0, 3.1, 11.8), aim = new THREE.Vector3(0, 3.6, -6), to = base.clone(), towards = aim.clone(), spot = new THREE.Vector3(), front = new THREE.Vector3(), turn_ = new THREE.Quaternion(), up_ = new THREE.Vector3(0, 1, 0);

    const { x: X, z: Z } = HERS, POSES = {
        hall: [[0, 3.1, 11.8], [0, 3.5, -6]], floor: [[0.4, 0.42, 9.6], [0, 24, -15]], above: [[0, 2.2, 10.5], [0, 32, -20]], turn: [[0, 2.2, 10.5], [17, 22, -24]],
        terminal: [[0, 1.9, 6.4], [0, 3.1, -6]], near: [[0, 2.7, 4.3], [0, 3.05, -2.7]], him: [[0, 2.3, 7.6], [0, 2.55, -3]],

        // The two of them, with the same amount of room on each side.
        both: [[-0.2, 1.72, 5.2], [-1.86, 1.72, -2.8]],

        // Her, in the middle, and her at one side of a page.
        her: [[X + 0.34, 1.42, Z + 2], [X, 1.04, Z]], writing: [[X + 1.18, 1.34, Z + 2.75], [X + 1.18, 1.16, Z - 5]], hand: [[X, 1.5, Z + 3], [X, 1.5, Z]], push: [[X, 1.5, Z + 3.6], [X, 1.34, Z]],
        facing: [[-0.35, 1.66, 5.35], [-0.35, 1.6, 0]], ward: [[0, 1.62, 7], [0, 1.42, 0]],
    };

    /* Whether you are standing at the desk. */
    const benched = () => view === 'hall' && out && Boolean(grid);

    function where() {
        if (benched()) { bench.stand(to, towards); return; }

        const [a, b] = POSES[view];
        to.set(...a);
        towards.set(...b);
        if (tall && view === 'facing') { to.x = towards.x = 0.12; }
        if (tall && view === 'writing') { to.set(X, 1.7, Z + 3.5); towards.set(X, 1.72, Z); }
        else if (tall) to.z += view === 'hall' ? 2.4 : view === 'her' ? 0.7 : view === 'facing' ? 0.35 : view === 'ward' ? 1 : 2;
    }

    return {
        scene, camera, exposure: 1.05, film,

        /* `lost` is how it is before you have been told anything. */
        begin(lost) {
            view = lost ? 'floor' : 'hall';
            screen = asking = dimming = opening = opened = 0;
            turning = lost ? 0.5 : 0;
            present = 0;
            hurt = leaving = 0;
            him.group.visible = present > 0;
            him.group.position.copy(MET);
            copy = false;
            off = offing = threat = threatening = opening_ = 0;
            shutIn = 'none';
            warded = warding = strained = straining = pouring = poured = 0;
            castIn = -1;
            feeling.stop();
            film.stop();
            forced = false;
            if (lost) hers = false;
            tara.group.position.copy(HERS);
            writing = 0;
            caught.stop();
            out = false;
            bench.sink(true);
            shift = [0, 0];
            where();
            base.copy(to);
            aim.copy(towards);
        },

        cue(name) {
            if (name === 'above') { view = 'floor'; pace = 0.7; }
            if (name === 'turn') { view = 'turn'; pace = 0.7; turning = 0; }
            if (name === 'terminal') { view = 'terminal'; pace = 1.5; asking = 1; there = 0; }
            if (name === 'guardian') { view = 'near'; pace = 1.1; present = 2; copy = true; off = 1; offing = 0; }
            if (name === 'threat') { view = 'him'; pace = 2; threatening = 1; }
            if (name === 'tara') { view = 'both'; pace = 3.4; hers = true; tara.group.position.set(-6, 0, 4.4); herTurn = Math.PI - 0.34; tara.pose('stand'); }
            if (name === 'spell') {
                view = 'both';
                herTurn = Math.PI - 0.34;
                threatening = 0;
                if (film.quiet) { tara.pose('heart'); feeling.cast(); castIn = 1; }
                else { off = 0; tara.halt(); tara.group.position.copy(HERS); film.begin(); }
            }

            // There is a flash, and then there is nobody there.
            if (name === 'off') { threatening = 0; stirred = 1; if (film.quiet) { offing = 1; feeling.finish(); } else film.go(); }
            if (name === 'her' && film.time >= 0) { if (film.on) { film.last(base, aim); film.cut(); } present = 0; copy = false; him.acts = null; }
            if (name === 'taint') film.stop();
            if (name === 'her') { landing = 0; view = 'her'; pace = 2.2; hers = true; herTurn = 0.16; tara.pose(writing ? 'cup' : lighting ? 'hide' : 'talk'); castIn = -1; present = 0; copy = false; }
            if (name === 'pile') { view = 'hall'; pace = 1.5; hers = true; herTurn = 0.5; tara.pose('point'); forced = true; out = true; bench.box([], 3); bench.rise(); }

            // Yours, and then the place where there is nothing.
            if (name === 'torn') { tara.pose('folded'); setTimeout(() => { bench.tear(); chime.play('wrong'); }, 950); }
            if (name === 'gap') { bench.putBack(); bench.call(true); tara.pose('point'); }
            if (name === 'book') { tara.pose('folded'); bench.fill(true); shutIn = 'gap'; shutBig = 0; stirred = 0.6; }
            if (name === 'back') { bench.fill(false); bench.call(true); shutIn = 'none'; tara.pose('stand'); }

            // The two of you, and then her.
            if (name === 'hands') { view = 'facing'; pace = 1.5; dimming = 1; shutIn = 'air'; bench.sink(); hers = true; herTurn = 1.05; tara.pose('folded'); opening_ = 0.01; }
            if (name === 'open') { opening = 1; undone = 5; stirred = 1; }
            if (name === 'ink') { pouring = 1; stirred = 1; }
            if (name === 'shield') { view = 'ward'; pace = 3.4; herTurn = Math.PI; tara.pose('cast'); warding = 1; stirred = 1; }
            if (name === 'strain') straining = 1;

            // You write, and she catches it.
            if (name === 'gather') { warding = straining = pouring = 0; view = 'writing'; pace = 1.5; hers = true; writing = 1; present = 0; herTurn = 0.34; lighting = 1; hurt = 0; out = false; bench.sink(true); tara.pose('cup'); }
            if (name === 'push') { view = 'push'; pace = 2; herTurn = 0; tara.pose('cast'); caught.release(); stirred = 1.6; }
            if (name === 'quill') { view = 'hand'; pace = 1.6; writing = 0; found = 8; landing = 1; tara.pose('stand'); }
            if (name === 'faint') { view = 'her'; pace = 1.5; turning = 0.35; herTurn = 0; tara.pose('cast'); }

            if (name === 'light') { view = 'above'; pace = 1; lighting = 1; }
            if (name === 'taint') { view = 'him'; pace = 3; present = 2; hurt = 1; leaving = 0; asking = 0; dimming = 0; opening = 0; shutIn = 'none'; hers = false; opening_ = warding = straining = pouring = warded = strained = poured = 0; out = false; bench.sink(true); }
            if (name === 'gone') { leaving = 1; view = 'terminal'; pace = 0.5; asking = 0; }
            if (name === 'down') { view = 'her'; pace = 2; hers = true; tara.group.position.set(X, 8, Z); tara.group.rotation.y = 2; herTurn = 0.16; tara.pose('stand'); stirred = 1; }
            if (name === 'rest') { view = 'hall'; pace = 1.6; asking = dimming = opening = opening_ = 0; forced = false; shutIn = 'none'; castIn = -1; bench.putBack(); herTurn = 0.5; tara.pose('stand'); }

            where();
        },

        set(state, { hidden }) {
            if (state.act === 'mend') found = landing = 0;
            lighting = Math.max(lighting, state.friend ? 1 : 0);
            if (state.act === 'mend') present = 0;
            if (state.act === 'read' && !hers) { hers = true; herTurn = 0.5; tara.group.position.copy(HERS); }
            if (state.act === 'mend') hers = false;
            owned = state.works.map((count, i) => state.blots[i] ? 0 : count);
            if (!opening_) undone = 0;
            showing = !hidden;
            awake = state.awake > 0 ? 1 : 0;
            night = state.act === 'mend' ? 0.2 : state.act === 'ink' ? 0.45 : 0;
        },

        /* A sealed crate, and how many there are still to look in. */
        box(items, many) {
            out = true;
            bench.box(items, many);
            where();
        },

        /* How much of the light she has, and whether some more is on its way. */
        glean(far, come = false) { caught.set(far, come); },

        dock(then) { tara.pose('stand'); return bench.dock(then); },
        next() { bench.next(); tara.pose('point'); },
        pick: (n, ruined) => bench.take(n, ruined),
        call: (on) => bench.call(on),
        get seeing() { return bench.showing; },

        /* The terminal is put away. */
        putAway() { if (!out) return; out = false; bench.sink(); where(); },

        reach: (on) => bench.reach(on),
        look: (x, y) => bench.look(x, y),
        get lit() { return bench.lit; },
        glass: () => bench.glass(),

        /* Which part of the screen all of that has: left, top, width, height, and where she is. */
        frame(box) { const had = Boolean(grid); grid = box; bench.frame(box); if (out || had !== Boolean(box)) where(); },

        hover: (i) => bench.hover(i),
        resize(width, height) { wide = width; high = height; tall = width / height < 0.8; camera.fov = tall ? 60 : 50; bench.resize(width, height); where(); },

        step(dt, time) {
            dimmed = ease(dimmed, dimming, 2.4, dt);
            dark = ease(dark, Math.max(night * (1 - light * 0.62), dimmed * 0.72), 1.6, dt);

            // He stands where he stands.
            him.group.position.copy(MET);
            him.group.rotation.y = 0;
            gone = ease(gone, leaving, 1.5, dt);
            him.group.visible = present > 0 && gone < 0.97;
            him.group.scale.set(Math.max(0.01, 1 - gone + (hurt && Math.sin(time * 37) > 0.8 ? 0.07 : 0)), Math.max(0.01, 1 - gone * gone), Math.max(0.01, 1 - gone));
            him.group.position.y = gone * 1.8;
            hole.visible = hurt > 0 && gone < 0.99 && view !== 'hall';
            hole.position.set(0, 2.2, -1.6);
            hole.scale.setScalar(0.5 + Math.sin(Math.min(1, gone * 1.1) * Math.PI) * 7);
            hole.material.opacity = Math.sin(Math.min(1, gone * 1.05) * Math.PI) * 0.95;

            // A copy moves the way that a clock does, until somebody gives it something to feel.
            off = offing ? Math.min(5, off + dt) : off > 0 ? Math.max(0, off - dt * 1.1) : 0;
            if (copy) {
                // It flickers on, and it does not flicker off.
                him.group.visible = him.group.visible && (offing ? off < 0.5 : off <= 0.02 || Math.sin(time * 47) > off * 1.6 - 1);
                if (offing && off > 1.5) { present = 0; copy = false; offing = 0; }
            } else him.group.rotation.x = 0;

            if (him.group.visible) him.step(dt, copy && feeling.held < 0.5 ? Math.floor(time * 5) / 5 : time);

            /* ---- and all of the magic ---- */

            if (castIn >= 0) { castIn -= dt; if (castIn < 0) tara.pose('cast'); }
            tara.group.updateWorldMatrix(true, false);
            tara.group.localToWorld(HANDS.set(0, castIn >= 0 ? 1.07 : 1.22, castIn >= 0 ? 0.24 : 0.52));
            CHEST.copy(him.group.position).add(spot.set(0, 2.15, 0.1));
            feeling.step(dt, time, HANDS, CHEST);

            // The page is at the other side of the picture, a little way in front of her.
            if (tall) PAGE.set(X, 2.15, Z + 1.1); else PAGE.set(X + 1.75, 1.25, Z + 0.6);
            tara.group.localToWorld(HANDS.set(0, writing ? 1.1 : 1.22, 0.5));
            caught.step(dt, time, PAGE, HANDS);

            warded = ease(warded, warding, 4.2, dt);
            strained = Math.min(1, ease(strained, straining, 0.9, dt));
            poured = ease(poured, pouring, 1.5, dt);
            stirred = Math.max(0, stirred - dt * 0.35);
            shield.group.position.set(GUARD.x, 1.15, GUARD.z + 0.25);
            shield.group.scale.setScalar((0.6 + warded * 0.4) * (1 - strained * 0.16) + Math.sin(time * 31) * strained * 0.012);
            shield.step(time, warded * (1 - strained * 0.35), strained * 0.62);
            tide.from.copy(BOOK_AT);
            tide.dome.set(shield.group.position.x, shield.group.position.y, shield.group.position.z, 1.7 * shield.group.scale.x);
            tide.step(time, poured, warded);
            rosy.position.set(0, 1.5, GUARD.z - 0.7);
            rosy.intensity = warded * (7 + Math.sin(time * 9)) * (1 - strained * 0.4);
            const glow_ = Math.min(1, light) * 0.75 + warded * 0.5;
            airs.forEach((one, i) => one.step(time, (i === 1 ? 0.8 - there * 0.25 : i ? 0.9 : 1) * (1 - dark * (light > 0.1 ? 0.35 : 0.72)) * (1 + stirred * 0.9) * (i && view === 'above' ? 0.5 : 1), glow_, stirred));

            threat = ease(threat, threatening, 1.3, dt);
            charge.visible = threat > 0.01;
            if (charge.visible) { heat.material.opacity = threat * 0.55; heat.scale.setScalar(0.3 + threat * 1.9 + Math.sin(time * 23) * 0.15); glare.intensity = threat * 5; hoops.forEach((one, i) => { one.rotation.set(time * (1.1 + i * 0.6), time * (0.8 - i * 0.9), 0); one.scale.setScalar(2.4 - threat * 1.4); one.material.opacity = threat * 0.8; }); }


            // The lamps come on from the bottom up.
            light = lighting > light ? Math.min(lighting, light + dt * 0.42) : ease(light, lighting, 1, dt);
            wicks.forEach((one, i) => { const much = Math.max(film.lamps(i), Math.min(1, Math.max(0, light * 7 - i))); one.visible = much > 0.01; one.material.opacity = much * (0.8 + Math.sin(time * 1.7 + i * 2) * 0.12); });
            warmth.intensity = Math.min(1, light) * 46;
            there = ease(there, showing || forced ? 1 : 0, 4, dt);
            screen = ease(screen, asking, 2.6, dt);
            tipped = ease(tipped, turning, 1.6, dt);
            drift += dt * (1 + awake * 1.5);

            const lens = target();
            shift = shift.map((was, i) => ease(was, lens[i], pace, dt));

            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }

            // You sway a little, and much less with your hands on something.
            const sway = benched() ? 0.09 : 1;
            camera.position.set(base.x + Math.sin(time * 0.09) * 0.2 * sway, base.y + Math.sin(time * 0.13) * 0.07 * sway, base.z);
            if (out) bench.shake(camera.position);
            if (strained > 0.01) { camera.position.x += Math.sin(time * 41) * 0.006 * strained; camera.position.y += Math.sin(time * 53) * 0.006 * strained; }
            camera.up.set(Math.sin(tipped), Math.cos(tipped), 0);
            camera.lookAt(aim);

            // On a phone the bottom of the screen is for buttons, and on a small
            // laptop the right side is.
            camera.setViewOffset(wide, high, ...shift, wide, high);
            camera.updateMatrixWorld();

            if (film.shoot(time, wide, high)) filmed = true;
            else if (filmed) { filmed = false; camera.fov = tall ? 60 : 50; camera.setViewOffset(wide, high, ...shift, wide, high); }

            for (const skin of panels) skin.color.setScalar(1 - dark * 0.82);
            stone.color.set('#12382c').multiplyScalar(1 - dark * 0.8);
            ledge.color.set('#1d6a50').multiplyScalar(1 - dark * 0.86);
            rail.color.set('#8affc9').multiplyScalar(1 - dark * 0.85);
            ground.color.setScalar(1 - dark * 0.8);
            pool.material.opacity = 0.5 * (1 - dark);
            scene.background.copy(deep).lerp(black, dark);
            scene.fog.color.copy(scene.background);
            shaft.material.uniforms.much.value = (1 - dark) * (1 + awake * 0.7);
            shaft.material.uniforms.time.value = time;
            above.material.opacity = 0.55 * (1 - dark);

            shown = shown.map((was, i) => ease(was, owned[i], 1.6, dt));
            const much = (kind, i, limit) => Math.min(1, Math.max(0, shown[kind] / limit - i));

            quills.forEach((one, i) => {
                const { out, up: height, start, pace: speed } = one.userData, turn = start + drift * speed;
                one.visible = much(0, i, 2) > 0.02;
                one.position.set(Math.cos(turn) * out, height + Math.sin(drift * 0.7 + start) * 0.35, -5 + Math.sin(turn) * out * 0.55);
                one.rotation.set(Math.sin(drift * 5 + start) * 0.14, -turn, 0.5 + Math.sin(drift * 3.1 + start) * 0.2);
                one.scale.setScalar(much(0, i, 2));
            });

            lamps.forEach((one, i) => { one.visible = much(1, i, 1) > 0.02; one.material.opacity = much(1, i, 1) * (0.85 + Math.sin(time * 2.3 + i * 1.7) * 0.1); });
            rings.forEach((one, i) => { const climb = (drift * 0.075 + i / rings.length) % 1; one.visible = much(2, i, 2.5) > 0.02; one.position.set(0, climb * 60, 0); one.material.opacity = Math.sin(climb * Math.PI) * 0.6 * much(2, i, 2.5); });
            sheets.forEach((one, i) => { const { turn, start } = one.userData; one.visible = much(3, i, 1) > 0.02; one.rotation.set(0, turn + Math.sin(drift * 0.35 + start) * 0.4, 0); one.material.opacity = much(3, i, 1) * (0.62 + Math.sin(drift * 1.3 + start) * 0.16); one.scale.setScalar(0.6 + 0.4 * much(3, i, 1)); });
            orreries.forEach((one, i) => { one.visible = much(4, i, 1) > 0.02; one.scale.setScalar(much(4, i, 1) * (i ? 1.1 : 1.5)); one.children.forEach((hoop, n) => { if (n < 4) hoop.rotation.z = drift * (0.5 - n * 0.09) * (n % 2 ? -1 : 1); }); one.rotation.y = drift * 0.1; });

            // It only has to be there when somebody is looking at it.
            opened = ease(opened, opening, 0.9, dt);
            // The hands let go of it one after another.
            if (opening_ && !opening) { opening_ += dt; undone = Math.min(4, Math.floor(Math.max(0, opening_ - 0.9) / 0.55)); }
            shut.set(undone);

            quill.step(dt, time, found);
            // It comes down to you, and then you have it with you.
            quill.group.visible = landing > 0;

            if (landing) {
                landing = Math.max(0.0001, landing - dt * 0.42);
                quill.group.position.set(X, 1.5 + landing ** 1.6 * 3.2 + Math.sin(time) * 0.01, Z + 1.5);
                quill.group.scale.setScalar(0.13);
                quill.group.rotation.set(0, (1 - (1 - landing) ** 3) * 5, 0.25);
            }

            terminal.visible = screen > 0.01;
            terminal.position.y = (1 - screen) * -1.3;
            hum.material.opacity = screen * 0.35;

            // It gives way to whatever you are holding.
            tower.step(time, (1 - dark * 0.88) * (1 - there * 0.4));

            there = view === 'hall' ? there : 0;
            lamp.intensity = ease(lamp.intensity, out || ['facing', 'ward'].includes(view) ? 1.55 : 0, 5, dt);
            bench.step(dt, time, dark);
            if (film.on) { him.group.visible = true; film.step(dt, time, (what) => chime.play(what)); if (film.on) { tara.group.visible = true; tara.step(dt, time); } else { film.last(base, aim); present = 0; copy = false; him.acts = null; } } else { film.step(dt, time); stands(dt, time); }
            loose(dt, time);
        },

        /* Whoever is speaking opens their mouth. */
        heard: (who) => tara.say(who === 'tara'),

        /* Whatever you can pick up at the desk: left, top, width, height. */
        first: () => out && there > 0.5 ? bench.first() : [0, 0, 0, 0],

        /* Where each book is on the screen: left, top, width, height. */
        spots: () => bench.shown(),
    };

    function target() {
        return view === 'hall' && grid && out && !dimming ? bench.stand(to, towards) : [0, 0];
    }

    /* Tara. She is always in the same place, unless she has to be in front of you. */
    function stands(dt, time) {
        const g = tara.group;
        g.visible = hers;
        if (!hers) return;

        const at = warding ? GUARD : HERS, quick = g.position.y > 1 ? 1.5 : warding ? 7 : 4.5;
        // Down out of the air, or over there on her own two feet.
        if (g.position.y > 0.01) {
            tara.halt();
            g.position.lerp(at, 1 - Math.exp(-quick * dt));
            if (g.position.distanceTo(at) < 0.02) g.position.copy(at);
        } else if (Math.hypot(at.x - g.position.x, at.z - g.position.z) > 0.03) tara.walkTo(at.x, at.z, { turn: herTurn, pace: warding ? 5.5 : 2.3 });

        if (!tara.walking) { tara.halt(); g.rotation.set(0, ease(g.rotation.y, herTurn, warding ? 9 : 4, dt), 0); }
        warm.intensity = out ? 0.9 : 1.6;
        tara.look(out ? 0.3 : 0, 0.08);
        tara.step(dt, time);
    }

    /* The one that nobody sent, wherever it has got to. */
    function loose(dt, time) {
        const g = shut.group;
        g.visible = shutIn !== 'none';
        cold.intensity = g.visible ? 3.4 + Math.sin(time * 0.7) + opened * 7 : 0;
        gold.material.opacity = g.visible ? opened * 0.5 * (1 - poured) : 0;
        if (!g.visible) return;

        shutBig = ease(shutBig, 1, 2.1, dt);
        shut.step(dt, time);
        shut.open(opened);

        // Out of the place where there was nothing, and up to where you cannot help looking at it.
        if (shutIn === 'gap') {
            const [x, y, z, size] = bench.gap(), k = Math.min(1, shutBig), at = bench.at;
            g.position.set(at.x + x * (1 - k), at.y + y + (bench.plan.up + 0.02 - y) * k + Math.sin(time * 0.8) * 0.006, at.z + z + (bench.far * 0.34 - z) * k);
            g.rotation.set(-0.04, -0.3 * k + Math.sin(time * 0.45) * 0.12, 0);
            g.scale.setScalar(size / 1.1 + ((tall ? 0.24 : 0.32) - size / 1.1) * k);
            cold.position.copy(g.position);
            cold.position.y += 0.3;
            cold.position.x -= 0.5;
            cold.position.z += 0.7;
            cold.intensity *= 0.04;
            gold.scale.setScalar(0.01);
            return;
        }

        // And then there is nothing else in the room.
        const k = 1 - Math.exp(-2.6 * dt), big = (tall ? 0.46 : 0.6) * (1 + opened * 0.06);
        spot.copy(BOOK_AT);
        spot.y += Math.sin(time * 0.8) * 0.012;
        spot.x += opened * 0.16;
        g.position.lerp(spot, k);
        g.quaternion.slerp(turn_.setFromAxisAngle(up_, -0.16 * (1 - opened) + Math.sin(time * 0.45) * 0.06), k);
        g.scale.setScalar(ease(g.scale.x, big, 2.6, dt));
        cold.position.copy(g.position).add(front.set(0, 0.5, 1));
        gold.position.copy(g.position);
        gold.position.z -= 0.3;
        gold.scale.setScalar(0.6 + opened * 3.4);
    }
}
