/* ============================================================
   Sky, sea, waterfalls and everything in the air: mist, pollen,
   fireflies, lanterns, birds and the beams of the stage lights.
   ============================================================ */

import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { clamp, hash, mix, noise, random } from './maths.js';
import { CABIN, CHIP, FRAME, GYM, LAKE, PHONE, PLACES, QUALITY } from './places.js';
import { route } from './flight.js';
import { heightAt, ISLETS } from './land.js';
import { air, maps } from './look.js';


export function buildSky() {
    const material = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
            top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
            sun: { value: new THREE.Vector3() }, night: { value: 0 }, time: { value: 0 },
            world: { value: new THREE.Vector3(0, 0, -1) }, worldSize: { value: 0.12 }, wake: { value: 1 },
        },
        vertexShader: `
            varying vec3 dir;
            void main() {
                dir = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            varying vec3 dir;
            uniform vec3 top, low, glow, sun, world;
            uniform float night, time, worldSize, wake;

            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
            float noise(vec2 p) {
                vec2 i = floor(p), f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
            }
            float cloud(vec2 p) {
                float v = 0.0, a = 0.5;
                for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
                return v;
            }

            /* Another world hanging in the sky, with a thin ring. By day the
               air hides its dark side, as it does with the Moon. */
            vec4 planet(vec3 d) {
                vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), world)), rise = cross(world, side);
                vec2 p = vec2(dot(d, side), dot(d, rise)) / worldSize;
                if (dot(d, world) < 0.0) return vec4(0.0);
                float r = length(p), body = smoothstep(1.0, 0.985, r);

                vec3 n = vec3(p, sqrt(max(1.0 - r * r, 0.0)));
                float lit = smoothstep(-0.12, 0.75, dot(n, normalize(vec3(0.72, 0.42, 0.35))));
                float bands = noise(vec2(p.x * 1.4 + p.y * 0.7, p.y * 9.0 - p.x * 2.4) + cloud(p * 3.0) * 2.2);
                vec3 skin = mix(vec3(0.62, 0.50, 0.46), vec3(1.0, 0.90, 0.78), bands) * (0.75 + 0.5 * cloud(p * 5.0));

                vec2 q = vec2(p.x * 0.94 - p.y * 0.34, p.x * 0.34 + p.y * 0.94);
                float reach = length(vec2(q.x, q.y * 5.5));
                float ring = smoothstep(1.42, 1.5, reach) * smoothstep(2.35, 2.2, reach) * (0.35 + 0.65 * noise(vec2(reach * 17.0, 3.0)));
                ring *= max(1.0 - body, step(q.y, 0.0)) * 0.7;

                vec4 seen = vec4(skin * lit * 1.05, body * mix(0.10, 1.0, lit));
                return mix(seen, vec4(0.96, 0.88, 0.78, 1.0), ring * (1.0 - 0.0 * body)) * vec4(1.0, 1.0, 1.0, max(body, ring) > 0.0 ? 1.0 : 0.0);
            }

            void main() {
                vec3 d = normalize(dir);
                float h = max(d.y, 0.0);
                float near = max(dot(d, sun), 0.0);
                float day = 1.0 - night;

                vec3 sky = mix(low, top, pow(smoothstep(0.0, 0.62, h), 0.62));

                // Stars, then the ringed world, then the sun or moon.
                vec3 cell = floor(d * 210.0);
                float spark = hash3(cell);
                float star = step(0.9962, spark) * smoothstep(0.5, 0.0, length(fract(d * 210.0) - 0.5));
                float river = pow(max(1.0 - abs(dot(d, normalize(vec3(0.62, 0.35, 0.45)))) * 2.6, 0.0), 2.0) * cloud(d.xz * 5.0 + d.y * 3.0);
                sky += (star * (0.8 + hash3(cell + 3.0) * 2.6) + river * vec3(0.16, 0.15, 0.30)) * smoothstep(0.35, 1.0, night) * smoothstep(0.02, 0.25, h) ;

                vec4 other = planet(d);
                sky = mix(sky, sky * 0.55 + other.rgb * mix(0.62, 0.85, night), other.a * mix(0.62, 1.0, night)  * smoothstep(-0.02, 0.12, d.y));

                float disc = smoothstep(mix(0.99935, 0.99962, night), mix(0.99955, 0.99972, night), dot(d, sun));
                sky += glow * disc * mix(9.0, 2.2, night);
                sky += glow * (pow(near, 6.0) * 0.16 + pow(near, 60.0) * 0.35 + pow(near, 600.0) * 0.8) * (0.25 + 0.75 * day);

                // Curtains of light in the north and south at night.
                float turn = atan(d.z, d.x);   // the join faces west, which is never in view
                float wave = noise(vec2(turn * 3.0 + time * 0.03, time * 0.05)) * 0.22 + 0.13;
                float curtain = smoothstep(wave - 0.02, wave + 0.03, h) * exp(-(h - wave) * 6.5) * (0.35 + 0.65 * noise(vec2(turn * 34.0 + sin(h * 9.0), time * 0.25)));
                sky += mix(vec3(0.05, 0.85, 0.50), vec3(0.45, 0.20, 0.95), smoothstep(0.0, 0.32, h - wave)) * curtain * smoothstep(0.75, 1.0, night) * 0.55;

                // High, thin cloud on a flat layer.
                vec2 p = d.xz / (h + 0.13) * 1.15 + time * 0.004;
                float thin = smoothstep(0.50, 0.86, cloud(p + cloud(p * 0.6) * 0.7)) * smoothstep(0.05, 0.28, h);
                vec3 bright = mix(mix(low, vec3(1.0), 0.55), glow, 0.35);
                
                // Clouds keep clear of the planet at night, so it can be seen.
                float apart = mix(1.0, smoothstep(worldSize * 0.95, worldSize * 2.3, acos(clamp(dot(d, world), -1.0, 1.0))), night * 0.9);
                sky = mix(sky, mix(bright * 1.02, top * 1.7 + low * 0.25, night * 0.86), thin * 0.6 * apart);

                // Towering cloud along the horizon, brighter on the side facing the sun.
                vec2 q = vec2(turn * 3.4 + time * 0.0016, h * 8.5);
                float fold = cloud(q * vec2(1.0, 0.8) + 11.0);
                float bulk = cloud(q + fold * 0.9);
                float lift = 0.30 + 0.34 * noise(vec2(turn * 1.7 + 4.0, 1.0));
                float mass = smoothstep(0.02, 0.17, bulk + lift * 0.62 - h * 2.05 - 0.30) * smoothstep(-0.03, 0.05, d.y);
                vec2 toSun = normalize(vec2(sin(atan(sun.z, sun.x) - turn), max(sun.y, 0.12) * 1.6)) * 0.17;
                float thick = clamp((bulk - cloud(q + toSun + fold * 0.9)) * 3.4 + 0.52, 0.0, 1.0);
                vec3 shade = mix(low * 0.80, top, 0.45) * mix(0.95, 0.55, night);
                vec3 face = mix(shade, mix(vec3(1.0), glow, 0.55) * mix(1.12, 0.30, night), thick);
                face += glow * pow(near, 10.0) * 0.6 * (1.0 - thick * 0.6) * day;
                sky = mix(sky, mix(face, low, 0.42 * smoothstep(0.24, 0.0, h)), mass * 0.94 * apart);

                sky *= wake;
                gl_FragColor = vec4(sky, 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`,
    });

    const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), material);
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    return sky;
}


/* A tiling ripple pattern made from whole-number waves. */
function ripples() {
    const size = 256, data = new Uint8Array(size * size * 4), waves = [];
    for (let i = 0; i < 12; i++) waves.push([Math.round((random() - 0.5) * 26), Math.round((random() - 0.5) * 26), random() * 6.28, 0.4 + random()]);

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            let dx = 0, dy = 0;
            for (const [a, b, shift, force] of waves) {
                const c = Math.cos((a * x + b * y) / size * 6.2832 + shift) * force / (4 + Math.hypot(a, b));
                dx += a * c;
                dy += b * c;
            }
            const k = (y * size + x) * 4, n = new THREE.Vector3(-dx * 0.09, -dy * 0.09, 1).normalize();
            data.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], k);
        }
    }

    const texture = new THREE.DataTexture(data, size, size);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
}

export function buildSea() {
    const sea = new Water(new THREE.PlaneGeometry(3000, 3000), {
        textureWidth: QUALITY.mirror, textureHeight: QUALITY.mirror, waterNormals: ripples(),
        sunDirection: new THREE.Vector3(0, 1, 0), sunColor: 0xffffff, waterColor: 0x0f6a70, distortionScale: 2.4, fog: true,
    });
    sea.material.uniforms.size.value = 2.1;
    sea.rotation.x = -Math.PI / 2;
    return sea;
}


/* Soft banks of mist lying between the towers. */
export function buildMist() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext('2d'), fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255,255,255,.55)');
    fade.addColorStop(0.45, 'rgba(255,255,255,.22)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);

    const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, fog: false });
    const group = new THREE.Group();

    for (let i = 0; i < 400 && group.children.length < (PHONE ? 26 : 54); i++) {
        const x = (random() - 0.5) * 380, z = 190 - random() * 470;
        if (route.some((spot) => Math.hypot(x - spot.x, z - spot.z) < 48)) continue;
        const puff = new THREE.Sprite(material);
        puff.position.set(x, 8 + random() * 24, z);
        puff.scale.set(70 + random() * 80, 16 + random() * 20, 1);
        puff.userData = { x, drift: random() * 6.28 };
        group.add(puff);
    }

    return { group, material };
}


export function buildLanterns() {
    const shape = new THREE.CylinderGeometry(0.62, 0.44, 1.25, 10, 1);
    const at = shape.attributes.position, paint = [];
    for (let i = 0; i < at.count; i++) paint.push(...new THREE.Color(at.getY(i) < 0 ? '#fff2bd' : '#f0843a').toArray());
    shape.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false });
    const group = new THREE.InstancedMesh(shape, material, PHONE ? 18 : 30);
    group.frustumCulled = false;
    group.userData.list = Array.from({ length: group.count }, (_, i) => {
        const a = random() * 6.28, r = 18 + random() * 22;
        const home = i < 9;
        return { x: home ? CABIN.x - 14 + (random() - 0.5) * 30 : LAKE.x + Math.cos(a) * r, z: home ? CABIN.z + 12 + (random() - 0.5) * 26 : LAKE.z + Math.sin(a) * r, shift: random(), speed: 0.7 + random() * 0.6, tall: home ? 26 : 30 };
    });
    return { group, material };
}


/* The shaft of light under each lamp. */
export function buildBeams() {
    const group = new THREE.Group(), shafts = {};

    for (const [key, one] of Object.entries(PLACES)) {
        const from = new THREE.Vector3(...one.from), to = new THREE.Vector3(...one.at), long = from.distanceTo(to);
        const shape = new THREE.CylinderGeometry(one.size * 0.05, one.size * 0.94, long, 64, 1, true).translate(0, -long / 2, 0);

        // The open end faces along the beam.
        shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize()));
        shape.scale(one.wide, 1, 1);

        const material = new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
            uniforms: { level: { value: 0 }, time: air.time },
            vertexShader: `
                varying vec3 vN, vV;
                varying vec2 vUv;
                void main() {
                    vec4 seen = modelViewMatrix * vec4(position, 1.0);
                    vUv = uv;
                    vN = normalMatrix * normal;
                    vV = -seen.xyz;
                    gl_Position = projectionMatrix * seen;
                }`,
            fragmentShader: `
                varying vec3 vN, vV;
                varying vec2 vUv;
                uniform float level, time;
                void main() {
                    float soft = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
                    float drift = 0.82 + 0.18 * sin(vUv.x * 25.13 + time * 0.35 + vUv.y * 4.0);
                    float along = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.30, vUv.y);
                    gl_FragColor = vec4(vec3(1.0, 0.88, 0.66) * soft * along * drift * level, 1.0);
                }`,
        });

        const shaft = new THREE.Mesh(shape, material);
        shaft.position.copy(from);
        shaft.renderOrder = 3;
        group.add(shaft);
        shafts[key] = shaft;
    }

    return { group, shafts };
}


export function buildBirds() {
    const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ color: '#3a4350', side: THREE.DoubleSide });
    for (let i = 0; i < 13; i++) {
        const bird = new THREE.Group();
        for (const side of [-1, 1]) {
            const wing = new THREE.BufferGeometry();
            wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.4, side * 1.9, 0.1, 0.35], 3));
            bird.add(new THREE.Mesh(wing, material));
        }
        const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
        bird.userData = { x: side * row * 2.7, z: row * 2.3, shift: random() * 6.28 };
        group.add(bird);
    }
    return group;
}


/* Pollen by day and fireflies by night, always around the camera. */
export function buildMotes() {
    const count = PHONE ? 220 : 900, spots = new Float32Array(count * 3).map(() => random() * 100);
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.BufferAttribute(spots, 3));

    const material = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { ...air, eye: { value: new THREE.Vector3() }, scale: { value: 1 } },
        vertexShader: `
            uniform vec3 eye;
            uniform float time, night, scale;
            varying float shine;
            void main() {
                vec3 room = vec3(76.0, 26.0, 76.0);
                vec3 p = position / 100.0 * room + vec3(sin(time * 0.23 + position.y), sin(time * 0.31 + position.x) * 0.7, cos(time * 0.19 + position.z)) * 1.6 + vec3(time * 0.35, 0.0, 0.0);
                p = mod(p - eye + room * 0.5, room) - room * 0.5;
                vec4 seen = viewMatrix * vec4(p + eye, 1.0);
                float far = length(p);
                float blink = mix(1.0, pow(sin(time * 1.3 + position.x * 7.0) * 0.5 + 0.5, 3.0), night);
                shine = blink * smoothstep(36.0, 16.0, far) * smoothstep(1.5, 5.0, far) * mix(0.34, 1.5, night) * step(position.z / 100.0, mix(1.0, 0.42, night));
                gl_PointSize = scale * mix(0.075, 0.15, night) / -seen.z;
                gl_Position = projectionMatrix * seen;
            }`,
        fragmentShader: `
            uniform vec3 sunTint;
            uniform float night;
            varying float shine;
            void main() {
                float soft = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
                gl_FragColor = vec4(mix(sunTint * 0.55, vec3(0.75, 1.0, 0.32), night) * soft * soft * shine, 1.0);
            }`,
    });

    const motes = new THREE.Points(shape, material);
    motes.frustumCulled = false;
    motes.layers.set(1);
    return motes;
}


/* Falling water: a sheet with streaks that run down and tear apart. */
export function buildFalls(scene) {
    const material = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { ...air, rockMap: { value: maps.rock }, light: { value: new THREE.Color() } },
        vertexShader: `
            attribute vec2 fall;
            varying vec2 vUv, vFall;
            void main() { vUv = uv; vFall = fall; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
            varying vec2 vUv, vFall;
            uniform sampler2D rockMap;
            uniform vec3 light;
            uniform float time;
            void main() {
                float down = (1.0 - vUv.y) * vFall.y, across = vUv.x * vFall.x;
                float a = texture2D(rockMap, vec2(across * 0.09, down * 0.008 - time * 0.13)).z;
                float b = texture2D(rockMap, vec2(across * 0.21 + 0.4, down * 0.017 - time * 0.21)).z;
                float streak = a * 0.55 + b * 0.45;
                float edge = smoothstep(0.0, 0.3, vUv.x + (a - 0.5) * 0.25) * smoothstep(1.0, 0.7, vUv.x + (b - 0.5) * 0.25);
                float torn = mix(0.24, 0.52, (1.0 - vUv.y) * vFall.y / (vFall.y + 30.0));
                float alpha = smoothstep(torn, torn + 0.34, streak) * edge * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.985, vUv.y);
                gl_FragColor = vec4(light * (0.55 + 0.75 * streak), alpha * 0.92);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`,
    });

    const sheet = (from, to, wide) => {
        const tall = from.distanceTo(to), shape = new THREE.PlaneGeometry(1, 1, 6, 18), at = shape.attributes.position;
        const away = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
        if (away.length() < 0.1) away.set(0, 0, 1);
        const right = new THREE.Vector3(0, 1, 0).cross(away.normalize());

        for (let i = 0; i < at.count; i++) {
            const t = 0.5 - at.getY(i), u = at.getX(i) * wide * (0.8 + t * 0.6), run = Math.sqrt(t), bow = (0.25 - at.getX(i) ** 2) * wide * 0.5;
            at.setXYZ(i, mix(from.x, to.x, run) + right.x * u + away.x * bow, mix(from.y, to.y, t), mix(from.z, to.z, run) + right.z * u + away.z * bow);
        }

        shape.setAttribute('fall', new THREE.Float32BufferAttribute(Array.from({ length: at.count * 2 }, (_, i) => (i % 2 ? tall : wide)), 2));
        const water = new THREE.Mesh(shape, material);
        water.renderOrder = 2;
        scene.add(water);
    };

    // Off the edges of the floating islands.
    ISLETS.forEach((one, i) => {
        if (one.r < 12) return;
        const a = [1.9, 2.6, 0.5, 2.7, 0.7, 1.3][i] ?? 1.5, c = Math.cos(a), d = Math.sin(a), r = one.r * 0.93;
        sheet(new THREE.Vector3(one.x + c * r, one.y + 0.4, one.z + d * r), new THREE.Vector3(one.x + c * (r + 4), one.y - one.r * 3, one.z + d * (r + 4)), one.r * 0.3);
    });

    // Down the cliffs around the lake and the gorge.
    for (const [x, z, bearing, wide] of [[LAKE.x, LAKE.z, 22, 9], [LAKE.x, LAKE.z, -38, 7], [GYM.x, GYM.z, -84, 8], [CHIP.x, 30, 78, 8], [CHIP.x, -30, 66, 7], [FRAME.x, -60, -76, 8]]) {
        const c = Math.sin(bearing * Math.PI / 180), d = -Math.cos(bearing * Math.PI / 180);
        let foot = null;
        for (let far = 14; far < 130; far += 1) {
            const h = heightAt(x + c * far, z + d * far);
            if (h < 5) foot = far;
            if (h > 30 && foot !== null && far - foot > 16) break;   // a hillside, not a cliff
            if (h > 30 && foot !== null) {
                sheet(new THREE.Vector3(x + c * (far - 0.5), h + 1, z + d * (far - 0.5)), new THREE.Vector3(x + c * (Math.min(foot, far) - 1), Math.max(0, heightAt(x + c * foot, z + d * foot)), z + d * (Math.min(foot, far) - 1)), wide);
                break;
            }
        }
    }

    return material;
}
