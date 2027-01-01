/* ============================================================
   What the two places in the game share: one canvas, one renderer,
   and a few things to build with.
   ============================================================ */

import * as THREE from 'three';
import { quality } from './quality.js';

/* The same numbers every time, so that a place never rearranges itself. */
export function dice(seed) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
}

/* A texture you can draw on. `paint` can be called again later. */
export function drawn(width, height, paint, { colour = true, repeat = null } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const brush = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas);
    paint(brush, width, height);
    if (colour) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    if (repeat) {
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(...repeat);
    }

    texture.again = (next) => { brush.clearRect(0, 0, width, height); next(brush, width, height); texture.needsUpdate = true; };
    return texture;
}

/* A soft round light, for lamps that should look brighter than they are. */
export const halo = drawn(128, 128, (brush) => {
    const fade = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255, 255, 255, 1)');
    fade.addColorStop(0.25, 'rgba(255, 255, 255, .42)');
    fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
    brush.fillStyle = fade;
    brush.fillRect(0, 0, 128, 128);
});

halo.userData.shared = true;                        // everybody uses this one, so nobody may throw it away

export function glow(colour, size, strength = 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: colour, transparent: true, opacity: strength, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sprite.scale.setScalar(size);
    return sprite;
}

export function box(width, height, depth, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
}

/* Moves a number towards another, evenly at any frame rate. */
export const ease = (from, to, pace, dt) => to + (from - to) * Math.exp(-pace * dt);

/* A night sky, with curtains of green light folding slowly across it. */
export function aurora() {
    return new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), new THREE.ShaderMaterial({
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
                float star = step(.985, hash(floor(cell) * vec2(1., .71))) * smoothstep(.42, .0, length(fract(cell) - .5));
                gl_FragColor = vec4(colour + star * smoothstep(.0, .3, up) * .9, 1.);
            }`,
    }));
}

/* Gives back everything a place was made of, once nobody is in it. */
export function discard(scene) {
    scene.background?.dispose?.();

    scene.traverse((one) => {
        one.geometry?.dispose();

        for (const material of [].concat(one.material ?? [])) {
            for (const value of [...Object.values(material), ...Object.values(material.uniforms ?? {}).map((uniform) => uniform.value)]) if (value?.isTexture && !value.userData.shared) value.dispose();

            material.dispose();
        }

        one.dispose?.();
    });
}

export class Stage {
    constructor(canvas) {
        this.canvas = canvas;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.now.smooth, powerPreference: 'high-performance' });
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.shadowMap.enabled = quality.now.shadow > 0;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.sharp = Math.min(window.devicePixelRatio || 1, quality.now.sharp);
        this.least = Math.max(0.6, this.sharp * 0.62);
        this.slow = 0;
        this.place = null;
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    show(place) {
        this.place = place;
        this.renderer.toneMappingExposure = place.exposure;
        this.resize();
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.renderer.setPixelRatio(this.sharp);
        this.renderer.setSize(this.width, this.height, false);
        if (!this.place) return;

        this.place.camera.aspect = this.width / this.height;
        this.place.resize?.(this.width, this.height);
        this.place.camera.updateProjectionMatrix();
    }

    draw(dt, time) {
        if (!this.place) return;

        this.place.step(dt, time, this.width, this.height);
        this.renderer.render(this.place.scene, this.place.camera);

        // On a slow machine, a softer picture is better than a slow one.
        this.slow = dt > 0.034 ? this.slow + 1 : Math.max(0, this.slow - 2);

        if (this.slow > 50) {
            this.slow = 0;

            // After that, places that have not been built yet have less in them.
            if (this.sharp * 0.8 >= this.least) { this.sharp *= 0.8; this.resize(); }
            else quality.lower();
        }
    }
}
