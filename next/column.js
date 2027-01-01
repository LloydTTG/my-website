/* ============================================================
   The terminal. It is a column of light with everything in it, and it goes
   up for as long as there is anything to know, so nobody has seen the top.
   There is one in the hall, and it is the same one that you can see from
   anywhere in Sagacity.
   ============================================================ */

import * as THREE from 'three';
import { dice, drawn, glow } from './stage.js';

const TAU = Math.PI * 2;

/* What goes past, if you stand close enough: writing, mostly, and whatever the writing is about. */
let page = null;

const pages = () => page ??= drawn(1024, 1024, (b, w, h) => {
    const roll = dice(1201);
    b.fillStyle = b.strokeStyle = '#ffffff';
    b.lineCap = 'round';

    // Eight columns of it, each of them in a different hand.
    for (let c = 0; c < 8; c++) {
        const x0 = c * 128 + 10;

        for (let y = 8; y < h - 8;) {
            const kind = roll();

            if (kind > 0.93) {
                // A drawing of something with parts.
                const r = 26 + roll() * 22, x = x0 + 54, m = y + r + 6;
                b.globalAlpha = 0.95; b.lineWidth = 2.4;
                b.beginPath(); b.arc(x, m, r, 0, TAU); b.stroke();
                b.beginPath(); b.arc(x, m, r * 0.62, 0, TAU); b.stroke();
                for (let k = 0, n = 3 + Math.floor(roll() * 5); k < n; k++) { const a = k / n * TAU; b.beginPath(); b.moveTo(x + Math.cos(a) * r * 0.62, m + Math.sin(a) * r * 0.62); b.lineTo(x + Math.cos(a + 1.9) * r, m + Math.sin(a + 1.9) * r); b.stroke(); }
                y += r * 2 + 20;
            } else if (kind > 0.88) {
                // A book, seen from the front.
                b.globalAlpha = 0.9; b.lineWidth = 3; b.strokeRect(x0 + 32, y, 42, 56); b.fillRect(x0 + 40, y + 12, 26, 4); b.fillRect(x0 + 40, y + 21, 18, 4);
                y += 72;
            } else {
                b.globalAlpha = 0.35 + roll() * 0.65;
                for (let x = x0; x < x0 + 104;) { const long = 5 + roll() * 24; b.fillRect(x, y, Math.min(long, x0 + 106 - x), 4.4); x += long + 6; }
                y += roll() > 0.86 ? 22 : 10;
            }
        }
    }

    b.globalAlpha = 1;
});

const VERTEX = 'varying vec2 at; varying float edge, up; void main() { at = uv; up = (modelMatrix * vec4(position, 1.)).y; vec4 p = modelViewMatrix * vec4(position, 1.); edge = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }';

/* `wide` is how far it is across the middle, and `tall` only has to be further than you can see. */
export function column({ wide = 3, tall = 320, from = 0 } = {}) {
    const group = new THREE.Group(), clock = { value: 0 }, much = { value: 1 }, map = pages();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const skin = (across, pace, bright, tint, rim) => new THREE.ShaderMaterial({
        uniforms: { map: { value: map }, clock, much, tint: { value: new THREE.Color(tint) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: VERTEX,
        fragmentShader: `varying vec2 at; varying float edge, up; uniform sampler2D map; uniform float clock, much; uniform vec3 tint;
            void main() {
                float lane = floor(at.x * ${(across * 8).toFixed(1)}), slip = fract(sin(lane * 12.9898) * 43758.5453);
                vec2 on = vec2(at.x * ${across.toFixed(1)}, at.y * ${(tall / (TAU * wide / 2) * across).toFixed(3)} - clock * ${pace.toFixed(3)} * (.4 + slip));
                float ink = texture2D(map, on).r, scan = .86 + .14 * sin(up * 26. - clock * 3.), rim = pow(1. - edge, 2.2);
                float high = exp(-max(0., up - ${from.toFixed(1)}) * .006), foot = smoothstep(${from.toFixed(1)}, ${(from + 1.6).toFixed(1)}, up);
                float pulse = .75 + .6 * pow(.5 + .5 * sin(up * .16 - clock * 1.1), 6.);
                gl_FragColor = vec4(mix(tint, vec3(1.), ink * .45), much * high * (.25 + .75 * foot) * scan * pulse * (ink * ${bright.toFixed(2)} * (.35 + edge * .65) + .05 + rim * ${rim.toFixed(2)}));
            }`,
    });

    const tube = (r, ...how) => { const one = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tall, 64, 1, true), skin(...how)); one.position.y = from + tall / 2; one.frustumCulled = false; group.add(one); return one; };
    const outer = tube(wide / 2, 1.5, 0.022, 0.9, '#6dffc0', 0.5), inner = tube(wide * 0.31, 1, 0.045, 0.6, '#a4ffd8', 0.25);

    // The middle of it is only light.
    const core = new THREE.Mesh(new THREE.CylinderGeometry(wide * 0.075, wide * 0.075, tall, 20, 1, true), new THREE.ShaderMaterial({ uniforms: { much }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: VERTEX, fragmentShader: `varying vec2 at; varying float edge, up; uniform float much; void main() { gl_FragColor = vec4(.86, 1., .94, much * edge * edge * .62 * exp(-max(0., up - ${from.toFixed(1)}) * .005)); }` }));
    core.position.y = from + tall / 2;
    core.frustumCulled = false;

    // Rings round it, further apart the further up they are.
    const hoops = Array.from({ length: 9 }, (_, i) => { const one = new THREE.Mesh(new THREE.TorusGeometry(wide * (0.58 + (i % 3) * 0.07), wide * 0.008, 6, 90), new THREE.MeshBasicMaterial({ color: '#c4ffe4', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); one.position.y = from + wide * (0.5 + i * 0.95 + i * i * 0.16); one.rotation.x = Math.PI / 2; group.add(one); return one; });
    const foot = glow('#8dffcb', wide * 3.4, 0.6);
    foot.position.y = from + wide * 0.15;
    group.add(core, foot);

    return {
        group,

        /* `bright` is from 0 to 1. */
        step(time, bright = 1) {
            clock.value = time;
            much.value = bright;
            group.visible = bright > 0.01;
            outer.rotation.y = time * 0.05;
            inner.rotation.y = -time * 0.09;
            foot.material.opacity = bright * (0.5 + Math.sin(time * 1.1) * 0.08);
            hoops.forEach((one, i) => { one.rotation.set(Math.PI / 2 + Math.sin(time * 0.4 + i) * 0.1, Math.cos(time * 0.33 + i * 1.3) * 0.1, 0); one.material.opacity = bright * (0.75 - i * 0.06); });
        },
    };
}
