/* ============================================================
   What Tara does to the Guardian's copy, told as a film. It has its own
   clock, its own cuts and its own camera, and the Archive lends it the room,
   the two of them, and the lamps.

   The Guardian throws writing at her: hard, straight and amber. What she
   throws back is round, and has no words in it. Wherever the two meet, the
   letters turn into petals.

   Every particle is worked out on the graphics card from four random numbers
   and the time, so the whole of it can be run from any moment.
   ============================================================ */

import * as THREE from 'three';
import { quality } from './quality.js';
import { dice, glow } from './stage.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const ramp = (a, b, t) => clamp((t - a) / (b - a)), soft = (a, b, t) => { const x = ramp(a, b, t); return x * x * (3 - 2 * x); }, late = (a, b, t) => 1 - (1 - ramp(a, b, t)) ** 3;

/* When everything happens, in seconds. It waits at ASKED until somebody has
   said what there is to say, and then it goes on from there. */
const FIRED = 4.15, HIT = 4.5, PUSH = 5.35, REACHED = 7.35, ASKED = 9.3, BURST = 10.5, OVER = 15.4;

const NOISE = `
    float h1(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float lump(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

const DOTS = `
    varying vec4 tone; varying vec3 how;
    void main() {
        vec2 at = gl_PointCoord * 2. - 1.; float c = cos(how.y), s = sin(how.y), l = 0.;
        at = mat2(c, -s, s, c) * at;
        float r = length(at);

        if (how.x < .5) l = exp(-r * r * 6.) * .7 + exp(-r * r * 50.);
        else if (how.x < 1.5) { float up = at.y * .5 + .5, wide = .62 * sin(3.1416 * pow(clamp(up, 0., 1.), .72)), side = abs(at.x) / max(wide, .001); l = smoothstep(1., .8, side) * step(0., up) * step(up, 1.) * (.5 + .5 * side + .3 * up); }
        else { vec2 cell = floor((at * .5 + .5) * vec2(3., 4.)); l = step(.4, fract(sin(dot(cell, vec2(12.98, 78.23)) + how.z * 91.7) * 43758.5)) * step(max(abs(at.x), abs(at.y)), .8); }

        l *= tone.a;
        if (l < .004) discard;
        gl_FragColor = vec4(tone.rgb * l, 1.);
    }`;

export function mercy({ scene, camera, him, tara }) {
    const all = new THREE.Group(), A = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3(), FEET = new THREE.Vector3(), HEAD = new THREE.Vector3(), lens = new THREE.Vector3(), way = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), q = new THREE.Vector3();
    const shared = { time: { value: 0 }, A: { value: A }, B: { value: B }, F: { value: F }, front: { value: 0 }, draw: { value: 0 }, fire: { value: 0 }, give: { value: 0 }, after: { value: -1 }, tall: { value: 800 }, lens: { value: lens }, feet: { value: FEET } };
    all.visible = false;
    scene.add(all);

    /* ---------------- points ---------------- */

    const size = new THREE.Vector4();
    function points(many, seed, vertex, order = 6) {
        const roll = dice(seed), shape = new THREE.BufferGeometry(), count = quality.many(many), odd = Float32Array.from({ length: count * 4 }, roll);
        shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
        shape.setAttribute('odd', new THREE.BufferAttribute(odd, 4));
        const one = new THREE.Points(shape, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared, fragmentShader: DOTS, vertexShader: `attribute vec4 odd; uniform float time, front, draw, fire, give, after, tall; uniform vec3 A, B, F, feet; varying vec4 tone; varying vec3 how;
            float hash(float n) { return fract(sin(n * 127.1) * 43758.5); }
            vec3 ball(vec2 o) { float a = o.x * 6.2832, z = o.y * 2. - 1., r = sqrt(1. - z * z); return vec3(cos(a) * r, z, sin(a) * r); }
            void put(vec3 p, float big, float most) { vec4 seen = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * seen; gl_PointSize = clamp(big * tall / max(.05, -seen.z), 1., most); }
            void main() { ${vertex} }` }));
        one.frustumCulled = false;
        one.renderOrder = order;
        one.onBeforeRender = (renderer, scene_, eye) => { renderer.getCurrentViewport(size); shared.tall.value = size.w * eye.projectionMatrix.elements[5] * 0.5; };
        all.add(one);
        return one;
    }

    // Letters come off the shelves and into the book, and then out of it again, in lines.
    points(3200, 41, `
        vec3 dir = normalize(A - B), lift = normalize(cross(cross(dir, vec3(0., 1., 0.)), dir)), over = cross(dir, lift);

        if (odd.z < .55) {
            float s = fract(odd.x + time * (.24 + odd.y * .2)), k = pow(s, 2.4), far = 4.5 + odd.w * 13.; vec3 from = ball(odd.yw) * vec3(far, far * .62, far); from.y = abs(from.y) + .5;
            float turn = (1. - k) * (2.2 + odd.y * 2.); vec3 rel = from * (1. - k); rel.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * rel.xz;
            tone = vec4(mix(vec3(.5, 1., .76), vec3(1., .74, .3), k), draw * smoothstep(0., .25, s) * smoothstep(1., .94, s) * 1.3);
            how = vec3(2., 0., floor(odd.x * 40. + time * 4.));
            put(B + rel, .1 + .08 * odd.y, 60.);
        } else {
            float s = fract(odd.x + time * (1.25 + odd.y * .5)), left = 1. - s;
            vec3 pos = mix(B, A, s) + lift * (floor(odd.y * 9.) - 4.) * .052 + over * (floor(odd.w * 5.) - 2.) * .06;
            float past = front - left, on = step(s, fire * 1.02) * step(.001, fire);

            if (past < 0.) { tone = vec4(1., .68 + .2 * odd.w, .26, on * (.75 + .25 * odd.y)); how = vec3(2., 0., floor(odd.x * 60. + time * 9.)); put(pos, .05, 34.); }
            else {
                // Past the front they have no lines to keep to.
                float away = past * 4.6 * odd.w, a = odd.y * 6.2832 + past * 7.;
                pos = mix(B, A, 1. - front) + (lift * cos(a) + over * sin(a)) * away * (.7 + odd.w) - dir * past * (.4 + fract(odd.y * 7.) * 4.6) + vec3(0., away * .35, 0.);
                tone = vec4(mix(vec3(1., .26, .34), vec3(1., .66, .5), odd.w), on * smoothstep(.62, .0, past) * .8);
                how = vec3(1., time * (2. + odd.x * 4.) + odd.x * 30., 0.);
                put(pos, .085 + .07 * odd.w, 60.);
            }
        }`);

    // What she gathers. It comes from all round her, and it stays in her hands.
    points(900, 17, `
        float s = fract(odd.x + time * (.35 + odd.y * .35)), k = s * s, a = odd.w * 6.2832 + k * 5.;
        vec3 rel = ball(odd.yz) * (1. - k) * (1.1 + odd.w * 1.5); rel.xz = mat2(cos(k * 4.), -sin(k * 4.), sin(k * 4.), cos(k * 4.)) * rel.xz;
        float kind = step(.55, odd.z);
        tone = vec4(mix(vec3(1., .46, .42), vec3(1., .85, .6), odd.w), give * (1. - smoothstep(.1, .9, front)) * smoothstep(0., .3, s) * smoothstep(1., .9, s));
        how = vec3(kind, time * 2. + odd.x * 40., 0.);
        put(A + rel, kind > .5 ? .05 + .04 * odd.w : .035, 46.);`);

    // Where the two of them meet, things fly off.
    points(1300, 73, `
        float life = fract(odd.x + time * (1.1 + odd.y)), a = odd.w * 6.2832, out_ = life * (.5 + odd.z * 2.3); vec3 dir = normalize(B - A), lift = normalize(cross(cross(dir, vec3(0., 1., 0.)), dir)), over = cross(dir, lift);
        vec3 pos = F + (lift * cos(a) + over * sin(a)) * out_ + dir * (odd.y - .65) * out_ * .9 + vec3(0., -life * life * .7, 0.);
        float on = step(.001, fire) * step(.98, fire) * (1. - smoothstep(.93, 1., front)), kind = step(.7, odd.z);
        tone = vec4(mix(vec3(1., .8, .42), vec3(1., .5, .5), step(.45, odd.y)), on * (1. - life) * 1.25);
        how = vec3(kind, time * 5. + odd.x * 20., 0.);
        put(pos, kind > .5 ? .06 : .05 * (1. - life * .6), 60.);`, 8);

    // It comes apart: a spiral of light that goes up, and keeps going.
    points(3600, 29, `
        float t = max(0., after - odd.x * .9), a = odd.y * 6.2832 + t * (2.6 - t * .28) * (.6 + odd.w * .7), y0 = .2 + odd.z * 3.5, r = .2 + odd.w * .5 + (1. - exp(-t * 1.1)) * (1. + odd.w * 4.2);
        vec3 pos = feet + vec3(cos(a) * r, y0 + (1. - exp(-t * .55)) * (2. + odd.x * 11.), sin(a) * r);
        float kind = hash(odd.x * 9.1 + odd.z), k = kind < .34 ? 2. : kind < .6 ? 1. : 0.;
        tone = vec4(mix(mix(vec3(1., .42, .46), vec3(1., .84, .6), odd.w), vec3(.6, 1., .82), step(1.5, k) * .8), step(.001, t) * smoothstep(0., .12, t) * (1. - smoothstep(2.1, 4.6, t + odd.z)) * (.6 + .4 * sin(time * 8. + odd.x * 70.)));
        how = vec3(k, k > 1.5 ? 0. : time * 3. + odd.x * 30., floor(odd.x * 40. + time * 3.));
        put(pos, k > .5 ? .09 + .05 * odd.w : .05 + .06 * odd.w, 70.);`, 8);

    /* ---------------- bands of light ---------------- */

    /* A strip that always faces you. `path` says where the middle of it is, from
       0 to 1, and `paint` what is on it. */
    function band(path, paint, { across = 0.2, long = 90, own = {}, order = 7 } = {}) {
        const one = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, long, 1), new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...shared, ...own },
            vertexShader: `uniform float time, front, fire, give, after; uniform vec3 A, B, F, lens, feet; varying vec2 on; ${Object.keys(own).map((name) => `uniform float ${name};`).join(' ')}
                vec3 path(float u) { vec3 dir = normalize(B - A), lift = normalize(cross(cross(dir, vec3(0., 1., 0.)), dir)), over = cross(dir, lift); ${path} }
                void main() { float u = position.x + .5; on = vec2(u, position.y * 2.); vec3 p = path(u), along = path(min(1., u + .01)) - path(max(0., u - .01)), flat_ = normalize(cross(along, lens - p)); gl_Position = projectionMatrix * viewMatrix * vec4(p + flat_ * position.y * ${across.toFixed(3)}, 1.); }`,
            fragmentShader: `uniform float time, front, fire, give, after; varying vec2 on; ${Object.keys(own).map((name) => `uniform float ${name};`).join(' ')} void main() { vec4 c = vec4(0.); ${paint} if (c.a < .004) discard; gl_FragColor = vec4(c.rgb * c.a, 1.); }`,
        }));
        one.frustumCulled = false;
        one.renderOrder = order;
        all.add(one);
        return one;
    }

    // The verdict. Ruled lines, and not one of them is crooked.
    band('return mix(B, F, u);', `
        float rows = abs(fract(on.y * 4.5) - .5) * 2., row = floor(on.y * 4.5), dash = step(.28, fract(on.x * (7. + row) - time * 3.4 + row * .37)), core = exp(-on.y * on.y * 5.);
        float seen = step(on.x, max(.001, fire * 1.05)) * step(.001, fire) * (1. - smoothstep(.94, 1., front));
        c = vec4(mix(vec3(1., .62, .2), vec3(1., .95, .75), core), (smoothstep(.45, .8, rows) * dash * .8 + core * .5) * smoothstep(1., .86, abs(on.y)) * seen);`, { across: 0.52 });
    band('return mix(B, F, u);', 'c = vec4(1., .58, .2, exp(-on.y * on.y * 4.) * .34 * step(on.x, max(.001, fire * 1.05)) * step(.001, fire) * (1. - smoothstep(.94, 1., front)));', { across: 1.7, order: 5 });

    // And the answer, which goes round it on the way.
    for (let i = 0; i < 6; i++) band(`
        float turn = u * 9. * (.5 + front) - time * 3.2 + start, r = (.1 + .34 * sin(3.1416 * min(1., u * 1.02))) * (.7 + .3 * sin(time * 2. + start * 3.)) * smoothstep(0., .1, u) * (1. + .5 * smoothstep(.85, 1., u));
        return mix(A, F, u) + (lift * cos(turn) + over * sin(turn)) * r;`, `
        float flow = .55 + .45 * sin(on.x * 22. - time * 9. + start * 2.), edge = exp(-on.y * on.y * 3.5);
        c = vec4(mix(mix(vec3(1., .2, .3), vec3(1., .6, .28), .5 + .5 * sin(start * 2.3)), vec3(1., .92, .84), pow(edge, 9.) * .6), edge * flow * smoothstep(0., .05, on.x) * smoothstep(1., .94, on.x) * give * step(.03, front) * (1. - smoothstep(0., .5, after)) * .95);`, { across: 0.17 + (i % 3) * 0.07, own: { start: { value: i / 6 * TAU } } });

    // When it has got there, it goes round and round, from the floor to over its head.
    for (let i = 0; i < 4; i++) band(`
        float turn = u * 12. + time * (1.5 + start * .1) + start * 1.57, h = mix(.05, 4.1, u), r = (.75 + .35 * sin(u * 6. + time + start)) * mix(2.6, 1., smoothstep(0., 1., wrap)) + max(0., after) * 2.6;
        return feet + vec3(cos(turn) * r, h + max(0., after) * (1. + u * 3.), sin(turn) * r);`, `
        float edge = exp(-on.y * on.y * 3.5); c = vec4(mix(vec3(1., .26, .34), vec3(1., .66, .36), .5 + .5 * sin(on.x * 9. + start)), edge * wrap * smoothstep(0., .1, on.x) * smoothstep(1., .85, on.x) * (.55 + .45 * sin(on.x * 30. - time * 7.)) * (1. - smoothstep(.2, 1.3, after)));`, { across: 0.24, long: 160, own: { start: { value: i }, wrap: (shared.wrap ??= { value: 0 }) } });

    /* ---------------- petals you could pick up ---------------- */

    const petal = new THREE.PlaneGeometry(1, 1, 4, 5), spots = petal.attributes.position;
    for (let i = 0; i < spots.count; i++) { const v = spots.getY(i) + 0.5, wide = Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.05) ** 0.74) * 0.74, x = spots.getX(i) * 2; spots.setXYZ(i, x * wide * 0.5, v - 0.5, 0.26 * x * x * wide + 0.34 * (v - 0.4) ** 2); }

    const many = quality.many(900), falling = new THREE.InstancedBufferGeometry(), roll = dice(8);
    falling.index = petal.index;
    falling.setAttribute('position', spots);
    falling.setAttribute('uv', petal.attributes.uv);
    falling.setAttribute('odd', new THREE.InstancedBufferAttribute(Float32Array.from({ length: many * 4 }, roll), 4));
    falling.instanceCount = many;

    const petals = new THREE.Mesh(falling, new THREE.ShaderMaterial({
        side: THREE.DoubleSide, transparent: true, uniforms: shared,
        vertexShader: `attribute vec4 odd; uniform float time, after; uniform vec3 feet; varying vec3 dye; varying float shade, seen;
            mat3 spin(vec3 a) { vec3 s = sin(a), c = cos(a); return mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x) * mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.); }
            void main() {
                float t = max(0., after - odd.x * .55), far = odd.w * odd.w, a = odd.y * 6.2832 + t * (1.5 - .14 * t) * (1.2 - far * .6), rise = (1. - exp(-t * 1.25)) * (1.2 + odd.x * 6.4);
                // Up with everything else, and then down on all of you for a long time.
                float y = .3 + odd.z * 3.2 + rise - max(0., t - 1.3 - odd.x) * (.42 + odd.y * .34), r = .15 + odd.w * .4 + (1. - exp(-t * .9)) * (1. + far * 8.5);
                vec3 p = feet + vec3(cos(a) * r, max(.035 + odd.z * .02, y), sin(a) * r), sway = vec3(sin(time * 1.1 + odd.x * 40.), 0., cos(time * .9 + odd.y * 50.)) * .28 * smoothstep(1., 3., t) * step(.06, y);
                mat3 m = spin(y > .05 ? vec3(time * (.8 + odd.y * 1.7) + odd.x * 9., time * (.5 + odd.z) + odd.y * 20., time * .7 * odd.w + odd.z * 30.) : vec3(1.5708, odd.y * 20., 0.));
                vec3 at = m * (position * (.11 + odd.w * .13)) + p + sway, n = m * vec3(0., 0., 1.);
                shade = .5 + .5 * abs(dot(n, normalize(vec3(.5, .8, .4))));
                dye = mix(mix(vec3(1., .20, .29), vec3(1., .47, .42), odd.z), vec3(1., .84, .72), step(.74, odd.x)) * mix(1.1, 1.9, uv.y);
                seen = step(.001, t) * smoothstep(0., .1, t) * (1. - smoothstep(11., 15., after + odd.y * 2.));
                gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
            }`,
        fragmentShader: 'varying vec3 dye; varying float shade, seen; void main() { if (seen < .02) discard; gl_FragColor = vec4(dye * shade, seen); }',
    }));
    petals.frustumCulled = false;
    petals.visible = false;
    scene.add(petals);

    /* ---------------- light ---------------- */

    const core = glow('#ffe9dc', 1, 0), bloom = glow('#ff8f86', 1, 0), streak = glow('#ffd2ba', 1, 0), heart = glow('#ffb09c', 1, 0), book = glow('#ffc76a', 1, 0), lamp = new THREE.PointLight('#ff9a84', 0, 16, 1.2), amber = new THREE.PointLight('#ffb44a', 0, 14, 1.2);
    for (const one of [core, bloom, streak, heart, book]) { one.renderOrder = 9; all.add(one); }
    all.add(lamp, amber);

    const ring = new THREE.Mesh(new THREE.CircleGeometry(34, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared,
        vertexShader: 'varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec2 at; uniform float time, after, draw, give;
            void main() {
                float r = length(at), a = atan(at.y, at.x), t = max(0., after), go = 11. * (1. - exp(-t * .55)) * 2.4, l = 0.;
                for (int i = 0; i < 3; i++) { float k = go - float(i) * 1.5; l += exp(-pow((r - k) * (3.4 - float(i)), 2.)) * step(.01, k) * (1. - float(i) * .25); }
                float petal = abs(sin(a * 6. + sin(r * 1.2) * .6)), flower = smoothstep(.1, 0., abs(r - (1.1 + petal * 1.3) * min(1., t * 2.4))) * exp(-t * .7);
                gl_FragColor = vec4((mix(vec3(1., .45, .42), vec3(.5, 1., .76), smoothstep(3., 20., r)) * l * exp(-t * .55) * 1.5 + vec3(1., .7, .5) * flower) * step(.001, t), 1.);
            }`,
    }));
    ring.position.y = 0.035;
    ring.renderOrder = 3;
    all.add(ring);

    // And then all of the shelves, one floor after another.
    const walls = new THREE.Mesh(new THREE.CylinderGeometry(39, 39, 60, 96, 1, true), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: shared,
        vertexShader: 'varying vec2 at; void main() { at = vec2(uv.x, position.y + 30.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec2 at; uniform float time, after; ${NOISE}
            void main() {
                float t = max(0., after - .7), go = t * 8.5, l = exp(-pow((at.y - go) * .3, 2.)) + .5 * step(at.y, go) * exp(-(go - at.y) * .09);
                float leaves = smoothstep(.56, .8, lump(vec3(at.x * 190., at.y * .9, time * .4)));
                gl_FragColor = vec4(mix(vec3(1., .42, .36), vec3(1., .74, .42), leaves) * l * (.3 + .9 * leaves) * exp(-t * .36) * step(.001, t) * 1.25, 1.);
            }`,
    }));
    walls.position.y = 30;
    walls.renderOrder = 2;
    all.add(walls);

    const corners = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 at; void main() { gl_FragColor = vec4(0., .018, .02, smoothstep(.45, 1.9, dot(at, at)) * .82); }' }));
    corners.frustumCulled = false;
    corners.renderOrder = 49;
    all.add(corners);

    // A moment when there is nothing else to see. It sits in front of the camera.
    const white = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { much: { value: 0 }, hue: { value: new THREE.Color('#ffd9c8') } }, vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 at; uniform float much; uniform vec3 hue; void main() { gl_FragColor = vec4(hue * much * (1. - .35 * dot(at, at) * .5), 1.); }' }));
    white.frustumCulled = false;
    white.renderOrder = 50;
    all.add(white);

    /* ---------------- coming apart ---------------- */

    const undone = { value: 0 }, middle = { value: new THREE.Vector3() };
    let ready = false;

    /* Everything it is made of learns how to let go, from the heart outwards. */
    function prepare() {
        // It may still be on its way here.
        if (ready || !him.bloom) return;
        ready = true;
        const met = new Set();

        him.group.traverse((part) => {
            for (const skin of part.material ? [].concat(part.material) : []) {
                // A lot of it is cut from the same cloth.
                if (met.has(skin)) continue;
                met.add(skin);

                if (part.isSprite || (skin.isShaderMaterial && !skin.isMToonMaterial)) { if (skin.opacity) (fading ??= []).push([skin, skin.opacity]); continue; }

                const before = skin.onBeforeCompile, key = skin.customProgramCacheKey;
                skin.onBeforeCompile = (shader, renderer) => {
                    before.call(skin, shader, renderer);
                    Object.assign(shader.uniforms, { undone, middle });
                    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vPlace;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n  vPlace = (modelMatrix * vec4(transformed, 1.)).xyz;');
                    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying vec3 vPlace; uniform float undone; uniform vec3 middle;\n${NOISE}\nvoid main() {\n  float left_ = length((vPlace - middle) * vec3(1., .62, 1.)) * .42 + lump(vPlace * 7.) * .5 + lump(vPlace * 19.) * .2 - undone * 2.3;\n  if (undone > .001 && left_ < 0.) discard;\n`);
                    const end = shader.fragmentShader.lastIndexOf('}');
                    shader.fragmentShader = `${shader.fragmentShader.slice(0, end)}\n  if (undone > .001) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1., .72, .56) * 1.25, smoothstep(.16, .02, left_));\n}`;
                };
                skin.customProgramCacheKey = () => `${key.call(skin)},undone`;
                skin.needsUpdate = true;
            }
        });
    }
    let fading = null;

    /* ---------------- the camera ---------------- */

    /* Each shot: when it starts, and where the camera is, what it looks at, how
       wide it is, and how far over, for any moment in it (0 to 1). */
    const at = (out, x, y, z) => out.set(x, y, z);
    const SHOTS = [
        // Small, and very large.
        [0, (k, P, L) => { at(P, mix(7.9, 6.9, k), mix(0.75, 0.95, k), mix(2.1, 1.3, k)); at(L, -0.95, mix(2.1, 2.3, k), -0.35); return [47, mix(0.05, 0.02, k)]; }],
        // What she has in her hands.
        [2.1, (k, P, L) => { P.copy(A).addScaledVector(way, mix(1.5, 1.05, k)).addScaledVector(side, mix(0.75, 0.5, k)); P.y = mix(1.02, 1.16, k); L.copy(A).addScaledVector(way, -0.38); L.y = mix(1.13, 1.2, k); return [34, -0.04]; }],
        // From behind her: it is coming this way.
        [3.75, (k, P, L) => { P.copy(A).addScaledVector(way, mix(-2.5, -2.9, k)).addScaledVector(side, 0.85); P.y = mix(0.8, 0.9, k); L.copy(B); L.y -= 0.75; return [mix(50, 56, k), 0.03]; }],
        // Along the side of it, going with whoever is winning.
        [4.85, (k, P, L) => { const go = soft(0.12, 0.95, k); P.copy(A).lerp(B, mix(0.2, 0.5, go)).addScaledVector(side, mix(5.2, 5.9, go)); P.y = mix(1, 1.4, go); L.copy(A).lerp(B, mix(0.28, 0.56, go)); L.y = mix(1.55, 2.35, go); return [mix(38, 47, go), mix(-0.03, 0.025, k)]; }],
        // It has never had one of these before.
        [REACHED + 0.15, (k, P, L) => { at(P, HEAD.x + mix(1.1, 0.8, k), HEAD.y - 0.5, HEAD.z + mix(3, 2.5, k)); at(L, HEAD.x + 0.02, HEAD.y + 0.42, HEAD.z); return [mix(37, 34, k), mix(0.05, 0.02, k)]; }],
        // All of it, from low down, and then from above.
        [ASKED, (k, P, L) => { at(P, mix(7.2, 6.5, k), 0.7, mix(1.9, 1.5, k)); at(L, -0.7, 2.45, -0.8); return [48, -0.02]; }],
        [BURST + 0.12, (k, P, L) => { const go = late(0, 1, k); at(P, mix(6.5, 4.4, go), mix(0.8, 5.9, go), mix(1.5, 8.6, go)); at(L, -0.5, mix(2.4, 2.9, go), mix(-1, -1.9, go)); return [mix(50, 54, go), mix(0, 0.04, k)]; }],
        // And then only her.
        [13.4, (k, P, L) => { P.copy(A).addScaledVector(way, mix(-2.1, -2.5, k)).addScaledVector(side, 0.5); P.y = 0.95; L.copy(A).addScaledVector(way, 2.4); L.y = 1.75; return [44, 0]; }],
    ];

    let t = -1, holding = true, came = false, fov = 50, rushed = false;
    const shake = { much: 0 };
    const start = new THREE.Vector3(), walked = new THREE.Vector3();

    /* There are about forty of it, so the next one has to be whole. */
    function mend() {
        undone.value = 0;
        all.visible = false;
        him.acts = null;
        him.bloom?.(0, 0);
        fading?.forEach(([skin, much]) => { if (!skin.isShaderMaterial) skin.opacity = much; });
        tara.wind?.(0);
    }

    return {
        /* Nobody who would rather things kept still has to watch this. */
        quiet: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
        get on() { return t >= 0 && t < OVER; },
        get time() { return t; },
        get over() { return t >= OVER; },

        begin() { prepare(); t = 0; holding = true; came = rushed = false; start.copy(tara.group.position); undone.value = 0; petals.visible = false; },
        go() { holding = false; if (t >= 0 && t < ASKED - 0.05) t = ASKED - 0.05; },
        stop() { t = -1; mend(); petals.visible = false; camera.up.set(0, 1, 0); },
        /* Straight to the end, with the petals still coming down. */
        cut() { if (t < 0) return; t = Math.max(t, OVER); mend(); if (shared.after.value < 2) { petals.visible = true; rushed = true; } },

        /* How lit the lamps on one of the floors are. */
        lamps: (floor) => { const since = t - BURST - 0.25 - floor * 0.22; return t < 0 || since < 0 ? 0 : Math.min(1, since * 3) * Math.exp(-Math.max(0, since - 2.2) * 0.9); },

        step(dt, time, sounds) {
            if (t < 0) return;

            const was = t, slow = t > HIT && t < HIT + 0.5 ? 0.42 : 1;
            t += Math.min(dt, 0.25) * slow;
            if (holding && t > ASKED - 0.02) t = ASKED - 0.02;
            const hits = (when) => was < when && t >= when;

            if (hits(0.15)) sounds?.('verdict');
            if (hits(2.15)) sounds?.('hearth');
            if (hits(HIT)) { sounds?.('clash'); shake.much = 1; }
            if (hits(REACHED)) { sounds?.('bloom'); shake.much = 0.35; }
            if (hits(BURST)) { sounds?.('burst'); shake.much = 0.8; }

            // Afterwards there is only the floor to cover.
            shared.time.value = time;
            shared.after.value = t < BURST ? (t > BURST - 0.9 ? 0 : -1) : rushed && t >= OVER ? Math.max(3.4, t - BURST) : t - BURST;
            petals.visible = t >= BURST && shared.after.value < 17;
            if (t >= OVER) { if (all.visible) mend(); if (!petals.visible) t = -1; return; }

            /* ---- where everybody is ---- */

            all.visible = true;
            prepare();
            way.copy(him.group.position).sub(start).setY(0).normalize();
            side.crossVectors(way, up).normalize();

            const forward = soft(PUSH + 0.1, REACHED - 0.3, t) * 1.25;
            walked.copy(start).addScaledVector(way, forward);
            tara.group.position.x = walked.x; tara.group.position.z = walked.z;
            tara.group.rotation.set(0, Math.atan2(way.x, way.z), 0);
            const pose = t < 3.95 ? 'heart' : t < ASKED + 0.9 ? 'cast' : t < 13.2 ? 'heart' : 'stand';
            tara.pose(pose);

            FEET.copy(him.group.position).setY(0);
            A.copy(tara.group.position).addScaledVector(way, t < 4 ? 0.3 : 0.5); A.y = t < 4 ? 1.06 : mix(1.06, 1.2, ramp(4, 4.3, t));
            B.copy(him.group.position).addScaledVector(way, -0.95); B.y = 3.02;
            HEAD.copy(him.group.position); HEAD.y = 3.98;
            middle.value.copy(him.group.position).setY(2.5);

            const fire = ramp(FIRED, HIT, t) * (1 - ramp(REACHED - 0.1, REACHED + 0.25, t)), front = t < HIT ? 0 : 0.07 + 0.03 * Math.sin(t * 26) * (1 - ramp(PUSH, PUSH + 0.3, t)) + 0.93 * ramp(PUSH, REACHED, t) ** 1.9;
            shared.draw.value = soft(0.1, 1.3, t) * (1 - soft(4.6, 5.6, t));
            shared.fire.value = fire;
            shared.front.value = Math.min(1, front);
            shared.give.value = soft(2, 3.2, t) * (1 - soft(ASKED + 0.3, BURST, t));
            shared.wrap.value = soft(REACHED - 0.35, REACHED + 0.9, t);
            F.copy(A).lerp(B, Math.min(1, front));

            /* ---- the Guardian ---- */

            him.acts = { raise: soft(0.2, 1.5, t) * (1 - soft(REACHED - 0.2, REACHED + 1, t)), open: soft(ASKED + 0.1, BURST, t), tilt: soft(REACHED + 0.4, REACHED + 1.5, t) * 0.2, shiver: fire * 0.012 };
            him.bloom?.(soft(REACHED + 0.15, REACHED + 1.9, t), soft(REACHED, REACHED + 0.8, t) * (1 - soft(ASKED + 0.3, BURST, t)));
            undone.value = t < ASKED ? 0 : soft(ASKED + 0.35, BURST + 0.55, t) * 1.02;
            fading?.forEach(([skin, much]) => { if (skin.isShaderMaterial) return; skin.transparent = true; skin.opacity = much * (1 - soft(ASKED + 0.3, BURST, t)); });
            him.group.visible = t < BURST + 0.6;

            /* ---- the wind ---- */

            const gust = soft(0.3, 1.4, t) * (1 - soft(5.8, 7, t)) * (0.75 + 0.25 * Math.sin(time * 9)) + (t > HIT ? Math.exp(-(t - HIT) * 3) * 0.9 : 0) + (t > BURST ? Math.exp(-(t - BURST) * 1.1) * 1.6 : 0);
            tara.wind?.(gust, way);

            /* ---- light ---- */

            const met = t > HIT && t < REACHED + 0.1 ? 1 : 0, beat = 1 + Math.sin(time * 31) * 0.09 + Math.sin(time * 47) * 0.06, flash = t > HIT ? Math.exp(-(t - HIT) * 7) : 0, ends = t > BURST - 0.25 ? (t < BURST ? ramp(BURST - 0.25, BURST, t) : Math.exp(-(t - BURST) * 2.1)) : 0;
            core.position.copy(F); bloom.position.copy(F); streak.position.copy(F);
            core.scale.setScalar(met * (0.75 + front * 0.5) * beat + flash * 1.1); core.material.opacity = met * 0.95;
            bloom.scale.setScalar(met * (2.7 + front * 1.6) * beat + flash * 3.4); bloom.material.opacity = met * 0.6;
            streak.scale.set(met * 9 * beat + flash * 16, met * 0.1 + flash * 0.12, 1); streak.material.opacity = met * 0.7;

            const warm = shared.give.value * (t < 4.2 ? 1 : 0.5);
            heart.position.copy(A); heart.scale.setScalar((0.35 + soft(2.2, 3.9, t) * 0.4) * beat); heart.material.opacity = warm * 0.75;
            book.position.copy(B); book.scale.setScalar((0.5 + shared.draw.value * 2.1) * beat); book.material.opacity = Math.max(shared.draw.value * 0.75, fire * 0.5);

            if (t >= BURST - 0.25) { core.position.copy(FEET).setY(2.2); bloom.position.copy(core.position); core.scale.setScalar(1 + ends * 7); core.material.opacity = ends; bloom.scale.set(3 + ends * 9, 4 + ends * 22, 1); bloom.material.opacity = ends * 0.8; }

            lamp.position.copy(t < HIT ? A : t < ASKED ? F : FEET).addScaledVector(side, 0.5); if (t >= ASKED) lamp.position.y = 2.4; else if (t < 4) lamp.position.addScaledVector(way, 0.45).setY(0.7);
            lamp.intensity = warm * 0.7 * soft(2, 3.4, t) + met * (t < REACHED + 0.1 ? 12 : 0) * beat + flash * 22 + (t > REACHED ? (t < ASKED ? 2.2 : 9) * (1 - ramp(BURST + 1, BURST + 3, t)) : 0) + ends * 70;
            amber.position.copy(B); amber.intensity = shared.draw.value * 8 + fire * 9 * beat;
            white.material.uniforms.much.value = flash * 0.22 + (t > BURST - 0.12 ? (t < BURST ? ramp(BURST - 0.12, BURST, t) : Math.exp(-(t - BURST) * 3.6)) : 0) * 0.95;
            white.visible = white.material.uniforms.much.value > 0.004;
            shake.much = Math.max(met * 0.16, shake.much * Math.exp(-dt * 3.4));
        },

        /* Takes the camera over, if the film is on. Gives back whether it did. */
        shoot(time, wide, high) {
            if (t < 0 || t >= OVER) { if (came) { came = false; camera.up.set(0, 1, 0); } return false; }

            came = true;
            let n = 0;
            while (n < SHOTS.length - 1 && t >= SHOTS[n + 1][0]) n += 1;
            const from = SHOTS[n][0], until = SHOTS[n + 1]?.[0] ?? OVER, k = clamp((t - from) / (until - from)), [angle, over] = SHOTS[n][1](k, p, q);

            // Somebody is holding it, and they can feel all of this.
            const still_ = n === 4 ? 0.5 : 1, jolt = shake.much * 0.07;
            camera.position.set(p.x + Math.sin(time * 0.9) * 0.025 * still_ + Math.sin(time * 43) * jolt, p.y + Math.sin(time * 1.15 + 2) * 0.02 * still_ + Math.sin(time * 57) * jolt, p.z + Math.cos(time * 0.8) * 0.025 * still_);
            const roll_ = over + Math.sin(time * 0.6) * 0.006 + Math.sin(time * 39) * shake.much * 0.008;
            way.copy(q).sub(camera.position).normalize();
            camera.up.copy(up).applyAxisAngle(way, roll_);
            camera.lookAt(q);

            // On a tall screen, far enough back for both of them. The black at the
            // top and the bottom takes some of it as well.
            const shape = wide / high, fit = (n === 1 || n === 4 ? Math.max(1, 0.72 / shape) : Math.max(1, 1.25 / shape)) * (n === 4 ? 1.36 : 1.1);
            fov = Math.min(96, 2 * Math.atan(Math.tan(angle * Math.PI / 360) * fit) * 180 / Math.PI);
            camera.fov = fov;
            camera.clearViewOffset();
            camera.updateProjectionMatrix();
            camera.updateMatrixWorld();
            lens.copy(camera.position);
            return true;
        },

        /* Where the camera was left, and what it was looking at. */
        last(position, aim) { position.copy(camera.position); camera.getWorldDirection(aim).multiplyScalar(5).add(camera.position); },

        /* Whether the part that goes with one of the cues has been seen. It speaks
           as soon as you can see its face. */
        seen: (name) => t < 0 || t >= (name === 'spell' ? REACHED + 0.55 : OVER),
    };
}
