/* ============================================================
   Puts the island together and runs the show.

   places.js     what stands where
   flight.js     camera path and time of day
   glide.js      taps, stops and the pace between them
   land.js       cliffs, river and fields
   plants.js     trees, palms and grass
   landmarks.js  frame, piano, cabin, chip and name
   gym.js        the hall, its equipment and the lift boards
   sky.js        sky, sea, waterfalls, lanterns and light beams
   look.js       rock, foliage and water materials
   air.js        mist, light shafts, glow and grading
   walk.js       first person controls for the gym field
   markers.js    names with diamonds, pinned to places
   ============================================================ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, mix, smooth } from './maths.js';
import { CHIP, GYM, PHONE, PLACES, PLANET, PORTRAIT, QUALITY } from './places.js';
import { DAY, flightAt, SEAT, widen, zoomAt } from './flight.js';
import { Glide, listen, STOPS } from './glide.js';
import { buildIslets, buildLand, GRID, heightAt, heights } from './land.js';
import { buildMushrooms, buildPlants } from './plants.js';
import { buildCabin, buildCharge, buildChip, buildFrame, buildName, buildPath, buildPiano, shiny, solid } from './landmarks.js';
import { buildBeams, buildBirds, buildFalls, buildLanterns, buildMist, buildMotes, buildSea, buildSky } from './sky.js';
import { air, beside, improveWater, loadMaps, weather } from './look.js';
import { buildAir } from './air.js';
import { BLOCKS, STATIONS, bestLifts, buildGym } from './gym.js';
import { Walker } from './walk.js';
import { Markers } from './markers.js';


/* Sets a model on its plot, at the right height and on the ground. A
   model that fails to load leaves the plot empty and the rest alone. */
async function standOn(scene, place, loader) {
    try {
        const model = typeof place.model === 'function' ? place.model() : (await loader.loadAsync(beside(place.model))).scene;
        const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3());
        const scale = place.height / (size.y || 1), [x, , z] = place.at, stand = new THREE.Group();

        // Shadows, and the light from the stage lamps.
        const materials = new Set();
        model.traverse((mesh) => {
            mesh.castShadow = mesh.receiveShadow = true;
            if (mesh.material?.isMeshStandardMaterial) materials.add(mesh.material);
        });
        for (const material of materials) weather(material, { bump: 0, stain: 0, moss: 0 });

        model.position.sub(middle.setY(box.min.y));
        stand.add(model);
        stand.scale.setScalar(scale);
        stand.position.set(x, heightAt(x, z), z);
        scene.add(stand);
    } catch (err) {
        console.warn(`The model for ${place.label} did not load:`, err);
    }
}


export async function startWorld({ stage, captions, stops, lifts, pad, layer, veil, onWalk, onVisit, onStop, onReady }) {
    const renderer = new THREE.WebGLRenderer({ antialias: !QUALITY.air, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY.pixels));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const loader = new GLTFLoader();
    const [nameFile, chipFile] = await Promise.all([...['name.glb', 'inverter.glb'].map((name) => loader.loadAsync(beside(name))), loadMaps(PHONE ? 4 : 12), document.fonts?.load('700 90px "Familjen Grotesk"')]);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#ffffff', 0.003);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.15, 3000);
    camera.layers.enable(1);

    const fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
    const sun = new THREE.DirectionalLight('#ffffff', 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(QUALITY.shadow, QUALITY.shadow);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.12;
    Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 520 });
    scene.add(fill, sun, sun.target);

    const sky = buildSky(), sea = buildSea(), mist = QUALITY.air ? null : buildMist(), lanterns = buildLanterns(), birds = buildBirds(), charge = buildCharge();
    scene.add(sky, sea, buildLand(), buildIslets());
    buildPlants(scene);
    improveWater(sea, heights, GRID);

    const falls = buildFalls(scene), mushrooms = buildMushrooms(), motes = buildMotes();
    scene.add(mushrooms.group, motes);
    if (mist) scene.add(mist.group);

    const piano = buildPiano(), cabin = buildCabin(), chip = buildChip(chipFile), name = buildName(nameFile);
    const frame = buildFrame();
    const gym = buildGym({ solid, weather, lifts: bestLifts(lifts) });
    gym.group.position.set(GYM.x, GYM.floor, GYM.z);
    scene.add(gym.group, buildPath(), frame, piano.group, cabin.group, chip.group, name.group, lanterns.group, birds, charge.group, charge.lamp);

    // Places added on the spare plots.
    for (const one of Object.values(PLACES)) if (one.model) standOn(scene, one, loader);

    const beams = buildBeams();
    scene.add(beams.group);

    let effects = QUALITY.air ? buildAir(renderer, scene, camera) : null;

    // A small daylight sky for the steel, gold and black lacquer to mirror.
    const studio = new THREE.Scene(), dome = buildSky(), noon = DAY.find((key) => key.p === 0.42);
    dome.material.uniforms.top.value.copy(noon.top);
    dome.material.uniforms.low.value.copy(noon.low);
    dome.material.uniforms.glow.value.copy(noon.sun);
    dome.material.uniforms.sun.value.set(0.4, 0.8, 0.45).normalize();
    dome.scale.setScalar(0.05);
    studio.add(dome, new THREE.Mesh(new THREE.CircleGeometry(74, 32).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({ color: '#5d5c55' })));
    const mirror = new THREE.PMREMGenerator(renderer).fromScene(studio, 0, 0.1, 200).texture;
    for (const material of shiny) material.envMap = mirror;

    stage.prepend(renderer.domElement);

    // The reflection and the shadows take turns, one redrawn per frame.
    let turn = 0;
    const reflect = sea.onBeforeRender;
    sea.onBeforeRender = (...args) => { if (turn % 2 === 0) reflect(...args); };
    renderer.shadowMap.autoUpdate = false;

    let width = 1, height = 1, tall = false, wideFov = 42, progress = -1, last = 0, clock = 0, shown = null, rested = null;
    const lean = { x: 0, y: 0, toX: 0, toY: 0 };
    const spot = new THREE.Vector3(), aim = new THREE.Vector3(), beam = new THREE.Vector3(), dummy = new THREE.Object3D();


    const inHall = (x, z) => Math.abs(x - GYM.x) < 18.3 && Math.abs(z - GYM.z) < 14.4;
    const walker = new Walker(renderer.domElement, pad, {
        x: GYM.x, z: GYM.z, floor: GYM.floor, blocks: BLOCKS, heightAt, inside: inHall,
        field: { x0: GYM.x - 40, x1: GYM.x + 46, z0: GYM.z - 44, z1: GYM.z + 42 },
    });
    let blend = 0;   // 1 while walking, easing back to 0 on the way out
    const stood = { spot: new THREE.Vector3(), aim: new THREE.Vector3() };

    /* A closer look at one lift, from the tour or while walking. */
    const visit = { key: null, blend: 0, spot: new THREE.Vector3(), aim: new THREE.Vector3() };

    function visitStation(key) {
        if (key && !STATIONS[key]) return;
        visit.key = key;
        walker.paused = Boolean(key);
        walker.keys.clear();
        onVisit(key);
    }

    const hall = new THREE.Vector3(GYM.x, GYM.floor, GYM.z);
    const markers = new Markers(layer, Object.entries(STATIONS).map(([key, one]) => ({ key, label: one.label, at: new THREE.Vector3(...one.mark).add(hall) })), visitStation);

    window.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const order = Object.keys(STATIONS);

        if (visit.key) {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.code];
            if (event.code === 'Escape' || event.code === 'KeyE') visitStation(null);
            else if (step) visitStation(order[(order.indexOf(visit.key) + step + order.length) % order.length]);
            else return;
            event.preventDefault();
            event.stopImmediatePropagation();
        } else if (event.code === 'KeyE' && walker.on && markers.near) {
            visitStation(markers.near.key);
            event.stopImmediatePropagation();
        }
    }, true);

    /* Straight to a place: dive towards it, dip to black, and arrive
       already slowing down. */
    const trip = { go: null, href: null, at: 0, moved: false, spot: new THREE.Vector3(), aim: new THREE.Vector3(), to: new THREE.Vector3() };

    function travelTo(go, place = Object.values(PLACES).find((one) => Math.abs(one.go - go) < 0.05)) {
        if (trip.go !== null || walker.on || !(Number.isFinite(go) || place?.href)) return;
        if (visit.key) visitStation(null);
        glide.stop();

        Object.assign(trip, { go: go ?? progress, href: go === undefined ? place.href : null, at: 0, moved: false });
        trip.spot.copy(camera.position);
        trip.aim.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(120));
        trip.to.set(...(place?.mark ?? [9, 20, 0]));
    }

    function moveTrip(dt) {
        if (trip.go === null) return;
        trip.at += dt;

        if (!trip.moved) {
            const t = clamp(trip.at / 0.95), pull = t * t;
            spot.copy(trip.spot).lerp(trip.to, pull * 0.42);
            aim.copy(trip.aim).lerp(trip.to, smooth(0, 0.8, t));
            veil.style.opacity = smooth(0.45, 1, t);

            // A place without a stop on the tour opens its page instead.
            if (t === 1 && trip.href) {
                window.location.assign(trip.href);
                trip.at = -1e9;
            } else if (t === 1) {
                trip.moved = true;
                trip.at = 0;
                progress = Math.max(-1, trip.go - 0.02);
                glide.start(progress, trip.go);
                flightAt(progress, 1, spot);
                flightAt(progress, 2, aim);
                if (tall) widen(progress, spot, aim);
            }
        } else {
            veil.style.opacity = 1 - smooth(0.12, 0.85, trip.at);
            if (trip.at > 0.9) trip.go = null;
        }
    }

    // A point in the sky, a long way off in the direction given.
    const skyward = (round, up) => {
        const a = round * Math.PI / 180, b = up * Math.PI / 180;
        return [SEAT[0] + Math.sin(a) * Math.cos(b) * 600, SEAT[1] + Math.sin(b) * 600, SEAT[2] - Math.cos(a) * Math.cos(b) * 600];
    };
    const planet = { label: PLANET.label, href: PLANET.href, mark: skyward(PLANET.round, PLANET.up) };

    const signs = Object.entries(PLACES).filter(([, one]) => one.mark).map(([key, one]) => ({ key, label: one.label, quiet: true, left: one.left, at: new THREE.Vector3(...one.mark) }));
    signs.push({ key: 'planet', label: PLANET.label, quiet: true, at: new THREE.Vector3(...skyward(PLANET.round + 6, PLANET.up - 3.6)) });

    const places = new Markers(layer, signs, (key) => {
        const one = key === 'planet' ? planet : PLACES[key];
        travelTo(one.go, one);
    }, 'Go to the');

    /* The show. One light leads and the ones before it dim, so there is
       a single thing to look at until the house lights come up. */
    const lit   = Object.fromEntries(Object.keys(PLACES).map((key) => [key, 0]));
    const focus = Object.fromEntries(Object.keys(PLACES).map((key) => [key, 0]));
    let hot = null;   // the place being pointed at, once the island is lit

    // Pointing at a name, or at its diamond, picks that place out.
    const point = (el, key) => {
        for (const name of ['pointerenter', 'focus']) el.addEventListener(name, () => { hot = key; });
        for (const name of ['pointerleave', 'blur']) el.addEventListener(name, () => { if (hot === key) hot = null; });
    };
    for (const item of places.items) point(item.el, item.key);
    for (const one of stops) point(one.el, one.key);

    function lightPlaces(dt) {
        const before = progress < -0.0305, house = before ? smooth(-0.19, -0.11, progress) : 1;
        const map = (before && house > 0.5) || progress > 0.975;
        air.lampsOn.value = before || progress > 0.94 ? 1 : 0;

        let lead = 'name';
        for (const [key, one] of Object.entries(PLACES)) if (typeof one.on === 'number' && progress > one.on) lead = key;

        Object.entries(PLACES).forEach(([key, one], i) => {
            const wanted = !before || (one.on === null ? clock > 0.7 : progress > (one.on ?? -0.19)) ? 1 : 0;
            lit[key] += clamp(wanted - lit[key], -dt * 4, dt * 1.7);

            const first = before && key === lead ? 1 : 0;
            focus[key] += (first - focus[key]) * (1 - Math.exp(-dt * 3));

            const stutter = lit[key] < 1 && wanted ? 0.55 + 0.45 * Math.sin(lit[key] * 30) : 1;
            const level = smooth(0, 1, lit[key]) * stutter;
            const shown = mix(mix(0.34, 1, focus[key]), key === 'name' ? 0.4 : key === 'gym' || key === 'frame' ? 0.6 : 0.3, house) * (map && hot === key ? 4 : 1);

            air.lampFrom.value[i].set(...one.from);
            air.lampTo.value[i].set(...one.at);
            air.lampSize.value[i].set(one.size, one.wide, one.power * level * shown * (before ? 1 : smooth(0.945, 0.985, progress)));

            // Only the leading light has a visible beam, or the one you point at.
            const shaft = beams.shafts[key], strength = before || progress > 0.94 ? level * Math.max(focus[key] * (1 - house), map && hot === key ? 0.9 : 0) : 0;
            const was = shaft.material.uniforms.level;
            was.value += ((key === 'name' ? 0.13 : 0.20) * strength - was.value) * (1 - Math.exp(-dt * 6));
            shaft.visible = was.value > 0.002;
        });
    }


    // Coming back with the browser's Back button.
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) Object.assign(trip, { go: null, href: null, at: 0 });
    });

    /* One tap, one scene. A tap on the way hurries the glide along. In
       the show, where the camera stands still, it brings the next light. */
    const glide = new Glide();

    function go(by, wheel = false) {
        if (visit.key) { visitStation(null); return; }   // a tap beside the card closes it

        const at = glide.moving ? glide.goal : progress;
        if (glide.moving && (wheel || by < 0)) return;
        if (glide.moving && at > -0.2) { glide.hurry(); return; }

        const next = by > 0 ? STOPS.find((one) => one.at > at + 0.004) : STOPS.findLast((one) => one.at < at - 0.004);
        if (next) glide.start(progress, next.at);
        if (next && by < 0) glide.hurry();
    }

    listen(stage, { go, busy: () => !document.documentElement.classList.contains('ready') || walker.on || trip.go !== null });


    /* In the room, a sideways drag turns your head. */
    const glance = { now: 0, to: 0, from: null };
    renderer.domElement.addEventListener('pointerdown', (event) => { if (!walker.on) glance.from = event.clientX; });
    window.addEventListener('pointermove', (event) => {
        if (glance.from === null) return;
        glance.to = clamp(glance.to - (event.clientX - glance.from) * (tall ? 0.0042 : 0.0026), -0.85, 0.85);
        glance.from = event.clientX;
    }, { passive: true });
    for (const name of ['pointerup', 'pointercancel']) window.addEventListener(name, () => { glance.from = null; });


    walker.onLeave = () => { if (visit.key) visitStation(null); onWalk(false); };
    const walk = {
        visit: visitStation,
        travel: travelTo,
        go,
        start() {
            const ahead = camera.getWorldDirection(new THREE.Vector3());
            if (visit.key) visitStation(null);
            walker.enter(camera.position, Math.atan2(ahead.x, -ahead.z));
            blend = 1;
            onWalk(true);
        },
        stop: () => walker.leave(),
    };


    function resize() {
        width = stage.clientWidth;
        height = stage.clientHeight;
        tall = width < height;
        renderer.setSize(width, height, false);
        effects?.composer.setPixelRatio(renderer.getPixelRatio());
        effects?.composer.setSize(width, height);
        effects?.bloom.setSize(width * 0.5, height * 0.5);
        motes.material.uniforms.scale.value = height * renderer.getPixelRatio();
        camera.aspect = width / height;
        camera.fov = wideFov = tall ? 58 : clamp(42 * Math.sqrt(1.78 / camera.aspect), 38, 52);
        camera.updateProjectionMatrix();
    }


    /* Fog is mixed in after tone mapping when there is no composer, so
       its colour has to be tone mapped by hand to match the sky. */
    function toned(color) {
        color.multiplyScalar(renderer.toneMappingExposure);
        const least = Math.min(color.r, color.g, color.b);
        color.addScalar(-(least < 0.08 ? least - 6.25 * least * least : 0.04));
        const peak = Math.max(color.r, color.g, color.b), start = 0.76;
        if (peak < start) return;

        const next = 1 - (1 - start) ** 2 / (peak + 1 - 2 * start);
        color.multiplyScalar(next / peak).lerp(new THREE.Color(next, next, next), 1 - 1 / (0.15 * (peak - next) + 1));
    }


    function setDay(p) {
        let i = 0;
        while (i < DAY.length - 2 && p > DAY[i + 1].p) i++;
        const a = DAY[i], b = DAY[i + 1], t = clamp((p - a.p) / (b.p - a.p));

        const bearing = mix(a.at[0], b.at[0], t) * Math.PI / 180, lift = mix(a.at[1], b.at[1], t) * Math.PI / 180;
        beam.set(Math.sin(bearing) * Math.cos(lift), Math.sin(lift), -Math.cos(bearing) * Math.cos(lift));

        const night = mix(a.night, b.night, t), u = sky.material.uniforms;
        u.top.value.lerpColors(a.top, b.top, t);
        u.low.value.lerpColors(a.low, b.low, t);
        u.glow.value.lerpColors(a.sun, b.sun, t);
        u.sun.value.copy(beam);
        u.night.value = night;

        sun.color.copy(u.glow.value);
        sun.intensity = mix(a.power, b.power, t);
        fill.color.lerpColors(a.sky, b.sky, t);
        fill.groundColor.lerpColors(a.soil, b.soil, t);
        fill.intensity = mix(a.fill, b.fill, t);
        scene.fog.color.copy(u.low.value).lerp(u.top.value, 0.12);
        scene.fog.density = mix(a.haze, b.haze, t) * (tall && (p < -0.0305 || p > 0.97) ? 0.7 : 1);

        const w = sea.material.uniforms;
        w.sunDirection.value.copy(beam);
        w.sunColor.value.copy(u.glow.value).multiplyScalar(clamp(sun.intensity / 3) * 0.55);
        w.waterColor.value.lerpColors(a.sea, b.sea, t);

        air.night.value = night;
        air.sunTint.value.copy(u.glow.value).multiplyScalar(sun.intensity * 0.14);
        air.sunView.value.copy(beam).transformDirection(camera.matrixWorldInverse);
        falls.uniforms.light.value.copy(u.glow.value).multiplyScalar(0.16 * sun.intensity).add(new THREE.Color().copy(fill.color).multiplyScalar(0.42 * clamp(fill.intensity)));
        mushrooms.material.emissiveIntensity = 2.4 * night * smooth(-0.2, -0.11, p);

        // The other world hangs over the island at first, and over the sea at the end.
        const late = p > 0.5 || p < -0.0305, dawn = p > -0.0305 ? 1 : 0;
        const side = (late ? PLANET.round : mix(-13, -19, dawn)) * Math.PI / 180, up = (late ? PLANET.up : mix(17, 19, dawn)) * Math.PI / 180;
        const wake = p > -0.0305 ? 1 : 0.03 * smooth(-0.7, -0.3, p) + 0.97 * smooth(-0.21, -0.10, p);
        u.wake.value = air.wake.value = wake;
        u.world.value.set(Math.sin(side) * Math.cos(up), Math.sin(up), -Math.cos(side) * Math.cos(up));
        u.worldSize.value = late ? PLANET.size : mix(0.12, 0.105, dawn);

        if (effects) {
            const { set, pass, bloom } = effects;
            set.sunDir.value.copy(beam);
            set.sunTint.value.copy(u.glow.value).multiplyScalar(clamp(sun.intensity / 4));
            set.haze.value.copy(u.low.value).lerp(u.top.value, 0.22);
            set.night.value = night;
            set.mist.value = (p > -0.0305 ? 1 : 0.35) * mix(0.0105, 0.0060, smooth(0.16, 0.34, p)) + 0.0050 * smooth(0.6, 0.78, p);
            set.clear.value = Math.max(smooth(0.42, 0.47, p) * (1 - smooth(0.57, 0.62, p)), inHall(camera.position.x, camera.position.z) ? 0.9 : 0.5 * (gym.group.userData.near ?? 0));
            pass.power = mix(mix(0.15, 0.28, smooth(0.1, 0.5, p)), 0.10, night);
            bloom.strength = mix(0.14, mix(0.13, 0.42, wake), night);
        } else {
            mist?.material.color.copy(scene.fog.color).lerp(new THREE.Color('#ffffff'), 0.25 * (1 - night));
            if (mist) mist.material.opacity = mix(0.75, 0.4, night);
            toned(scene.fog.color);
        }

        cabin.glow.emissiveIntensity = 2.6 * night * lit.cabin;
        cabin.lamp.intensity = 190 * night * lit.cabin;
        for (const material of shiny) material.envMapIntensity = mix(1, 0.05 + 0.17 * smooth(-0.2, -0.11, p) + 0.5 * focus.piano, night);
        for (const material of chip.lit) material.emissiveIntensity = 0.85 * night * lit.chip;
        name.face.emissiveIntensity = lit.name * (p < 0 ? mix(mix(0.16, 0.55, smooth(-0.2, -0.11, p)), 0.62, dawn) : Math.max(0.55 * night, 0.62 * (1 - smooth(0.06, 0.16, p))));
        frame.userData.wood.emissiveIntensity = 0.14 * (1 - night);
        gym.strip.emissiveIntensity = 1.6 * lit.gym;
        gym.windows.emissiveIntensity = 1.5 * night * lit.gym;
        lanterns.material.opacity = smooth(0.35, 0.9, night) * smooth(-0.19, -0.11, p);
        lanterns.group.visible = night > 0.35 && p > -0.19;
    }


    function moveThings() {
        sea.material.uniforms.time.value = clock * 0.5;
        sky.material.uniforms.time.value = air.time.value = clock;
        motes.material.uniforms.eye.value.copy(camera.position);
        motes.visible = progress > -0.031;
        if (effects) effects.set.time.value = clock;
        for (const puff of mist?.group.children ?? []) puff.position.x = puff.userData.x + Math.sin(clock * 0.05 + puff.userData.drift) * 9;

        // A run up the keyboard, over and over.
        piano.keys.forEach((key, i) => {
            const beat = (clock * 0.32 + 1 - i / piano.keys.length) % 1;
            key.rotation.x = 0.09 * smooth(0.9, 0.96, beat) * (1 - smooth(0.965, 1, beat));
        });

        if (lanterns.group.visible) {
            lanterns.group.userData.list.forEach((one, i) => {
                const t = (one.shift + clock * 0.009 * one.speed) % 1;
                dummy.position.set(one.x + Math.sin(clock * 0.2 + i) * 1.6, 3 + t * one.tall, one.z + Math.cos(clock * 0.16 + i) * 1.6);
                dummy.scale.setScalar(smooth(0, 0.08, t) * (1 - smooth(0.88, 1, t)) || 0.0001);
                dummy.updateMatrix();
                lanterns.group.setMatrixAt(i, dummy.matrix);
            });
            lanterns.group.instanceMatrix.needsUpdate = true;
        }

        const inChip = smooth(0.44, 0.485, progress) * (1 - smooth(0.565, 0.61, progress));
        charge.group.visible = inChip > 0;
        charge.lamp.intensity = 7 * inChip;
        charge.lamp.position.copy(camera.position).add(dummy.position.set(0, 1.2, -5));
        for (const material of chip.lit) material.emissiveIntensity = Math.max(material.emissiveIntensity, 0.2 * inChip);

        if (charge.group.visible) {
            charge.group.userData.list.forEach((one, i) => {
                const t = (one.shift + clock * 0.11 * one.speed) % 1;
                dummy.position.set(CHIP.x + 1.4 + one.x, CHIP.y + one.y + Math.sin(clock * 2 + i) * 0.12, 32 - t * 27);
                const away = camera.position.z - dummy.position.z;
                dummy.scale.setScalar(smooth(0, 0.1, t) * (1 - smooth(0.9, 1, t)) * smooth(2.5, 6, away) || 0.0001);
                dummy.updateMatrix();
                charge.group.setMatrixAt(i, dummy.matrix);
            });
            charge.group.instanceMatrix.needsUpdate = true;
        }

        // Once you are past the name it turns round, so it always reads the right way.
        const beyond = camera.position.z < name.group.position.z - 14, distant = camera.position.z < -200;
        name.group.rotation.y = beyond ? Math.PI : 0;
        name.group.scale.setScalar(distant ? 1.04 : 1);
        name.group.position.y = name.ground + (distant ? 9 : 0);
        name.group.position.x = distant ? 2 - (name.stacked ? 0 : (name.w1 - name.w2) / 2) : name.middle;

        birds.visible = progress > -0.03 && progress < 0.3;
        birds.position.set(66 - clock * 2.2 % 150, 40 + Math.sin(clock * 0.3) * 2, 170);
        birds.rotation.y = 1.45;
        for (const bird of birds.children) {
            const flap = Math.sin(clock * 7 + bird.userData.shift) * 0.5;
            bird.position.set(bird.userData.x, Math.sin(clock + bird.userData.shift) * 0.5, bird.userData.z);
            bird.children[0].rotation.z = -flap;
            bird.children[1].rotation.z = flap;
        }
    }


    /* The lamp and the brightest board follow you from lift to lift. */
    function lightGym(dt) {
        const { x, z } = camera.position, ease = 1 - Math.exp(-dt * 3.5);
        const near = clamp(1 - (Math.hypot(x - GYM.x, z - GYM.z) - 14) / 22);
        const best = visit.key ?? markers.near?.key ?? null;

        for (const key of Object.keys(STATIONS)) {
            const face = gym.boards[key], ring = gym.rings[key].material;
            const glow = (!best ? 0.95 : key === best ? 1.15 : 0.5) * lit.gym;
            face.color.setScalar(face.color.r + (glow - face.color.r) * ease);

            const pulse = visit.key ? 0 : (0.55 + 0.35 * Math.sin(clock * 2.6)) * near;
            ring.opacity += (pulse - ring.opacity) * ease;
        }

        const one = STATIONS[best];
        gym.lamp.position.x += ((one ? one.x * 0.94 : 0) - gym.lamp.position.x) * ease;
        gym.lamp.position.z += ((one ? one.z + 4.5 : -3) - gym.lamp.position.z) * ease;
        gym.lamp.intensity = 120 * near;
        gym.group.userData.near = near;
    }


    function draw(now) {
        const dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;
        clock += dt;

        if (glide.moving && !walker.on && !visit.key && (trip.go === null || trip.moved)) progress = glide.step(dt);

        flightAt(progress, 1, spot);
        flightAt(progress, 2, aim);

        if (tall) widen(progress, spot, aim);

        if (walker.on) {
            if (!walker.paused) walker.update(dt);
            walker.place(stood.spot, stood.aim);
        } else {
            blend = blend > 0.002 ? blend * Math.exp(-dt * 3.2) : 0;
        }
        if (blend) {
            const reach = spot.distanceTo(aim);
            aim.sub(spot).normalize().lerp(dummy.position.copy(stood.aim).sub(stood.spot), blend).multiplyScalar(reach);
            spot.lerp(stood.spot, blend);
            aim.add(spot);
        }

        // Turning to look around, only while standing in the room.
        const room = smooth(0.226, 0.244, progress) * (1 - smooth(0.292, 0.306, progress));
        if (!room || walker.on || visit.key) glance.to *= Math.exp(-dt * 4);
        glance.now += (glance.to * room - glance.now) * (1 - Math.exp(-dt * 7));
        if (Math.abs(glance.now) > 0.0005 && !walker.on) aim.sub(spot).applyAxisAngle(camera.up, -glance.now).add(spot);

        // Walk up to the chosen lift, or back to where you were.
        if (visit.key) {
            const one = STATIONS[visit.key], { from, to } = one.look, side = tall ? 0 : 1;
            visit.spot.set(one.x + from[0] * side, from[1], one.z + from[2] + (tall ? 2.6 : 0)).add(hall);
            visit.aim.set(one.x - 2.1 * side, to[1] - (tall ? 1.1 : 0), one.z).add(hall);
            if (!visit.blend) { visit.nowSpot = visit.spot.clone(); visit.nowAim = visit.aim.clone(); }
        }
        visit.blend += ((visit.key ? 1 : 0) - visit.blend) * (1 - Math.exp(-dt * 3.6));
        if (!visit.key && visit.blend < 0.002) visit.blend = 0;
        if (visit.blend) {
            const slide = 1 - Math.exp(-dt * 4.2);   // from one lift straight to the next
            visit.nowSpot.lerp(visit.spot, slide);
            visit.nowAim.lerp(visit.aim, slide);
            spot.lerp(visit.nowSpot, visit.blend);
            aim.lerp(visit.nowAim, visit.blend);
        }

        // The cut to morning happens behind the veil.
        if (trip.go === null) veil.style.opacity = smooth(-0.052, -0.036, progress) * (1 - smooth(-0.025, 0, progress));
        moveTrip(dt);
        lightPlaces(dt);

        lean.x += (lean.toX - lean.x) * (1 - Math.exp(-dt * 3));
        lean.y += (lean.toY - lean.y) * (1 - Math.exp(-dt * 3));
        const inside = (1 - 0.92 * smooth(0.45, 0.48, progress) * (1 - smooth(0.58, 0.6, progress))) * (1 - 0.7 * smooth(0.2, 0.22, progress) * (1 - smooth(0.32, 0.34, progress))) * (1 - blend) * (1 - visit.blend * 0.6);
        spot.y += Math.sin(clock * 0.6) * 0.25 * inside;

        const fov = wideFov * zoomAt(progress);
        if (Math.abs(fov - camera.fov) > 0.001) { camera.fov = fov; camera.updateProjectionMatrix(); }

        camera.position.copy(spot);
        camera.lookAt(aim);
        camera.translateX(lean.x * 1.6 * inside);
        camera.translateY(-lean.y * 0.8 * inside);

        camera.updateMatrixWorld();
        setDay(progress);
        moveThings();

        sky.position.copy(camera.position);
        sun.target.position.copy(aim).sub(spot).setLength(62).add(spot).setY(4);
        sun.target.position.divideScalar(6).round().multiplyScalar(6);   // steps, so shadows do not shimmer
        sun.position.copy(beam).setY(Math.max(beam.y, 0.09)).normalize().multiplyScalar(260).add(sun.target.position);

        const present = walker.on ? inHall(camera.position.x, camera.position.z) : progress > 0.232 && progress < 0.304;
        markers.update(camera, width, height, present && !visit.key, walker.on ? 9.5 : 0);
        const chosen = trip.go === null || trip.moved, ending = progress > 0.975;
        places.update(camera, width, height, (key) => chosen && !visit.key && !walker.on && (ending || (progress > -0.125 && progress < -0.0305)), 0, 26, false);
        for (const item of places.items) item.el.classList.toggle('near', item.key === hot);
        lightGym(dt);

        // The button at the bottom, whenever the camera is at rest.
        const still = !glide.moving && trip.go === null, rest = still ? STOPS.findIndex((one) => Math.abs(one.at - progress) < 0.004) : -1;
        if (rest !== rested) onStop(rest, STOPS[rest] ?? null);
        rested = rest;

        const at = visit.key ? -1 : captions.findIndex((one) => progress >= one.from && progress <= one.to);
        if (at !== shown) {
            captions.forEach((one, i) => one.el.classList.toggle('on', i === at));
            shown = at;
        }
        const here = stops.findLast((one) => progress > one.at - (one.near ?? 0.075));
        stops.forEach((one) => one.el.toggleAttribute('data-here', one === here));
        stage.toggleAttribute('data-ashore', progress > 0.13 && progress < 0.95);
        stage.toggleAttribute('data-map', ending || (progress > -0.125 && progress < -0.0305));

        turn++;
        renderer.shadowMap.needsUpdate = turn % 2 === 1 || turn < 3;

        if (effects) effects.composer.render();
        else renderer.render(scene, camera);

        tune(now);
    }


    /* If the first seconds run slowly, trade detail for speed. */
    let frames = 0, since = 0, level = 0;

    function tune(now) {
        if (level > 2 || document.hidden) return;
        if (!frames++) since = now;
        if (frames < 50) return;

        const each = (now - since) / 49;
        frames = 0;
        if (each < 24) { level += 0.5; return; }

        level = Math.floor(level) + 1;
        if (level === 1) renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
        if (level === 2) { effects = null; sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }
        if (level === 3) renderer.setPixelRatio(0.75);
        resize();
    }


    window.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || walker.on) return;
        lean.toX = event.clientX / window.innerWidth * 2 - 1;
        lean.toY = event.clientY / window.innerHeight * 2 - 1;
    }, { passive: true });

    resize();
    new ResizeObserver(resize).observe(stage);

    new IntersectionObserver(([entry]) => {
        frames = 0;
        renderer.setAnimationLoop(entry.isIntersecting ? draw : null);
    }).observe(stage);

    renderer.domElement.addEventListener('webglcontextlost', () => renderer.setAnimationLoop(null));
    requestAnimationFrame(() => requestAnimationFrame(onReady));
    return walk;
}
