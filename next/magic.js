/* ============================================================
   Everything that floats, glows or is thrown. What is always in the air of
   the Archive, what Tara does to somebody who has never had a feeling, what
   she puts between you and the Ink, and the Ink, when there is enough of it
   to stand in front of.

   All of it is worked out on the graphics card. A particle here costs almost
   nothing, so there can be a lot of them.
   ============================================================ */

import * as THREE from 'three';
import { quality } from './quality.js';
import { dice, glow } from './stage.js';

/* What one of them looks like: a dot, a star, a petal, or a letter that
   nobody can read. `kind` is which, and `at` goes from -1 to 1. */
const LOOKS = `
    float shape(float kind, vec2 at, float spin, float odd) {
        float c = cos(spin), s = sin(spin);
        at = mat2(c, -s, s, c) * at;
        float r = length(at);

        if (kind < .5) return exp(-r * r * 7.) * .75 + exp(-r * r * 60.) * .9;
        if (kind < 1.5) return (exp(-abs(at.x) * 30.) * exp(-abs(at.y) * 4.2) + exp(-abs(at.y) * 30.) * exp(-abs(at.x) * 4.2)) * smoothstep(1., .5, r) + exp(-r * r * 46.);
        if (kind < 2.5) {
            // Wide at one end, and folded down the middle.
            float up = at.y * .5 + .5, wide = .62 * sin(3.1416 * pow(clamp(up, 0., 1.), .72)), side = abs(at.x) / max(wide, .001);
            return smoothstep(1., .82, side) * step(0., up) * step(up, 1.) * (.55 + .45 * smoothstep(0., .5, side) + .3 * up);
        }

        vec2 cell = floor((at * .5 + .5) * vec2(3., 4.));
        float on = step(.42, fract(sin(dot(cell, vec2(12.98, 78.23)) + odd * 91.7) * 43758.5)), edge = max(abs(at.x), abs(at.y));
        return on * step(edge, .78) * .8;
    }`;

const BITS = `uniform float much; varying vec4 tone; varying vec3 how; ${LOOKS}
    void main() { float light = shape(how.x, gl_PointCoord * 2. - 1., how.y, how.z) * tone.a * much; if (light < .004) discard; gl_FragColor = vec4(tone.rgb * light, 1.); }`;

/* A lot of points, each of which knows four random numbers about itself. */
function points(many, seed, uniforms, vertex, { fragment = BITS, blending = THREE.AdditiveBlending, order = 4 } = {}) {
    const roll = dice(seed), shape = new THREE.BufferGeometry(), odd = new Float32Array(many * 4);
    for (let i = 0; i < odd.length; i++) odd[i] = roll();
    shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(many * 3), 3));
    shape.setAttribute('odd', new THREE.BufferAttribute(odd, 4));

    const skin = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: { time: { value: 0 }, much: { value: 0 }, tall: { value: 800 }, ...uniforms }, vertexShader: `attribute vec4 odd; uniform float time, tall; varying vec4 tone; varying vec3 how; float hash(float n) { return fract(sin(n * 127.1) * 43758.5); }\n${vertex}`, fragmentShader: fragment });
    const all = new THREE.Points(shape, skin), size = new THREE.Vector4();
    all.frustumCulled = false;
    all.renderOrder = order;

    // However big the picture is, they are the same size in it.
    all.onBeforeRender = (renderer, scene, camera) => { renderer.getCurrentViewport(size); skin.uniforms.tall.value = size.w * camera.projectionMatrix.elements[5] * 0.5; };
    return all;
}

const END = (size, most) => `vec4 seen = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * seen; gl_PointSize = clamp(${size} * tall / max(.05, -seen.z), 1., ${most}.);`;

const set = (one, name, value) => { one.material.uniforms[name].value = value; };


/* ---------------- what is in the air ---------------- */

/* It fills a drum of air: `wide` is how far out it goes, `tall` how high, and
   it goes up at `rise` metres a second. `size` is in metres. */
export function air({ many = 1000, seed = 5, wide = 16, tall = 26, middle = [0, 0, 0], rise = 0.4, size = 0.07, hollow = 0, letters = 0.16 } = {}) {
    const all = points(quality.many(many), seed, { room: { value: new THREE.Vector3(wide, tall, hollow) }, rise: { value: rise }, warm: { value: 0 }, big: { value: size }, letters: { value: letters }, stir: { value: 0 } }, `
        uniform vec3 room; uniform float rise, warm, big, letters, stir;
        void main() {
            float own = .35 + odd.w * .65, up = fract(odd.y + time * rise * own / room.y), turn = odd.x * 6.2832 + time * (.02 + .05 * odd.z) * (1. + stir * 3.) + up * 1.6, out_ = mix(room.z, room.x, sqrt(odd.z));
            vec3 p = vec3(cos(turn) * out_, up * room.y, sin(turn) * out_);
            p += vec3(sin(time * .7 * own + odd.x * 40.), sin(time * .9 * own + odd.z * 50.) * .5, cos(time * .6 * own + odd.y * 60.)) * .22 * min(1., room.x * .25);

            float pick_ = hash(odd.x * 7.3 + odd.w), kind = pick_ < letters ? 3. : pick_ < letters + .2 ? 1. : pick_ < letters + .2 + warm * .3 ? 2. : 0.;
            float blink = kind > .5 && kind < 1.5 ? pow(.5 + .5 * sin(time * (1. + odd.y * 2.4) + odd.x * 80.), 5.) * 1.5 : .55 + .45 * sin(time * own * 1.7 + odd.y * 90.);
            float which = hash(odd.w * 3.1 + odd.y);
            vec3 hue = which < .62 ? vec3(.45, 1., .78) : which < .84 ? vec3(1., .84, .48) : vec3(.82, 1., .95);
            hue = mix(hue, which < .5 ? vec3(1., .55, .5) : vec3(1., .8, .5), warm * step(.3, hash(odd.z + odd.x)) * .9);

            tone = vec4(hue, blink * smoothstep(0., .08, up) * smoothstep(1., .8, up));
            how = vec3(kind, kind > 1.5 && kind < 2.5 ? time * own * 1.4 + odd.x * 30. : kind > 2.5 ? 0. : odd.x * .4, floor(odd.x * 40. + time * .25 * own));
            ${END('big * (kind > .5 && kind < 1.5 ? 2.6 : kind > 1.5 ? 1.5 : .6 + odd.w * 1.1)', 46)}
        }`);
    all.position.set(...middle);

    return {
        all,

        /* `warm` is how much of it is Tara's, and `stir` is when something has happened. */
        step(time, much, warm = 0, stir = 0) { all.visible = much > 0.01; set(all, 'time', time); set(all, 'much', much); set(all, 'warm', warm); set(all, 'stir', stir); },
    };
}


/* ---------------- a feeling, given to somebody ---------------- */

/* It goes from her hands to the middle of him, winds round him, and stays. */
export function spell() {
    const group = new THREE.Group(), from = new THREE.Vector3(), to = new THREE.Vector3(), hearth = new THREE.PointLight('#ff8f7a', 0, 7, 1.4), held = new THREE.Vector3();
    const all = points(quality.many(1500), 91, { from: { value: from }, to: { value: to }, reach: { value: 0 }, hold: { value: 0 }, burst: { value: 0 } }, `
        uniform vec3 from, to; uniform float reach, hold, burst;
        void main() {
            float winding = step(.42, odd.z), pace = .22 + odd.y * .2; vec3 p; float light;

            if (winding < .5) {
                // On its way, in two strands that go round each other.
                float s = fract(odd.x + time * pace), strand = step(.5, odd.w) * 3.1416, turn = s * 11. - time * 2.6 + strand + (odd.y - .5) * .7, r = (.05 + .24 * sin(3.1416 * s)) * (.75 + odd.w * .5);
                vec3 way = normalize(to - from), side = normalize(cross(way, vec3(0., 1., 0.))), over = cross(side, way);
                p = mix(from, to, s) + over * .22 * sin(3.1416 * s) + side * cos(turn) * r + over * sin(turn) * r;
                light = smoothstep(reach, reach - .12, s) * smoothstep(0., .05, s) * smoothstep(1., .9, s) * (1. - burst);
            } else {
                // And round him, from his feet to over his head.
                float s = fract(odd.x + time * pace * .5), turn = s * 9. + time * (.8 + odd.y * .6) + odd.w * 6.2832, r = (.42 + .34 * odd.y + .25 * sin(3.1416 * s)) * mix(2.3, 1., smoothstep(0., 1., hold));
                p = to + vec3(cos(turn) * r, mix(-1.9, 1.15, s), sin(turn) * r);
                p += normalize(vec3(cos(turn), .5 + odd.y, sin(turn))) * burst * (1. + odd.w * 2.6) + vec3(0., -burst * burst * .7, 0.);
                light = hold * smoothstep(0., .1, s) * smoothstep(1., .8, s) * (1. - smoothstep(.35, 1., burst * (.6 + odd.w * .4)));
            }

            float pick_ = hash(odd.w * 9.1 + odd.x), kind = pick_ < .5 ? 2. : pick_ < .68 ? 1. : 0.;
            vec3 hue = mix(vec3(1., .36, .42), vec3(1., .74, .44), hash(odd.y * 5. + odd.w));
            tone = vec4(mix(hue, vec3(1., .95, .88), kind > .5 && kind < 1.5 ? .6 : .12), light * (.5 + .5 * sin(time * 3. + odd.x * 60.) * .5 + .3));
            how = vec3(kind, time * (1.2 + odd.y * 2.) + odd.x * 50., 0.);
            ${END('(kind > 1.5 ? .085 + odd.w * .05 : kind > .5 ? .15 : .05)', 70)}
        }`);

    // What she has in her hands, before she lets go of it.
    const heart = points(1, 3, { at: { value: held }, size: { value: 0 } }, `uniform vec3 at; uniform float size; void main() { vec3 p = at; tone = vec4(1., .5, .44, 1.); how = vec3(0., 0., 0.); ${END('size', 400)} }`, { order: 5 });
    const burst_ = glow('#ffd9c4', 1, 0);
    group.add(all, heart, hearth, burst_);
    let now = { reach: 0, hold: 0, burst: 0, much: 0, glow: 0 }, since = -1, over = -1;

    return {
        group,

        /* `a` is her hands, and `b` is the middle of him. */
        cast() { since = 0; over = -1; },
        finish() { if (since >= 0 && over < 0) over = 0; },
        stop() { since = over = -1; },
        get held() { return since >= 0 ? Math.min(1, Math.max(0, (since - 1.9) / 1.4)) : 0; },

        step(dt, time, a, b) {
            group.visible = since >= 0;
            if (since < 0) return;

            since += dt;
            if (over >= 0) over += dt;
            from.copy(a); to.copy(b); held.copy(a);
            const ramp = (x, y, t) => Math.min(1, Math.max(0, (t - x) / (y - x)));
            now.glow = ramp(0, 1, since);
            now.reach = ramp(1, 2.1, since) * 1.15;
            now.hold = ramp(1.9, 3.3, since);
            now.burst = over < 0 ? 0 : ramp(0.25, 2.3, over);
            set(all, 'time', time); set(all, 'much', 1.15); set(all, 'reach', now.reach); set(all, 'hold', now.hold); set(all, 'burst', now.burst);
            set(heart, 'much', now.glow * (1 - now.burst) * (0.9 + Math.sin(time * 7) * 0.12)); set(heart, 'size', 0.35 + now.glow * 0.5);
            hearth.position.copy(a).lerp(b, now.hold * 0.8);
            const flash_ = over < 0 ? 0 : Math.max(0, 1 - Math.abs(over - 0.55) / 0.55);
            hearth.intensity = (now.glow * 3 + now.hold * 7) * (1 - now.burst) + flash_ * 30;
            burst_.position.copy(b);
            burst_.scale.setScalar(1 + flash_ * 9);
            burst_.material.opacity = flash_;
            if (over > 3) since = over = -1;
        },
    };
}


/* ---------------- light, a line at a time ---------------- */

/* Everything you write has some in it. It comes off the page and goes to her
   hands, and she holds on to it until there is enough. */
export function gleam() {
    const group = new THREE.Group(), from = new THREE.Vector3(), to = new THREE.Vector3(), many = 700, near = new THREE.PointLight('#ffd98a', 0, 6, 1.4), orb = glow('#ffe7a8', 1, 0), rim = glow('#8dffcb', 1, 0);
    const flow = points(quality.many(many), 311, { from: { value: from }, to: { value: to }, since: { value: 9 } }, `
        uniform vec3 from, to; uniform float since;
        void main() {
            // Each of them leaves when it is ready, and they all arrive.
            float s = clamp((since - odd.x * .9) / (.7 + odd.y * .6), 0., 1.), ease = s * s * (3. - 2. * s), turn = odd.z * 6.2832 + s * (5. + odd.w * 4.), r = sin(3.1416 * s) * (.1 + odd.w * .34);
            vec3 start = from + vec3((odd.w - .5) * 1.1, (odd.y - .5) * .34, 0.), p = mix(start, to, ease) + vec3(cos(turn) * r, sin(turn) * r + sin(3.1416 * s) * .25, sin(turn) * r);
            float kind = odd.z < .3 ? 1. : odd.z < .62 ? 3. : 0.;
            tone = vec4(mix(vec3(1., .82, .4), vec3(.5, 1., .76), step(.6, odd.w)), step(.001, s) * step(s, .999) * (.5 + .5 * sin(time * 9. + odd.x * 40.) * .4 + .4));
            how = vec3(kind, odd.x * 3., floor(odd.x * 30. + time * 3.));
            ${END('(kind > .5 && kind < 1.5 ? .11 : .05)', 60)}
        }`, { order: 8 });

    // What she has so far, going round and round.
    const held = points(quality.many(900), 77, { to: { value: to }, size: { value: 0 }, open: { value: 0 } }, `
        uniform vec3 to; uniform float size, open;
        void main() {
            float a = odd.x * 6.2832 + time * (.8 + odd.y * 1.6), b = (odd.z - .5) * 3.1416 + sin(time * .7 + odd.w * 9.) * .5, r = size * (.55 + odd.w * .6) + open * open * (3. + odd.y * 16.);
            vec3 p = to + vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)) * r;
            float kind = odd.y < .4 ? 1. : odd.y < .6 ? 3. : 0.;
            tone = vec4(mix(vec3(1., .8, .36), vec3(.55, 1., .78), step(.55, odd.z)), step(odd.x, .15 + size * 3.) * (1. - smoothstep(.5, 1., open)));
            how = vec3(kind, odd.x * 3., floor(odd.x * 30. + time));
            ${END('(kind > .5 && kind < 1.5 ? .07 : .028) * (1. + open * 3.)', 70)}
        }`, { order: 8 });

    // And when she lets go, it goes all the way to the walls.
    const wave = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { much: { value: 0 }, time: { value: 0 } },
        vertexShader: 'varying vec3 way, face, at; void main() { at = position; vec4 p = modelViewMatrix * vec4(position, 1.); way = p.xyz; face = normalMatrix * normal; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'varying vec3 way, face, at; uniform float much, time; void main() { float rim = pow(1. - abs(dot(normalize(way), normalize(face))), 1.5), lines = .6 + .4 * sin(at.y * 40. + sin(atan(at.z, at.x) * 9.) * 2. - time * 6.); gl_FragColor = vec4(mix(vec3(1., .84, .5), vec3(.5, 1., .78), .5 + .5 * sin(at.y * 5.)) * (rim * .9 + .07) * lines * much, 1.); }',
    }));
    wave.renderOrder = 9;
    wave.frustumCulled = false;
    group.add(flow, held, wave, near, orb, rim);
    let much = 0, want = 0, since = 9, out = -1;

    return {
        group,

        /* `far` is how much of it she has, from 0 to 1. `come` is whether some has just left the page. */
        set(far, come = false) { want = far; out = -1; if (come) since = 0; else much = far; },
        release() { out = 0; },
        stop() { want = much = 0; out = -1; since = 9; },

        step(dt, time, a, b) {
            group.visible = want > 0 || much > 0.01 || since < 3 || out >= 0;
            if (!group.visible) return;

            since += dt;
            if (out >= 0) out += dt;
            if (since > 1) much += (want - much) * (1 - Math.exp(-3 * dt));
            from.copy(a); to.copy(b);
            const go = out < 0 ? 0 : Math.min(1, out / 2.6), size = 0.05 + much * 0.2, beat = 1 + Math.sin(time * 5) * 0.05 * much;
            for (const one of [flow, held]) { set(one, 'time', time); set(one, 'much', 1); }
            set(flow, 'since', since);
            set(held, 'size', size); set(held, 'open', go);
            orb.position.copy(b); rim.position.copy(b); near.position.copy(b);
            orb.scale.setScalar((size * 2.1 + go * 9) * beat); orb.material.opacity = Math.min(0.72, much * 1.4) * (1 - go);
            rim.scale.setScalar((size * 4.6 + go * 22) * beat); rim.material.opacity = Math.min(0.24, much * 0.5) * (1 - go);
            near.intensity = much * 0.45 * (1 - go) + (out >= 0 && out < 0.9 ? Math.sin(out / 0.9 * Math.PI) * 50 : 0);
            wave.visible = out >= 0 && go < 1;
            wave.position.copy(b);
            wave.scale.setScalar(0.1 + go * go * 42);
            wave.material.uniforms.much.value = (1 - go) * 1.1; wave.material.uniforms.time.value = time;
            if (go >= 1) { want = much = 0; }
        },
    };
}


/* ---------------- in front of you ---------------- */

/* A dome of it, with whoever is making it in the middle. */
export function ward(radius = 1.75) {
    const group = new THREE.Group(), shell = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 40), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { time: { value: 0 }, much: { value: 0 }, strain: { value: 0 } },
        vertexShader: 'varying vec3 at, way, face; void main() { at = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.); way = p.xyz; face = normalMatrix * normal; gl_Position = projectionMatrix * p; }',
        fragmentShader: `varying vec3 at, way, face; uniform float time, much, strain;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
            float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
            void main() {
                // A rose, drawn on the front of it, one ring of petals inside another.
                float out_ = acos(clamp(-at.z, -1., 1.)) / 1.5708, a = atan(at.y, at.x), lines = 0.;
                for (float i = 1.; i < 6.; i++) { float ring = i * .17, petal = ring * (1. + .13 * abs(cos(a * (2. + i) * .5 + i * 1.3 + time * (.12 - i * .02)))); lines += exp(-pow((out_ - petal) * 62., 2.)) * (1. - i * .1); }

                float rim = pow(1. - abs(dot(normalize(way), normalize(face))), 2.2), grow = smoothstep(much * 1.25, much * 1.25 - .2, out_), shake = noise(vec2(a * 3., out_ * 6. - time * 1.4)), broken = smoothstep(strain * .95, strain * .95 + .25, shake + (1. - out_) * .5 + .12);
                vec3 hue = mix(vec3(1., .42, .42), vec3(1., .78, .5), .5 + .5 * sin(out_ * 7. - time * 1.2));
                float light = lines * .75 + rim * .5 + .035 + .1 * pow(shake, 3.) + strain * .5 * exp(-pow((shake - .5) * 9., 2.));
                gl_FragColor = vec4(hue * light * grow * min(1., much * 2.) * broken, 1.);
            }`,
    }));
    shell.renderOrder = 7;

    const petals = points(quality.many(700), 47, { r: { value: radius }, strain: { value: 0 } }, `
        uniform float r, strain;
        void main() {
            float turn = odd.x * 6.2832 + time * (.25 + odd.w * .5), out_ = pow(odd.y, .6) * 1.5, loose = strain * odd.z * odd.z * 1.6;
            vec3 p = vec3(sin(out_) * cos(turn), sin(out_) * sin(turn), -cos(out_)) * r * (1.01 + odd.z * .06) + vec3(cos(turn) * loose, sin(turn) * loose * .6 + loose * .3, loose * 1.2);
            float kind = odd.z < .6 ? 2. : odd.z < .8 ? 1. : 0.;
            tone = vec4(mix(vec3(1., .38, .44), vec3(1., .82, .55), odd.w), .5 + .5 * sin(time * 3. + odd.y * 50.));
            how = vec3(kind, turn * 2. + odd.x * 9., 0.);
            ${END('(kind > 1.5 ? .075 + odd.w * .05 : .07)', 60)}
        }`, { order: 8 });
    group.add(shell, petals);
    group.visible = false;

    return {
        group,
        step(time, much, strain) { group.visible = much > 0.01; if (!group.visible) return; for (const one of [shell, petals]) { set(one, 'time', time); set(one, 'much', one === petals ? much * (1 - strain * 0.5) : much); set(one, 'strain', strain); } },
    };
}


/* ---------------- and what it is in the way of ---------------- */

/* The Ink, coming out of the book. Where the dome is, it goes round. */
export function flood(radius = 1.75) {
    const from = new THREE.Vector3(), dome = new THREE.Vector4(0, 0, 0, radius), all = points(quality.many(4600), 13, { from: { value: from }, dome: { value: dome }, held: { value: 0 } }, `
        uniform vec3 from; uniform vec4 dome; uniform float held;
        void main() {
            float s = fract(odd.x + time * (.16 + odd.y * .2)), a = odd.z * 6.2832, wide = (.15 + odd.w) * s * 2.4, curl = sin(time * .9 + odd.y * 20. + s * 7.) * .35 * s;
            vec3 p = from + vec3(cos(a + curl) * wide, sin(a + curl) * wide * .85 + s * s * .5, s * 4.6 - .1);

            // It is not stopped by it. It is only made to go round.
            vec3 off = p - dome.xyz; float far = length(off), keep = dome.w * (1.02 + odd.w * .12);
            if (held > .01 && far < keep) p = mix(p, dome.xyz + off / max(far, .001) * keep, held);

            tone = vec4(mix(vec3(.012, .012, .03), vec3(.16, .07, .32), pow(odd.y, 4.)), smoothstep(0., .06, s) * smoothstep(1., .75, s));
            how = vec3(0., 0., odd.x);
            ${END('(.12 + odd.w * .3) * (.3 + s)', 150)}
        }`, { blending: THREE.NormalBlending, order: 6, fragment: 'uniform float much; varying vec4 tone; varying vec3 how; void main() { vec2 at = gl_PointCoord * 2. - 1.; float r = length(at); float a = smoothstep(1., .25, r) * tone.a * much; if (a < .01) discard; gl_FragColor = vec4(tone.rgb + vec3(.12, .3, .3) * exp(-dot(at + vec2(.3, .35), at + vec2(.3, .35)) * 30.) * .5, a * .85); }' });
    all.visible = false;

    return { all, from, dome, step(time, much, held) { all.visible = much > 0.01; set(all, 'time', time); set(all, 'much', much); set(all, 'held', held); } };
}
