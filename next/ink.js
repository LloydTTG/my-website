/* ============================================================
   The Ink. A sheet of living black liquid over the whole page,
   drawn on the graphics card. It leaves clear whatever it is told to.
   ============================================================ */

const SHADER = `
precision highp float;
uniform vec2 size, from, hole, holeSize;
uniform float time, cover, edge, clear;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
    float sum = 0., much = .5;
    for (int i = 0; i < 5; i++) { sum += noise(p) * much; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; much *= .5; }
    return sum;
}

/* How deep the Ink is here. Below nothing means there is none. */
float depth(vec2 at) {
    float unit = max(size.x, size.y);
    vec2 p = at / unit;
    float slow = time * .045;
    float swirl = cloud(p * 5. + vec2(slow, -slow * .7) + cloud(p * 9. - slow) * .8);
    float fine = cloud(p * 26. + slow * 2.);

    // Out from the book, with fingers reaching ahead.
    float burst = cover * 1.55 - distance(p, from / unit) * 1.15 + (swirl - .5) * .5 * smoothstep(0., .15, cover) + (fine - .5) * .06;
    if (cover < .001) burst = -1.;

    // In from the edges of the room.
    vec2 rim = min(at, size - at) / unit;
    float in_ = edge * .3 - min(rim.x, rim.y) + (swirl - .52) * .26 * min(1., edge * 4.) + (fine - .5) * .03;
    if (edge < .001) in_ = -1.;

    float ink = max(burst, in_);

    // Room for whatever you are typing.
    vec2 gap = (at - hole) / holeSize;
    float open = 1. - length(gap) + (swirl - .5) * .55 + (fine - .5) * .12;
    return ink - clear * smoothstep(-.25, .5, open) * 2.4;
}

void main() {
    vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
    float ink = depth(at);
    if (ink < -.02) { gl_FragColor = vec4(0.); return; }

    // The surface is wet, so it catches the light.
    float step_ = max(size.x, size.y) * .004;
    vec3 face = normalize(vec3(depth(at + vec2(step_, 0.)) - ink, depth(at + vec2(0., step_)) - ink, .035));
    float shine = pow(max(0., dot(face, normalize(vec3(-.5, -.7, .75)))), 26.);
    float skin = 1. - smoothstep(0., .07, ink);
    vec3 sheen = mix(vec3(.10, .42, .38), vec3(.36, .16, .58), .5 + .5 * sin(ink * 40. + time * .5 + at.x * .01));

    vec3 colour = vec3(.012, .013, .03) + sheen * (skin * .34 + shine * .55) + shine * .2;
    float alpha = smoothstep(-.012, .012, ink);
    gl_FragColor = vec4(colour * alpha, alpha);
}`;

export class Ink {
    constructor(canvas) {
        this.canvas = canvas;
        this.set = { cover: 0, edge: 0, clear: 0 };        // where things are
        this.want = { cover: 0, edge: 0, clear: 0 };       // where they are going
        this.pace = { cover: 0.3, edge: 0.6, clear: 1.6 };  // and how fast, a second
        this.from = [0.5, 0.5];
        this.hole = [0, 0, 1, 1];

        const gl = this.gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
        if (!gl) return;

        const program = gl.createProgram();

        for (const [kind, text] of [[gl.VERTEX_SHADER, 'attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }'], [gl.FRAGMENT_SHADER, SHADER]]) {
            const shader = gl.createShader(kind);
            gl.shaderSource(shader, text);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }

        gl.linkProgram(program);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.warn('The Ink could not be drawn:', gl.getShaderInfoLog(gl.getAttachedShaders(program)[1]));
            this.gl = null;
            return;
        }

        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.bindAttribLocation(program, 0, 'at');
        gl.vertexAttribPointer(gl.getAttribLocation(program, 'at'), 2, gl.FLOAT, false, 0, 0);
        this.at = (name) => gl.getUniformLocation(program, name);
        canvas.addEventListener('webglcontextlost', () => { this.gl = null; });
    }

    /* Keep clear of an element, with some room around it. */
    around(el, room = 1.25) {
        const box = el.getBoundingClientRect();
        this.hole = [box.left + box.width / 2, box.top + box.height / 2, Math.max(60, box.width / 2 * room), Math.max(60, box.height / 2 * room * 1.25)];
    }

    draw(dt, time) {
        for (const key of ['cover', 'edge', 'clear']) {
            const gap = this.want[key] - this.set[key], most = this.pace[key] * dt;
            this.set[key] += Math.max(-most, Math.min(most, gap));
        }

        const { cover, edge, clear } = this.set, { gl, canvas } = this, quiet = cover < 0.001 && edge < 0.001;
        canvas.hidden = quiet;

        // Without a graphics card a plain dark sheet has to do.
        if (!gl) { canvas.style.background = `rgba(4, 5, 10, ${Math.min(0.94, cover)})`; return; }

        if (quiet) return;

        // Liquid has no hard detail, so half the pixels are plenty.
        const wide = window.innerWidth, high = window.innerHeight, scale = Math.min(0.6, 900 / Math.max(wide, high));
        const w = Math.round(wide * scale), h = Math.round(high * scale);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }

        gl.uniform2f(this.at('size'), w, h);
        gl.uniform2f(this.at('from'), this.from[0] * w, this.from[1] * h);
        gl.uniform2f(this.at('hole'), this.hole[0] * scale, this.hole[1] * scale);
        gl.uniform2f(this.at('holeSize'), this.hole[2] * scale, this.hole[3] * scale);
        gl.uniform1f(this.at('time'), time);
        gl.uniform1f(this.at('cover'), cover);
        gl.uniform1f(this.at('edge'), edge);
        gl.uniform1f(this.at('clear'), clear);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
}
