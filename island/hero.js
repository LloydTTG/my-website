/* ============================================================
   Hero: a CMOS inverter layout that comes apart on scroll.

   Needs inverter.glb (one mesh per layer) and hero-still.webp
   beside it. Falls back to the still for reduced motion, for
   browsers without WebGL and when a download fails.
   ============================================================ */

const MODEL_URL = new URL('inverter.glb', import.meta.url).href;
const STILL_URL = new URL('hero-still.webp', import.meta.url).href;

/* lift:  how far the layer rises when fully apart, in microns.
   step:  the caption during which the layer is picked out.
   tag:   the label, on one mesh per visible group.
   low:   ties the label line to the bottom of the layer. */
const LAYERS = {
    substrate:   { color: '#39434f', rough: 0.75, metal: 0.0, lift: 0.0, step: 1, tag: 'p-type substrate' },
    nwell:       { color: '#7489a3', rough: 0.70, metal: 0.0, lift: 0.8, step: 1, tag: 'n-well', low: true },
    n_diffusion: { color: '#12805c', rough: 0.60, metal: 0.0, lift: 1.7, step: 2, tag: 'n+ and p+ diffusion' },
    p_diffusion: { color: '#e8642c', rough: 0.60, metal: 0.0, lift: 1.7, step: 2 },
    poly:        { color: '#c91f37', rough: 0.45, metal: 0.0, lift: 2.6, step: 3, tag: 'Polysilicon gates' },
    licon:       { color: '#4d4a45', rough: 0.35, metal: 0.4, lift: 3.3, step: 4 },
    li1:         { color: '#2358c9', rough: 0.45, metal: 0.1, lift: 3.9, step: 4, tag: 'Local wiring' },
    mcon:        { color: '#4d4a45', rough: 0.35, metal: 0.4, lift: 4.5, step: 5 },
    met1:        { color: '#eef1f4', rough: 0.30, metal: 0.3, lift: 5.1, step: 5, tag: 'Metal 1' },
};

const STEPS    = 7;      // number of captions, first and last included
const BASE_YAW = -0.62;  // resting angle, in radians
const FADED    = 0.68;   // how far the other layers sink into the page

const root   = document.documentElement;
const hero   = document.getElementById('hero');
const stage  = document.getElementById('stage');
const tagBox = document.getElementById('tags');
const copies = [...stage.querySelectorAll('.copy')];

const clamp  = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };


function showStill() {
    if (root.classList.contains('flat')) return;

    root.classList.add('flat');

    const img = new Image();
    img.className = 'still';
    img.alt = 'The layers of a CMOS inverter layout, pulled apart: substrate, n-well, diffusion, gates, contacts and metal.';
    img.src = STILL_URL;
    stage.prepend(img);
}


async function start() {
    const THREE = await import('three');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    const gltf = await new GLTFLoader().loadAsync(MODEL_URL);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;

    const sun = new THREE.DirectionalLight('#fff3d0', 2.6);
    sun.position.set(-5, 11, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -6, near: 1, far: 26 });
    scene.add(sun);

    // Soft contact shadow on the page itself.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#5a3d00', opacity: 0.28 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.81;
    floor.receiveShadow = true;
    scene.add(floor);

    // The layout is tall and narrow, so it is laid on its side.
    const model = new THREE.Group();
    gltf.scene.rotation.y = Math.PI / 2;
    model.add(gltf.scene);
    scene.add(model);

    const page   = new THREE.Color(getComputedStyle(document.body).backgroundColor);
    const layers = [];

    gltf.scene.traverse((mesh) => {
        const spec = LAYERS[mesh.name];
        if (!mesh.isMesh || !spec) return;

        mesh.castShadow = mesh.receiveShadow = true;
        mesh.material = new THREE.MeshStandardMaterial({ color: spec.color, roughness: spec.rough, metalness: spec.metal });
        mesh.geometry.computeBoundingBox();

        const layer = { ...spec, mesh, own: new THREE.Color(spec.color), fade: 0, box: mesh.geometry.boundingBox };

        if (spec.tag) {
            layer.el = document.createElement('span');
            layer.el.textContent = spec.tag;
            tagBox.appendChild(layer.el);
        }

        layers.push(layer);
    });

    if (layers.length !== Object.keys(LAYERS).length) throw new Error('The model is missing a layer.');

    stage.prepend(renderer.domElement);

    let width = 0, height = 0, narrow = false;
    let shown = -1, progress = 0, yaw = 0, dragX = null, last = 0, spin = 0;


    function resize() {
        width  = stage.clientWidth;
        height = stage.clientHeight;
        narrow = window.matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)').matches;

        renderer.setSize(width, height, false);
        camera.aspect = width / height;
    }


    function readScroll() {
        const travel = hero.offsetHeight - height;
        return travel > 0 ? clamp(-hero.getBoundingClientRect().top / travel, 0, 1) : 0;
    }


    function placeCamera(apart) {
        // Keep the whole stack in frame, whatever the window shape.
        const tall   = 3.1 + 5.0 * apart;
        const wide   = 8.4;
        const tan    = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const shareW = narrow ? 0.92 : 0.55 - 0.06 * apart;
        const shareH = narrow ? 0.46 : 0.80 - 0.07 * apart;
        const dist   = Math.max(tall / (2 * tan * shareH), wide / (2 * tan * camera.aspect * shareW));
        const pitch  = 0.62 - 0.22 * apart;
        const midY   = 0.35 + 2.45 * apart;

        camera.position.set(0, midY + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
        camera.lookAt(0, midY, 0);

        // Slide the picture off centre to leave room for the words.
        camera.setViewOffset(width, height, narrow ? 0 : -width * (0.185 - (width > 1200 ? 0.055 : 0) * apart), narrow ? height * (0.17 - 0.03 * apart) : -height * 0.02, width, height);
        camera.updateProjectionMatrix();
    }


    const point = new THREE.Vector3();

    /* The furthest right corner of a layer, in pixels on the stage. */
    function rightCorner(layer) {
        const y = layer.low ? layer.box.min.y : layer.box.max.y;
        let best = null;

        for (const x of [layer.box.min.x, layer.box.max.x]) {
            for (const z of [layer.box.min.z, layer.box.max.z]) {
                point.set(x, y, z).applyMatrix4(layer.mesh.matrixWorld).project(camera);
                if (!best || point.x > best.x) best = { x: point.x, y: point.y };
            }
        }

        return { x: (best.x + 1) / 2 * width, y: (1 - best.y) / 2 * height };
    }


    /* Labels share one column to the right of the model, each with a
       line back to its layer. Phones rely on the captions instead. */
    function placeTags(apart, step) {
        const show = narrow ? 0 : smooth(0.75, 1, apart);
        tagBox.style.opacity = show;
        if (!show) return;

        const rows   = layers.filter((layer) => layer.el).map((layer) => ({ layer, ...rightCorner(layer) }));
        const column = Math.max(...rows.map((row) => row.x)) + 22;
        let floorY   = -Infinity;

        // Without room for every label, show none rather than cut one off.
        const widest = Math.max(...rows.map((row) => row.layer.el.offsetWidth));
        if (column + widest > width - 12) { tagBox.style.opacity = 0; return; }

        rows.sort((a, b) => a.y - b.y).forEach(({ layer, x, y }) => {
            const top = Math.max(y - 10, floorY + 24);
            floorY = top;

            layer.el.style.transform = `translate(${column.toFixed(1)}px, ${top.toFixed(1)}px)`;
            layer.el.style.setProperty('--line', `${(column - x - 12).toFixed(1)}px`);
            layer.el.classList.toggle('on', layer.step === step);
        });
    }


    function draw(now) {
        const dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;

        // Ease towards the scroll position so a mouse wheel does not jump.
        progress += (readScroll() - progress) * (1 - Math.exp(-dt * 9));

        const step  = Math.min(STEPS - 1, Math.floor(progress * STEPS));
        const apart = smooth(0.06, 0.17, progress) * (1 - smooth(0.85, 0.95, progress));

        if (step !== shown) {
            copies.forEach((copy, i) => copy.classList.toggle('on', i === step));
            shown = step;
        }

        if (dragX === null) spin += dt * 0.18 * (1 - apart);
        model.rotation.y = BASE_YAW + yaw + 0.22 * Math.sin(spin) + progress * 0.5;

        const focus = step > 0 && step < STEPS - 1;

        for (const layer of layers) {
            const goal = focus && layer.step !== step ? FADED * apart : 0;
            layer.fade += (goal - layer.fade) * (1 - Math.exp(-dt * 8));
            layer.mesh.position.y = layer.lift * apart;
            layer.mesh.material.color.copy(layer.own).lerp(page, layer.fade);
        }

        placeCamera(apart);
        scene.updateMatrixWorld();
        placeTags(apart, step);
        renderer.render(scene, camera);
    }


    const canvas = renderer.domElement;

    canvas.addEventListener('pointerdown', (event) => {
        dragX = event.clientX;
        canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener('pointermove', (event) => {
        if (dragX === null) return;
        yaw += (event.clientX - dragX) * 0.008;
        dragX = event.clientX;
    });

    for (const name of ['pointerup', 'pointercancel']) {
        canvas.addEventListener(name, () => { dragX = null; });
    }

    canvas.addEventListener('webglcontextlost', () => {
        renderer.setAnimationLoop(null);
        showStill();
    });

    resize();
    new ResizeObserver(resize).observe(stage);

    // Nothing is drawn while the hero is off screen.
    new IntersectionObserver(([entry]) => {
        renderer.setAnimationLoop(entry.isIntersecting ? draw : null);
    }).observe(stage);

    document.fonts?.ready.then(() => layers.forEach((layer) => { layer.w = 0; }));
}


if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showStill();
} else {
    start().catch((err) => {
        console.warn('Hero fell back to the still image:', err);
        showStill();
    });
}
