/* ============================================================
   Sagacity. A round hall with shelves on every side and no ceiling that
   anybody has found. Three lecterns stand in the middle of the floor, and
   what you own can be seen at work above them.
   ============================================================ */

import * as THREE from 'three';
import { keeper } from './beings.js';
import { hologram } from './light.js';
import { dice, drawn, ease, glow } from './stage.js';
import { firstQuill } from './quill.js';

const ROUND = 42, TIER = 3.7, TIERS = 25, BAYS = 50, SWEEP = Math.PI * 1.36;    // the hall itself, in metres
const COLOURS = ['#8dffcb', '#9fd4ff', '#ffd27d'];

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

const wire = (colour) => new THREE.LineBasicMaterial({ color: colour, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });

/* A book made of light, standing up and a little open. */
function ghost(colour, pages, tall) {
    const group = new THREE.Group(), skin = hologram(colour), edge = wire(colour), wide = tall * 0.7;

    const part = (shape, turn, forward = 0) => {
        const mesh = new THREE.Mesh(shape, skin);
        mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(shape), edge));
        mesh.position.z = forward;
        mesh.rotation.y = turn;
        group.add(mesh);
    };

    const cover = new THREE.BoxGeometry(wide, tall, 0.035), leaf = new THREE.PlaneGeometry(wide * 0.92, tall * 0.92);
    cover.translate(wide / 2, 0, 0);
    leaf.translate(wide * 0.46, 0, 0);
    part(cover, -0.38);
    part(cover, Math.PI + 0.38);
    for (let i = 0; i < pages; i++) part(leaf, -0.5 - (i / (pages - 1)) * (Math.PI - 1), 0.02);

    group.userData = { skin, edge };
    return group;
}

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

const beamOf = (colour, top, foot, tall) => new THREE.Mesh(new THREE.CylinderGeometry(top, foot, tall, 28, 1, true), new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(colour) }, much: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float up; void main() { up = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float up; uniform vec3 tint; uniform float much; void main() { gl_FragColor = vec4(tint, much * .34 * pow(1. - up, 1.3)); }',
}));

export function archive() {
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

    // Words on their way up.
    const flock = new THREE.BufferGeometry(), specks = [], paces = [];
    for (let i = 0; i < 300; i++) { const turn = roll() * 7, out = 2 + roll() * 15; specks.push(Math.cos(turn) * out, roll() * 30, -8 + Math.sin(turn) * out * 0.9); paces.push(0.15 + roll() * 0.5); }
    flock.setAttribute('position', new THREE.Float32BufferAttribute(specks, 3));
    const motes = new THREE.Points(flock, new THREE.PointsMaterial({ color: '#b6ffdc', size: 0.07, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(motes);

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

    /* ---------------- the lecterns ---------------- */

    const marble = new THREE.MeshStandardMaterial({ color: '#8fc9b4', roughness: 0.5, metalness: 0.1, fog: false }), shadow = new THREE.MeshStandardMaterial({ color: '#4d8874', roughness: 0.6, fog: false });

    const lecterns = COLOURS.map((colour, i) => {
        const one = new THREE.Group(), trim = new THREE.MeshBasicMaterial({ color: colour }), add = (shape, material, y, z = 0, tip = 0) => { const mesh = new THREE.Mesh(shape, material); mesh.position.set(0, y, z); mesh.rotation.x = tip; one.add(mesh); return mesh; };

        add(new THREE.CylinderGeometry(0.62, 0.7, 0.12, 8), shadow, 0.06);
        add(new THREE.CylinderGeometry(0.47, 0.56, 0.1, 8), marble, 0.17);
        add(new THREE.CylinderGeometry(0.17, 0.31, 0.92, 8), marble, 0.66);
        add(new THREE.CylinderGeometry(0.36, 0.17, 0.14, 8), shadow, 1.17);
        add(new THREE.BoxGeometry(1.18, 0.08, 0.86), marble, 1.33, 0, 0.42);
        add(new THREE.BoxGeometry(1.2, 0.028, 0.03), trim, 1.17, 0.4, 0.42);
        add(new THREE.CylinderGeometry(0.635, 0.635, 0.022, 48), trim, 0.125);

        const book = ghost(colour, [5, 12, 3][i], [1.12, 1.3, 0.98][i]), beam = beamOf(colour, 0.72, 0.34, 1.5), shine = glow(colour, 3, 0.32);
        book.position.y = beam.position.y = 2.18;
        shine.position.y = 2.2;
        one.add(beam, shine, book);
        one.userData = { book, beam, shine, big: 1 };
        scene.add(one);
        return one;
    });

    /* ---------------- the terminal ---------------- */

    const terminal = new THREE.Group(), text = drawn(640, 360, () => {}), pane = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.52), new THREE.MeshBasicMaterial({ map: text, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.72, 0.34, 8), marble), throwing = beamOf('#8dffcb', 1.25, 0.3, 1), hum = glow('#8dffcb', 5, 0.35);
    plinth.position.y = 0.17;
    throwing.position.y = 0.84;
    pane.position.y = hum.position.y = 2.05;
    terminal.add(plinth, throwing, pane, hum);
    scene.add(terminal);

    text.again((brush, width, height) => {
        brush.strokeStyle = 'rgba(150, 255, 210, .95)';
        brush.lineWidth = 4;
        brush.strokeRect(6, 6, width - 12, height - 12);
        brush.fillStyle = 'rgba(70, 220, 160, .16)';
        brush.fillRect(6, 6, width - 12, height - 12);
        brush.fillStyle = '#d8ffee';
        brush.textAlign = 'center';
        brush.font = '700 54px Alegreya, Georgia, serif';
        brush.fillText('Everything', width / 2, 118);
        brush.fillText('that is known', width / 2, 180);
        brush.font = '400 30px Alegreya, Georgia, serif';
        brush.fillText('eleven million and six volumes', width / 2, 246);
        brush.fillRect(width / 2 - 90, 290, 180, 3);
    });

    /* ---------------- whoever keeps this place ---------------- */

    const him = keeper();
    him.group.position.set(0, 0, -3.4);
    scene.add(him.group);

    // The book that nobody can open, when he wants you to see it.
    const shut = new THREE.Group(), bone = new THREE.MeshStandardMaterial({ color: '#efe9da', roughness: 0.6, fog: false }), iron = ['#c79a3c', '#b9c2c6', '#e9e2cf', '#a8d8d2', '#3a3c46'];
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.55, 0.3), bone), eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshBasicMaterial({ color: '#0b0c12', fog: false })), ours = glow('#fff4d0', 4.2, 0);
    eye.scale.set(0.7, 1.3, 0.3);
    eye.position.z = 0.15;
    shut.add(slab, eye, ours);
    iron.forEach((colour, i) => { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.36), new THREE.MeshStandardMaterial({ color: colour, metalness: 0.7, roughness: 0.35, fog: false })); bar.position.set(0.45, 0.56 - i * 0.28, 0); shut.add(bar); });
    scene.add(shut);

    // The First Quill comes back together over the middle, a piece at a time.
    const quill = firstQuill();
    scene.add(quill.group);

    /* ---------------- what changes ---------------- */

    let present = 0, held = 0, dimmed = 0, dimming = 0, found = 0, owned = [0, 0, 0, 0, 0], hover = -1, taken = -1, showing = true, dark = 0, night = 0, awake = 0, there = 1, shown = [0, 0, 0, 0, 0], drift = 0, wide = 1366, high = 768, tall = false;
    let view = 'hall', pace = 1.6, near = 0, screen = 0, asking = 0, stand = 1, up = 1;
    const base = new THREE.Vector3(0, 3.1, 11.8), aim = new THREE.Vector3(0, 3.6, -6), to = base.clone(), towards = aim.clone(), spot = new THREE.Vector3();

    const POSES = { above: [[0, 2.2, 10.5], [-6, 34, -26]], turn: [[0, 2.2, 10.5], [17, 22, -24]], terminal: [[0, 2, 6.2], [0, 1.75, 0]], him: [[0, 2.3, 7.6], [0, 2.55, -3]], clasps: [[0, 2.2, 5.2], [0, 2.1, 0]], hall: [[0, 3.1, 11.8], [0, 3.5, -6]] };

    function where() {
        const [a, b] = POSES[view];
        to.set(...a);
        towards.set(...b);
        if (tall) to.z += view === 'hall' ? 2.4 : 2;
    }

    return {
        scene, camera, exposure: 1.05,

        /* `lost` is how it is before you have been told anything. */
        begin(lost) {
            view = lost ? 'above' : 'hall';
            screen = asking = 0;
            stand = up = lost ? 0 : 1;
            present = held = dimming = 0;
            him.show(0);
            where();
            base.copy(to);
            aim.copy(towards);
        },

        cue(name) {
            if (name === 'above') view = 'above';
            if (name === 'turn') { view = 'turn'; pace = 0.55; }
            if (name === 'terminal') { view = 'terminal'; pace = 1.5; asking = 1; }
            if (name === 'lecterns') { view = 'hall'; pace = 1.5; asking = 0; stand = 1; }
            if (name === 'dim') dimming = 1;
            if (name === 'appear') { view = 'him'; pace = 1.5; present = 1; stand = 0; asking = 0; }
            if (name === 'clasps') { view = 'clasps'; pace = 1.2; held = 1; }
            if (name === 'vanish') { view = 'hall'; pace = 1.4; present = held = dimming = 0; stand = 1; }
            if (name === 'taint') { view = 'him'; pace = 3; present = 1; him.break(1); stand = asking = 0; }
            if (name === 'gone') { present = 0; view = 'terminal'; pace = 0.9; asking = 1; }
            if (name === 'rest') { view = 'hall'; pace = 1.6; asking = 0; stand = 1; }

            where();
        },

        set(state, { reading, hidden }) {
            found = state.gold;
            owned = state.works.map((count, i) => state.act === 'mend' && (!state.mended[i] || state.blots[i]) ? 0 : count);
            taken = reading;
            showing = !hidden;
            awake = state.awake > 0 ? 1 : 0;
            night = state.act === 'mend' || state.act === 'ink' ? 0.45 : 0;
        },

        hover: (i) => { hover = i; },
        resize(width, height) { wide = width; high = height; tall = width / height < 0.8; camera.fov = tall ? 60 : 50; where(); },

        step(dt, time) {
            dimmed = ease(dimmed, dimming, 2.4, dt);
            dark = ease(dark, Math.max(night, dimmed * 0.72), 1.6, dt);
            him.show(present);
            him.step(dt, time);
            there = ease(there, showing ? 1 : 0, 4, dt);
            near = ease(near, taken >= 0 ? 1 : 0, 3.2, dt);
            screen = ease(screen, asking, 2.6, dt);
            up = ease(up, stand, 1.7, dt);
            drift += dt * (1 + awake * 1.5);

            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }

            camera.position.set(base.x + Math.sin(time * 0.09) * 0.2, base.y + Math.sin(time * 0.13) * 0.07, base.z - near * 2.2);
            camera.lookAt(aim);

            // On a phone the bottom of the screen is for buttons, and on a small
            // laptop the right side is.
            camera.setViewOffset(wide, high, view === 'hall' && !tall ? Math.max(0, 1250 - wide) * 0.45 : 0, tall && view === 'hall' ? high * 0.17 : 0, wide, high);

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
            motes.material.opacity = 0.75 * (1 - dark * 0.7);

            const rise = flock.attributes.position;
            for (let i = 0; i < rise.count; i++) { let y = rise.getY(i) + paces[i] * dt * (1 + awake * 3); if (y > 30) y = 0; rise.setY(i, y); }
            rise.needsUpdate = true;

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

            shut.userData.much = ease(shut.userData.much ?? 0, held, 3, dt);
            shut.visible = shut.userData.much > 0.01;
            shut.position.set(0, 2.05 + Math.sin(time * 0.8) * 0.05, 0.4);
            shut.rotation.set(0.05, Math.sin(time * 0.5) * 0.35 - 0.25, 0);
            shut.scale.setScalar(Math.max(0.001, shut.userData.much));
            ours.material.opacity = shut.userData.much * 0.4;

            quill.step(dt, time, found);
            quill.group.position.set(tall ? 0 : -0.4, (tall ? 7.4 : 6.6) + Math.sin(time * 0.6) * 0.15, -5);

            terminal.visible = screen > 0.01;
            terminal.position.y = (1 - screen) * -0.5;
            pane.scale.set(1, Math.max(0.001, screen), 1);
            pane.material.opacity = screen * (0.86 + Math.sin(time * 21) * 0.05);
            throwing.material.uniforms.much.value = screen;
            hum.material.opacity = screen * 0.35;

            // They come up out of the floor, one after another.
            const unit = 2 * to.z * Math.tan(camera.fov * Math.PI / 360) / high, gap = Math.min(tall ? wide * 0.31 : Math.max(180, Math.min(250, (wide - 620) / 3.2)), 330) * unit;

            lecterns.forEach((one, i) => {
                const { book, beam, shine } = one.userData, risen = Math.min(1, Math.max(0, up * 1.5 - Math.abs(i - 1) * 0.25)), lit = there * risen * (taken === i ? 1 - near : taken >= 0 ? 1 - near * 0.7 : 1);
                one.visible = there > 0.01 && risen > 0.01;
                one.position.set((i - 1) * gap, (1 - Math.min(risen, 0.2 + there)) * -2.4, Math.abs(i - 1) * 0.35);
                one.rotation.y = (1 - i) * 0.12;
                one.scale.setScalar(tall ? 1.05 : 1);
                one.userData.big = ease(one.userData.big, hover === i && taken < 0 ? 1.14 : 1, 9, dt);
                book.scale.setScalar(one.userData.big);
                book.position.y = 2.18 + Math.sin(time * 0.9 + i * 2) * 0.05;
                book.rotation.y = Math.sin(time * 0.5 + i * 1.8) * 0.4;
                book.userData.skin.uniforms.time.value = time + i;
                book.userData.skin.uniforms.much.value = lit * (hover === i ? 0.8 : 0.52);
                book.userData.edge.opacity = lit * (hover === i ? 1 : 0.65);
                beam.material.uniforms.much.value = lit;
                shine.material.opacity = lit * (hover === i ? 0.5 : 0.28);
            });
        },

        /* Where each lectern is on the screen: left, top, width, height. */
        spots(width, height) {
            camera.updateMatrixWorld();

            return lecterns.map((one) => {
                const end = (x, y) => { spot.set(one.position.x + x, y, one.position.z).project(camera); return [(spot.x + 1) / 2 * width, (1 - spot.y) / 2 * height]; };
                const [left, top] = end(-0.85, 2.95), [right, bottom] = end(0.85, 0);
                return [left, top, right - left, bottom - top];
            });
        },
    };
}
