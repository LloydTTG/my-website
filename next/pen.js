/* ============================================================
   Pen and wash. Everybody in here came out of a book, so that is how they
   are drawn: a wash of colour that dried a little unevenly, shadows put in
   with a nib, and ink round the edges instead of a shine.

   INK is how much of it there is. At 0 they are only painted.
   ============================================================ */

const INK = 1;

const NIB = /* glsl */`
varying vec2 vPen;
uniform float penned;

float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); vec4 n = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y); }

/* Strokes that lean one way, as close together as the page allows. They swell
   in the dark, and run out where it gets light. */
float strokes(vec2 p, float lean, float close, float dark) {
    float c = cos(lean), s = sin(lean);
    vec2 q = vec2(c * p.x + s * p.y, c * p.y - s * p.x) * close;
    q.y += (blot(q * vec2(.11, .5)) - .5) * .9;
    float row = floor(q.y), wide = dark * (.55 + .45 * blot(vec2(q.x * .16 + row * 7.3, row))), far = abs(fract(q.y) - .5) * 2.;
    return smoothstep(0., .32, wide - far * .999);
}

vec3 inked(vec3 colour) {
    vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), eye = normalize(vViewPosition);
    float px = max(1e-5, length(vec2(dFdx(vPen.x), dFdy(vPen.y))) * .72), step_ = log2(1. / (px * 5.2)), at = floor(step_), t = smoothstep(.25, .75, step_ - at);

    float light = dot(n, normalize(vec3(-.38, .52, .76))) + (blot(vPen * 34.) - .5) * .22, grey = dot(colour, vec3(.3, .59, .11));
    float dark = smoothstep(.56, -.12, light), deep = smoothstep(.16, -.4, light), edge = smoothstep(.34, .1, abs(dot(n, eye)));

    float one = mix(strokes(vPen, .82, exp2(at), dark), strokes(vPen, .82, exp2(at + 1.), dark), t), two = mix(strokes(vPen + 3.7, -.66, exp2(at), deep), strokes(vPen + 3.7, -.66, exp2(at + 1.), deep), t);

    // The wash: a little paler and warmer, darker where it pooled.
    vec3 paper = vec3(1., .965, .885);
    float pool = blot(vPen * 11.) * .6 + blot(vPen * 27. + 9.) * .4;
    vec3 wash = mix(colour, vec3(grey), .16 * penned * penned) * paper;
    wash *= .93 + .17 * pool;
    wash *= 1. - .07 * blot(gl_FragCoord.xy * .9);

    vec3 ink = mix(vec3(.010, .020, .020), wash * .16, .35);
    return mix(colour, mix(wash, ink, clamp(max(max(one * .62, two * .66), edge * .7), 0., .86)), penned);
}
`;

const mine = new WeakSet();

/* Draws whatever is made of `material` like that. `much` is for the places
   where somebody with a pen would hold back, such as a face. */
export function penned(material, much = 1) {
    if (!INK || mine.has(material) || !material.isMToonMaterial) return material;

    mine.add(material);

    const before = material.onBeforeCompile, key = material.customProgramCacheKey;

    material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        shader.uniforms.penned = { value: much * INK };
        shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vPen;\nvoid main() {').replace('vViewPosition = - mvPosition.xyz;', 'vViewPosition = - mvPosition.xyz;\n  vPen = mvPosition.xy - modelViewMatrix[3].xy;');
        shader.fragmentShader = shader.fragmentShader.replace('void postCorrection() {', `${NIB}\nvoid postCorrection() {\n  #ifndef OUTLINE\n    gl_FragColor.rgb = inked(gl_FragColor.rgb);\n  #endif\n`);
    };
    material.customProgramCacheKey = () => `${key.call(material)},pen`;
    material.needsUpdate = true;

    return material;
}

/* Somebody who came ready made: how much of it each part of them gets. */
export function drawnWith(material) {
    const { name } = material;
    if (/EYE|Eye|Brow|Mouth/i.test(name)) return material;

    // No more shine on the hair, and a nib that presses a little harder round it all.
    if (/HAIR/.test(name)) { material.emissive?.set(0); material.matcapFactor?.set(0); material.parametricRimColorFactor?.set(0); }
    if (material.isOutline) { material.outlineWidthFactor *= 1.5; material.outlineColorFactor?.set('#0a1413'); return material; }

    return penned(material, /Face/.test(name) ? 0.5 : /SKIN/.test(name) ? 0.72 : /HAIR/.test(name) ? 0.8 : 1);
}


/* A gown with somebody walking in it. Each knee pushes the front of it out in
   turn, the hem is late, and a slow wave goes round it. `where` is how that
   piece sits on the whole skirt, and `steps` is shared by all of the pieces:
   left knee, right knee, how far behind the hem is, and where the wave is. */
export function hung(material, where, steps) {
    const before = material.onBeforeCompile, key = material.customProgramCacheKey, back = where.clone().invert();

    material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        Object.assign(shader.uniforms, { hang: { value: where }, unhang: { value: back }, steps });
        shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform mat4 hang, unhang;\nuniform vec4 steps;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
  {
    vec3 q = (hang * vec4(transformed, 1.)).xyz;
    float down = clamp((.84 - q.y) / 1.3, 0., 1.), wide = max(.04, length(q.xz)), side = q.x / wide, front = q.z / wide;
    float knee = sin(min(1., down * 1.12) * 2.05) * smoothstep(-.15, .75, front);
    float much = steps.x * smoothstep(-.95, .55, side) + steps.y * smoothstep(-.95, .55, -side);
    q.z += knee * much * .12 - steps.z * down * down * .2 * (1. - .35 * front);
    q.xz *= 1. + sin(atan(q.x, q.z) * 3. + q.y * 5. + steps.w) * .035 * down * min(1., steps.z * 2.5);
    transformed = (unhang * vec4(q, 1.)).xyz;
  }`);
    };
    material.customProgramCacheKey = () => `${key.call(material)},hung`;
    material.needsUpdate = true;
}
