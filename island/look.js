/* ============================================================
   How things look: rock, foliage, weathering and water.

   The land has no painted texture. Every pixel works out for
   itself whether it is cliff, moss, grass or sand from its height
   and slope, then borrows fine detail from two small tiling maps.
   ============================================================ */

import * as THREE from 'three';
import { PLACES } from './places.js';

const COUNT = Object.keys(PLACES).length;

/* Shared by every material, and updated once a frame. */
export const air = {
    time:    { value: 0 },
    night:   { value: 0 },
    sunView: { value: new THREE.Vector3() },
    sunTint: { value: new THREE.Color() },

    wake:     { value: 1 },   // 0 while the island is still dark

    // Stage lights from the sky, one for each place on the island.
    lampFrom: { value: Array.from({ length: COUNT }, () => new THREE.Vector3()) },
    lampTo:   { value: Array.from({ length: COUNT }, () => new THREE.Vector3()) },
    lampSize: { value: Array.from({ length: COUNT }, () => new THREE.Vector3(1, 1, 0)) },   // radius, sideways stretch, brightness
    lampsOn:  { value: 0 },
};

/* The light that falls on a point. One cheap loop instead of several real
   lights, and nothing at all by day. */
const LAMPS = `
    uniform vec3 lampFrom[${COUNT}], lampTo[${COUNT}], lampSize[${COUNT}];
    uniform float lampsOn;

    vec3 stageLight(vec3 at, vec3 up) {
        if (lampsOn < 0.004) return vec3(0.0);
        float sum = 0.0;
        for (int i = 0; i < ${COUNT}; i++) {
            if (lampSize[i].z < 0.004) continue;
            vec3 axis = lampTo[i] - lampFrom[i], to = at - lampFrom[i];
            float down = dot(to, axis) / dot(axis, axis);
            vec3 off = to - axis * down;
            off.x /= lampSize[i].y;
            float edge = 1.0 - smoothstep(0.70, 1.0, length(off) / (lampSize[i].x * max(down, 0.05)));
            sum += edge * lampSize[i].z * (0.30 + 0.70 * max(dot(up, -normalize(to)), 0.0));
        }
        return vec3(1.0, 0.90, 0.72) * sum * lampsOn;
    }`;

const withLamps = (shader) => {
    for (const name of ['lampFrom', 'lampTo', 'lampSize', 'lampsOn']) shader.uniforms[name] = air[name];
};

/* A file in the same folder as this one, wherever the page is. */
export const beside = (name) => new URL(name, import.meta.url).href;

export const maps = {};

export async function loadMaps(sharp) {
    const loader = new THREE.TextureLoader();
    const [rock, soil, leaves] = await Promise.all(['rock.webp', 'soil.webp', 'leaves.webp'].map((name) => loader.loadAsync(beside(name))));

    for (const map of [rock, soil]) {
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.anisotropy = sharp;
    }

    leaves.colorSpace = THREE.SRGBColorSpace;
    leaves.anisotropy = sharp;
    Object.assign(maps, { rock, soil, leaves });
}


/* Adds world position and world direction to a standard material. */
function withPlace(shader) {
    shader.uniforms.rockMap = { value: maps.rock };
    shader.uniforms.soilMap = { value: maps.soil };
    withLamps(shader);

    shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAt;\nvarying vec3 vUp;')
        .replace('#include <project_vertex>', `#include <project_vertex>
            #ifdef USE_INSTANCING
                mat4 toWorld = modelMatrix * instanceMatrix;
            #else
                mat4 toWorld = modelMatrix;
            #endif
            vAt = (toWorld * vec4(transformed, 1.0)).xyz;
            vUp = normalize(mat3(toWorld) * objectNormal);`);

    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAt;
        varying vec3 vUp;
        uniform sampler2D rockMap, soilMap;

        // Detail projected from three sides: xyz bends the surface, w is height.
        vec4 around(sampler2D map, vec3 p, vec3 w) {
            vec3 x = texture2D(map, p.zy).xyz, y = texture2D(map, p.xz).xyz, z = texture2D(map, p.xy).xyz;
            vec2 bx = x.xy * 2.0 - 1.0, by = y.xy * 2.0 - 1.0, bz = z.xy * 2.0 - 1.0;
            return vec4(vec3(0.0, bx.y, bx.x) * w.x + vec3(by.x, 0.0, by.y) * w.y + vec3(bz.x, bz.y, 0.0) * w.z, dot(w, vec3(x.z, y.z, z.z)));
        }

        vec3 sides(vec3 n) {
            vec3 w = pow(abs(n), vec3(5.0));
            return w / (w.x + w.y + w.z);
        }
        ${LAMPS}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * stageLight(vAt, normalize(vUp));');
}


/* Limestone, moss, grass and sand. Needs a `bake` attribute holding
   (how open to the sky, broad variation). */
export function landMaterial() {
    const material = new THREE.MeshStandardMaterial({ roughness: 1 });

    material.onBeforeCompile = (shader) => {
        withPlace(shader);

        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nattribute vec2 bake;\nvarying vec2 vBake;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake;');

        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vBake;')
            .replace('#include <color_fragment>', `
                vec3 up = normalize(vUp), w = sides(up);
                float broad = vBake.y;

                vec4 crag = around(rockMap, vAt * 0.034, w), chip = around(rockMap, vAt * 0.17 + 0.37, w);
                vec4 clod = around(soilMap, vAt * 0.10, w), crumb = around(soilMap, vAt * 0.47, w);
                float rockH = crag.w * 0.62 + chip.w * 0.38, soilH = clod.w * 0.6 + crumb.w * 0.4;

                // Rain leaves long dark stains down the faces.
                float stain = texture2D(rockMap, vec2((vAt.x + vAt.z) * 0.021, vAt.y * 0.0035)).z;
                vec3 rock = mix(vec3(0.17, 0.155, 0.135), vec3(0.62, 0.565, 0.47), smoothstep(0.1, 0.85, rockH));
                rock *= mix(vec3(0.60, 0.58, 0.60), vec3(1.10, 1.05, 0.98), smoothstep(0.28, 0.66, stain));
                rock = mix(rock, rock * vec3(1.16, 0.92, 0.70), smoothstep(0.5, 0.8, broad) * 0.6);

                vec3 moss = mix(vec3(0.045, 0.085, 0.022), vec3(0.17, 0.25, 0.05), chip.w * (0.5 + broad));
                float mossy = smoothstep(0.30, 0.62, up.y + (rockH - 0.5) * 0.75 + (broad - 0.5) * 0.45);
                rock = mix(rock, moss, mossy * 0.92);

                vec3 turf = mix(vec3(0.050, 0.095, 0.022), vec3(0.20, 0.27, 0.070), soilH * 0.6 + broad * 0.45);
                turf = mix(turf, vec3(0.16, 0.115, 0.07) * (0.5 + soilH), smoothstep(0.62, 0.78, broad + (soilH - 0.5) * 0.4) * 0.6);
                vec3 sand = mix(vec3(0.46, 0.38, 0.25), vec3(0.80, 0.70, 0.50), soilH);

                float bank = 1.0 - smoothstep(5.0, 12.0, vAt.y);
                float grassy = smoothstep(0.56, 0.74, up.y + (soilH - rockH) * 0.22 + bank * 0.46);
                float sandy = 1.0 - smoothstep(1.2, 2.6, vAt.y + (soilH - 0.5) * 1.8 + (broad - 0.5) * 1.5);
                grassy = max(grassy, sandy * step(0.35, up.y));

                vec3 ground = mix(turf, sand, sandy);
                float wet = 1.0 - smoothstep(0.15, 1.1, vAt.y + (soilH - 0.5) * 0.5);
                diffuseColor.rgb = mix(rock, ground, grassy) * mix(1.0, 0.42, wet);

                vec3 bend = mix(crag.xyz * 1.05 + chip.xyz * 0.75, clod.xyz * 0.35 + crumb.xyz * 0.42, grassy);
                float hollow = mix(smoothstep(0.0, 0.42, rockH), 0.72 + 0.28 * soilH, grassy);`)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.86, 0.97, grassy), 0.30, wet);')
            .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(up + bend), 0.0)).xyz);')
            .replace('#include <aomap_fragment>', `#include <aomap_fragment>
                float open = vBake.x * hollow;
                reflectedLight.indirectDiffuse *= open;
                reflectedLight.directDiffuse *= mix(0.55, 1.0, open);`);
    };

    return material;
}


/* Gives plain materials some age: a rough surface and uneven colour. */
export function weather(material, { size = 0.2, bump = 0.4, stain = 0.4, moss = 0 } = {}) {
    material.onBeforeCompile = (shader) => {
        withPlace(shader);
        const n = (value) => value.toFixed(3);

        shader.fragmentShader = shader.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
                vec3 up = normalize(vUp), w = sides(up);
                vec4 worn = around(rockMap, vAt * ${n(size)}, w), fine = around(rockMap, vAt * ${n(size * 4.3)} + 0.21, w);
                float wear = worn.w * 0.6 + fine.w * 0.4;
                diffuseColor.rgb *= mix(1.0, 0.45 + 1.0 * wear, ${n(stain)});
                float green = ${n(moss)} * smoothstep(0.45, 0.8, max(up.y, 0.0) * 0.75 + (0.6 - wear) + 0.45 * (1.0 - smoothstep(1.0, 7.0, vAt.y)));
                diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05, 0.09, 0.02), vec3(0.20, 0.28, 0.06), fine.w), green);`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (0.5 - wear) * 0.35 * ${n(stain)} + green * 0.4, 0.05, 1.0);`)
            .replace('#include <normal_fragment_maps>', `
                vec3 bent = (viewMatrix * vec4(worn.xyz + fine.xyz * 0.7, 0.0)).xyz;
                normal = normalize(normal + bent * ${n(bump)});`);
    };

    // Different settings need different programs.
    material.customProgramCacheKey = () => [size, bump, stain, moss].join();
    return material;
}


/* Leaves: cut-out cards lit as one round crown, moved by the wind,
   and glowing when the sun is behind them. */
export function leafMaterial(sway) {
    const material = new THREE.MeshStandardMaterial({
        map: maps.leaves, vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, alphaTest: 0.42,
    });

    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, air);

        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nuniform float time;\nvarying vec3 vAt;')
            .replace('#include <project_vertex>', `#include <project_vertex>
                #ifdef USE_INSTANCING
                    vAt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
                #else
                    vAt = (modelMatrix * vec4(transformed, 1.0)).xyz;
                #endif`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                #ifdef USE_INSTANCING
                    vec3 rootAt = instanceMatrix[3].xyz;
                    float gust = sin(time * 0.9 + rootAt.x * 0.06 + rootAt.z * 0.045) * 0.6 + sin(time * 2.3 + rootAt.x * 0.4 + rootAt.z * 0.3) * 0.25 + 0.3;
                    float reach = max(position.y, 0.0) * ${sway.toFixed(3)};
                    transformed.x += gust * reach;
                    transformed.z += gust * reach * 0.5;
                    transformed += 0.05 * reach / (1.0 + reach) * sin(time * 4.0 + position.yzx * 3.0 + rootAt);
                #endif`);

        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nuniform vec3 sunView, sunTint;\nvarying vec3 vAt;\n${LAMPS}`)
            .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                float behind = pow(max(dot(-normalize(vViewPosition), sunView), 0.0), 3.0);
                totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15, 1.1, 0.45) * sunTint * (0.05 + 0.55 * behind);
                totalEmissiveRadiance += diffuseColor.rgb * stageLight(vAt, vec3(0.0, 1.0, 0.0));`);
    };

    material.customProgramCacheKey = () => `leaf${sway}`;
    return material;
}


/* Teaches the mirror water where the shore is, for shallows, foam and
   the glow at night. */
export function improveWater(sea, heights, grid) {
    const half = new Uint16Array(heights.length);
    heights.forEach((h, i) => { half[i] = THREE.DataUtils.toHalfFloat(h); });

    const bed = new THREE.DataTexture(half, grid.nx, grid.nz, THREE.RedFormat, THREE.HalfFloatType);
    bed.magFilter = bed.minFilter = THREE.LinearFilter;
    bed.needsUpdate = true;

    Object.assign(sea.material.uniforms, {
        bed: { value: bed }, night: air.night, lampFrom: air.lampFrom, lampTo: air.lampTo, lampSize: air.lampSize, lampsOn: air.lampsOn, wake: air.wake,
        box: { value: new THREE.Vector4(grid.x0, grid.z0, (grid.nx - 1) * grid.step, (grid.nz - 1) * grid.step) },
    });

    sea.material.fragmentShader = sea.material.fragmentShader
        .replace('uniform vec3 waterColor;', 'uniform vec3 waterColor;\nuniform sampler2D bed;\nuniform vec4 box;\nuniform float night, wake;' + LAMPS)
        .replace('vec3( 0.1 )', 'vec3( 0.1 ) * wake')
        .replace('float rf0 = 0.3;', 'float rf0 = 0.12;')
        .replace('vec3 outgoingLight = albedo;', `
            vec2 spot = (worldPosition.xz - box.xy) / box.zw;
            float inside = step(0.0, spot.x) * step(spot.x, 1.0) * step(0.0, spot.y) * step(spot.y, 1.0);
            float deep = mix(7.0, max(-texture2D(bed, spot).r, 0.0), inside);

            float shallow = exp(-deep * 0.75);
            float ripple = noise.x * 0.5 + 0.5;
            vec3 shoal = (waterColor * 1.6 + vec3(0.10, 0.20, 0.15)) * (sunColor * 0.9 + 0.25) * (0.7 + 0.6 * ripple);
            albedo = mix(albedo, shoal, shallow * (1.0 - reflectance) * 0.75);

            // Thin lines of foam roll in and break up on the shore.
            float roll = sin(deep * 4.6 + time * 2.4 + ripple * 5.0) * 0.5 + 0.5;
            float foam = smoothstep(0.62, 0.95, roll * (0.55 + ripple * 0.7)) * smoothstep(1.7, 0.15, deep) * 0.75;
            foam += smoothstep(0.32, 0.0, deep) * 0.35 * ripple;
            albedo = mix(albedo, (sunColor + 0.35) * vec3(0.95, 1.0, 1.0), foam * inside * (1.0 - night * 0.6));

            // At night the plankton lights up wherever the water moves.
            float glow = (foam * 1.5 + shallow * 0.16 * smoothstep(0.45, 0.9, ripple)) * inside * night * wake;
            vec3 outgoingLight = albedo + stageLight(worldPosition.xyz, vec3(0.0, 1.0, 0.0)) * (waterColor * 0.9 + vec3(0.02, 0.05, 0.05)) * (0.55 + 0.9 * ripple) + vec3(0.06, 0.75, 0.85) * glow;`);
}
