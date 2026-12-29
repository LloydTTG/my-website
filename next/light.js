/* ============================================================
   What holograms are made of, for everybody who is one.
   ============================================================ */

import * as THREE from 'three';

/* Light that stands where a surface would. Bright at the edges, and never
   quite still. */
export const hologram = (colour) => new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(colour) }, time: { value: 0 }, much: { value: 1 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 face, eye; varying float up; void main() { vec4 at = modelViewMatrix * vec4(position, 1.); face = normalMatrix * normal; eye = -at.xyz; up = position.y; gl_Position = projectionMatrix * at; }',
    fragmentShader: `
        uniform vec3 tint; uniform float time, much; varying vec3 face, eye; varying float up;
        void main() {
            float rim = pow(1. - abs(dot(normalize(face), normalize(eye))), 1.6);
            float scan = .72 + .28 * sin(up * 150. - time * 5.);
            float sweep = smoothstep(.06, 0., abs(fract(up * .5 - time * .22) - .5));
            gl_FragColor = vec4(tint, (.2 + rim * .75 + sweep * .4) * scan * much);
        }`,
});
