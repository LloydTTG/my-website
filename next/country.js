/* ============================================================
   Sagacity from above, on one evening. The Archive stands on a terrace of its
   own, in its own light, with the chapel on one side of it and the Medic's
   hall on the other. People live across the river, where they can put their
   bins out. There are five more places further off, and Mabry's cart goes
   along whichever road is open.
   ============================================================ */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRIALS, reachable } from './game.js';
import { EMBLEMS } from './emblems.js';
import { fabric, raise, traffic } from './future.js';
import { people, TOWNSFOLK } from './crowd.js';
import { arrived, crown, evening, groundSkin, leafSkin, noise, picture, ridge, rough, sweptRoof, tiles, trunk, tuft, waterSkin, worn } from './land.js';
import { column as terminal_ } from './column.js';
import { mason } from './mason.js';
import { quality } from './quality.js';
import { skin, tools } from './rooms.js';
import { dice, discard, drawn, ease, glow } from './stage.js';

const TAU = Math.PI * 2, HUB = 7, SQUARE = 8, SPAN = 330, SEA = -0.55;
const { clamp, lerp, smoothstep } = THREE.MathUtils;

/* Where everything is: across, away from you, and how high the ground is
   there. The Archive is the last. How tall says where the name goes. */
const SPOTS = [
    { x: 15, z: -9.5, y: 4.4, tall: 12 },         // the Medic's hall
    { x: 9, z: 52, y: 0.5, tall: 4 },             // the orchard
    { x: -15, z: -9.5, y: 4.4, tall: 11 },        // the chapel
    { x: 66, z: -21, y: 0.8, tall: 8 },           // the court
    { x: -42, z: -54, y: 2.4, tall: 8 },          // the wood
    { x: -48, z: 30, y: 0.8, tall: 7.5 },         // the colosseum
    { x: 21, z: -64, y: 10, tall: 17 },           // the Leader's tree, and the hall above it
    { x: 0, z: -1, y: 4.4, tall: 13 },            // the Archive
];

/* Where people live, with the clinic in the middle of it. */
const TOWN = { x: 54, z: 24, y: 0.7 };

const PLACES = [...SPOTS, { ...TOWN, tall: 6.5 }];

/* Nobody has a reason to go to these yet. There is plenty of room for more of
   them: anywhere that is not in the river will do. */
const FAR = { mill: { x: -29, z: 38, y: 1.8 }, stones: { x: -86, z: -8, y: 5 }, light: { x: 84, z: 60, y: 3 }, arch: { x: 78, z: -66, y: 7.5 } };

const BENDS = [[[4, 6.6], [9.5, 3.4]], [[-1.5, 11], [8, 32]], [[-4, 6.6], [-9.5, 3.4]], [[4, 9], [13, 12], [31, 15.5], [43, 17.5], [51, 10], [60, 0]], [[-6, 8], [-24, 7], [-40, -6], [-44, -28]], [[-6, 9.6], [-26, 15], [-37, 25]], [[5.6, 4.6], [7.4, -2], [7, -17], [8, -40], [15, -54]]];

/* Where each road stops: in front of the door, and never inside it. */
const ENDS = [[15, -2.6], [9, 47.4], [-15, -2.6], [66, -15.6], [-42, -48.8], [-41.4, 34.6], [21, -60]];

const LAKE = [42, -34], RIVER = [[53, -84], [48, -62], [42, -43], [42, -25], [34, -11], [31, 6], [33, 22], [29, 39], [37, 62], [42, 104]].map(([x, z]) => new THREE.Vector3(x, 0, z));

/* Something ripening, in strips: across, away, how wide, how deep, and how it lies. */
const FARMS = [[-20, 50, 8, 5, 0.3], [-30, 60, 7, 4, 0.1], [-6, 66, 6, 4, -0.2], [25, 60, 4, 5, 0.4], [76, 42, 7, 5, -0.3], [-70, 48, 7, 5, 0.5], [58, 48, 6, 4, 0.1], [-66, 14, 6, 6, 0.2], [84, 12, 6, 5, 0.6]];


export function country() {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.3, 900), roll = dice(2612), { many } = tools(scene, roll), build = mason(scene);
    const HAZE = '#c9c7a6';
    scene.fog = new THREE.Fog(HAZE, 110, 400);
    const dome = evening();
    dome.scale.setScalar(2.4);
    scene.add(dome);

    const river = new THREE.CatmullRomCurve3(RIVER).getSpacedPoints(70);
    const toRiver = (x, z) => { let least = 1e9; for (const q of river) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < least) least = d; } return Math.sqrt(least); };


    /* ---------------- the lie of the land ---------------- */

    const N = quality.now.land, heights = new Float32Array(N * N);

    // The squares are small in the middle, where there is most to look at, and larger further out.
    const bend = (t) => SPAN / 2 * (0.58 * t + 0.42 * t ** 3), axis = Float32Array.from({ length: N }, (_, i) => bend(i / (N - 1) * 2 - 1)), gapAt = (i) => axis[Math.min(N - 1, i + 1)] - axis[Math.min(N - 2, i)];

    /* Which square something is in, and how far across it. */
    function square(v) {
        let low = 0, top = N - 1;
        while (top - low > 1) { const middle = (low + top) >> 1; if (axis[middle] > v) top = middle; else low = middle; }
        return low + clamp((v - axis[low]) / (axis[low + 1] - axis[low]), 0, 0.9999);
    }

    function lie(x, z) {
        const grain = rough(x * 0.05 + 9, z * 0.05 + 4);

        // Mountains behind, and lower ones on either side.
        const back = smoothstep(-z, 74, 116), sides = smoothstep(Math.abs(x + 1) + (grain - 0.5) * 20, 92, 136) * (1 - smoothstep(z, 10, 72) * 0.75), up = Math.max(back, sides);
        let y = 0.9 + (grain - 0.42) * (4.2 + up * 9) + up * (7 + ridge(x * 0.0155 + 3, z * 0.0155) * 42);

        // The step that the water comes over.
        y += smoothstep(-z, 78.5, 80.5) * smoothstep(-Math.abs(x - 52.6), -17, -6) * 7;

        for (const spot of [TOWN, ...Object.values(FAR), ...SPOTS]) { const holy = spot.y === 4.4, d = Math.hypot(x - spot.x, z - spot.z) + (grain - 0.5) * (holy ? 1.6 : 5), wide = spot === SPOTS[HUB] ? 11 : spot === TOWN ? 14 : holy ? 7 : 7.5; y = lerp(y, spot.y, 1 - smoothstep(d, wide, wide + (holy ? 4 : spot.y > 5 ? 6.5 : 9))); }

        // One terrace, and not three.
        const across = Math.abs(x) - 14 + (grain - 0.5) * 2, along = Math.abs(z + 5.5) - 5;
        y = lerp(y, 4.4, (1 - smoothstep(across, 0, 4)) * (1 - smoothstep(along, 0, 4)));

        const wet = toRiver(x, z), lake = Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.2) + (grain - 0.5) * 6;
        if (z > -80) y = lerp(-1.9, y, Math.min(smoothstep(wet, 0.9, 3.6), smoothstep(lake, 5.5, 10.5)));

        // It all stops, at the front, and there is only cloud after that.
        const edge = z + (noise(x * 0.09, 3) - 0.5) * 15 + Math.abs(x) * 0.12;
        return y - smoothstep(edge, 82, 91) * (44 + grain * 14);
    }

    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) heights[j * N + i] = lie(axis[i], axis[j]);

    /* How high it is anywhere, read back off what was made. */
    function high(x, z) {
        const u = square(clamp(x, axis[0], axis[N - 1])), v = square(clamp(z, axis[0], axis[N - 1])), i = Math.floor(u), j = Math.floor(v), k = j * N + i;
        return lerp(lerp(heights[k], heights[k + 1], u - i), lerp(heights[k + N], heights[k + N + 1], u - i), v - j);
    }


    /* ---------------- the roads ---------------- */

    const MANY = 180;

    const roads = TRIALS.map((kind, i) => {
        const from = SPOTS[HUB];
        const points = new THREE.CatmullRomCurve3([[from.x, from.z + 6.6], ...BENDS[i], ENDS[i]].map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(MANY), raw = points.map((q) => Math.max(0.5, high(q.x, q.z)));

        // Nobody builds a road that goes up and down like the ground does.
        points.forEach((q, n) => {
            let sum = 0, count = 0;
            for (let k = Math.max(0, n - 9); k <= Math.min(MANY, n + 9); k++) { sum += raw[k]; count += 1; }
            q.wet = toRiver(q.x, q.z);
            q.y = sum / count;
        });

        return { kind, points, much: 0, light: EMBLEMS[kind].light };
    });

    for (const { points } of roads) for (const q of points) if (q.wet < 3.4) q.y = Math.max(q.y, 0.35 + 0.75 * (1 - (q.wet / 3.4) ** 2));

    // The ground comes to meet the road, except where there is a bridge.
    for (const { points } of roads) for (const q of points) {
        if (q.wet < 2.8) continue;

        const ci = Math.round(square(q.x)), cj = Math.round(square(q.z)), reach = Math.ceil(3 / Math.min(gapAt(ci), gapAt(cj)));
        for (let j = cj - reach; j <= cj + reach; j++) for (let i = ci - reach; i <= ci + reach; i++) {
            if (i < 0 || j < 0 || i >= N || j >= N) continue;

            const d = Math.hypot(axis[i] - q.x, axis[j] - q.z), k = j * N + i;
            heights[k] = lerp(heights[k], q.y - 0.05, (1 - smoothstep(d, 0.9, 3)) * 0.5);
        }
    }

    for (const { points } of roads) for (const q of points) if (q.wet >= 2.8) q.y = high(q.x, q.z);

    // Into the town is most of the way to the court, and then not quite as far.
    const toTown = (() => { const { points } = roads[3], near = points.reduce((best, q, n) => Math.hypot(q.x - TOWN.x, q.z - TOWN.z) < Math.hypot(points[best].x - TOWN.x, points[best].z - TOWN.z) ? n : best, 0); return points.slice(0, near + 1); })(), track = (i) => i === SQUARE ? toTown : roads[i].points;

    const onRoad = (x, z, room) => roads.some(({ points }) => points.some((q) => Math.abs(q.x - x) < room && Math.hypot(q.x - x, q.z - z) < room));


    /* ---------------- the ground ---------------- */

    // Seen from straight above: red where feet go, and green where somebody has sown.
    const paths = drawn(2048, 2048, (b, w) => {
        const s = w / SPAN, at = (v) => (v + SPAN / 2) * s;
        b.fillStyle = '#000'; b.fillRect(0, 0, w, w);
        b.globalCompositeOperation = 'lighter';
        for (const [x, z, wide, deep, turn] of FARMS) { b.save(); b.translate(at(x), at(z)); b.rotate(turn); for (let n = 0; n < 5; n++) { b.fillStyle = '#002c00'; b.beginPath(); b.roundRect((-wide / 2 + n * 0.16) * s, (-deep / 2 + n * 0.16) * s, (wide - n * 0.32) * s, (deep - n * 0.32) * s, 0.7 * s); b.fill(); } b.restore(); }
        b.lineCap = b.lineJoin = 'round';
        for (const { points } of roads) for (const [wide, much] of [[2.5, 34], [1.9, 66], [1.35, 155]]) { b.strokeStyle = `rgb(${much}, 0, 0)`; b.lineWidth = wide * s; b.beginPath(); points.forEach((q, n) => b[n ? 'lineTo' : 'moveTo'](at(q.x), at(q.z))); b.stroke(); }
        for (const [ring, wide] of [[9.1, 0.9], [14.4, 0.8]]) { b.strokeStyle = 'rgb(190, 0, 0)'; b.lineWidth = wide * s; b.beginPath(); b.arc(at(TOWN.x), at(TOWN.z), ring * s, 0, TAU); b.stroke(); }
        const yard = (x, z, out) => { const fade = b.createRadialGradient(at(x), at(z), 0, at(x), at(z), out * s); fade.addColorStop(0.6, 'rgb(230, 0, 0)'); fade.addColorStop(1, 'rgb(0, 0, 0)'); b.fillStyle = fade; b.beginPath(); b.arc(at(x), at(z), out * s, 0, TAU); b.fill(); };
        yard(TOWN.x, TOWN.z + 4.4, 4); yard(-30, 19, 8.4); yard(42, -9, 4);
    }, { colour: false });

    const ground = new THREE.PlaneGeometry(SPAN, SPAN, N - 1, N - 1).rotateX(-Math.PI / 2), p = ground.attributes.position, sky_ = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, axis[i % N], heights[i], axis[Math.floor(i / N)]);
    ground.computeVertexNormals();

    // Low places see less of the sky, which is most of what makes them look low.
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        let sum = 0, count = 0;
        for (const [r, n] of [[2, 6], [5, 8], [9, 8]]) for (let k = 0; k < n; k++) { const a = clamp(i + Math.round(Math.cos(k / n * TAU) * r), 0, N - 1), c = clamp(j + Math.round(Math.sin(k / n * TAU) * r), 0, N - 1); sum += Math.max(0, heights[c * N + a] - heights[j * N + i]) / r / ((gapAt(i) + gapAt(j)) / 2); count += 1; }
        sky_[j * N + i] = clamp(1.06 - sum / count * 1.1, 0.55, 1);
    }

    ground.setAttribute('open', new THREE.BufferAttribute(sky_, 1));
    const land = new THREE.Mesh(ground, groundSkin({ snow: 21, paths, span: SPAN }));
    land.receiveShadow = land.castShadow = true;
    scene.add(land);

    // The river, the lake, and where the water comes down.
    const wet = waterSkin(), flat = [], order = [];
    river.forEach((q, n) => { const a = river[Math.max(0, n - 1)], c = river[Math.min(70, n + 1)], long = Math.hypot(c.x - a.x, c.z - a.z) || 1, dx = (c.x - a.x) / long * 3.4, dz = (c.z - a.z) / long * 3.4; flat.push(q.x - dz, SEA, q.z + dx, q.x + dz, SEA, q.z - dx); if (n < 70 && q.z < 86) { const k = n * 2; order.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
    const stream = new THREE.BufferGeometry();
    stream.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
    stream.setIndex(order);
    stream.computeVertexNormals();
    const pool = new THREE.CircleGeometry(12, 40).rotateX(-Math.PI / 2).translate(LAKE[0], SEA - 0.01, LAKE[1]);
    wet.side = THREE.DoubleSide;
    for (const shape of [stream, pool]) { const one = new THREE.Mesh(shape, wet); one.receiveShadow = true; scene.add(one); }

    const falling = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, map: { value: picture('soil') } },
        vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying vec2 at; uniform float time; uniform sampler2D map; void main() { float a = texture2D(map, vec2(at.x * .9, at.y * .5 + time * .33)).z, b = texture2D(map, vec2(at.x * 2.1 + .3, at.y * .9 + time * .52)).z, side = smoothstep(0., .22, at.x + (a - .5) * .2) * smoothstep(1., .78, at.x + (b - .5) * .2); gl_FragColor = vec4(mix(vec3(.55, .80, .82), vec3(1.), smoothstep(.35, .7, a * .5 + b * .5)), side * (.55 + a * .5) * smoothstep(1., .93, at.y)); }',
    });
    const fall = (x, z, y, wide, tall, lean = 0) => { const one = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall, 1, 8), falling), q = one.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, (0.5 - q.getY(i) / tall) ** 2 * lean); one.position.set(x, y, z); scene.add(one); };
    fall(52.8, -79.6, 3.4, 4.6, 9, 1.4);
    fall(39.4, 85.6, SEA - 11.5, 6.8, 23, 4);
    const spray = [[52.8, 0.3, -77.4, 5], [51.2, 0.2, -76.6, 3.6]].map(([x, y, z, big]) => { const one = glow('#eaf7f2', big, 0.35); one.position.set(x, y, z); scene.add(one); return one; });

    // Cloud, from where the ground stops.
    const puff = drawn(256, 128, (b, w, h) => { for (let i = 0; i < 46; i++) { const x = w * (0.18 + roll() * 0.64), y = h * (0.42 + roll() * 0.34), r = h * (0.09 + roll() * 0.2) * (1 - Math.abs(x / w - 0.5)), fade = b.createRadialGradient(x, y, 0, x, y, r); fade.addColorStop(0, `rgba(255, ${240 - roll() * 14}, ${218 - roll() * 24}, .5)`); fade.addColorStop(1, 'rgba(255, 238, 214, 0)'); b.fillStyle = fade; b.fillRect(0, 0, w, h); } });
    const below = new THREE.Mesh(new THREE.PlaneGeometry(700, 260).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#a9b9b4', fog: false })); below.position.set(0, -19, 84 + 130); scene.add(below);
    const clouds = Array.from({ length: quality.many(110) }, (_, i) => { const one = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0.9, depthWrite: false, color: i % 3 ? '#fff2da' : '#e6dccb' })), big = 26 + roll() * 34; one.scale.set(big, big * 0.5, 1); one.position.set((roll() - 0.5) * 360, -12 - roll() * 7, 93 + roll() ** 1.5 * 74); one.userData.x = one.position.x; scene.add(one); return one; });


    /* ---------------- what grows ---------------- */

    const clear = SPOTS.map((spot, i) => [spot.x, spot.z, [7.4, 9.5, 7.4, 8, 0, 9.4, 4.2, 11][i]]);
    clear.push([TOWN.x, TOWN.z, 16.5], ...Object.values(FAR).map(({ x, z }) => [x, z, 5]));
    const free = (x, z, room = 1.9) => high(x, z) > 0.1 && z < 78 && toRiver(x, z) > 3.4 && !(Math.abs(x) < 17 && Math.abs(z + 5) < 7) && clear.every(([a, b, r]) => Math.hypot(x - a, z - b) > r) && FARMS.every(([a, b, w, d]) => Math.abs(x - a) > w * 0.62 || Math.abs(z - b) > d * 0.7) && !onRoad(x, z, room);
    const steep = (x, z) => Math.hypot(high(x + 1, z) - high(x - 1, z), high(x, z + 1) - high(x, z - 1)) / 2;

    const leaves = leafSkin(0.02), grass = leafSkin(0.12), bark = worn('#6b5138', { size: 1.1, bump: 0.9 }), quietly = { trees: [], firs: [], tufts: [] };

    for (let i = 0; i < 16000 && quietly.trees.length < quality.many(620); i++) { const x = (roll() - 0.5) * 196, z = 77 - roll() * 168; if (rough(x * 0.055 + 30, z * 0.055) > 0.47 + roll() * 0.12 && free(x, z) && steep(x, z) < 0.75 && high(x, z) < 13) quietly.trees.push([x, high(x, z) - 0.1, z, 0.5 + roll() ** 2 * 0.62]); }
    for (let i = 0; i < 26000 && quietly.firs.length < quality.many(2500); i++) { const x = (roll() - 0.5) * 300, z = 72 - roll() * 222, y = high(x, z); if (y > 3.4 && y < 21 + roll() * 5 && free(x, z) && steep(x, z) < 1.5 && rough(x * 0.05, z * 0.05 + 40) > 0.32 + roll() * 0.22) quietly.firs.push([x, y - 0.2, z, 0.7 + roll() * 0.9]); }
    for (let i = 0; i < 42000 && quietly.tufts.length < quality.many(6400); i++) { const x = (roll() - 0.5) * 164, z = 76 - roll() * 140; if (rough(x * 0.16, z * 0.16 + 20) > 0.5 + roll() * 0.14 && free(x, z, 1.05) && steep(x, z) < 0.7) quietly.tufts.push([x, high(x, z) - 0.05, z, 0.34 + roll() ** 2 * 0.55]); }

    const grown = (list, shape, material, tone, shadow = true) => { const all = many(shape, material, list.length, (o, i, r) => { const [x, y, z, big] = list[i]; o.position.set(x, y, z); o.scale.set(big, big * (0.88 + r() * 0.3), big); o.rotation.y = r() * TAU; return tone(r, i); }); all.castShadow = shadow; all.receiveShadow = true; return all; };
    grown(quietly.trees, crown(quality.level === 'high' ? 30 : 18, { size: quality.level === 'high' ? 1.35 : 1.75 }), leaves, (r) => `hsl(${70 + r() * 42}, ${34 + r() * 24}%, ${58 + r() * 22}%)`);
    grown(quietly.trees, trunk(), bark, () => null);
    grown(quietly.firs, tuft('fern', 3, 1.5, 3.5), leafSkin(0.012), (r) => `hsl(${112 + r() * 30}, ${22 + r() * 14}%, ${34 + r() * 16}%)`);
    grown(quietly.tufts, tuft('grass', 3, 0.62, 0.55), grass, (r) => `hsl(${58 + r() * 26}, 46%, ${76 + r() * 18}%)`, false);

    // The orchard, in rows, and the wood, where it is always later than it is outside.
    const fruit = [];
    for (let row = -2; row <= 2; row++) for (let n = -3; n <= 3; n++) { const x = SPOTS[1].x + n * 2.1 + (row % 2) * 0.6, z = SPOTS[1].z + row * 2.1 + 1.6; fruit.push([x, high(x, z), z, 0.62 + roll() * 0.14]); }
    grown(fruit, crown(22, { size: 1.4, low: 1.1, tall: 0.9 }), leaves, (r) => `hsl(${62 + r() * 18}, 56%, ${66 + r() * 12}%)`);
    grown(fruit, trunk(1.1), bark, () => null);
    many(new THREE.SphereGeometry(0.1, 7, 5), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, emissive: '#7a3208', emissiveIntensity: 0.5 }), fruit.length * 9, (o, i, r) => { const [x, y, z, big] = fruit[Math.floor(i / 9)], turn = r() * TAU, up = r() * 1.1 - 0.35; o.position.set(x + Math.cos(turn) * 0.98 * big, y + (2 + up) * big, z + Math.sin(turn) * 0.98 * big); return r() > 0.4 ? '#ff8c2a' : '#ffd045'; });

    const dark = [];
    for (let i = 0; i < quality.many(150); i++) { const turn = roll() * TAU, out = Math.sqrt(roll()) * 10.5, x = SPOTS[4].x + Math.cos(turn) * out, z = SPOTS[4].z + Math.sin(turn) * out; if (!onRoad(x, z, 1.2)) dark.push([x, high(x, z) - 0.1, z, 1.1 + roll() * 0.9]); }
    grown(dark, crown(18, { size: 1.7, tall: 1.5, low: 1.2 }), leaves, (r) => `hsl(${140 + r() * 24}, 34%, ${26 + r() * 12}%)`);
    grown(dark, trunk(1.2), bark, () => '#5a5a5a');
    const watching = Array.from({ length: 7 }, (_, i) => { const one = glow('#5dffb0', 1.1, 0.7), turn = i / 7 * TAU; one.position.set(SPOTS[4].x + Math.cos(turn) * 5, SPOTS[4].y + 1.6 + (i % 3), SPOTS[4].z + 4 + Math.sin(turn) * 3); scene.add(one); return one; });

    // Stones, where the hills have dropped them.
    const round = new THREE.IcosahedronGeometry(0.6, 3); round.deleteAttribute('normal'); round.deleteAttribute('uv');
    const boulder = mergeVertices(round), bp = boulder.attributes.position;
    for (let i = 0; i < bp.count; i++) { const n = 0.72 + noise(bp.getX(i) * 2.4 + 5, bp.getZ(i) * 2.4 + bp.getY(i) * 3) * 0.6; bp.setXYZ(i, bp.getX(i) * n, bp.getY(i) * n * 0.75, bp.getZ(i) * n); }
    boulder.computeVertexNormals();
    const stones = [];
    for (let i = 0; i < 7000 && stones.length < quality.many(300); i++) { const x = (roll() - 0.5) * 200, z = 78 - roll() * 166; if (steep(x, z) > 0.3 && toRiver(x, z) > 4 && high(x, z) > -0.4 && !onRoad(x, z, 2.6) && clear.every(([a, b, r]) => Math.hypot(x - a, z - b) > r)) stones.push([x, high(x, z), z, 0.35 + roll() ** 3 * 1.9]); }
    grown(stones, boulder, worn('#8d8c80', { size: 0.7, bump: 1, stain: 0.8, moss: 0.8 }), () => null);


    /* ---------------- what is built ---------------- */

    const roof = sweptRoof(), slate = tiles(), pale = worn('#d8d3bd', { size: 0.6, stain: 0.5 }), stone = worn('#b7b39d', { size: 0.8, bump: 0.8, stain: 0.7, moss: 0.35 }), timber = worn('#5b3d28', { size: 1.4, stain: 0.6 }), gold = skin('#e3c069', { metalness: 0.75, roughness: 0.3 }), lit = new THREE.MeshBasicMaterial({ color: '#ffd894' });
    const tiled = worn('#ffffff', { size: 0.9, bump: 0.35, stain: 0.45, moss: 0.25, map: slate, more: { side: THREE.DoubleSide } });

    // The gold in the windows is people reading. It is tallest in the middle, where the argument is.
    const kit = fabric(), TONES = ['#ffffff', '#e8f5ee', '#fbf3e4', '#e2f1f3'], homes = [];

    function house(x, z, turn, big = 1, kind = null) {
        const y = high(x, z) - 0.12, d = Math.hypot(x - TOWN.x, z - TOWN.z), any = roll(), up = Math.max(1.5, 5.4 - d * 0.19), what = kind ?? (d < 14 ? ['petal', 'stack', 'blade', 'petal'][Math.floor(any * 4)] : any > 0.55 ? 'stack' : 'pod');
        const r = (what === 'pod' ? 0.95 : 0.74 + roll() * 0.16) * big, tall = what === 'pod' ? r * 0.95 : up * (0.8 + roll() * 0.55);
        raise(build, kit, [x, y, z], { kind: what, r, tall, turn, tone: TONES[Math.floor(roll() * 4)] });
        homes.push([x, z, turn, r * 2]);
    }

    // The town goes round the clinic, because everybody ends up there.
    for (const [ring, count] of [[7.6, 13], [11, 21], [12.9, 22], [16.2, 30], [19, 30]]) for (let i = 0; i < count; i++) {
        const turn = (i + 0.2 + roll() * 0.4) / count * TAU, x = TOWN.x + Math.sin(turn) * ring, z = TOWN.z + Math.cos(turn) * ring, inward = ring === 11 || ring === 16.2;
        if (toRiver(x, z) < 4.2 || onRoad(x, z, 2) || high(x, z) < 0.4 || steep(x, z) > 0.4 || (ring > 16 && roll() > 0.6) || FARMS.some(([a, b, w, d]) => Math.abs(x - a) < w * 0.75 && Math.abs(z - b) < d * 0.85) || Math.hypot(x - SPOTS[3].x, z - SPOTS[3].z) < 9) continue;

        // Somewhere for the queue.
        if (ring < 9 && Math.cos(turn) > 0.72) continue;
        house(x, z, turn + (inward ? Math.PI : 0), 0.92 + roll() * 0.25);
    }

    for (const [x, z, turn] of [[-1, 45.4, 0.6], [17, 44.6, -0.5], [-34, 38, -0.7], [-59, 40, 2.4], [-36.6, 17.6, -1.3], [76, -10, -0.6], [-56, 8, 0.4], [-14, 36, 0.2], [70, 46, 2.2], [62, 52, 0.4], [-74, 42, 0.9], [-64, 20.6, -0.4], [86, 18, 0.5], [22, 66, 1.4]]) if (!onRoad(x, z, 1.4)) house(x, z, turn, 1.15, 'pod');

    // Four that you can see from anywhere, for whoever could not stop at a sensible height.
    for (const [a, out, tall, kind] of [[2.5, 11.9, 11.5, 'spire'], [3.5, 12.6, 13, 'spire'], [5.2, 12.4, 9, 'petal'], [1.75, 13.6, 8.4, 'blade']]) { const x = TOWN.x + Math.sin(a) * out, z = TOWN.z + Math.cos(a) * out; if (toRiver(x, z) > 4.4 && !onRoad(x, z, 1.6)) raise(build, kit, [x, high(x, z) - 0.12, z], { kind, r: 1.25, tall, turn: a }); }

    // Things that are in season all year round.
    for (const [x, z, wide, deep, turn] of FARMS) if (!onRoad(x, z, 2)) raise(build, kit, [x, high(x, z) - 0.1, z], { kind: 'pod', r: Math.min(wide, deep) * 0.3, tall: Math.min(wide, deep) * 0.24, turn });

    // Two lines of light along every road, so that nobody has to look where they are going.
    for (const { points } of roads) for (const side of [-1, 1]) {
        const line = points.filter((_, n) => n % 3 === 0 || n === points.length - 1).map((q, n, all) => { const to = all[Math.min(all.length - 1, n + 1)], from = all[Math.max(0, n - 1)], long = Math.hypot(to.x - from.x, to.z - from.z) || 1, x = q.x + (to.z - from.z) / long * side * 0.82, z = q.z - (to.x - from.x) / long * side * 0.82; return new THREE.Vector3(x, (q.wet < 3.6 ? q.y : high(x, z)) + 0.07, z); });
        build.lay(kit.seam, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 120, 0.055, 4));
    }

    // Bridges, laid along the road.
    for (const { points } of roads) points.forEach((q, n) => {
        if (q.wet > 3.6) return;

        const to = points[Math.min(MANY, n + 1)], from = points[Math.max(0, n - 1)], turn = Math.atan2(to.x - from.x, to.z - from.z), tip = -Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z));
        build.box(kit.shell, 1.85, 0.12, 0.3, [q.x, q.y - 0.05, q.z], { turn, tip });
        for (const side of [-0.84, 0.84]) { const x = q.x + Math.cos(turn) * side, z = q.z - Math.sin(turn) * side; build.box(kit.shell, 0.07, 0.3, 0.36, [x, q.y + 0.1, z], { turn, tip }); }
    });

    // Lamps along every road. They come on when it opens.
    for (const road of roads) {
        road.lamps = Array.from({ length: Math.min(13, Math.round(road.points.at(-1).distanceTo(road.points[0]) / 5) + 3) }, (_, n, every = Math.floor(150 / (Math.min(13, Math.round(road.points.at(-1).distanceTo(road.points[0]) / 5) + 3)))) => {
            const q = road.points[14 + n * every], next = road.points[15 + n * every], turn = Math.atan2(next.x - q.x, next.z - q.z), side = n % 2 ? 1 : -1, x = q.x + Math.cos(turn) * side * 1.05, z = q.z - Math.sin(turn) * side * 1.05, y = q.wet < 3 ? q.y : high(x, z), one = glow('#ffc86a', 2.3, 0);
            build.lay(kit.shell, new THREE.ConeGeometry(0.075, 1.05, 6), [x, y + 0.5, z]);
            build.lay(lit, new THREE.SphereGeometry(0.1, 8, 6), [x, y + 1.32, z]);
            build.lay(kit.gold, new THREE.TorusGeometry(0.17, 0.018, 4, 12), [x, y + 1.32, z], { tip: Math.PI / 2 });
            one.position.set(x, y + 1.32, z);
            scene.add(one);
            return one;
        });
    }

    /* ---- the Archive ---- */

    const [hx, hy, hz] = [0, SPOTS[HUB].y, -1];
    const lap = (shape, across, up) => { const uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * up); return shape; };

    const deepStone = worn('#3d7a66', { size: 0.6, bump: 0.4, stain: 0.6 }), mint = new THREE.MeshBasicMaterial({ color: '#a4ffd6' });
    build.lay(deepStone, new THREE.CylinderGeometry(5, 5.4, 0.5, 48), [hx, hy + 0.05, hz]);
    build.lay(deepStone, new THREE.CylinderGeometry(4.5, 4.7, 0.4, 48), [hx, hy + 0.4, hz]);
    // It is a ring of pillars with nothing on top, since nobody could agree on how high to put it.
    for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * TAU, x = hx + Math.cos(a) * 3.9, z = hz + Math.sin(a) * 3.9; build.lay(deepStone, new THREE.CylinderGeometry(0.24, 0.3, 5, 14), [x, hy + 3.1, z]); build.box(gold, 0.72, 0.16, 0.72, [x, hy + 5.62, z], { turn: -a }); build.box(deepStone, 0.74, 0.3, 0.74, [x, hy + 0.72, z], { turn: -a }); }
    for (const [r, y, thick, material] of [[3.9, 5.95, 0.34, deepStone], [3.9, 6.26, 0.12, gold], [3.2, 0.66, 0.1, gold]]) build.lay(material, new THREE.TorusGeometry(r, thick, 10, 80), [hx, hy + y, hz], { tip: Math.PI / 2 });
    const level = hy + 6, tower = terminal_({ wide: 4.6, tall: 420, from: hy + 0.6 });
    tower.group.position.set(hx, 0, hz);
    scene.add(tower.group);
    const beacon = glow('#8dffcb', 15, 0.5); beacon.position.set(hx, hy + 5, hz); scene.add(beacon);
    for (let n = 0; n < 5; n++) build.box(deepStone, 2.2 + n * 0.5, 0.13, 0.4, [hx, hy + 0.62 - n * 0.13, hz + 4.2 + n * 0.32]);

    /* ---- the clinic, in the town ---- */

    const glass = new THREE.MeshStandardMaterial({ color: '#c9ffe6', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
    const at = SPOTS.map(({ x, y, z }) => { const group = new THREE.Group(); group.position.set(x, y, z); scene.add(group); return group; });
    const put = (i, shape, material, x = 0, y = 0, z = 0) => { const one = new THREE.Mesh(shape, material); one.position.set(x, y, z); one.castShadow = !material.transparent && material.isMeshStandardMaterial === true; one.receiveShadow = true; at[i].add(one); return one; };
    {
        const { x, y, z } = TOWN, flat = (r, up, thick, skin_ = kit.shell) => build.lay(skin_, new THREE.LatheGeometry([[0, 0], [r * 0.94, 0], [r, thick * 0.5], [r * 0.95, thick], [0, thick]].map(([a, b]) => new THREE.Vector2(a, b)), 56), [x, y + up, z]);
        flat(6.2, -0.1, 0.34); flat(5.3, 0.2, 0.3);
        build.lay(kit.seam, new THREE.TorusGeometry(5.36, 0.05, 6, 90), [x, y + 0.42, z], { tip: Math.PI / 2 });
        build.lay(kit.glass, lap(new THREE.CylinderGeometry(3.5, 3.9, 2.5, 48, 1, true), 4, 0.75), [x, y + 1.6, z]);
        flat(4.6, 2.75, 0.34);
        build.lay(kit.glass, lap(new THREE.CylinderGeometry(2.3, 2.6, 1.6, 40, 1, true), 3, 0.5), [x, y + 3.8, z]);
        flat(3.2, 4.5, 0.3);
        build.lay(kit.glass, lap(new THREE.SphereGeometry(2, 34, 14, 0, TAU, 0, Math.PI / 2), 3, 0.5), [x, y + 4.75, z], { size: [1, 0.85, 1] });
        for (let i = 0; i < 4; i++) build.lay(kit.shell, new THREE.TorusGeometry(2.04, 0.09, 6, 34, Math.PI), [x, y + 4.75, z], { turn: i / 4 * Math.PI, size: [1, 0.85, 1] });
        for (const side of [-1, 1]) { raise(build, kit, [x + side * 4.9, y + 0.1, z + 1.6], { kind: 'pod', r: 1.45, tall: 1.7, turn: side * 0.6 }); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; build.lay(kit.green, new THREE.IcosahedronGeometry(0.36, 1), [x + Math.cos(a) * 4, y + 3.25, z + Math.sin(a) * 4], { turn: a, tint: ['#a8dc7c', '#7cc06a', '#d0e68a'][i % 3] }); }

        // A way in, and a cup with a leaf in it. Everybody knows what it means.
        build.lay(kit.shell, new THREE.TorusGeometry(1.05, 0.16, 8, 30, Math.PI), [x, y + 0.5, z + 4], { size: [1, 1.4, 2] }).box(lit, 1.7, 1.5, 0.1, [x, y + 1.2, z + 3.86]);
        build.lay(kit.gold, new THREE.TorusGeometry(3.1, 0.1, 8, 70), [x, y + 7.5, z], { tip: Math.PI / 2 - 0.16 }).lay(kit.seam, new THREE.TorusGeometry(2.8, 0.045, 6, 70), [x, y + 7.5, z], { tip: Math.PI / 2 - 0.16 });
        const sign = glow(EMBLEMS.medic.light, 4.6, 0.8); sign.position.set(x, y + 7.5, z); scene.add(sign);
    }

    /* ---- the Medic's hall. It is not finished opening ---- */

    const lightly = (colour, much) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: much, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const cocoons = [];
    {
        const { x, y, z } = SPOTS[0], shell_ = [[0.4, 0], [2.1, 0.4], [3.1, 1.9], [3.35, 3.7], [2.8, 5.8], [1.7, 7.7], [0.7, 9], [0.06, 9.9]].map(([a, b]) => new THREE.Vector2(a, b)), smooth = new THREE.SplineCurve(shell_).getPoints(26).map((q) => new THREE.Vector2(Math.max(0.01, q.x), q.y));
        for (let n = 0; n < 4; n++) build.lay(deepStone, new THREE.CylinderGeometry(5 - n * 0.42, 5.2 - n * 0.42, 0.22, 48), [x, y + 0.02 + n * 0.2, z]);
        const skin_ = put(0, new THREE.LatheGeometry(smooth, 40), glass, 0, 0.8, 0); skin_.castShadow = true;
        cocoons.push(put(0, new THREE.SphereGeometry(1.5, 24, 18).scale(0.9, 2.2, 0.9), lightly('#6dffc0', 0.55), 0, 4.6, 0));

        // Ribs, that go round it as they go up.
        for (let i = 0; i < 9; i++) { const turn = i / 9 * TAU, way = smooth.map((q, n) => new THREE.Vector3(Math.cos(turn + n * 0.045) * (q.x + 0.05), q.y + 0.8, Math.sin(turn + n * 0.045) * (q.x + 0.05))); build.lay(i % 3 ? gold : pale, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(way), 34, i % 3 ? 0.06 : 0.12, 6), [x, y, z]); }

        // Four wings, as tall as the building is. They are glass, and they are lit from behind.
        const wing = (long, wide, dip) => { const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(wide * 0.3, long * 0.55, wide * 0.7, long * 0.95, wide * 1.05, long); shape.bezierCurveTo(wide * 1.16, long * 0.7, wide * 0.98, long * 0.42, wide * dip, long * 0.2); shape.quadraticCurveTo(wide * 0.3, 0, 0, 0); return new THREE.ShapeGeometry(shape, 18); };
        const pane = new THREE.MeshStandardMaterial({ color: '#8fe8c4', emissive: '#2fae7c', emissiveIntensity: 0.75, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.2, metalness: 0.2 });
        for (const side of [-1, 1]) for (const [long, wide, dip, lean_, up] of [[9.2, 5.8, 0.8, 0.1, 1.2], [4.6, 4.8, 0.9, -0.5, 1]]) {
            const one = put(0, wing(long, wide, dip), pane, side * 1.6, up, -1.4); one.scale.x = side; one.rotation.set(-0.12, side * -0.28, side * lean_);
            const ring = put(0, new THREE.RingGeometry(0.34, 0.6, 30), new THREE.MeshBasicMaterial({ color: '#ffe9a8', side: THREE.DoubleSide }), 0, 0, 0); ring.removeFromParent(); ring.position.set(wide * 0.78, long * 0.68, 0.04); one.add(ring);
            for (let k = 0; k < 4; k++) { const vein = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0.03), new THREE.Vector3(wide * (0.3 + k * 0.12), long * (0.5 - k * 0.06), 0.03), new THREE.Vector3(wide * (1 - k * 0.01), long * (0.96 - k * 0.2), 0.03)), 16, 0.045, 5), gold); one.add(vein); }
        }

        build.box(mint, 1.1, 1.9, 0.1, [x, y + 1.7, z + 3.02]);
        build.lay(gold, new THREE.TorusGeometry(0.72, 0.12, 8, 24, Math.PI), [x, y + 2.6, z + 3.05]);
        const sign = glow(EMBLEMS.medic.light, 2.4, 0.9); sign.position.set(0, 4.5, 3.2); at[0].add(sign);
        for (let i = 0; i < 6; i++) cocoons.push(put(0, new THREE.SphereGeometry(0.34, 12, 10).scale(0.7, 1.6, 0.7), new THREE.MeshBasicMaterial({ color: i % 2 ? '#8dffcb' : '#ffe9a8' }), Math.cos(i * 1.05) * 1.6, 2.6 + (i % 3) * 1.4, Math.sin(i * 1.05) * 1.6));
    }

    /* ---- the ground that the three of them share ---- */

    const holy = new THREE.Group(), glyphs = [], inlay = new THREE.MeshBasicMaterial({ color: '#a4ffd6' }), rib = skin('#e3c069', { metalness: 0.75, roughness: 0.3 });
    scene.add(holy);
    {
        const flat = (shape, material, x, y, z, turn = 0) => { const one = new THREE.Mesh(shape, material); one.rotation.set(-Math.PI / 2, 0, turn); one.position.set(x, y, z); one.receiveShadow = true; holy.add(one); return one; }, floor_ = worn('#5c9a84', { size: 0.35, bump: 0.3, stain: 0.6 });
        for (const [x, z, r] of [[0, -1, 8.6], [15, -9.5, 6.6], [-15, -9.5, 6.6]]) {
            const one = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.5, 0.5, 64), floor_); one.position.set(x, 4.28, z); one.receiveShadow = true; holy.add(one);
            for (const [k, thin] of [[0.97, 0.16], [0.86, 0.07]]) flat(new THREE.RingGeometry(r * k - thin, r * k, 80), inlay, x, 4.56, z);
        }
        // From one to the next, and lamps the whole way.
        for (const side of [-1, 1]) for (let n = 0; n < 7; n++) { const t = n / 6, x = side * (7 + t * 3.6), z = -4 - t * 2.8; build.box(deepStone, 1.4, 0.3, 2.3, [x, 4.42, z], { turn: side * 0.62 }); }
        for (let i = 0; i < 26; i++) {
            const a = i / 26 * TAU, x = Math.cos(a) * 19.5 * (1 - 0.1 * Math.sin(a * 2) ** 2), z = -5 + Math.sin(a) * 11.6;
            if (onRoad(x, z, 1.7) || high(x, z) < 3 || toRiver(x, z) < 3) continue;

            const y = high(x, z);
            build.lay(deepStone, new THREE.CylinderGeometry(0.16, 0.26, 1.9, 6), [x, y + 0.9, z]);
            build.lay(mint, new THREE.OctahedronGeometry(0.24), [x, y + 2.2, z], { size: [0.8, 1.5, 0.8] });
            const shine = glow('#7dffc4', 2.6, 0.55); shine.position.set(x, y + 2.2, z); holy.add(shine);
        }

        // Light standing up out of each of them, and a mist of it underfoot.
        const column = (x, z, r, tall_, much) => { const one = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r, tall_, 40, 1, true), new THREE.ShaderMaterial({ uniforms: { much: { value: much } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 at; varying float edge; void main() { at = uv; vec3 n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); edge = abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 at; varying float edge; uniform float much; void main() { gl_FragColor = vec4(.36, 1., .72, much * pow(1. - at.y, 2.6) * edge * edge); }' })); one.position.set(x, 4.5 + tall_ / 2, z); holy.add(one); return one; };
        column(0, -1, 8, 22, 0.2); column(15, -9.5, 5.2, 26, 0.24); column(-15, -9.5, 5.2, 26, 0.24);
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, one = glow('#4dffb0', 9, 0.13); one.position.set(Math.cos(a) * 15, 5.2, -5.5 + Math.sin(a) * 8.6); holy.add(one); }

        // Rings with writing on, going round the tower at different speeds.
        const written = drawn(2048, 64, (b, w, h) => { const r = dice(91); b.strokeStyle = b.fillStyle = '#ffffff'; b.lineWidth = 3; for (let x = 6; x < w - 10; x += 26) { b.beginPath(); for (let k = 0; k < 4; k++) b.lineTo(x + r() * 17, 14 + r() * 36); b.stroke(); } b.fillRect(0, 2, w, 3); b.fillRect(0, h - 5, w, 3); });
        for (const [y, r, tip] of [[15.5, 5.6, 0.16], [24, 4.8, -0.2], [36, 4.2, 0.14]]) { const one = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.62, 72, 1, true), new THREE.MeshBasicMaterial({ map: written, color: '#8dffcb', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); one.position.set(0, y, -1); one.rotation.z = tip; holy.add(one); glyphs.push(one); }

        // Books that have not decided where to land.
        glyphs.books = many(new THREE.BoxGeometry(0.34, 0.09, 0.26), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, emissive: '#1f7a56', emissiveIntensity: 0.6 }), quality.many(130), (o, i, r) => { const a = r() * TAU, out = 3.6 + r() * 3.6; o.position.set(Math.cos(a) * out, 9 + r() ** 1.5 * 46, Math.sin(a) * out); o.rotation.set(r() - 0.5, r() * TAU, r() - 0.5); return ['#2a8a66', '#e8c878', '#a83a50', '#cfd0ea', '#3a62b0'][i % 5]; });
        glyphs.books.position.set(0, 0, -1);
        const green = new THREE.PointLight('#4dffb0', 420, 34, 1.7); green.position.set(0, 11, 2); holy.add(green);
    }

    /* ---- the chapel ---- */

    const chapelWall = worn('#5f8a7a', { size: 0.7, bump: 0.9, stain: 0.8, moss: 0.5 }), one_ = new THREE.MeshBasicMaterial({ color: '#b8ffdc' });
    {
        const { x, y, z } = SPOTS[2];
        build.box(stone, 5.6, 0.5, 9, [x, y, z]);
        build.box(chapelWall, 3.6, 3.3, 6.2, [x, y + 1.8, z - 0.4]);
        build.lay(tiled, roof, [x, y + 3.42, z - 0.4], { turn: Math.PI / 2, size: [6.4, 3.2, 3.9], tint: '#3f6f68' });
        for (const side of [-1, 1]) for (let n = 0; n < 5; n++) { build.box(stone, 0.5, 2.7, 0.36, [x + side * 1.98, y + 1.5, z - 2.9 + n * 1.3]); build.box(one_, 0.06, 1.2, 0.36, [x + side * 1.81, y + 2, z - 2.25 + n * 1.3]); }
        build.box(chapelWall, 1.9, 6.6, 1.9, [x, y + 3.4, z + 3]);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { build.box(stone, 0.4, 7, 0.4, [x + a * 0.95, y + 3.5, z + 3 + b * 0.95]); build.lay(tiled, new THREE.ConeGeometry(0.3, 1, 6), [x + a * 0.95, y + 7.4, z + 3 + b * 0.95], { tint: '#3f6f68' }); }
        build.lay(tiled, lap(new THREE.ConeGeometry(1.42, 4, 4, 6), 6, 6), [x, y + 8.6, z + 3], { turn: Math.PI / 4, tint: '#3f6f68' });
        build.lay(gold, new THREE.SphereGeometry(0.13, 8, 6), [x, y + 10.7, z + 3]);
        build.lay(one_, new THREE.CircleGeometry(0.52, 24), [x, y + 5, z + 3.97]);
        build.lay(stone, new THREE.TorusGeometry(0.56, 0.1, 8, 24), [x, y + 5, z + 3.96]);
        build.box(one_, 0.7, 1.3, 0.06, [x, y + 0.95, z + 3.97]);
    }
    const candle = glow('#a4ffd6', 4.4, 0.7); candle.position.set(0, 5, 4.2); at[2].add(candle);

    /* ---- the court, beside the water ---- */

    {
        const { x, y, z } = SPOTS[3];
        // The same on both sides, to the millimetre, and it only looks as if nothing is holding it up.
        for (let n = 0; n < 3; n++) build.box(kit.shell, 10.4 - n * 0.7, 0.24, 6.4 - n * 0.6, [x, y + 0.04 + n * 0.24, z]);
        build.box(kit.seam, 9.3, 0.05, 5.5, [x, y + 0.66, z]);
        build.box(kit.glass, 6.6, 3.5, 3.2, [x, y + 2.4, z]);
        for (const side of [-1, 1]) {
            for (let i = 0; i < 6; i++) build.box(kit.shell, 0.12, 4, 1.5, [x + side * (0.62 + i * 0.72), y + 2.7, z + 1.9]).box(kit.shell, 0.12, 4, 1.5, [x + side * (0.62 + i * 0.72), y + 2.7, z - 1.9]);
            const half = new THREE.Shape(); half.moveTo(side * 0.22, 0); half.lineTo(side * 5.6, 0.75); half.lineTo(side * 5.5, 1.15); half.lineTo(side * 0.22, 1.9); half.closePath();
            build.lay(kit.shell, new THREE.ExtrudeGeometry(half, { depth: 6, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }), [x, y + 4.7, z - 3]);
        }
        build.box(kit.seam, 0.3, 1.7, 5.9, [x, y + 5.6, z]);
        build.lay(kit.gold, new THREE.CylinderGeometry(0.09, 0.09, 1.4, 10), [x, y + 7.1, z]);
    }
    const beam = put(3, new THREE.BoxGeometry(5, 0.12, 0.12), gold, 0, 7.7, 0);
    for (const side of [-1, 1]) { const pan = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 6, 0, TAU, Math.PI * 0.6, Math.PI * 0.4), skin('#e3c069', { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide })); pan.position.set(side * 2.4, -0.75, 0); beam.add(pan); }

    /* ---- the colosseum. You can see the crowd from here ---- */

    const arches = (bright) => drawn(1536, 320, (b, w, h) => { b.fillStyle = bright ? '#000' : '#eef3ee'; b.fillRect(0, 0, w, h); for (let row = 0; row < 3; row++) for (let n = 0; n < 32; n++) { const x = n * w / 32, y = 12 + row * 102, on = (n * 7 + row * 3) % 5 === 0; if (!bright) { b.fillStyle = '#c9d6ce'; b.fillRect(x, y - 8, 7, 100); } b.fillStyle = bright ? '#4fd6a0' : '#8dffcf'; b.fillRect(x, y + 90, w / 32, 5); b.fillStyle = bright ? on ? '#c98f3a' : '#000' : on ? '#ffd890' : '#2f6a74'; b.beginPath(); b.roundRect(x + 14, y + 14, w / 32 - 19, 72, [14, 14, 0, 0]); b.fill(); } });
    const bowl = new THREE.Group(); at[5].add(bowl); bowl.scale.z = 0.88;
    const ring_ = (shape, material, y) => { const one = new THREE.Mesh(shape, material); one.position.y = y; one.castShadow = one.receiveShadow = true; bowl.add(one); return one; };
    ring_(new THREE.CylinderGeometry(6.3, 6.6, 5.4, 64, 1, true), worn('#ffffff', { size: 0.8, bump: 0.05, stain: 0.05, map: arches(false), glowing: arches(true) }), 2.6);
    ring_(new THREE.LatheGeometry([[3, 0.5], [3, 1], ...Array.from({ length: 8 }, (_, n) => [[3.1 + n * 0.38, 1 + n * 0.5], [3.1 + n * 0.38, 1.5 + n * 0.5]]).flat(), [6.3, 5.3], [6.45, 5.3], [6.45, 5]].map(([x, y]) => new THREE.Vector2(x, y)), 56), new THREE.MeshStandardMaterial({ color: '#dfe8e0', roughness: 0.5, side: THREE.DoubleSide }), 0);
    const sand = ring_(new THREE.CircleGeometry(3.05, 44), worn('#e8c98c', { size: 0.5, bump: 0.2 }), 0.55); sand.rotation.x = -Math.PI / 2;
    // Everybody at the back can see it on this.
    const screen = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.95, 60, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: drawn(1024, 64, (b, w, h) => { b.fillStyle = '#0c5a44'; b.fillRect(0, 0, w, h); b.fillStyle = '#b8ffe0'; for (let i = 0; i < 40; i++) b.fillRect(roll() * w, 10 + (i % 4) * 12, 12 + roll() * 60, 6); }) }));
    screen.position.y = 7.6; bowl.add(screen);
    for (const y of [7.1, 8.1]) { const one = ring_(new THREE.TorusGeometry(4.1, 0.06, 6, 60), new THREE.MeshBasicMaterial({ color: '#8dffcf', fog: false }), y); one.rotation.x = Math.PI / 2; one.castShadow = false; }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rib = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.17, 6, 14, 1.25), kit.shell.clone()); rib.position.set(Math.cos(a) * 3.55, 2.6, Math.sin(a) * 3.55); rib.rotation.set(0, -a, -0.62, 'YXZ'); bowl.add(rib); }
    const flags = Array.from({ length: 12 }, (_, i) => { const turn = i / 12 * TAU, pole = put(5, new THREE.CylinderGeometry(0.035, 0.035, 2, 5), gold, Math.cos(turn) * 6.35, 6.2, Math.sin(turn) * 5.6), flag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.55).translate(0.5, 0, 0), skin(i % 2 ? '#d8b93e' : '#1b7a5e', { side: THREE.DoubleSide })); flag.position.y = 0.7; pole.add(flag); return flag; });

    /* ---- the Leader's tree, and the hall that nobody walks up to ---- */

    {
        const { x, y, z } = SPOTS[6];
        build.lay(bark, new THREE.CylinderGeometry(0.6, 1.5, 6.4, 12, 6), [x, y + 3.1, z]);
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; build.lay(bark, new THREE.CylinderGeometry(0.1, 0.5, 3.4, 7), [x + Math.cos(a) * 1.3, y + 0.5, z + Math.sin(a) * 1.3], { turn: -a, lean: 1.05 }); build.lay(bark, new THREE.CylinderGeometry(0.1, 0.34, 3.6, 7), [x + Math.cos(a) * 1.4, y + 6.9, z + Math.sin(a) * 1.4], { turn: -a, lean: -0.8 }); }
        const crowns = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU * 5, out = i ? 0.9 + (i % 4) * 0.75 : 0; return [x + Math.cos(a) * out, y + 5.2 + (i % 5) * 0.55, z + Math.sin(a) * out, 1.25 + roll() * 0.35]; });
        grown(crowns, crown(40, { size: 1.05 }), leafSkin(0.01), (r) => `hsl(${40 + r() * 10}, 88%, ${68 + r() * 12}%)`);
    }
    const hall = new THREE.Group(); hall.position.y = 17.4; at[6].add(hall);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.5, 0.35, 40), worn('#d8d3bd', { size: 0.6 })), root = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.8, 14, 6), worn('#a8a48f', { size: 0.8, bump: 0.8, stain: 0.7, moss: 0.4 })), rp = root.geometry.attributes.position;
    for (let i = 0; i < rp.count; i++) { const n = 0.8 + noise(rp.getX(i) * 1.3 + 8, rp.getY(i) + rp.getZ(i) * 1.3) * 0.45; if (rp.getY(i) < 1.8) rp.setXYZ(i, rp.getX(i) * n, rp.getY(i), rp.getZ(i) * n); }
    root.geometry.computeVertexNormals(); root.rotation.x = Math.PI; root.position.y = -2.05; hall.add(slab, root);
    const jade = worn('#4a9a80', { size: 1, stain: 0.3 }), signs = TRIALS.map((kind, i) => { const turn = i / 7 * TAU, door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.3), jade), sign = glow(EMBLEMS[kind].light, 1.3, 0.8); door.position.set(Math.cos(turn) * 2.8, 1, Math.sin(turn) * 2.8); door.rotation.y = -turn + Math.PI / 2; sign.position.set(door.position.x, 2.6, door.position.z); hall.add(door, sign); return sign; });

    /* ---- and further off ---- */

    const { mill, stones: ring__, light: lamp_, arch } = FAR;
    build.lay(kit.shell, new THREE.CylinderGeometry(0.22, 0.62, 8.2, 20), [mill.x, mill.y + 4, mill.z]).lay(kit.shell, new THREE.SphereGeometry(0.52, 20, 14), [mill.x, mill.y + 8.2, mill.z], { size: [0.8, 0.8, 1.7] }).lay(kit.seam, new THREE.TorusGeometry(0.62, 0.05, 6, 30), [mill.x, mill.y + 0.8, mill.z], { tip: Math.PI / 2 });
    raise(build, kit, [mill.x + 3, mill.y - 0.1, mill.z + 0.6], { kind: 'pod', r: 1.1, tall: 1.05 });
    const sails = new THREE.Group(), blades = mason(sails, { receive: false }), sheet_ = skin('#f7faf5', { side: THREE.DoubleSide, roughness: 0.4 });
    const vane = new THREE.Shape(); vane.moveTo(-0.1, 0); vane.bezierCurveTo(-0.5, 1, -0.3, 3, 0, 5.2); vane.bezierCurveTo(0.12, 3, 0.2, 1, 0.12, 0); vane.closePath();
    for (let i = 0; i < 3; i++) blades.lay(sheet_, new THREE.ExtrudeGeometry(vane, { depth: 0.06, bevelEnabled: false, curveSegments: 10 }), [0, 0, 0], { lean: i / 3 * TAU });
    blades.lay(kit.gold, new THREE.SphereGeometry(0.3, 16, 12), [0, 0, 0.05]);
    blades.done();
    sails.position.set(mill.x, mill.y + 8.2, mill.z + 0.95);
    scene.add(sails);

    // Somebody stood these up, and then could not remember why.
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; build.box(stone, 0.8, 2.6 + (i % 3) * 0.5, 0.5, [ring__.x + Math.cos(a) * 3.4, high(ring__.x + Math.cos(a) * 3.4, ring__.z + Math.sin(a) * 3.4) + 1.1, ring__.z + Math.sin(a) * 3.4], { turn: -a + Math.PI / 2, lean: Math.sin(i * 2.3) * 0.09 }); if (i % 3 === 0) build.box(stone, 2.8, 0.45, 0.6, [ring__.x + Math.cos(a + 0.35) * 3.4, ring__.y + 3.1, ring__.z + Math.sin(a + 0.35) * 3.4], { turn: -a - 0.35 + Math.PI / 2 }); }

    // It is a long way from the sea. It is for the clouds.
    raise(build, kit, [lamp_.x, lamp_.y - 0.1, lamp_.z], { kind: 'spire', r: 1.3, tall: 8.4 });
    build.lay(lit, new THREE.SphereGeometry(0.42, 18, 14), [lamp_.x, lamp_.y + 8.6, lamp_.z]);
    for (const [r, up, tip] of [[1.1, 8.6, 1.3], [1.5, 8.6, 1.8]]) build.lay(kit.gold, new THREE.TorusGeometry(r, 0.05, 6, 40), [lamp_.x, lamp_.y + up, lamp_.z], { tip });
    const lampAt = glow('#ffe2a0', 9, 0.5); lampAt.position.set(lamp_.x, lamp_.y + 8.6, lamp_.z); scene.add(lampAt);

    // There was a road here, once, and this was over it.
    for (const side of [-1, 1]) build.box(stone, 1.5, 7, 1.7, [arch.x + side * 3, arch.y + 3.2, arch.z]).box(stone, 1.9, 0.5, 2.1, [arch.x + side * 3, arch.y + 6.8, arch.z]);
    build.lay(stone, new THREE.TorusGeometry(3, 0.75, 8, 22, Math.PI * 0.72), [arch.x, arch.y + 6.8, arch.z]);

    build.done();

    // Whoever is in a hurry goes over the top of everybody.
    const loop = (points) => new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)), true);
    const flying = traffic(quality.many(30), [loop([[42, 7, 12], [66, 8.5, 14], [68, 7.5, 36], [44, 8, 38]]), loop([[47, 11, 20], [54, 12, 14], [62, 11, 22], [55, 12.5, 32]]), loop([[6, 13, 8], [28, 12, 20], [50, 11, 16], [60, 13, 2], [34, 15, -8], [10, 15, -8]]), loop([[-40, 10, 24], [-10, 12, 20], [8, 11, 44], [-22, 9, 48]]), loop([[60, 9, -14], [74, 11, -22], [66, 10, 8], [50, 9, 2]])], { size: 1.15 });
    scene.add(flying.group);

    // And kites. What nobody could answer today goes up on one.
    const paper = ['#ffffff', '#ffe7a8', '#ffb98a', '#b9e8d0'], kites = Array.from({ length: 11 }, (_, i) => {
        const turn = i / 11 * TAU + 0.3, group = new THREE.Group(), sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([[0, 0.8], [-0.52, 0.12], [0, -0.75], [0, 0.8], [0, -0.75], [0.52, 0.12]].map(([x, y]) => new THREE.Vector3(x, y, x ? -0.12 : 0))), skin(paper[i % 4], { side: THREE.DoubleSide, emissive: paper[i % 4], emissiveIntensity: 0.25 })), tail = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 2.4, 1, 10).translate(0, -1.9, 0), new THREE.MeshBasicMaterial({ color: paper[(i + 1) % 4], side: THREE.DoubleSide }));
        sail.geometry.computeVertexNormals();
        group.add(sail, tail);
        scene.add(group);
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#efe6cc', transparent: true, opacity: 0.35 }));
        line.frustumCulled = false;
        scene.add(line);
        const foot = [TOWN.x + Math.sin(turn) * (8 + i % 3 * 4), TOWN.z + Math.cos(turn) * (8 + i % 3 * 4)];
        return { group, tail, line, foot: new THREE.Vector3(foot[0], high(...foot) + 0.7, foot[1]), up: 10 + (i * 5) % 9, start: i * 2.3 };
    });


    /* ---------------- who is about ---------------- */

    const TALL = 0.9, walkers = [], standing = [], someone = () => Math.floor(roll() * TOWNSFOLK);
    roads.forEach((road, i) => { for (let n = 0; n < (i === 6 ? 3 : 9); n++) walkers.push({ road, far: roll(), way: roll() > 0.5 ? 1 : -1, pace: 0.55 + roll() * 0.4, side: 0.35 + roll() * 0.3, who: someone() }); });
    for (let n = 0; n < 26; n++) walkers.push({ ring: roll() > 0.4 ? 9.1 : 14.4, far: roll(), way: roll() > 0.5 ? 1 : -1, pace: 0.5 + roll() * 0.4, side: (roll() - 0.5) * 0.7, who: someone() });

    const group_ = (x, z, count, out = 0.8) => { for (let n = 0; n < count; n++) { const a = n / count * TAU + roll(); standing.push({ x: x + Math.cos(a) * out, z: z + Math.sin(a) * out * 0.8, who: someone() }); } };
    for (let n = 0; n < 9; n++) { const a = roll() * TAU, out = 5.9 + roll() * 0.8; group_(TOWN.x + Math.sin(a) * out, TOWN.z + Math.cos(a) * out, 2 + Math.floor(roll() * 3), 0.42); }
    for (const [x, z, count] of [[3.6, 6.4, 3], [-4.4, 5.6, 2], [-13.4, -2.4, 3], [13, -2.2, 2]]) group_(x, z, count, 0.5);
    for (const [x, z, turn, deep] of homes) if (roll() > 0.62) standing.push({ x: x + Math.sin(turn) * (deep / 2 + 0.5), z: z + Math.cos(turn) * (deep / 2 + 0.5), who: someone() });
    for (const [at_, x, z, count] of [[TOWN, -2.4, 4.8, 3], [TOWN, 2.6, 4.2, 2], [SPOTS[1], 0, -4.4, 3], [SPOTS[1], -3.6, -3.6, 2], [SPOTS[3], 2, 4.4, 3], [SPOTS[3], -2.4, 4.6, 2], [SPOTS[5], 0, 7.4, 5], [SPOTS[5], 4, 7, 4], [SPOTS[5], -4.6, 6.8, 3], [SPOTS[5], 6, -4.4, 3], [FAR.mill, 2.4, 2, 2]]) group_(at_.x + x, at_.z + z, count, 0.5);
    for (let n = 0; n < 3; n++) standing.push({ x: TOWN.x - 1 + n * 0.9, z: TOWN.z + 3.8 + (n % 2) * 0.4, who: 12 + n });

    const crowd = people(walkers.length + standing.length, (i) => {
        if (i < walkers.length) return { who: walkers[i].who, pose: 'walk', tall: TALL };
        const { x, z, who } = standing[i - walkers.length];
        return { x, y: high(x, z), z, who, tall: TALL, flip: roll() > 0.5 };
    }, { light: '#fff0d8', fog: { color: HAZE, near: 110, far: 400 } });
    scene.add(crowd.all);

    const watchers = people(quality.many(260), () => { const row = Math.floor(roll() * 8), turn = roll() * TAU, out = 3.3 + row * 0.38; return { x: SPOTS[5].x + Math.cos(turn) * out, y: SPOTS[5].y + 1.5 + row * 0.5, z: SPOTS[5].z + Math.sin(turn) * out * 0.88, who: someone(), tall: 0.62 }; }, { light: '#fff0d8', fog: { color: HAZE, near: 110, far: 400 } });
    scene.add(watchers.all);

    // What there is to be standing behind.

    const spotOf = new THREE.Vector3(), before_ = new THREE.Vector3();

    function walk(dt) {
        walkers.forEach((one, i) => {
            if (one.road) {
                const { points } = one.road;
                one.far += one.way * one.pace * dt / Math.max(16, one.road.points.at(-1).distanceTo(one.road.points[0]) * 1.2);
                if (one.far > 0.97 || one.far < 0.06) { one.way *= -1; one.far = clamp(one.far, 0.06, 0.97); }
                const n = one.far * MANY, a = points[Math.floor(n)], b = points[Math.min(MANY, Math.floor(n) + 1)], t = n % 1, dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz) || 1;
                one.aside = ease(one.aside ?? 0, Math.hypot(a.x - cart.position.x, a.z - cart.position.z) < 5 ? 1 : 0, 3, dt);
                const side = (one.side + one.aside * 0.95) * one.way;
                spotOf.set(lerp(a.x, b.x, t) - dz / long * side, lerp(a.y, b.y, t), lerp(a.z, b.z, t) + dx / long * side);
                before_.set(dx * one.way, 0, dz * one.way);
            } else {
                one.far += one.way * one.pace * dt / one.ring / TAU;
                const a = one.far * TAU, out = one.ring + one.side;
                spotOf.set(TOWN.x + Math.sin(a) * out, 0, TOWN.z + Math.cos(a) * out);
                spotOf.y = high(spotOf.x, spotOf.z);
                before_.set(Math.cos(a) * one.way, 0, -Math.sin(a) * one.way);
            }

            // Which way they are going, as it looks from here.
            const right = before_.x * camera.matrixWorld.elements[0] + before_.z * camera.matrixWorld.elements[2];
            crowd.put(i, { x: spotOf.x, y: spotOf.y, z: spotOf.z, who: one.who, pose: 'walk', tall: TALL, flip: right < 0 });
        });
        crowd.moved();
    }


    /* ---------------- the carriage ---------------- */

    // It knows the way, and prefers to go by itself.

    const cart = new THREE.Group(), carved = mason(cart), lantern = glow('#ffd27a', 1.2, 0.6), plush = skin('#2f8f74', { roughness: 0.9 });
    const tub = new THREE.LatheGeometry([[0, 0], [0.5, 0.03], [0.74, 0.18], [0.8, 0.42], [0.74, 0.6], [0.69, 0.6], [0.66, 0.42], [0.6, 0.26], [0, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)), 40);
    carved.lay(kit.shell, tub, [0, 0.55, 0], { size: [0.82, 1, 1.42] }).lay(kit.gold, new THREE.TorusGeometry(0.72, 0.03, 8, 50), [0, 1.16, 0], { tip: Math.PI / 2, size: [0.82, 1.42, 1] }).lay(kit.seam, new THREE.TorusGeometry(0.79, 0.018, 6, 50), [0, 0.95, 0], { tip: Math.PI / 2, size: [0.82, 1.42, 1] });
    for (const z of [-0.5, 0.42]) carved.box(plush, 0.86, 0.14, 0.34, [0, 0.95, z]).box(plush, 0.86, 0.36, 0.1, [0, 1.14, z - 0.2], { tip: -0.14 });
    for (const z of [-0.62, 0.66]) carved.lay(kit.shell, new THREE.TorusGeometry(0.62, 0.028, 8, 30, Math.PI), [0, 1.12, z], { size: [0.94, 1.12, 1] });
    carved.lay(kit.shell, new THREE.SphereGeometry(1, 34, 12, 0, TAU, 0, 0.72), [0, 0.98, 0], { size: [0.86, 0.86, 1.36] }).lay(kit.gold, new THREE.SphereGeometry(0.07, 12, 10), [0, 1.88, 0]);
    carved.done();
    const jets = [[-0.42, -0.62], [0.42, -0.62], [-0.42, 0.62], [0.42, 0.62]].map(([x, z]) => { const one = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 26).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8dffcf', fog: false })), shine = glow('#8dffcf', 0.8, 0.5); one.position.set(x, 0.46, z); one.add(shine); cart.add(one); return one; });
    lantern.position.set(0, 1.5, 1); cart.add(lantern);
    const under = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(0.95, 1, 1.9), new THREE.MeshBasicMaterial({ color: '#0c1a10', transparent: true, opacity: 0.32, depthWrite: false })); under.position.set(0, 0.05, 0.6); under.material.polygonOffset = true; under.material.polygonOffsetFactor = -4; cart.add(under);
    scene.add(cart);


    /* ---------------- light ---------------- */

    // The last of the sun from one side, and the sky from everywhere else.
    const sun = new THREE.DirectionalLight('#ffd3a0', 3.3);
    sun.position.set(-96, 78, 52);
    scene.add(sun, new THREE.HemisphereLight('#cfe6ea', '#8a8a66', 1.9));

    if (quality.now.shadow) {
        sun.castShadow = true;
        sun.shadow.mapSize.setScalar(quality.now.shadow);
        Object.assign(sun.shadow.camera, { left: -98, right: 98, top: 74, bottom: -82, near: 1, far: 330 });
        sun.shadow.normalBias = 0.12;
        sun.shadow.bias = -0.0006;

        // Nothing that throws a shadow ever moves, so it is only worked out once.
        sun.shadow.autoUpdate = false;
        sun.shadow.needsUpdate = true;
    }


    /* ---------------- what changes ---------------- */

    let open = TRIALS.map(() => false), won = TRIALS.map(() => false), facing = -1, hover = -1, here = HUB, pace = 1.2, tall = false, wide = 1366, deep_ = 768, ride = null, height_ = 0, banked = 0, bright = 0, fresh = 3;
    const base = new THREE.Vector3(0, 40, 84), aim = new THREE.Vector3(), to = new THREE.Vector3(), towards = new THREE.Vector3(), spot = new THREE.Vector3(), q = new THREE.Vector3(), way_ = new THREE.Vector3(0, 0, 1);

    const from_ = { x: 0, z: 0, far: 1 };

    const doorstep = (i) => i === HUB ? roads[0].points[0] : track(i).at(-1);

    function where() {
        if (facing >= 0) {
            const { x, y, z, tall: up } = PLACES[facing];
            to.set(x - clamp(x * 0.24, -9, 9), y + (tall ? 14 : 9) + up * 0.5, z + (tall ? 34 : 24) + up * 0.75);
            towards.set(x + (tall ? 0 : 3), y + up * (tall ? 0.1 : 0.42), z);
            return;
        }

        // From here, wherever you have dragged it to, and however close you have come.
        to.set(from_.x, (tall ? 138 : 45) * from_.far, from_.z + (tall ? 190 : 121) * from_.far);
        towards.set(from_.x + (tall ? 0 : 1), (tall ? 10 : 6) * from_.far, from_.z + (tall ? 0 : -13 * from_.far));
    }

    where();

    return {
        scene, camera, exposure: 0.92,

        /* The ground is nothing much until its pictures are here. */
        ready: Promise.race([Promise.all(['rock', 'soil', 'leaves'].map(arrived)), new Promise((done) => { setTimeout(done, 9000); })]),

        begin(first) { facing = -1; ride = null; where(); base.copy(to); aim.copy(towards); if (first) { base.set(-10, 9, 66); aim.set(0, 14, -4); } else { base.y += 8; base.z += 8; } pace = first ? 0.42 : 1.2; cart.position.copy(doorstep(here)); },
        set(state) { open = TRIALS.map((_, i) => reachable(state, i)); won = state.won; },
        face(i) { facing = i; pace = 1.7; where(); },
        hover(i) { hover = i; },

        /* Looks further along, in pixels, and closer or further off. */
        pan(dx, dy) { if (ride) return; const k = 0.105 * from_.far * 768 / deep_ * (tall ? 1.6 : 1); from_.x = clamp(from_.x - dx * k, -74, 74); from_.z = clamp(from_.z - dy * k * 1.7, -66, 46); facing = -1; pace = 9; where(); },
        zoom(much) { if (ride) return; from_.far = clamp(from_.far * much, 0.3, 1.25); pace = 4; where(); },
        stand(i) { here = i; },
        cue(name) { if (name === 'roads') { pace = 0.5; facing = -1; where(); } },
        leave: () => discard(scene),
        resize(width, height) { wide = width; deep_ = height; tall = width / height < 0.8; camera.fov = tall ? 58 : 38; scene.fog.near = tall ? 210 : 110; scene.fog.far = tall ? 600 : 400; for (const one of [crowd, watchers]) { one.all.material.uniforms.from.value = scene.fog.near; one.all.material.uniforms.until.value = scene.fog.far; } where(); },

        /* Off it goes. You watch it from here. Gives back how long it will take, in seconds. */
        ride(i) {
            const way = [...(here === HUB ? [] : [...track(here)].reverse()), ...(i === HUB ? [] : track(i))];
            here = i;
            if (way.length < 2) return 0;

            // Corners are cut a little, so that the turn in the middle is not a jolt.
            const thin = way.filter((_, n) => n % 4 === 0 || n === way.length - 1), curve = new THREE.CatmullRomCurve3(thin), a = thin[0], b = thin.at(-1), apart = Math.hypot(a.x - b.x, a.z - b.z);
            ride = { way: curve, far: 0, takes: clamp(1.5 + curve.getLength() * 0.032, 2, 4.4) };

            // Close enough to see all of the way there, and no closer.
            facing = -1;
            Object.assign(from_, { x: clamp((a.x + b.x) / 2, -74, 74), z: clamp((a.z + b.z) / 2 + 4, -66, 46), far: clamp(apart / 92, 0.4, 0.95) });
            pace = 2.2;
            where();
            return ride.takes;
        },

        step(dt, time) {
            // The carriage, when it is going somewhere. It has never once spilt anybody's tea.
            if (ride) {
                ride.far = Math.min(1, ride.far + dt / ride.takes);
                const much = ride.far * ride.far * (3 - 2 * ride.far);
                ride.way.getPointAt(much, cart.position);
                ride.way.getTangentAt(Math.min(0.999, much), q);
                way_.lerp(q.setY(0).normalize(), 1 - Math.exp(-9 * dt)).normalize();

                // It glides. Hills come up under it slowly, and it leans into a corner.
                const yaw = Math.atan2(way_.x, way_.z), bend = Math.atan2(Math.sin(yaw - cart.rotation.y), Math.cos(yaw - cart.rotation.y)) / Math.max(dt, 0.001);
                height_ = ease(height_, cart.position.y + 0.5, 2.4, dt);
                cart.position.y = Math.max(height_, cart.position.y + 0.12);
                banked = ease(banked, clamp(-bend * 0.09, -0.16, 0.16), 3.5, dt);
                cart.rotation.set((1 - 2 * ride.far) * 0.05, yaw, banked, 'YXZ');
                if (ride.far >= 1) ride = null;
            } else { height_ = cart.position.y; banked = 0; cart.position.lerp(doorstep(here), 1 - Math.exp(-3 * dt)); cart.rotation.x = ease(cart.rotation.x, 0, 4, dt); cart.rotation.z = ease(cart.rotation.z, 0, 4, dt); }

            cart.scale.setScalar(ease(cart.scale.x, ride ? 2.5 : 1.6, 5, dt));

            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }
            camera.position.set(base.x + Math.sin(time * 0.1) * 0.8, base.y + Math.sin(time * 0.14) * 0.4, base.z);
            camera.lookAt(aim);
            camera.setViewOffset(wide, deep_, !tall ? wide * 0.03 : 0, tall && facing < 0 ? deep_ * 0.1 : 0, wide, deep_);
            camera.updateMatrixWorld();
            dome.position.copy(camera.position);
            dome.material.uniforms.time.value = time;
            for (const material of [leaves, grass, wet]) material.userData.time.value = time;
            falling.uniforms.time.value = time;

            // The pictures arrive late, and the shadows of leaves need them.
            if (fresh > 0 && picture('leaves').image) { fresh -= 1; sun.shadow.needsUpdate = quality.now.shadow > 0; }

            jets.forEach((one, i) => { one.position.y = 0.46 + Math.sin(time * 1.7 + i * 1.6) * 0.012; one.scale.setScalar(1 + (ride ? 0.35 : 0.08) * (0.5 + 0.5 * Math.sin(time * 2.4 + i))); });
            lantern.material.opacity = 0.6 + Math.sin(time * 7) * 0.05;

            walk(Math.min(dt, 0.1));
            crowd.step(time);
            watchers.step(time, 0.5 + Math.sin(time * 0.5) * 0.35);

            bright = ease(bright, 1, 1, dt);
            roads.forEach((one, i) => {
                one.much = ease(one.much, won[i] ? 1 : open[i] ? 0.8 : 0, 1.4, dt);
                one.lamps.forEach((lamp, n) => { lamp.material.opacity = Math.min(1, one.much * (0.72 + Math.sin(time * 2 + n * 1.3 + i) * 0.12) + (one.much > 0.1 && !ride && (hover === i || facing === i) ? 0.3 : 0)); lamp.scale.setScalar(2.1 + (hover === i || facing === i ? 0.9 : 0)); });
                signs[i].material.opacity = won[i] ? 0.95 : i === 4 ? 0 : 0.4 + Math.sin(time * 1.1 + i) * 0.1;
            });

            hall.position.y = 17.4 + Math.sin(time * 0.5) * 0.3;
            hall.rotation.y = time * 0.05;
            beam.rotation.z = Math.sin(time * 0.5) * 0.06;
            cocoons.forEach((one, i) => { one.scale.setScalar(1 + Math.sin(time * 1.2 + i) * 0.05); });
            watching.forEach((one, i) => { one.material.opacity = Math.max(0, Math.sin(time * 0.6 + i * 1.7)) * 0.9; });
            flags.forEach((one, i) => { one.rotation.y = Math.sin(time * 2.4 + i) * 0.35; });
            candle.material.opacity = 0.6 + Math.sin(time * 9) * 0.07;
            beacon.material.opacity = 0.5 + Math.sin(time * 1.2) * 0.1;
            glyphs.forEach((one, i) => { one.rotation.y = time * (0.12 - i * 0.05) * (i % 2 ? -1 : 1); });
            glyphs.books.rotation.y = time * 0.05;
            tower.step(time, 1);
            sails.rotation.z = time * 0.35;
            lampAt.material.opacity = 0.35 + Math.max(0, Math.sin(time * 0.9)) ** 6 * 0.6;
            spray.forEach((one, i) => { one.material.opacity = 0.3 + Math.sin(time * 2.1 + i * 2) * 0.08; });
            clouds.forEach((one, i) => { one.position.x = one.userData.x + Math.sin(time * 0.02 + i) * 6; });

            flying.step(time);

            for (const { group, tail, line, foot, up, start } of kites) {
                group.position.set(foot.x + 5 + Math.sin(time * 0.35 + start) * 1.7, foot.y + up + Math.sin(time * 0.6 + start) * 0.7, foot.z - 2 + Math.cos(time * 0.3 + start) * 1.2);
                group.rotation.set(-0.35, 0.3 + Math.sin(time * 0.4 + start) * 0.4, Math.sin(time * 0.9 + start) * 0.22);
                tail.rotation.z = Math.sin(time * 2 + start) * 0.12;
                const line_ = line.geometry.attributes.position; line_.setXYZ(0, foot.x, foot.y, foot.z); line_.setXYZ(1, group.position.x, group.position.y, group.position.z); line_.needsUpdate = true;
            }
        },

        /* Where each place is on the screen: left, top, width, height. */
        spots(width, height) {
            camera.updateMatrixWorld();

            return PLACES.map(({ x, y, z, tall: up }) => {
                const end = (dx, dy, dz) => { spot.set(x + dx, y + dy, z + dz).project(camera); return [(spot.x + 1) / 2 * width, (1 - spot.y) / 2 * height]; };
                const [left, top] = end(-4.6, up, 0), [right] = end(4.6, up, 0), [, bottom] = end(0, 0, 4);
                const half = (right - left) / 2, middle = tall ? Math.min(width - 52, Math.max(52, left + half)) : left + half;
                // A name sits above its place, and never behind the menu.
                const under = Math.max(tall ? 104 : 116, top);
                return [middle - half, under, right - left, Math.max(44, bottom - under)];
            });
        },
    };
}
