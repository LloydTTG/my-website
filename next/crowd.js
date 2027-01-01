/* ============================================================
   The people of Sagacity. They were dressed and posed once, and drawn on to
   two sheets, so that a street or a whole colosseum of them costs no more
   than a few flat cards. `crowd.webp` is for far away, `near.webp` for close.
   ============================================================ */

import * as THREE from 'three';

/* How each sheet is laid out, and how tall somebody is on their card. */
const SHEETS = {
    crowd: { file: 'crowd', across: 16, down: 4, poses: { stand: 0, cheer: 1, walk: 2 } },
    near:  { file: 'near', across: 8, down: 2, poses: { talk: 0, read: 1 } },
};

/* Who is where on the near sheet, by what they do. */
export const NEAR = { nurse: 0, matron: 1, porter: 2, scholar: 3, veiled: 4, lamp: 5, clerk: 6, reader: 7 };

/* On the far one: twelve ordinary people, three nurses, and somebody with a lamp. */
export const TOWNSFOLK = 12;

const pictures = {};

function picture(name) {
    if (!pictures[name]) {
        pictures[name] = new THREE.TextureLoader().load(new URL(`pictures/${SHEETS[name].file}.webp`, import.meta.url).href);
        pictures[name].colorSpace = THREE.SRGBColorSpace;
        pictures[name].anisotropy = 4;
        pictures[name].userData.shared = true;
    }

    return pictures[name];
}

/* A number of people. `place(i)` gives back where each one stands:
     { x, y, z, who, pose, tall, flip, tint, still }
   They always turn to face whoever is looking. */
export function people(count, place, { sheet = 'crowd', light = '#ffffff', fog = null } = {}) {
    const { across, down, poses } = SHEETS[sheet], card = new THREE.PlaneGeometry(1, 2).translate(0, 1, 0), shape = new THREE.InstancedBufferGeometry();
    shape.index = card.index;
    shape.setAttribute('position', card.attributes.position);
    shape.setAttribute('uv', card.attributes.uv);

    const spot = new Float32Array(count * 4), look = new Float32Array(count * 4), tint = new Float32Array(count * 3), colour = new THREE.Color();

    const put = (i, one) => {
        const { x = 0, y = 0, z = 0, who = 0, pose = 'stand', tall = 1.7, flip = false, still = false } = one;
        spot.set([x, y, z, tall], i * 4);
        look.set([who, poses[pose] ?? 0, flip ? -1 : 1, still ? 0 : ((i * 7919) % 1000) / 1000 + 0.001], i * 4);
        tint.set(colour.set(one.tint ?? '#ffffff').toArray(), i * 3);
    };

    for (let i = 0; i < count; i++) put(i, place(i));

    const spots = new THREE.InstancedBufferAttribute(spot, 4), looks = new THREE.InstancedBufferAttribute(look, 4), tints = new THREE.InstancedBufferAttribute(tint, 3);
    shape.setAttribute('spot', spots);
    shape.setAttribute('look', looks);
    shape.setAttribute('tint', tints);
    shape.instanceCount = count;

    const skin = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { map: { value: picture(sheet) }, time: { value: 0 }, joy: { value: 0 }, light: { value: new THREE.Color(light) }, haze: { value: new THREE.Color(fog?.color ?? '#000000') }, from: { value: fog?.near ?? 1e5 }, until: { value: fog?.far ?? 2e5 } },
        vertexShader: `
            attribute vec4 spot, look; attribute vec3 tint;
            varying vec2 at; varying vec3 shade; varying float far;
            uniform float time, joy;
            void main() {
                float walking = step(1.5, look.y) * ${sheet === 'crowd' ? '1.' : '0.'}, own = look.w * 40.;
                float row = look.y + walking * step(.5, fract(time * 1.7 + own));

                // A little life: breathing, a step, or a jump.
                float hop = look.w > 0. ? max(0., sin(time * (5. + look.w * 3.) + own)) * joy * .24 : 0.;
                if (joy > .55 && look.y < .5 && fract(own * 3.7 + time * .13) < joy * .8) row = 1.;

                at = vec2((look.x + .5 + (uv.x - .5) * look.z * .985) / ${across}., 1. - (row + 1. - uv.y * .992 - .004) / ${down}.);
                vec3 base = (modelMatrix * vec4(spot.xyz, 1.)).xyz, away = cameraPosition - base;
                vec2 facing = normalize(away.xz + vec2(1e-4));
                vec3 side = vec3(facing.y, 0., -facing.x);
                float sway = look.w > 0. ? sin(time * 1.4 + own) * .012 * uv.y : 0.;
                vec3 world = base + side * (position.x * 1.0 + sway + walking * sin(time * 10.7 + own) * .012 * uv.y) * spot.w * .54 + vec3(0., (position.y * .54 * (1. + (look.w > 0. ? sin(time * 1.8 + own) * .004 : 0.)) + hop + walking * abs(sin(time * 5.35 + own)) * .012) * spot.w, 0.);
                vec4 seen = viewMatrix * vec4(world, 1.);
                far = -seen.z;
                shade = tint;
                gl_Position = projectionMatrix * seen;
            }`,
        fragmentShader: `
            varying vec2 at; varying vec3 shade; varying float far;
            uniform sampler2D map; uniform vec3 light, haze; uniform float from, until;
            void main() {
                vec4 ink = texture2D(map, at);
                if (ink.a < .42) discard;
                vec3 colour = ink.rgb * light * shade;
                gl_FragColor = vec4(mix(colour, haze, smoothstep(from, until, far)), 1.);
                #include <colorspace_fragment>
            }`,
    });
    skin.toneMapped = false;

    const all = new THREE.Mesh(shape, skin);
    all.frustumCulled = false;

    return {
        all, put,

        /* After moving anybody. */
        moved() { spots.needsUpdate = looks.needsUpdate = tints.needsUpdate = true; },
        step(time, joy = 0) { skin.uniforms.time.value = time; skin.uniforms.joy.value = joy; },
        light(tone) { skin.uniforms.light.value.set(tone); },
    };
}
