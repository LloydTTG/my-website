/* ============================================================
   The Seat of the Gnophian Syntis. Seven doors on a floor that hangs in
   the sky, higher than the shelves go, and a last door behind them. Out
   here they are only signs. You meet them on the other side.
   ============================================================ */

import * as THREE from 'three';
import { keeper } from './beings.js';
import { emblem, EMBLEMS } from './emblems.js';
import { TRIALS } from './game.js';
import { firstQuill } from './quill.js';
import { dice, drawn, ease, glow, halo } from './stage.js';

export function seat() {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.1, 260), roll = dice(3307);
    scene.background = new THREE.Color('#04100f');
    scene.fog = new THREE.FogExp2('#0a2b28', 0.011);

    /* ---------------- the sky up here ---------------- */

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { time: { value: 0 } },
        vertexShader: 'varying vec3 at; void main() { at = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `
            varying vec3 at; uniform float time;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
            float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
            void main() {
                float up = at.y, round = atan(at.x, -at.z);
                vec3 colour = mix(vec3(.03, .17, .16), vec3(.008, .03, .055), smoothstep(-.1, .75, up));

                // Curtains of green light, slowly folding.
                float fold = noise(vec2(round * 3.2 + time * .035, up * 1.4)) * 1.3 + noise(vec2(round * 9. - time * .06, 2.)) * .35;
                float band = smoothstep(.62, 1.15, fold) * smoothstep(.04, .22, up) * smoothstep(.95, .28, up);
                colour += mix(vec3(.12, .85, .5), vec3(.25, .45, .85), smoothstep(.2, .7, up)) * band * (.45 + .55 * noise(vec2(round * 46., time * .25))) * .8;

                vec2 cell = vec2(round * 60., up * 95.);
                float star = step(.985, hash(floor(cell))) * smoothstep(.42, .0, length(fract(cell) - .5));
                gl_FragColor = vec4(colour + star * smoothstep(.0, .3, up) * .9, 1.);
            }`,
    }));
    scene.add(dome);

    /* ---------------- the floor, and what it hangs from ---------------- */

    const stone = new THREE.MeshStandardMaterial({ color: '#4c8a75', roughness: 0.62 }), under = new THREE.MeshStandardMaterial({ color: '#1b4a40', roughness: 0.9, flatShading: true }), gold = new THREE.MeshStandardMaterial({ color: '#e3c069', roughness: 0.3, metalness: 0.8 });

    const paving = drawn(1024, 1024, (brush, size) => {
        brush.fillStyle = '#7fb8a2';
        brush.fillRect(0, 0, size, size);
        brush.translate(size / 2, size / 2);

        for (let ring = 1; ring < 11; ring++) for (let i = 0; i < ring * 7; i++) {
            const a = i / (ring * 7) * Math.PI * 2, b = (i + 1) / (ring * 7) * Math.PI * 2;
            brush.fillStyle = `hsl(${152 + roll() * 16} 24% ${40 + roll() * 16}%)`;
            brush.beginPath();
            brush.arc(0, 0, ring * 50, a + 0.004, b - 0.004);
            brush.arc(0, 0, ring * 50 - 47, b - 0.004, a + 0.004, true);
            brush.fill();
        }

        // Seven lines, running in to an empty middle.
        brush.strokeStyle = '#ffe39a';
        brush.lineWidth = 7;
        for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + i / 7 * Math.PI * 2; brush.beginPath(); brush.moveTo(Math.cos(a) * 110, Math.sin(a) * 110); brush.lineTo(Math.cos(a) * 440, Math.sin(a) * 440); brush.stroke(); }
        for (const out of [110, 440]) { brush.beginPath(); brush.arc(0, 0, out, 0, 7); brush.stroke(); }
    });

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(12, 11.6, 0.6, 80), [stone, new THREE.MeshStandardMaterial({ map: paving, roughness: 0.55 }), stone]), rock = new THREE.Mesh(new THREE.ConeGeometry(11.4, 13, 13, 5), under);
    floor.position.y = -0.3;
    rock.rotation.x = Math.PI;
    rock.position.y = -7;
    const rough = rock.geometry.attributes.position;
    for (let i = 0; i < rough.count; i++) if (rough.getY(i) > -6) rough.setXYZ(i, rough.getX(i) * (0.8 + roll() * 0.4), rough.getY(i) + roll() * 1.3, rough.getZ(i) * (0.8 + roll() * 0.4));
    rock.geometry.computeVertexNormals();
    scene.add(floor, rock);

    // Stones that never quite came down.
    const drifting = Array.from({ length: 26 }, () => { const one = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + roll() * 1.7), under), turn = roll() * 7, out = 17 + roll() * 34; one.position.set(Math.cos(turn) * out, -7 + roll() * 17, -9 + Math.sin(turn) * out * 0.8); one.userData = { y: one.position.y, start: roll() * 7 }; if (one.position.z < 7) scene.add(one); return one; });

    /* ---------------- the seven doors ---------------- */

    const sign = (kind, part) => drawn(512, 512, (brush, size) => { for (const [colour, haze] of [[EMBLEMS[kind].light, 26], ['#ffffff', 0]]) emblem(brush, kind, size / 2, size / 2, size * 0.45, colour, { ring: part !== 'glyph', glyph: part !== 'ring', glow: haze }); brush.globalCompositeOperation = 'source-atop'; brush.globalAlpha = 0.78; brush.fillStyle = EMBLEMS[kind].light; brush.fillRect(0, 0, size, size); });
    const burning = (map, opacity = 0) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });

    const doors = TRIALS.map((kind, i) => {
        // The Leader has the middle, and the rest stand out from there.
        const place = [2, 4, 1, 5, 0, 6, 3][i], turn = -Math.PI / 2 + (place - 3) * 0.44, group = new THREE.Group(), big = kind === 'leader' ? 1.16 : 1, light = EMBLEMS[kind].light;
        group.position.set(Math.cos(turn) * 8.6, 0, Math.sin(turn) * 8.6 + 0.8);
        group.rotation.y = -turn - Math.PI / 2;
        group.scale.setScalar(big);
        scene.add(group);

        const add = (shape, material, x, y, z) => { const mesh = new THREE.Mesh(shape, material); mesh.position.set(x, y, z); group.add(mesh); return mesh; };
        const curve = (wide, tall, tip) => { const shape = new THREE.Shape(); shape.moveTo(-wide, 0); shape.lineTo(-wide, tall); shape.quadraticCurveTo(-wide * 0.87, tall + tip * 0.68, 0, tall + tip); shape.quadraticCurveTo(wide * 0.87, tall + tip * 0.68, wide, tall); shape.lineTo(wide, 0); return shape; };
        const frame = curve(1.35, 3.3, 1.9);
        frame.holes.push(curve(0.98, 3.1, 1.45));
        add(new THREE.CylinderGeometry(1.7, 1.9, 0.24, 8), stone, 0, 0.12, 0);
        add(new THREE.ExtrudeGeometry(frame, { depth: 0.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }), stone, 0, 0.22, -0.25);
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve(1.0, 3.12, 1.46).getPoints(30).map((p) => new THREE.Vector3(p.x, p.y, 0))), 80, 0.03, 6), gold, 0, 0.22, 0.32);

        // The door is one slab. It swings, and what is behind it is only light.
        const hinge = new THREE.Group(), slab = new THREE.Mesh(new THREE.ExtrudeGeometry(curve(0.96, 3.08, 1.42), { depth: 0.14, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: new THREE.Color('#12382e').lerp(new THREE.Color(light), 0.08), roughness: 0.45, metalness: 0.25 })), behind = add(new THREE.ShapeGeometry(curve(0.96, 3.08, 1.42)), new THREE.MeshBasicMaterial({ color: new THREE.Color(light).multiplyScalar(0.85), fog: false }), 0, 0.22, -0.16);
        slab.position.x = 0.96;
        hinge.position.set(-0.96, 0.22, 0);
        hinge.add(slab);
        group.add(hinge);

        const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), burning(sign(kind, 'glyph')));
        mark.position.set(0.96, 2.1, 0.16);
        hinge.add(mark);

        const ring = add(new THREE.PlaneGeometry(2.3, 2.3), burning(sign(kind, 'ring')), 0, 6.75, 0), glyph = add(new THREE.PlaneGeometry(2.3, 2.3), burning(sign(kind, 'glyph')), 0, 6.75, 0.02), shine = glow(light, 7, 0), lamp = new THREE.PointLight(light, 0, 9, 1.4);
        shine.position.set(0, 5.6, -0.4);
        lamp.position.set(0, 3.4, 2.4);
        group.add(shine, lamp);

        return { kind, group, hinge, behind, mark, ring, glyph, shine, lamp, big, much: 0, ajar: 0 };
    });

    // The quill, when you hold it up to them.
    const quill = firstQuill();
    quill.group.position.set(0, 3.2, 1.5);
    quill.group.scale.setScalar(0.62);
    scene.add(quill.group);

    /* ---------------- the last door ---------------- */

    const door = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#16382f', roughness: 0.5, metalness: 0.2 }), bright = new THREE.MeshBasicMaterial({ fog: false, map: drawn(256, 512, (brush, width, height) => {
        const fade = brush.createRadialGradient(width / 2, height * 0.56, 10, width / 2, height * 0.56, height * 0.6);
        fade.addColorStop(0, '#0b4a3a');
        fade.addColorStop(0.5, '#04211b');
        fade.addColorStop(1, '#010a09');
        brush.fillStyle = fade;
        brush.fillRect(0, 0, width, height);
        brush.fillStyle = '#e9fff5';
        for (let i = 0; i < 150; i++) { brush.globalAlpha = 0.2 + roll() * 0.7; brush.fillRect(roll() * width, roll() * height, 1.6, 1.6); }
        brush.globalAlpha = 1;
    }) }), halves = [];
    door.position.set(0, 0, -21);
    scene.add(door);
    for (const side of [-1, 1]) { const half = new THREE.Mesh(new THREE.BoxGeometry(3, 13, 0.5), dark); half.geometry.translate(-side * 1.5, 6.5, 0); half.position.x = side * 3; door.add(half); halves.push([half, side]); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 15, 8), stone); post.position.set(side * 4, 7, 0); door.add(post); }
    const beyond = new THREE.Mesh(new THREE.PlaneGeometry(6, 13), bright), gleam = glow('#8dffcb', 26, 0.12), lintel = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.1, 1.3), stone);
    beyond.position.set(0, 6.5, -0.6);
    gleam.position.set(0, 7, 0.6);
    lintel.position.y = 14.4;
    door.add(beyond, gleam, lintel);
    const seals = Array.from({ length: 7 }, (_, i) => { const one = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: '#2f6b57' })); one.position.set((i - 3) * 1.12, 14.4, 0.72); door.add(one); return one; });
    const steps = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 9), stone);
    steps.position.set(0, -0.3, -15.6);
    scene.add(steps);

    const him = keeper();
    him.group.position.set(0, 0.2, -17.4);
    scene.add(him.group);

    /* ---------------- light ---------------- */

    const key = new THREE.DirectionalLight('#dffff0', 1.5);
    key.position.set(-6, 12, 10);
    scene.add(key, new THREE.HemisphereLight('#9fffd4', '#0b2a26', 1.15));

    const dust = new THREE.BufferGeometry(), points = [];
    for (let i = 0; i < 240; i++) points.push((roll() - 0.5) * 34, roll() * 15 - 2, 5 - roll() * 32);
    dust.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    const flies = new THREE.Points(dust, new THREE.PointsMaterial({ color: '#d8ffe6', size: 0.2, map: halo, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(flies);

    /* ---------------- what changes ---------------- */

    let speaking = '', cast = 0, casting = 0, raised = 0, lift = 0, passed = 0, hover = -1, facing = -1, ajar = 0, open = 0, view = 'hall', pace = 1.3, tall = false, wide = 1366, high = 768;
    const base = new THREE.Vector3(0, 3.6, 15), aim = new THREE.Vector3(0, 3, -4), to = base.clone(), towards = aim.clone(), spot = new THREE.Vector3();

    function where() {
        if (view === 'door') { to.set(0, 3.1, tall ? -9.4 : -11); towards.set(0, 3.3, -18); return; }

        if (facing >= 0) {
            const { group, big } = doors[facing], out = group.position.clone().multiplyScalar(tall ? 0.02 : 0.2);
            to.set(out.x, 3.2, out.z + (tall ? 3 : 1.6));
            towards.set(group.position.x, 3.9 * big, group.position.z);
            return;
        }

        // A phone cannot see all seven, so it looks towards the next.
        const next = tall && !raised && passed < doors.length ? doors[passed].group.position.x : 0;
        to.set(next * 0.35, tall ? 5 : 3.8, tall ? 24 : 15.5);
        towards.set(next * 0.8, tall ? 3.8 : 4.1, -6);
    }

    return {
        scene, camera, exposure: 1.1,

        begin() { view = 'hall'; facing = -1; ajar = 0; cast = casting = 0; raised = 0; him.show(0); where(); base.copy(to); aim.copy(towards); if (!tall) { base.set(0, 1.9, 9); aim.set(0, 7, -20); } },
        set(state, { door: seen }) { if (passed !== state.passed) { passed = state.passed; where(); } if (seen && view !== 'door') ajar = 1; },
        hover: (i) => { hover = i; },
        face(i) { facing = i; view = 'hall'; pace = 2; where(); },
        heard(who) { speaking = who; },

        /* How far over the edge you are, from 0 to 1. */
        push(much) { casting = much; },
        resize(width, height) { wide = width; high = height; tall = width / height < 0.8; camera.fov = tall ? 52 : 46; where(); },

        cue(name) {
            if (name === 'seat') { view = 'hall'; facing = -1; pace = 0.75; where(); }
            if (name === 'cast') { view = 'hall'; facing = -1; casting = 0.55; pace = 1; raised = 1; where(); }
            if (name === 'hold') { casting = 0; raised = 1; pace = 1.2; where(); }
            if (name === 'door') { view = 'door'; facing = -1; pace = 0.8; ajar = 1; him.show(1); him.break(0.6); where(); base.set(0, 2.4, -9.6); aim.set(0, 5, -20); }
            if (name === 'name') him.break(0);
            if (name === 'rest') { casting = raised = 0; view = 'hall'; pace = 1; him.show(0); where(); base.copy(to); aim.copy(towards); }
        },

        step(dt, time) {
            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }
            cast = ease(cast, casting, 1.5, dt);
            lift = ease(lift, raised, 2, dt);

            // Being put out of a room that has no walls.
            const shake = cast * 0.09;
            camera.position.set(base.x + Math.sin(time * 0.11) * 0.16 + Math.sin(time * 31) * shake, base.y + Math.sin(time * 0.17) * 0.08 + cast * 1.2 + Math.sin(time * 27) * shake, base.z + cast * (tall ? 9 : 13));
            camera.lookAt(aim);
            camera.rotateZ(Math.sin(time * 0.9) * cast * 0.07);
            camera.setViewOffset(wide, high, 0, tall && facing < 0 ? high * 0.1 : 0, wide, high);

            dome.material.uniforms.time.value = time;
            for (const one of drifting) { one.position.y = one.userData.y + Math.sin(time * 0.3 + one.userData.start) * 0.5; one.rotation.y = time * 0.05 + one.userData.start; }
            flies.position.y = Math.sin(time * 0.2) * 0.4;

            doors.forEach((one, i) => {
                // The one whose turn it is burns brighter, and so does whoever is speaking.
                const talking = speaking === one.kind, done = i < passed, shone = cast > 0.2 && !talking ? 0.85 : speaking ? (talking ? 1.5 : 0.28) : facing >= 0 ? (facing === i ? 1.1 : 0.2) : hover === i ? 1.2 : i === passed ? 0.95 : done ? 0.6 : 0.26, beat = 1 + Math.sin(time * 1.3 + i) * 0.1;
                one.much = ease(one.much, shone, 4, dt);
                one.ajar = ease(one.ajar, done ? 0.34 : 0, 1.6, dt);
                one.hinge.rotation.y = -one.ajar * 1.5;
                one.behind.visible = one.ajar > 0.01;
                one.ring.rotation.z = time * 0.1 * (i % 2 ? -1 : 1);
                one.ring.material.opacity = one.glyph.material.opacity = Math.min(1, one.much * beat);
                one.ring.position.y = one.glyph.position.y = 6.75 + Math.sin(time * 0.8 + i) * 0.08;
                one.mark.material.opacity = Math.min(1, 0.15 + one.much * 0.7);
                one.shine.material.opacity = one.much * 0.22;
                one.lamp.intensity = one.much * 9;
            });

            quill.step(dt, time, 8);
            quill.group.visible = lift > 0.01;
            quill.group.scale.setScalar(0.62 * Math.max(0.001, lift));
            quill.group.position.set(tall ? 0 : 2.6, (tall ? 4.6 : 3.4) + Math.sin(time) * 0.12, 5.5 + cast * (tall ? 9 : 13));

            seals.forEach((one, i) => one.material.color.set(i < passed ? '#ffe39a' : '#2f6b57'));
            open = ease(open, ajar, 0.9, dt);
            for (const [half, side] of halves) half.rotation.y = side * open * 1.35;
            beyond.visible = open > 0.01;
            gleam.material.opacity = 0.1 + open * 0.16;
            him.step(dt, time);
        },

        /* Where each door is on the screen: left, top, width, height. */
        spots(width, height) {
            camera.updateMatrixWorld();

            return doors.map(({ group }) => {
                const end = (x, y) => { spot.set(x, y, 0).applyMatrix4(group.matrixWorld).project(camera); return [(spot.x + 1) / 2 * width, (1 - spot.y) / 2 * height]; };
                const [left, top] = end(-1.1, 5.4), [right, bottom] = end(1.1, 0);
                return [left, top, right - left, bottom - top];
            });
        },
    };
}

