/* ============================================================
   The air between things: valley mist, light shafts, glow and the
   final grade. Runs after the scene is drawn, on computers only.
   ============================================================ */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const flat = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';


class AirPass extends Pass {
    constructor(scene, camera) {
        super();
        Object.assign(this, { scene, camera, needsSwap: true });

        this.picture = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(8, 8, THREE.FloatType) });
        this.shafts = [0, 1].map(() => new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }));

        // Bright sky near the sun, with everything else in front as black.
        this.mask = new THREE.ShaderMaterial({
            uniforms: { picture: { value: null }, depth: { value: null }, sun: { value: new THREE.Vector2() }, aspect: { value: 1 } },
            vertexShader: flat,
            fragmentShader: `
                varying vec2 vUv;
                uniform sampler2D picture, depth;
                uniform vec2 sun;
                uniform float aspect;
                void main() {
                    float near = length((vUv - sun) * vec2(aspect, 1.0));
                    float open = step(0.99999, texture2D(depth, vUv).x);
                    vec3 sky = min(texture2D(picture, vUv).rgb, vec3(3.0));
                    gl_FragColor = vec4(sky * open * smoothstep(0.75, 0.0, near), 1.0);
                }`,
        });

        // The mask is smeared away from the sun, which leaves shafts.
        this.smear = new THREE.ShaderMaterial({
            uniforms: { mask: { value: null }, sun: this.mask.uniforms.sun, reach: { value: 0.9 } },
            vertexShader: flat,
            fragmentShader: `
                varying vec2 vUv;
                uniform sampler2D mask;
                uniform vec2 sun;
                uniform float reach;
                void main() {
                    float shake = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
                    vec2 stride = (sun - vUv) * reach / 40.0;
                    vec3 sum = vec3(0.0);
                    float weight = 1.0, total = 0.0;
                    for (int i = 0; i < 40; i++) {
                        sum += texture2D(mask, clamp(vUv + stride * (float(i) + shake), 0.0, 1.0)).rgb * weight;
                        total += weight;
                        weight *= 0.965;
                    }
                    gl_FragColor = vec4(sum / total, 1.0);
                }`,
        });

        this.blend = new THREE.ShaderMaterial({
            uniforms: {
                picture: { value: null }, depth: { value: null }, shafts: { value: null },
                fromScreen: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() },
                sunDir: { value: new THREE.Vector3() }, sunTint: { value: new THREE.Color() }, haze: { value: new THREE.Color() },
                shine: { value: 0 }, mist: { value: 0.02 }, time: { value: 0 }, night: { value: 0 }, clear: { value: 0 },
            },
            vertexShader: flat,
            fragmentShader: `
                varying vec2 vUv;
                uniform sampler2D picture, depth, shafts;
                uniform mat4 fromScreen;
                uniform vec3 eye, sunDir, sunTint, haze;
                uniform float shine, mist, time, night, clear;

                float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
                float noise(vec3 p) {
                    vec3 i = floor(p), f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
                }

                void main() {
                    vec3 color = texture2D(picture, vUv).rgb;
                    float z = texture2D(depth, vUv).x;
                    vec4 world = fromScreen * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0);
                    vec3 path = world.xyz / world.w - eye;
                    float far = length(path);
                    vec3 dir = path / far;

                    // March through banks of mist that lie low in the valley.
                    float shake = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
                    float reach = min(far, 420.0), through = 1.0, last = 0.0;
                    for (int i = 0; i < 14; i++) {
                        float t = (float(i) + shake) / 14.0;
                        float d = reach * t * t;
                        vec3 p = eye + dir * d;
                        float bank = noise(p * vec3(0.021, 0.055, 0.021) + vec3(time * 0.05, 0.0, time * 0.03));
                        bank = bank * 0.65 + noise(p * vec3(0.06, 0.13, 0.06) - vec3(time * 0.07, 0.0, 0.0)) * 0.35;
                        float thick = mist * exp(-max(p.y - 1.0, 0.0) * 0.052) * smoothstep(0.34, 0.78, bank) * smoothstep(3.0, 40.0, d);
                        through *= exp(-thick * (d - last));
                        last = d;
                    }
                    through = mix(through, 1.0, clear);

                    float toward = max(dot(dir, sunDir), 0.0);
                    vec3 lit = haze * 0.92 + sunTint * (pow(toward, 5.0) * 0.20 + 0.03) * (1.0 - night * 0.75);
                    color = mix(lit, color, through);

                    color += texture2D(shafts, vUv).rgb * sunTint * shine;

                    // Grade: a little contrast and colour, cooler shadows, darker corners.
                    float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
                    color = mix(vec3(light), color, 1.08);
                    color = max(color, 0.0);
                    color = mix(color, color * color * 1.9, 0.20 * (1.0 - smoothstep(0.0, 0.75, light)));
                    color *= mix(vec3(0.92, 0.98, 1.10), vec3(1.03, 1.0, 0.96), smoothstep(0.0, 0.5, light));
                    vec2 edge = vUv - 0.5;
                    color *= 1.0 - dot(edge, edge) * 0.62;

                    gl_FragColor = vec4(color, 1.0);
                }`,
        });

        this.quad = new FullScreenQuad();
    }

    setSize(w, h) {
        this.picture.setSize(w, h);
        for (const target of this.shafts) target.setSize(Math.ceil(w / 2.5), Math.ceil(h / 2.5));
        this.mask.uniforms.aspect.value = w / h;
    }

    paint(renderer, material, target) {
        this.quad.material = material;
        renderer.setRenderTarget(target);
        this.quad.render(renderer);
    }

    render(renderer, writeBuffer) {
        renderer.setRenderTarget(this.picture);
        renderer.render(this.scene, this.camera);

        const { mask, smear, blend } = this;
        const from = blend.uniforms.sunDir.value;
        const place = new THREE.Vector3().copy(this.camera.position).addScaledVector(from, 1000).project(this.camera);
        const facing = from.dot(this.camera.getWorldDirection(new THREE.Vector3()));
        const off = Math.max(Math.abs(place.x), Math.abs(place.y));
        const strength = facing > 0 ? THREE.MathUtils.smoothstep(2.1 - off, 0, 1) : 0;

        mask.uniforms.sun.value.set(place.x * 0.5 + 0.5, place.y * 0.5 + 0.5);
        mask.uniforms.picture.value = blend.uniforms.picture.value = this.picture.texture;
        mask.uniforms.depth.value = blend.uniforms.depth.value = this.picture.depthTexture;
        blend.uniforms.shine.value = strength * this.power;

        if (strength > 0) {
            this.paint(renderer, mask, this.shafts[0]);
            smear.uniforms.mask.value = this.shafts[0].texture;
            this.paint(renderer, smear, this.shafts[1]);
        }

        blend.uniforms.shafts.value = this.shafts[1].texture;
        blend.uniforms.eye.value.copy(this.camera.position);
        blend.uniforms.fromScreen.value.multiplyMatrices(this.camera.matrixWorld, this.camera.projectionMatrixInverse);
        this.paint(renderer, blend, this.renderToScreen ? null : writeBuffer);
    }
}


export function buildAir(renderer, scene, camera) {
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }));
    const pass = new AirPass(scene, camera);
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.75, 0.9);

    pass.power = 1;
    composer.addPass(pass);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    return { composer, pass, bloom, set: pass.blend.uniforms };
}
