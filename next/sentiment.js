/* ============================================================
   A first look at Sentiment, from the road down to it. The whole nation
   is lamps, and the weather is whatever its goddess happens to feel.
   ============================================================ */

import * as THREE from 'three';
import { crown, leafSkin, trunk } from './land.js';
import { quality } from './quality.js';
import { dice, discard, drawn, ease, glow, halo } from './stage.js';

const TAU = Math.PI * 2;

/* What the sky does. Top, middle, horizon, then how bright the lamps are,
   how much rain, how many petals, and how far up the lanterns go. */
export const MOODS = {
    calm:  { sky: ['#1b0a2a', '#6a1f3f', '#ff8a5c'], fog: '#8a3346', sun: '#ffc79a', lamps: 0.8, rain: 0, petals: 0.35, rise: 0.4, flash: 0 },
    glad:  { sky: ['#4a1744', '#d8475a', '#ffd28a'], fog: '#d86a5a', sun: '#ffe6b0', lamps: 1, rain: 0, petals: 0.6, rise: 1, flash: 0 },
    rain:  { sky: ['#0d0a22', '#2c2350', '#7a4a78'], fog: '#3d2c56', sun: '#b8a4e0', lamps: 0.62, rain: 1, petals: 0, rise: 0.12, flash: 0 },
    cross: { sky: ['#140308', '#5a0a18', '#ff3a22'], fog: '#5a1018', sun: '#ff9a78', lamps: 1.1, rain: 0.35, petals: 0, rise: 0.1, flash: 1 },
    fond:  { sky: ['#3a1a4e', '#e06a94', '#ffd9d0'], fog: '#e08aa0', sun: '#ffe9e0', lamps: 0.9, rain: 0, petals: 1, rise: 0.6, flash: 0 },
};

export function sentiment() {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(44, 1, 0.1, 400), roll = dice(5150), at = new THREE.Object3D(), tint = new THREE.Color();
    scene.fog = new THREE.Fog('#8a3346', 30, 170);

    const many = (shape, material, count, place) => { const all = new THREE.InstancedMesh(shape, material, count); for (let i = 0; i < count; i++) { at.position.set(0, 0, 0); at.rotation.set(0, 0, 0); at.scale.setScalar(1); const colour = place(at, i); at.updateMatrix(); all.setMatrixAt(i, at.matrix); if (colour) all.setColorAt(i, tint.set(colour)); } all.frustumCulled = false; scene.add(all); return all; };
    const skin = (colour, more = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8, ...more });

    /* ---------------- the sky ---------------- */

    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { time: { value: 0 }, top: { value: new THREE.Color() }, middle: { value: new THREE.Color() }, low: { value: new THREE.Color() }, flash: { value: 0 } },
        vertexShader: 'varying vec3 at; void main() { at = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `
            varying vec3 at; uniform float time, flash; uniform vec3 top, middle, low;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
            float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
            void main() {
                float up = at.y;
                vec3 colour = mix(low, middle, smoothstep(-.02, .22, up));
                colour = mix(colour, top, smoothstep(.16, .7, up));
                vec2 way = vec2(atan(at.x, -at.z) * 3., up * 9.);
                float cloud = noise(way + time * .02) * .6 + noise(way * 2.3 - time * .03) * .3 + noise(way * 5.) * .1;
                float bank = smoothstep(.46, .72, cloud) * smoothstep(.62, .06, up) * smoothstep(-.04, .05, up);
                colour = mix(colour, low * 1.08 + vec3(.05, .02, .03), bank * .62);
                vec2 cell = vec2(atan(at.x, -at.z) * 60., up * 90.);
                float star = step(.985, hash(floor(cell) * vec2(1., .71))) * smoothstep(.3, .05, length(fract(cell) - .5)) * smoothstep(.3, .6, up) * (1. - bank);
                gl_FragColor = vec4(colour + star * .6 + flash * vec3(1., .72, .7), 1.);
            }`,
    }));
    scene.add(sky);

    /* ---------------- the hill, and the town all over it ---------------- */

    const HILL = [6, -92], shape = (out) => 34 * Math.exp(-((out / 25) ** 2)) + 8 * Math.exp(-((out / 52) ** 2)) - 7;
    const land = new THREE.PlaneGeometry(320, 260, 110, 90).rotateX(-Math.PI / 2), p = land.attributes.position;
    const high = (x, z) => { const out = Math.hypot(x - HILL[0], z - HILL[1]), far = Math.exp(-(((x + 78) / 26) ** 2 + ((z + 130) / 26) ** 2)) * 30 + Math.exp(-(((x - 92) / 30) ** 2 + ((z + 120) / 24) ** 2)) * 26; return shape(out) + far + Math.sin(x * 0.13) * Math.cos(z * 0.11) * 0.8; };
    for (let i = 0; i < p.count; i++) { p.setZ(i, p.getZ(i) - 70); p.setY(i, high(p.getX(i), p.getZ(i))); }
    land.computeVertexNormals();
    scene.add(new THREE.Mesh(land, skin('#5a2434')));

    const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 300).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7a2a44', roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.92 }));
    water.position.set(0, -4.4, -70);
    scene.add(water);

    // Houses go up in rings, and every window is somebody still awake.
    const homes = [];
    for (let i = 0; i < 520; i++) { const ring = Math.floor(roll() * 9), turn = roll() * TAU, out = 9 + ring * 4.1 + roll() * 1.6, x = HILL[0] + Math.cos(turn) * out, z = HILL[1] + Math.sin(turn) * out, y = high(x, z); if (y > -3.4 && z > HILL[1] - 14) homes.push([x, y, z, 1.1 + roll() * 0.8, 1.5 + roll() * 1.7, Math.atan2(x - HILL[0], z - HILL[1]) + (roll() - 0.5) * 0.3]); }
    const front = drawn(128, 128, (b) => { b.fillStyle = '#7a3040'; b.fillRect(0, 0, 128, 128); b.fillStyle = '#5a2030'; for (let y = 0; y < 128; y += 32) b.fillRect(0, y, 128, 4); }), panes = drawn(128, 128, (b) => { b.fillStyle = '#000'; b.fillRect(0, 0, 128, 128); for (const [x, y] of [[18, 14], [72, 14], [18, 74], [72, 74]]) { b.fillStyle = (x + y) % 3 ? '#ffc873' : '#ff9a5a'; b.fillRect(x, y, 34, 38); b.fillStyle = '#5a2010'; b.fillRect(x + 15, y, 4, 38); b.fillRect(x, y + 17, 34, 4); } });
    const walls = new THREE.MeshStandardMaterial({ map: front, emissive: '#ffffff', emissiveMap: panes, emissiveIntensity: 1, roughness: 0.9 });
    many(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), walls, homes.length, (o, i) => { const [x, y, z, wide, tall, turn] = homes[i]; o.position.set(x, y - 0.5, z); o.scale.set(wide * 1.5, tall + 0.5, wide * 1.3); o.rotation.y = turn; return `hsl(${345 + roll() * 22}, ${38 + roll() * 20}%, ${58 + roll() * 22}%)`; });
    many(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), skin('#ffffff', { roughness: 0.6 }), homes.length, (o, i) => { const [x, y, z, wide, tall, turn] = homes[i]; o.position.set(x, y + tall - 0.05, z); o.scale.set(wide * 1.42, 0.75 + roll() * 0.5, wide * 1.3); o.rotation.y = turn; return `hsl(${350 + roll() * 16}, ${58 + roll() * 18}%, ${26 + roll() * 14}%)`; });

    // Red trees, wherever there is room for one.
    const trees = []; for (let i = 0; i < 330; i++) { const x = -70 + roll() * 150, z = -26 - roll() * 95, y = high(x, z); if (y > -3.6 && y < 20) trees.push([x, y, z, 0.8 + roll() * 0.9]); }
    const leaves = leafSkin(0.02), low = quality.level === 'low';
    many(trunk(1.5), skin('#3a1a1c'), trees.length, (o, i) => { const [x, y, z, big] = trees[i]; o.position.set(x, y, z); o.scale.setScalar(big); });
    many(crown(low ? 8 : 14, { size: 1.8, low: 1.5 }), leaves, trees.length, (o, i) => { const [x, y, z, big] = trees[i]; o.position.set(x, y, z); o.rotation.y = roll() * TAU; o.scale.setScalar(big * 1.05); return `hsl(${i % 4 ? 344 + roll() * 16 : 326 + roll() * 14}, 100%, ${i % 4 ? 60 + roll() * 14 : 76 + roll() * 8}%)`; });

    /* ---------------- the palace ---------------- */

    const palace = new THREE.Group(), pale = skin('#ffe4d6', { roughness: 0.5 }), roof = skin('#a01c3a', { roughness: 0.45, side: THREE.DoubleSide }), gold = skin('#ffc24d', { metalness: 0.75, roughness: 0.3 }), lit = new THREE.MeshBasicMaterial({ color: '#ffd28a', fog: false });
    palace.position.set(HILL[0], high(...HILL) - 0.6, HILL[1]);
    scene.add(palace);
    const eaves = (wide, tall) => { const line = Array.from({ length: 12 }, (_, i) => { const v = i / 11; return new THREE.Vector2(wide * (1 - v) ** 1.7 + 0.12, v * tall); }); return new THREE.LatheGeometry(line, 8); };
    const put = (one, x, y, z) => { one.position.set(x, y, z); palace.add(one); return one; };
    for (const [x, z, floors, wide] of [[0, 0, 5, 3.6], [-5.4, 1.6, 3, 2], [5.4, 1.6, 3, 2], [-3.4, 4.8, 2, 1.6], [3.4, 4.8, 2, 1.6]]) {
        let y = 0, w = wide;

        for (let i = 0; i < floors; i++) {
            put(new THREE.Mesh(new THREE.CylinderGeometry(w * 0.72, w * 0.76, 2, 8), pale), x, y + 1, z);
            for (let k = 0; k < 8; k++) { const turn = k / 8 * TAU + Math.PI / 8, pane = put(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.24, 1), lit), x + Math.sin(turn) * w * 0.7, y + 1.05, z + Math.cos(turn) * w * 0.7); pane.rotation.y = turn; }
            put(new THREE.Mesh(eaves(w * 1.18, 1), roof), x, y + 1.95, z);
            put(new THREE.Mesh(new THREE.TorusGeometry(w * 1.24, 0.055, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8), gold), x, y + 1.98, z);
            y += 2.6;
            w *= 0.8;
        }

        put(new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.6, 8), gold), x, y + 0.6, z);
    }

    // The first lamp hangs over it, and the whole country keeps time with it.
    const heart = new THREE.Shape(); heart.moveTo(0, -1.25); heart.bezierCurveTo(-2.3, 0.2, -1.5, 1.75, 0, 0.75); heart.bezierCurveTo(1.5, 1.75, 2.3, 0.2, 0, -1.25);
    const lamp = new THREE.Group(), core = new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.5, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 6 }).center(), new THREE.MeshBasicMaterial({ color: '#ffe0b0', fog: false })), near = glow('#ff8a5a', 11, 0.9), far = glow('#ff5a5a', 40, 0.34), hoops = [2.7, 3.3].map((r, i) => { const one = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 60), new THREE.MeshBasicMaterial({ color: '#ffc24d', fog: false })); one.rotation.x = 1.2 + i * 0.4; return one; });
    lamp.add(core, near, far, ...hoops);
    lamp.position.set(HILL[0], palace.position.y + 18.6, HILL[1]);
    scene.add(lamp);

    // Four wings behind it, the same as the ones on somebody you have met.
    const wing = (long, wide_, dip) => { const line = new THREE.Shape(); line.moveTo(0, 0); line.bezierCurveTo(wide_ * 0.2, long * 0.6, wide_ * 0.6, long * 1.02, wide_, long); line.bezierCurveTo(wide_ * 1.18, long * 0.8, wide_ * 1.02, long * 0.4, wide_ * dip, long * 0.16); line.quadraticCurveTo(wide_ * 0.3, -long * 0.02, 0, 0); return new THREE.ShapeGeometry(line, 24); };
    const gauze = drawn(512, 512, (b, w, h) => {
        const g = b.createRadialGradient(0, h, 20, 0, h, w * 1.3); g.addColorStop(0, '#fff6e4'); g.addColorStop(0.4, '#ffc2ae'); g.addColorStop(0.8, '#ff7f8c'); g.addColorStop(1, '#ffe0b4'); b.fillStyle = g; b.fillRect(0, 0, w, h);
        b.strokeStyle = 'rgba(255, 250, 230, .85)'; b.lineCap = 'round';
        for (let k = 0; k < 8; k++) { const a = 0.12 + k / 7 * 1.34; b.lineWidth = 6; b.beginPath(); b.moveTo(0, h); b.quadraticCurveTo(Math.sin(a) * w * 0.4, h - Math.cos(a) * h * 0.75, Math.sin(a) * w * 1.2, h - Math.cos(a) * h * 1.2); b.stroke(); }
        for (const [x, y, size] of [[0.66, 0.34, 54], [0.84, 0.66, 32]]) { b.fillStyle = '#b01f48'; b.beginPath(); b.arc(x * w, y * h, size, 0, TAU); b.fill(); b.fillStyle = '#ffe7b8'; b.beginPath(); b.arc(x * w, y * h, size * 0.66, 0, TAU); b.fill(); b.fillStyle = '#ff5a72'; b.beginPath(); b.arc(x * w, y * h, size * 0.36, 0, TAU); b.fill(); }
    });
    const silk = new THREE.MeshBasicMaterial({ map: gauze, side: THREE.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false, fog: false }), wings = [-1, 1].map((side) => {
        const both = new THREE.Group();
        for (const [long, wide_, dip, lean, up] of [[15, 13, 0.8, 0.1, 0.2], [8.4, 10.5, 0.92, -0.72, -0.4]]) { const made = wing(long, wide_, dip), q = made.attributes.position, uv = made.attributes.uv; for (let k = 0; k < q.count; k++) uv.setXY(k, q.getX(k) / (wide_ * 1.12), q.getY(k) / (long * 1.04)); const one = new THREE.Mesh(made, silk); one.rotation.z = lean * -1; one.position.set(1.2, up, up * 0.2); both.add(one); }
        both.scale.set(side * 0.86, 0.86, 1);
        both.position.z = -2.4;
        lamp.add(both);
        return { both, side };
    });

    /* ---------------- lamps, everywhere ---------------- */

    const points = (count, place, colour, size, opacity) => { const spots = new Float32Array(count * 3), shades = new Float32Array(count * 3), shape_ = new THREE.BufferGeometry(); for (let i = 0; i < count; i++) { const [x, y, z] = place(i); spots.set([x, y, z], i * 3); tint.set(colour(i)); shades.set([tint.r, tint.g, tint.b], i * 3); } shape_.setAttribute('position', new THREE.BufferAttribute(spots, 3)); shape_.setAttribute('color', new THREE.BufferAttribute(shades, 3)); const all = new THREE.Points(shape_, new THREE.PointsMaterial({ map: halo, vertexColors: true, size, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); all.frustumCulled = false; scene.add(all); return all; };
    const reds = ['#ff5a3a', '#ff8a4a', '#ff3a5a', '#ffb05a', '#ff6a7a', '#ffd28a'];
    const streets = points(900, (i) => { if (i < homes.length) { const [x, y, z] = homes[i]; return [x + (roll() - 0.5) * 2.4, y + 0.9, z + 1.4]; } const turn = roll() * TAU, out = 8 + Math.floor(roll() * 10) * 4.1, x = HILL[0] + Math.cos(turn) * out, z = HILL[1] + Math.sin(turn) * out; return [x, Math.max(-4, high(x, z)) + 1.1, z]; }, (i) => reds[i % 6], 1.9, 0.9);
    const sail = Array.from({ length: 260 }, () => [-60 + roll() * 130, roll(), -22 - roll() * 95, roll() * TAU, 0.014 + roll() * 0.02]), lanterns = points(260, (i) => sail[i], (i) => reds[(i * 5) % 6], 1.7, 0.95);

    // The road down, with a lamp for everybody who uses it.
    const way = new THREE.CatmullRomCurve3([[-3, 1.2, 9], [2, -0.6, -8], [-7, -2.6, -26], [2, -3.2, -46], [6, 0, -66]].map((q) => new THREE.Vector3(...q))), road = new THREE.TubeGeometry(way, 90, 1.7, 8), r = road.attributes.position;
    for (let i = 0; i < r.count; i++) { way.getPointAt(Math.min(1, Math.floor(i / 9) / 90), at.position); r.setY(i, at.position.y + (r.getY(i) - at.position.y) * 0.08); }
    road.computeVertexNormals();
    scene.add(new THREE.Mesh(road, skin('#c98a78')));
    const posts = Array.from({ length: 22 }, (_, i) => { const spot = way.getPointAt(0.12 + i / 25), side = i % 2 ? 1 : -1; return [spot.x + side * 2.2, spot.y, spot.z]; });
    many(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 6).translate(0, 1.15, 0), skin('#3a1420'), 22, (o, i) => o.position.set(...posts[i]));
    many(new THREE.SphereGeometry(0.27, 14, 10).scale(1, 1.2, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), 22, (o, i) => { o.position.set(posts[i][0], posts[i][1] + 2.45, posts[i][2]); return ['#ff7a4a', '#ff4a5a', '#ffb45a'][i % 3]; });
    const posted = points(22, (i) => [posts[i][0], posts[i][1] + 2.45, posts[i][2]], (i) => reds[i % 4], 3.4, 0.9);

    // Arches over the road, with more roses on them than there is arch.
    const rose = [], petal_ = new THREE.SphereGeometry(1, 9, 5, 0, TAU, 0, Math.PI * 0.5);
    for (const [n, share] of [0.2, 0.36, 0.54].entries()) {
        const spot = way.getPointAt(share), ahead = way.getTangentAt(share), turn = Math.atan2(ahead.x, ahead.z), arch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.16, 10, 40, Math.PI), gold);
        arch.position.set(spot.x, spot.y - 0.2, spot.z); arch.rotation.y = turn; arch.scale.y = 1.22;
        scene.add(arch);
        for (let k = 0; k < (low ? 9 : 15); k++) { const a = Math.PI * (0.03 + 0.94 * k / (low ? 8 : 14)), out = 3.1 + (roll() - 0.5) * 0.5, along = Math.cos(a) * out; rose.push([spot.x + Math.cos(turn) * along, spot.y - 0.2 + Math.sin(a) * out * 1.22, spot.z - Math.sin(turn) * along + 0.24, 0.34 + roll() * 0.24, k % 3]); }
    }
    many(petal_, skin('#ffffff', { side: THREE.DoubleSide, roughness: 0.7, emissive: '#7a1026', emissiveIntensity: 0.4 }), rose.length * 9, (o, i) => { const [x, y, z, big] = rose[Math.floor(i / 9)], k = i % 9, ring = k < 1 ? 0 : k < 4 ? 1 : 2, a = k * 2.4 + i, far = ring * big * 0.34; o.position.set(x + Math.cos(a) * far, y + Math.sin(a) * far, z + (2 - ring) * big * 0.3); o.rotation.set(Math.PI / 2 - 0.5 * Math.sin(a), 0.5 * Math.cos(a), 0); o.scale.set(big * (0.34 + ring * 0.1), big * 0.3, big * (0.34 + ring * 0.1)); return [`hsl(${346 + ring * 6}, 86%, ${20 + ring * 13}%)`, `hsl(${8 + ring * 6}, 90%, ${44 + ring * 15}%)`, `hsl(${340 + ring * 6}, 74%, ${38 + ring * 17}%)`][rose[Math.floor(i / 9)][4]]; });
    many(crown(9, { size: 1.7, low: 0.55, tall: 0.6 }), leafSkin(0), rose.length, (o, i) => { const [x, y, z] = rose[i]; o.position.set(x + (roll() - 0.5) * 0.3, y - 0.62, z - 0.34); o.rotation.y = roll() * TAU; o.scale.setScalar(0.42 + roll() * 0.12); return `hsl(${84 + roll() * 30}, 46%, ${50 + roll() * 14}%)`; });

    /* ---------------- weather ---------------- */

    const drops = Array.from({ length: 1100 }, () => [(roll() - 0.5) * 60, roll() * 34, 6 - roll() * 60, 0.8 + roll() * 0.6]), streaks = new THREE.BufferGeometry();
    streaks.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1100 * 6), 3));
    const rain = new THREE.LineSegments(streaks, new THREE.LineBasicMaterial({ color: '#d8c8ff', transparent: true, opacity: 0, fog: false })); rain.frustumCulled = false; scene.add(rain);
    const petals = many(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, fog: false }), 260, () => reds[Math.floor(roll() * 6)]), drift = Array.from({ length: 260 }, () => [(roll() - 0.5) * 34, roll() * 16, 5 - roll() * 34, roll() * TAU]);

    const sun = new THREE.DirectionalLight('#ffc79a', 2), fill = new THREE.HemisphereLight('#ffb0a0', '#3a1024', 1.3);
    sun.position.set(-30, 26, 10);
    scene.add(sun, fill);

    /* ---------------- what changes ---------------- */

    let mood = MOODS.calm, tall = false, wide = 1366, deep = 768, flash = 0, clock = 0;
    const set = { lamps: 0.8, rain: 0, petals: 0.35, rise: 0.4 }, base = new THREE.Vector3(-4, 14, 26), aim = new THREE.Vector3(4, 26, -90), to = new THREE.Vector3(), towards = new THREE.Vector3(), shades = ['top', 'middle', 'low'];
    shades.forEach((name, i) => sky.material.uniforms[name].value.set(mood.sky[i]));

    function where() { to.set(-3, tall ? 9 : 6.4, tall ? 24 : 17); towards.set(tall ? 5 : 2.5, tall ? 17 : 19, -90); }
    where();

    return {
        scene, camera, exposure: 1.05,
        begin() { where(); base.set(-6, 26, 40); aim.set(6, 40, -90); },
        cue(name) { mood = MOODS[name === 'rest' ? 'calm' : name] ?? mood; },
        feel(name) { mood = MOODS[name] ?? mood; },
        set() {}, hover() {}, look() {}, spots: () => [],
        leave: () => discard(scene),
        resize(width, height) { wide = width; deep = height; tall = width / height < 0.8; camera.fov = tall ? 58 : 44; where(); },

        step(dt, time) {
            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], 0.7, dt); aim[axis] = ease(aim[axis], towards[axis], 0.7, dt); }
            camera.position.set(base.x + Math.sin(time * 0.1) * 0.5, base.y + Math.sin(time * 0.16) * 0.2, base.z);
            camera.lookAt(aim);
            camera.setViewOffset(wide, deep, 0, 0, wide, deep);

            const slow = 1 - Math.exp(-0.9 * dt);
            shades.forEach((name, i) => sky.material.uniforms[name].value.lerp(tint.set(mood.sky[i]), slow));
            scene.fog.color.lerp(tint.set(mood.fog), slow);
            sun.color.lerp(tint.set(mood.sun), slow);
            for (const name of Object.keys(set)) set[name] = ease(set[name], mood[name], 0.9, dt);

            // One beat for the whole country: two close together, then a rest.
            const beat = (time * 1.05) % 1, thud = Math.exp(-((beat - 0.12) ** 2) * 160) + Math.exp(-((beat - 0.34) ** 2) * 160) * 0.65;
            clock -= dt;
            if (mood.flash && clock <= 0) { flash = 0.8; clock = 2 + roll() * 4; }
            flash = ease(flash, 0, 5, dt);
            sky.material.uniforms.flash.value = flash * 0.5;
            sky.material.uniforms.time.value = time;

            lamp.position.y = palace.position.y + 18.6 + Math.sin(time * 0.6) * 0.3;
            lamp.rotation.y = Math.sin(time * 0.3) * 0.5;
            core.scale.setScalar(0.92 + thud * 0.13);
            near.material.opacity = (0.55 + thud * 0.4) * set.lamps;
            far.material.opacity = (0.22 + thud * 0.16) * set.lamps;
            wings.forEach(({ both, side }) => { both.rotation.y = side * (0.24 + Math.sin(time * 0.7) * 0.16 + thud * 0.03); });
            silk.opacity = 0.5 + set.lamps * 0.36;
            leaves.userData.time.value = time;
            hoops.forEach((one, i) => { one.rotation.z = time * (0.3 - i * 0.55); one.rotation.x = 1.2 + i * 0.4 + Math.sin(time * 0.4 + i) * 0.3; });
            walls.emissiveIntensity = set.lamps * (0.9 + thud * 0.25);
            streets.material.opacity = set.lamps * (0.72 + thud * 0.28);
            posted.material.opacity = set.lamps * (0.7 + thud * 0.3);
            sun.intensity = 1.2 + set.lamps * 1.1 + flash * 6;

            const up = lanterns.geometry.attributes.position;
            sail.forEach(([x, start, z, turn, pace], i) => { const far_ = (start + time * pace) % 1; up.setXYZ(i, x + Math.sin(time * 0.3 + turn) * 1.4, -3 + far_ * (6 + set.rise * 46), z); });
            up.needsUpdate = true;
            lanterns.material.opacity = 0.35 + set.rise * 0.6;

            rain.material.opacity = set.rain * 0.42;
            rain.visible = set.rain > 0.02;
            if (rain.visible) { const line = streaks.attributes.position; drops.forEach(([x, y, z, pace], i) => { const fall = (((y - time * 30 * pace) % 34) + 34) % 34 - 6; line.setXYZ(i * 2, x, fall, z); line.setXYZ(i * 2 + 1, x + 0.12, fall + 0.95, z); }); line.needsUpdate = true; }

            petals.visible = set.petals > 0.02;
            petals.material.opacity = Math.min(1, set.petals * 1.4);
            if (petals.visible) { drift.forEach(([x, y, z, turn], i) => { at.position.set(x + Math.sin(time * 0.6 + turn) * 1.6 + ((time * 0.7 + turn * 5) % 8), (((y - time * 0.8) % 16) + 16) % 16 - 2, z); at.rotation.set(time * 1.3 + turn, time + turn, turn); at.scale.setScalar(i / 260 < set.petals ? 1 : 0); at.updateMatrix(); petals.setMatrixAt(i, at.matrix); }); petals.instanceMatrix.needsUpdate = true; }
        },
    };
}
