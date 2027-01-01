/* ============================================================
   What the outdoors is made of: ground with real rock and grass in it,
   trees with leaves, water, tiled roofs, and an evening sky. The pictures
   are the ones that the island on the home page already uses.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dice, drawn } from './stage.js';

const TAU = Math.PI * 2;

const fetched = {}, waiting = {};

/* Kept between places, because they are the same everywhere. */
export function picture(name, { colour = false, tile = true } = {}) {
    if (!fetched[name]) {
        let here, map = null;
        waiting[name] = new Promise((done) => { here = done; });
        map = fetched[name] = new THREE.TextureLoader().load(new URL(`../island/${name}.webp`, import.meta.url).href, here, undefined, here);
        if (colour) map.colorSpace = THREE.SRGBColorSpace;
        if (tile) map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.anisotropy = 4;
        map.userData.shared = true;
    }

    return fetched[name];
}

/* Done once a picture is here, or is not going to be. */
export const arrived = (name) => { picture(name, name === 'leaves' ? { colour: true, tile: false } : {}); return waiting[name]; };

/* ---------------- numbers that look like ground ---------------- */

const chance = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (chance(i, j) * (1 - a) + chance(i + 1, j) * a) * (1 - b) + (chance(i, j + 1) * (1 - a) + chance(i + 1, j + 1) * a) * b; };
export const rough = (x, y) => noise(x, y) * 0.53 + noise(x * 2.03 + 7, y * 2.03) * 0.27 + noise(x * 4.1, y * 4.1 + 3) * 0.13 + noise(x * 8.3 + 1, y * 8.3) * 0.07;
export const ridge = (x, y) => { let sum = 0, much = 0.55; for (let i = 0; i < 4; i++) { sum += (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2 * much; x = x * 2.07 + 11; y = y * 2.07 + 5; much *= 0.48; } return sum; };


/* ---------------- materials ---------------- */

/* Detail put on from three sides, so that nothing stretches on a cliff. */
const AROUND = `
    varying vec3 vAt, vUp;
    uniform sampler2D rockMap, soilMap;
    vec4 around(sampler2D map, vec3 p, vec3 w) {
        vec3 x = texture2D(map, p.zy).xyz, y = texture2D(map, p.xz).xyz, z = texture2D(map, p.xy).xyz;
        vec2 bx = x.xy * 2. - 1., by = y.xy * 2. - 1., bz = z.xy * 2. - 1.;
        return vec4(vec3(0., bx.y, bx.x) * w.x + vec3(by.x, 0., by.y) * w.y + vec3(bz.x, bz.y, 0.) * w.z, dot(w, vec3(x.z, y.z, z.z)));
    }
    vec3 sides(vec3 n) { vec3 w = pow(abs(n), vec3(5.)); return w / (w.x + w.y + w.z); }`;

function placed(shader) {
    shader.uniforms.rockMap = { value: picture('rock') };
    shader.uniforms.soilMap = { value: picture('soil') };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUp;').replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
            mat4 toWorld = modelMatrix * instanceMatrix;
        #else
            mat4 toWorld = modelMatrix;
        #endif
        vAt = (toWorld * vec4(transformed, 1.)).xyz;
        vUp = normalize(mat3(toWorld) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${AROUND}`);
}

/* Meadow, rock, bare earth and snow. `paths` is a picture of the whole of it from
   above: red is trodden and green is farmed. `open` is how much sky each spot has. */
export function groundSkin({ snow = 15, paths, span = 200 } = {}) {
    const skin = new THREE.MeshStandardMaterial({ roughness: 1 });

    skin.onBeforeCompile = (shader) => {
        placed(shader);
        shader.uniforms.paths = { value: paths };
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float open;\nvarying float vOpen;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpen = open;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vOpen;\nuniform sampler2D paths;')
            .replace('#include <color_fragment>', `
                vec3 up = normalize(vUp), w = sides(up);
                vec2 trod = texture2D(paths, vec2(vAt.x, -vAt.z) / ${span.toFixed(1)} + .5).rg;
                vec4 crag = around(rockMap, vAt * .06, w), chip = around(rockMap, vAt * .27 + .3, w), clod = around(soilMap, vAt * .11, w), crumb = around(soilMap, vAt * .52, w);
                vec4 mass = around(rockMap, vAt * .019 + .2, w);
                float rockH = crag.w * .42 + chip.w * .28 + mass.w * .3, soilH = clod.w * .55 + crumb.w * .45, broad = texture2D(soilMap, vAt.xz * .011).z;

                vec3 rock = mix(vec3(.23, .235, .23), vec3(.58, .57, .51), smoothstep(.05, .7, rockH));
                rock *= mix(vec3(.62, .68, .72), vec3(1.12, 1.03, .92), smoothstep(.3, .66, texture2D(rockMap, vec2((vAt.x + vAt.z) * .034, vAt.y * .008)).z));
                rock = mix(rock, mix(vec3(.04, .10, .05), vec3(.16, .27, .10), chip.w), smoothstep(.42, .7, up.y + (rockH - .5) * .7) * .8);

                vec3 turf = mix(vec3(.045, .115, .05), vec3(.21, .335, .105), soilH * .55 + broad * .55);
                turf = mix(turf, vec3(.36, .36, .12), smoothstep(.56, .78, broad + (soilH - .5) * .3) * .5);
                vec3 flower = step(.93, crumb.w * .55 + texture2D(soilMap, vAt.xz * 1.9).z * .55) * mix(vec3(.9, .8, .4), vec3(.75, .5, .8), step(.5, broad));
                turf += flower * .35;

                // Rows of something that is nearly ready.
                float furrow = sin((vAt.x * .8 + vAt.z * .6) * 7.) * .5 + .5;
                turf = mix(turf, mix(vec3(.22, .16, .06), vec3(.62, .50, .17), furrow * .7 + soilH * .4), trod.g);

                vec3 dirt = mix(vec3(.44, .5, .46), vec3(.8, .83, .76), .45 + soilH * .4), sand = mix(vec3(.42, .37, .25), vec3(.78, .70, .50), soilH);
                float track = smoothstep(.38, .62, trod.r + (soilH - .5) * .5);

                float grassy = smoothstep(.62, .80, up.y + (soilH - rockH) * .22), shore = 1. - smoothstep(-.1, .55, vAt.y + (soilH - .5) * .7);
                vec3 earth = mix(mix(turf, sand, shore * step(-3., vAt.y)), dirt, track);
                vec3 tone = mix(rock, earth, grassy);
                float white = smoothstep(${snow.toFixed(1)}, ${(snow + 5).toFixed(1)}, vAt.y + (rockH - .5) * 5.) * smoothstep(.35, .7, up.y + (rockH - .5) * .4);
                diffuseColor.rgb = mix(tone, vec3(.86, .92, .95), white);

                vec3 bend = mix(crag.xyz * 1. + chip.xyz * .7 + mass.xyz * .9, clod.xyz * .3 + crumb.xyz * .45, grassy) * (1. - white * .7);
                float hollow = mix(.55 + .45 * smoothstep(0., .4, rockH), .74 + .26 * soilH, grassy);`)
            .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(up + bend), 0.)).xyz);')
            .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nfloat open_ = vOpen * hollow;\nreflectedLight.indirectDiffuse *= open_;\nreflectedLight.directDiffuse *= mix(.6, 1., open_);');
    };

    return skin;
}

/* Stone, wood or plaster that has been outside for a while. */
export function worn(colour, { size = 0.5, bump = 0.5, stain = 0.5, moss = 0, map = null, glowing = null, more = {} } = {}) {
    const skin = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, map, ...(glowing ? { emissive: '#ffffff', emissiveMap: glowing, emissiveIntensity: 1 } : {}), ...more });

    skin.onBeforeCompile = (shader) => {
        placed(shader);
        const n = (value) => value.toFixed(3);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
                vec3 up = normalize(vUp), w = sides(up);
                vec4 old = around(rockMap, vAt * ${n(size)}, w), fine = around(rockMap, vAt * ${n(size * 4.1)} + .21, w);
                float wear = old.w * .6 + fine.w * .4;
                diffuseColor.rgb *= mix(1., .45 + 1. * wear, ${n(stain)});
                float green = ${n(moss)} * smoothstep(.4, .8, max(up.y, 0.) * .7 + (.6 - wear));
                diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.05, .11, .04), vec3(.2, .3, .09), fine.w), green);`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(old.xyz + fine.xyz * .7, 0.)).xyz * ${n(bump)});`);
    };
    skin.customProgramCacheKey = () => `worn ${size} ${bump} ${stain} ${moss}`;

    return skin;
}

/* Leaves, lit as one round tree, and moved by the wind. */
export function leafSkin(sway) {
    const time = { value: 0 }, skin = new THREE.MeshStandardMaterial({ map: picture('leaves', { colour: true, tile: false }), vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, alphaTest: 0.4 });

    skin.onBeforeCompile = (shader) => {
        shader.uniforms.time = time;
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;').replace('#include <begin_vertex>', `#include <begin_vertex>
            #ifdef USE_INSTANCING
                vec3 rootAt = instanceMatrix[3].xyz;
                float gust = sin(time * .9 + rootAt.x * .1 + rootAt.z * .07) * .6 + sin(time * 2.3 + rootAt.x * .6) * .25 + .3, reach = max(position.y, 0.) * ${sway.toFixed(3)};
                transformed.xz += gust * reach * vec2(1., .5);
            #endif`);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.24, .22, .08);');
    };
    skin.customProgramCacheKey = () => `leaf ${sway}`;
    skin.userData.time = time;

    return skin;
}


/* ---------------- shapes ---------------- */

const CELL = { branch: [0, 0.5], grass: [0, 0], fern: [0.5, 0] };

function onSheet(shape, name) {
    const uv = shape.attributes.uv, [u, v] = CELL[name];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u + 0.004 + uv.getX(i) * 0.492, v + 0.004 + uv.getY(i) * 0.492);
    return shape;
}

function shaded(shape, level) {
    const p = shape.attributes.position, list = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) list.fill(level(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
    shape.setAttribute('color', new THREE.BufferAttribute(list, 3));
    return shape;
}

/* A crown of leaves about two across, with its foot at the ground. `tall`
   makes it into a poplar. */
export function crown(cards = 30, { size = 1.5, tall = 1, low = 1.5 } = {}) {
    const parts = [], roll = dice(41 + cards), dir = new THREE.Vector3(), turn = new THREE.Quaternion(), front = new THREE.Vector3(0, 0, 1), high = low + tall * 0.95;

    for (let i = 0; i < cards; i++) {
        const y = 1 - (i + 0.5) / cards * 1.5, a = i * 2.39996, deep = i % 3 === 0 ? 0.55 : 0.8 + roll() * 0.25, lump = 0.84 + 0.34 * noise(Math.cos(a) * 1.6 + 7, y * 1.6 + 7);
        dir.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
        const card = onSheet(new THREE.PlaneGeometry(size, size), 'branch');
        turn.setFromUnitVectors(front, dir.clone().add(new THREE.Vector3(roll() - 0.5, roll() * 0.7, roll() - 0.5)).normalize());
        card.rotateZ(roll() * 6.28).applyQuaternion(turn).translate(dir.x * 1.15 * deep * lump, high + dir.y * tall * deep * lump, dir.z * 1.15 * deep * lump);
        const p = card.attributes.position, up = card.attributes.normal;
        for (let k = 0; k < p.count; k++) { const n = new THREE.Vector3(p.getX(k) / 1.15, (p.getY(k) - high) / tall + 0.3, p.getZ(k) / 1.15).normalize(); up.setXYZ(k, n.x, n.y, n.z); }
        parts.push(card);
    }

    return shaded(mergeGeometries(parts), (x, y, z) => Math.max(0.16, Math.min(1.1, 0.24 + 0.52 * Math.hypot(x / 1.15, (y - high) / tall, z / 1.15) ** 2 + 0.24 * (y - high) / tall)));
}

export function trunk(low = 1.5) {
    const limb = (x, z, y0, y1, r) => { const rod = new THREE.CylinderGeometry(r * 0.45, r, 1, 6, 3), p = rod.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5; p.setXYZ(i, p.getX(i) + x * t * t, y0 + (y1 - y0) * t, p.getZ(i) + z * t * t); } return rod; };
    const all = mergeGeometries([limb(0.1, 0.06, -0.4, low + 0.8, 0.14), limb(0.6, 0.2, low * 0.6, low + 0.9, 0.07), limb(-0.5, 0.35, low * 0.7, low + 1, 0.065)]);
    all.computeVertexNormals();
    return all;
}

export function tuft(cell, many, wide, tall, tip = 0) {
    const parts = [];
    for (let i = 0; i < many; i++) { const card = onSheet(new THREE.PlaneGeometry(wide, tall).translate(0, tall / 2, 0), cell); card.rotateX(tip).rotateY(i / many * Math.PI * (tip ? 2 : 1) + 0.3); card.attributes.normal.array.forEach((_, k, list) => { list[k] = k % 3 === 1 ? 1 : 0; }); parts.push(card); }
    return shaded(mergeGeometries(parts), (x, y) => Math.min(1.1, 0.42 + y / tall * 0.75));
}

/* A roof that sweeps up at the ends, with its ridge along x. One by one, and
   as high as `rise`. */
export function sweptRoof(rise = 0.62, out = 0.16) {
    const spots = [], maps = [], order = [], across = 10, down = 7;

    for (const side of [-1, 1]) {
        const from = spots.length / 3;
        for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) { const u = i / across * 2 - 1, v = j / down, wide = 0.5 + out, lift = 0.13 * Math.abs(u) ** 3; spots.push(u * (0.5 + out * (0.55 + v * 0.45)), rise * (1 - v) ** 1.45 + lift * (0.35 + v * 0.65) - 0.05 * v, side * v * wide); maps.push(i / across * 3, v * 1.6); }
        for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) { const n = from + j * (across + 1) + i, a = [n, n + across + 1, n + 1, n + 1, n + across + 1, n + across + 2]; order.push(...(side > 0 ? a : a.reverse())); }
    }

    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(maps, 2));
    shape.setIndex(order);
    shape.computeVertexNormals();
    return shape;
}

export const tiles = () => drawn(256, 256, (b, w, h) => {
    b.fillStyle = '#6f6f6f'; b.fillRect(0, 0, w, h);
    for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++) { const px = x * 32 + (y % 2 ? 16 : 0), py = y * 32, tone = 150 + ((x * 7 + y * 13 + 40) % 5) * 18, fade = b.createLinearGradient(0, py, 0, py + 38); fade.addColorStop(0, `rgb(${tone * 0.5}, ${tone * 0.5}, ${tone * 0.5})`); fade.addColorStop(0.75, `rgb(${tone}, ${tone}, ${tone})`); fade.addColorStop(1, `rgb(${tone * 0.7}, ${tone * 0.7}, ${tone * 0.7})`); b.fillStyle = fade; b.beginPath(); b.moveTo(px, py); b.lineTo(px + 31, py); b.lineTo(px + 31, py + 24); b.arc(px + 15.5, py + 24, 15.5, 0, Math.PI); b.fill(); }
}, { repeat: [1, 1] });


/* ---------------- the sky ---------------- */

/* Late in the day. There is a little of the green light already, a long way up. */
export function evening({ low = '#ffd9a0', middle = '#7fb8b0', high = '#1d4a63', sun = [-0.72, 0.16, -0.5] } = {}) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { time: { value: 0 }, low: { value: new THREE.Color(low) }, middle: { value: new THREE.Color(middle) }, high: { value: new THREE.Color(high) }, sun: { value: new THREE.Vector3(...sun).normalize() } },
        vertexShader: 'varying vec3 at; void main() { at = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `
            varying vec3 at; uniform float time; uniform vec3 low, middle, high, sun;
            float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
            float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
            float cloud(vec2 p) { float sum = 0., much = .5; for (int i = 0; i < 5; i++) { sum += noise(p) * much; p = p * 2.03 + 7.; much *= .5; } return sum; }
            void main() {
                float up = max(at.y, 0.), near = max(dot(at, sun), 0.);
                vec3 colour = mix(low, middle, smoothstep(.0, .22, up));
                colour = mix(colour, high, smoothstep(.16, .75, up));
                colour += vec3(1., .62, .28) * (pow(near, 6.) * .35 + pow(near, 60.) * .5) + vec3(1., .93, .75) * smoothstep(.9988, .9994, near) * 2.;

                // Clouds that get longer and flatter towards the horizon.
                vec2 way = at.xz / (at.y + .13) * .62;
                float thick = cloud(way + time * .004), above = cloud(way + sun.xz * .16 + time * .004);
                float some = smoothstep(.47, .74, thick) * smoothstep(-.02, .09, at.y) * smoothstep(1., .35, up);
                vec3 lit = mix(vec3(.46, .50, .60), vec3(1., .93, .80), clamp((thick - above) * 3.4 + .55, 0., 1.));
                lit = mix(lit, vec3(1., .74, .48), pow(near, 3.) * .7);
                colour = mix(colour, lit, some * .88);

                float round = atan(at.x, -at.z), fold = noise(vec2(round * 3.4 + time * .03, up * 1.3)) * 1.3 + noise(vec2(round * 9., 2.)) * .3;
                colour += vec3(.12, .7, .45) * smoothstep(.7, 1.2, fold) * smoothstep(.42, .7, up) * (1. - some) * .4;
                gl_FragColor = vec4(colour, 1.);
                #include <colorspace_fragment>
            }`,
    }));
    dome.renderOrder = -5;
    dome.frustumCulled = false;

    return dome;
}

/* Still water, with a moving skin on it. */
export function waterSkin(colour = '#1c7a80') {
    const time = { value: 0 }, skin = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.9 });

    skin.onBeforeCompile = (shader) => {
        placed(shader);
        shader.uniforms.time = time;
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time;').replace('#include <normal_fragment_maps>', `
            vec2 a = texture2D(soilMap, vAt.xz * .16 + vec2(time * .02, time * .013)).xy - .5, b = texture2D(soilMap, vAt.xz * .31 - vec2(time * .016, time * .024)).xy - .5;
            normal = normalize((viewMatrix * vec4(normalize(vec3((a.x + b.x) * .5, 1., (a.y + b.y) * .5)), 0.)).xyz);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat edge = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 3.);\ntotalEmissiveRadiance += mix(vec3(.10, .30, .32), vec3(.95, .74, .5), edge) * edge * .3;');
    };
    skin.userData.time = time;

    return skin;
}
