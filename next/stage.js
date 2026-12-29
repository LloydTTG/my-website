/* ============================================================
   What the two places in the game share: one canvas, one renderer,
   and a few things to build with.
   ============================================================ */

import * as THREE from 'three';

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
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.sharp = Math.min(window.devicePixelRatio || 1, 1.75);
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

        if (this.slow > 50 && this.sharp > 0.7) {
            this.sharp *= 0.8;
            this.slow = 0;
            this.resize();
        }
    }
}
