/* ============================================================
   The room you study in, late at night, seen through your own eyes. They
   are shut when it starts. There are seven books on a shelf, and a window that nobody
   looks at for long.
   ============================================================ */

import * as THREE from 'three';
import { outside } from './outside.js';
import { box, dice, drawn, ease, glow } from './stage.js';

const LOOKS = [
    { cover: '#b4472e', ink: '#ffe9c9', thick: 0.085, tall: 0.29 },
    { cover: '#2f6f5e', ink: '#e8f6d8', thick: 0.105, tall: 0.32 },
    { cover: '#c58a2b', ink: '#33200a', thick: 0.075, tall: 0.27 },
    { cover: '#34508f', ink: '#eef2ff', thick: 0.11,  tall: 0.33 },
    { cover: '#8fa9b5', ink: '#16242c', thick: 0.08,  tall: 0.28 },
    { cover: '#4b356f', ink: '#ffe08a', thick: 0.095, tall: 0.31 },
    { cover: '#7d2238', ink: '#ffd9d3', thick: 0.12,  tall: 0.335 },
];

const ROW = 1.3, WALL = 0;                        // the height of the shelf that matters, and where the wall is

const wood = (tone, dark, repeat) => drawn(256, 256, (brush) => {
    const roll = dice(tone.length * 977 + repeat[0] * 13);
    brush.fillStyle = tone;
    brush.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 70; i++) {
        brush.strokeStyle = dark;
        brush.globalAlpha = 0.05 + roll() * 0.13;
        brush.lineWidth = 0.6 + roll() * 2.4;
        const y = roll() * 256, bend = roll() * 9;
        brush.beginPath();
        brush.moveTo(0, y);
        brush.bezierCurveTo(80, y + bend, 170, y - bend, 256, y);
        brush.stroke();
    }

    brush.globalAlpha = 1;
}, { repeat });

/* A book standing up, with its spine towards you. */
function volume({ cover, ink, thick, tall }, title) {
    const book = new THREE.Group(), deep = 0.21;

    const spine = drawn(Math.round(thick * 1500), Math.round(tall * 1500), (brush, width, height) => {
        brush.fillStyle = cover;
        brush.fillRect(0, 0, width, height);

        const round = brush.createLinearGradient(0, 0, width, 0);
        round.addColorStop(0, 'rgba(0, 0, 0, .42)');
        round.addColorStop(0.3, 'rgba(255, 255, 255, .13)');
        round.addColorStop(1, 'rgba(0, 0, 0, .38)');
        brush.fillStyle = round;
        brush.fillRect(0, 0, width, height);
        brush.fillStyle = ink;
        for (const y of [0.045, 0.065, 0.935, 0.955]) brush.fillRect(0, height * y, width, 4);

        // The title runs down the spine, on as many lines as it needs.
        brush.translate(width / 2, height / 2);
        brush.rotate(Math.PI / 2);
        brush.textAlign = 'center';
        brush.textBaseline = 'middle';

        const words = title.split(' '), room = height * 0.82;
        let size = width * 0.56, lines = [title];
        const fits = () => { brush.font = `700 ${size}px Alegreya, Georgia, serif`; return Math.max(...lines.map((line) => brush.measureText(line).width)) < room; };

        if (!fits()) {
            const half = Math.ceil(words.length / 2);
            lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')];
            size = width * 0.4;
        }

        while (!fits()) size *= 0.94;
        lines.forEach((line, i) => brush.fillText(line, 0, (i - (lines.length - 1) / 2) * size * 1.02 + size * 0.05));
    });

    const plain = new THREE.MeshStandardMaterial({ color: cover, roughness: 0.62 });
    const face = new THREE.MeshStandardMaterial({ map: spine, roughness: 0.55 });
    const board = box(thick, tall, deep, [plain, plain, plain, plain, face, plain]);
    const paper = box(thick * 0.82, 0.004, deep * 0.94, new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.9 }), 0, tall / 2 + 0.0005, -0.004);
    book.add(board, paper);
    book.userData = { thick, tall, deep, tints: [plain, face, paper.material] };
    return book;
}

export function home(titles) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.05, 90);
    scene.background = new THREE.Color('#120d0c');

    const paint = new THREE.MeshStandardMaterial({ color: '#5b4a45', roughness: 0.95 });
    const oak = new THREE.MeshStandardMaterial({ map: wood('#7a4e2c', '#2a1408', [1, 1]), roughness: 0.62 });
    const dark = new THREE.MeshStandardMaterial({ map: wood('#4c2f1d', '#170a04', [1, 1]), roughness: 0.7 });
    const boards = new THREE.MeshStandardMaterial({ map: wood('#6b4529', '#1f0f06', [5, 5]), roughness: 0.58 });

    // The wall has a hole in it where the window goes.
    const side = new THREE.Shape([[-4.5, 0], [4.5, 0], [4.5, 4.4], [-4.5, 4.4]].map(([x, y]) => new THREE.Vector2(x, y)));
    side.holes.push(new THREE.Path([[-2.09, 1.1], [-2.09, 2.26], [-1.15, 2.26], [-1.15, 1.1]].map(([x, y]) => new THREE.Vector2(x, y))));

    const wall = new THREE.Mesh(new THREE.ShapeGeometry(side), paint), floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), boards);
    wall.position.set(0, 0, WALL - 0.01);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 3);
    wall.receiveShadow = floor.receiveShadow = true;
    scene.add(wall, floor, box(9, 0.1, 0.03, dark, 0, 0.05, 0.02));

    /* ---------------- the shelf ---------------- */

    const shelf = new THREE.Group(), WIDE = 1.98, DEEP = 0.3;
    shelf.position.set(0.42, 0, 0);
    scene.add(shelf);
    shelf.add(box(0.04, 2.5, DEEP, oak, -WIDE / 2, 1.25, DEEP / 2), box(0.04, 2.5, DEEP, oak, WIDE / 2, 1.25, DEEP / 2), box(WIDE, 2.5, 0.015, dark, 0, 1.25, 0.008));

    const levels = [0.08, 0.49, 0.9, ROW, 1.72, 2.12, 2.49];
    for (const y of levels) shelf.add(box(WIDE + 0.05, 0.034, DEEP + 0.015, oak, 0, y - 0.017, DEEP / 2));

    // Everything you have read before. Some of it more than once.
    const roll = dice(90210), places = [];

    levels.slice(0, -1).forEach((y, level) => {
        for (let x = -WIDE / 2 + 0.05; x < WIDE / 2 - 0.07;) {
            const thick = 0.022 + roll() * 0.04, tall = 0.21 + roll() * 0.12, lean = roll() < 0.05 ? 0.13 : 0;
            const mine = level === 3 && x > -0.6 && x < 0.72, clock = level === 4 && x > -0.72 && x < -0.44, frame = level === 3 && x >= 0.62, plant = level === 3 && x <= -0.55;

            if (!mine && !clock && !frame && !plant && roll() > 0.06) places.push({ x: x + thick / 2, y: y + tall / 2, thick, tall, lean, level });
            x += thick + 0.0025 + (lean ? 0.03 : 0);
        }
    });

    const old = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), places.length), at = new THREE.Object3D(), tone = new THREE.Color();
    const tones = ['#5d3a2c', '#39483f', '#6d5836', '#3b3f57', '#573645', '#77695a', '#2f3c42', '#64452a'];

    places.forEach((one, i) => {
        at.position.set(one.x, one.y, 0.115 + roll() * 0.02);
        at.rotation.set(0, 0, one.lean);
        at.scale.set(one.thick, one.tall, 0.18);
        at.updateMatrix();
        old.setMatrixAt(i, at.matrix);
        old.setColorAt(i, tone.set(tones[Math.floor(roll() * tones.length)]).multiplyScalar(0.55 + roll() * 0.5));
    });

    old.castShadow = old.receiveShadow = true;
    shelf.add(old);

    // The seven, and a gap at the end of them.
    const books = [];
    let along = -0.49;

    titles.forEach((title, i) => {
        const book = volume(LOOKS[i], title), { thick, tall } = book.userData;
        book.position.set(along + thick / 2, ROW + tall / 2, 0.165);
        book.userData.home = book.position.clone();
        along += thick + 0.012;
        shelf.add(book);
        books.push(book);
    });

    const strange = volume({ cover: '#8fbfa6', ink: '#8fbfa6', thick: 0.1, tall: 0.345 }, ' ');
    strange.position.set(along + 0.062, ROW + 0.1725, 0.17);
    strange.userData.home = strange.position.clone();
    strange.userData.tints[0].emissive = strange.userData.tints[1].emissive = new THREE.Color('#5dffb0');
    strange.visible = false;
    shelf.add(strange);

    const calling = new THREE.PointLight('#6dffb8', 0, 2.4, 1.6), gleam = glow('#6dffb8', 0.9, 0);
    calling.position.set(along + 0.06, ROW + 0.2, 0.55);
    gleam.position.set(along + 0.06, ROW + 0.17, 0.3);
    shelf.add(calling, gleam);

    // A clock that has stopped, if anybody were to check.
    const hour = drawn(256, 256, (brush) => {
        brush.fillStyle = '#efe6d0';
        brush.fillRect(0, 0, 256, 256);
        brush.translate(128, 128);
        brush.strokeStyle = '#2b2019';

        for (let i = 0; i < 12; i++) { brush.rotate(Math.PI / 6); brush.lineWidth = i % 3 === 2 ? 9 : 4; brush.beginPath(); brush.moveTo(0, -112); brush.lineTo(0, -92); brush.stroke(); }

        const hand = (turn, long, wide) => { brush.save(); brush.rotate(turn); brush.lineWidth = wide; brush.lineCap = 'round'; brush.beginPath(); brush.moveTo(0, 14); brush.lineTo(0, -long); brush.stroke(); brush.restore(); };
        hand(Math.PI * 2 * (4 / 720), 54, 11);
        hand(Math.PI * 2 * (4 / 60), 84, 6);
    });

    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 40), [new THREE.MeshStandardMaterial({ color: '#a9782f', metalness: 0.75, roughness: 0.35 }), new THREE.MeshStandardMaterial({ map: hour, roughness: 0.5 }), dark]);
    clock.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    clock.position.set(-0.57, 1.72 + 0.12, 0.2);
    clock.castShadow = true;
    shelf.add(clock);

    // A plant that somebody else used to water.
    const plant = new THREE.Group(), stalks = [];
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.044, 0.09, 20), new THREE.MeshStandardMaterial({ color: '#b86a45', roughness: 0.85 })), leaf = new THREE.MeshStandardMaterial({ color: '#4f8f4a', roughness: 0.7, side: THREE.DoubleSide });
    pot.position.y = 0.045;
    pot.castShadow = true;
    plant.add(pot);

    const blade = new THREE.PlaneGeometry(0.045, 0.2, 1, 6), points = blade.attributes.position;
    for (let i = 0; i < points.count; i++) { const up = points.getY(i) / 0.2 + 0.5; points.setX(i, points.getX(i) * Math.sin(Math.PI * Math.min(1, up * 0.86 + 0.12))); points.setY(i, up * 0.2); points.setZ(i, up * up * 0.05); }
    blade.computeVertexNormals();

    for (let i = 0; i < 13; i++) {
        const turn = new THREE.Group(), one = new THREE.Mesh(blade, leaf);
        turn.rotation.y = i * 2.4;
        turn.position.y = 0.085;
        one.userData.lean = 0.12 + (i % 5) * 0.13;
        one.scale.setScalar(0.72 + (i % 4) * 0.13);
        one.castShadow = true;
        turn.add(one);
        plant.add(turn);
        stalks.push(one);
    }

    plant.position.set(-0.78, ROW, 0.17);
    shelf.add(plant);

    // Four people in a photograph. It is too small to see their faces.
    const photo = drawn(160, 120, (brush) => {
        brush.fillStyle = '#e8b56b';
        brush.fillRect(0, 0, 160, 120);
        brush.fillStyle = '#5c8a78';
        brush.fillRect(0, 74, 160, 46);
        [['#7a3b2e', 46, 40], ['#2e4a6b', 74, 33], ['#8a6a2c', 101, 38], ['#47324f', 125, 52]].forEach(([shirt, x, y]) => { brush.fillStyle = shirt; brush.fillRect(x - 12, y + 12, 24, 70); brush.fillStyle = '#d9a27e'; brush.beginPath(); brush.arc(x, y, 9, 0, 7); brush.fill(); });
    });

    const frame = new THREE.Group(), picture = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshStandardMaterial({ map: photo, roughness: 0.4 }));
    picture.position.z = 0.0125;
    frame.add(box(0.23, 0.18, 0.02, dark, 0, 0, 0), picture);
    frame.position.set(0.8, ROW + 0.09, 0.2);
    frame.rotation.set(-0.12, -0.22, 0);
    shelf.add(frame);

    /* ---------------- the desk, under the window ---------------- */

    const desk = new THREE.Group();
    desk.position.set(-1.62, 0, 0);
    scene.add(desk);
    desk.add(box(1.5, 0.045, 0.66, oak, 0, 0.75, 0.36), box(0.05, 0.73, 0.6, dark, -0.7, 0.365, 0.36), box(0.36, 0.7, 0.58, dark, 0.52, 0.37, 0.36));
    for (const y of [0.2, 0.42, 0.62]) desk.add(box(0.32, 0.16, 0.02, oak, 0.52, y, 0.66));

    const notes = new THREE.MeshStandardMaterial({ color: '#efe8d6', roughness: 0.95 });
    for (let i = 0; i < 7; i++) { const sheet = box(0.21, 0.003, 0.29, notes, -0.12 + roll() * 0.1, 0.775 + i * 0.0035, 0.38 + roll() * 0.05); sheet.rotation.y = (roll() - 0.5) * 0.5; desk.add(sheet); }

    const phone = new THREE.Group(), lit = new THREE.MeshStandardMaterial({ color: '#05070b', emissive: '#bcd8ff', emissiveIntensity: 0, roughness: 0.2 });
    phone.add(box(0.075, 0.009, 0.155, new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.35 })), box(0.068, 0.002, 0.146, lit, 0, 0.0055, 0));
    phone.position.set(0.42, 0.779, 0.53);
    phone.rotation.y = 0.3;
    desk.add(phone);

    const buzz = new THREE.PointLight('#bcd8ff', 0, 1.2);
    buzz.position.set(0.42, 0.92, 0.5);
    desk.add(buzz);

    // Dinner, once it has been left.
    const dinner = new THREE.Group(), china = new THREE.MeshStandardMaterial({ color: '#e9e6de', roughness: 0.35 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.018, 36), china), bowl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 28, 14, 0, 7, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 0.85, roughness: 0.28 }));
    bowl.position.y = 0.01;
    plate.castShadow = bowl.castShadow = true;
    dinner.add(plate, bowl);
    dinner.position.set(0.5, 0.785, 0.24);
    desk.add(dinner);

    const cup = () => {
        const mug = new THREE.Group(), side = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.09, 24), new THREE.MeshStandardMaterial({ color: '#3f6d73', roughness: 0.4 })), ear = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0065, 8, 18), side.material);
        ear.position.x = 0.04;
        side.castShadow = true;
        mug.add(side, ear);
        mug.position.y = 0.818;
        return mug;
    };

    const mugs = [cup(), cup(), cup()];
    mugs[0].position.set(0.12, 0.818, 0.24);
    mugs[1].position.set(0.2, 0.818, 0.29);
    mugs[2].position.set(0.02, 0.818, 0.31);
    mugs[2].rotation.y = 2;
    desk.add(...mugs);

    // The window.
    const street = outside(-1.62);
    street.set(0);
    scene.add(street.group);

    // The sill, the frame, and glass that has just a little of the lamp in it.
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.16), new THREE.MeshBasicMaterial({ color: '#8fb0ff', transparent: true, opacity: 0.05, depthWrite: false })), shine = glow('#ffb45e', 0.34, 0.2);
    glass.position.set(-1.62, 1.68, -0.05);
    shine.position.set(-1.38, 1.98, -0.045);
    scene.add(glass, shine, box(1.04, 0.06, 0.2, oak, -1.62, 2.28, -0.03), box(1.14, 0.05, 0.3, oak, -1.62, 1.09, 0), box(0.06, 1.2, 0.2, oak, -2.11, 1.68, -0.03), box(0.06, 1.2, 0.2, oak, -1.13, 1.68, -0.03), box(0.03, 1.15, 0.04, oak, -1.62, 1.68, -0.03), box(0.92, 0.03, 0.04, oak, -1.62, 1.72, -0.03));

    /* ---------------- you ---------------- */

    // All that you can see of yourself, which is sleeves and hands.
    const you = new THREE.Group(), jumper = new THREE.MeshStandardMaterial({ color: '#34557d', roughness: 0.95 }), skin = new THREE.MeshStandardMaterial({ color: '#c98f68', roughness: 0.7 });
    const ball = (material, radius, x, y, z, stretch = [1, 1, 1]) => { const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), material); mesh.position.set(x, y, z); mesh.scale.set(...stretch); mesh.castShadow = mesh.receiveShadow = true; return mesh; };

    const palm = (way) => {
        const hand = new THREE.Group();
        hand.add(ball(skin, 0.04, 0, 0, 0, [1, 0.55, 1.15]));
        for (let i = 0; i < 4; i++) { const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.05, 5, 10), skin); finger.position.set((i - 1.5) * 0.02, -0.002, -0.066 + Math.abs(i - 1.4) * 0.006); finger.rotation.x = -Math.PI / 2 + 0.12; finger.castShadow = true; hand.add(finger); }
        const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.034, 5, 10), skin);
        thumb.position.set(-way * 0.042, 0, -0.012);
        thumb.rotation.set(-Math.PI / 2, 0, -way * 0.7);
        hand.add(thumb);
        return hand;
    };

    // Arms run from the shoulders, which are just out of sight, to the desk.
    const limbs = [-1, 1].map((way) => {
        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 1, 6, 14), jumper), lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 1, 6, 14), jumper), hand = palm(way);
        upper.castShadow = lower.castShadow = true;
        you.add(upper, lower, ball(jumper, 0.05, way * 0.33, 0.83, 0.62), hand);
        return { way, upper, lower, hand, elbow: new THREE.Vector3(way * 0.33, 0.83, 0.62), wrist: new THREE.Vector3(way * 0.16, 0.815, 0.44) };
    });

    const from = new THREE.Vector3(), upright = new THREE.Vector3(0, 1, 0), along_ = new THREE.Vector3();
    const reach = (limb, a, b) => { along_.subVectors(b, a); limb.position.addVectors(a, b).multiplyScalar(0.5); limb.quaternion.setFromUnitVectors(upright, along_.clone().normalize()); limb.scale.set(1, along_.length() / 1.1, 1); };

    you.position.x = -1.62;
    scene.add(you);

    const chair = new THREE.Group();
    chair.position.set(-1.62, 0, 1.03);
    chair.add(box(0.44, 0.04, 0.42, oak, 0, 0.42, 0), box(0.4, 0.07, 0.025, oak, 0, 0.86, 0.22), box(0.4, 0.05, 0.02, oak, 0, 0.7, 0.215));
    for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18]]) chair.add(box(0.035, 0.42, 0.035, dark, x, 0.21, z));
    for (const x of [-0.19, 0.19]) chair.add(box(0.035, 0.9, 0.035, dark, x, 0.45, 0.21));
    scene.add(chair);

    // The book that did it.
    const print = drawn(256, 160, (brush) => { brush.fillStyle = '#f3ead2'; brush.fillRect(0, 0, 256, 160); brush.fillStyle = '#6b6250'; for (const x of [14, 142]) for (let y = 18; y < 146; y += 10) brush.fillRect(x, y, 74 + ((y * 7) % 26), 3); });
    const last = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.29), new THREE.MeshStandardMaterial({ map: print, roughness: 0.95 }));
    last.rotation.x = -Math.PI / 2;
    last.position.set(-1.62, 0.8, 0.42);
    last.receiveShadow = true;
    scene.add(last);

    /* ---------------- the bed. Nobody has slept in it ---------------- */

    const linen = new THREE.MeshStandardMaterial({ color: '#8d93a8', roughness: 0.95 }), sheet = new THREE.MeshStandardMaterial({ color: '#d8d3c8', roughness: 0.95 });
    const quilt = box(0.98, 0.2, 1.5, linen, 2.18, 0.5, 1.35), pillow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 26, 16), sheet);
    pillow.scale.set(1.15, 0.34, 0.62);
    pillow.position.set(2.18, 0.63, 0.36);
    pillow.castShadow = true;
    scene.add(box(1.02, 0.3, 2.1, dark, 2.18, 0.24, 1.1), box(0.96, 0.18, 1.98, sheet, 2.18, 0.46, 1.1), quilt, pillow, box(1.04, 0.95, 0.05, dark, 2.18, 0.48, 0.04));

    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.MeshStandardMaterial({ color: '#6d2c2a', roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0.3, 0.004, 1.5);
    rug.receiveShadow = true;
    scene.add(rug);

    /* ---------------- light ---------------- */

    const brass = new THREE.MeshStandardMaterial({ color: '#a9782f', metalness: 0.8, roughness: 0.35 }), LAMP = [-0.77, 1.86, 0.62];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.8, 12), brass), foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.03, 32), brass);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.19, 0.22, 36, 1, true), new THREE.MeshStandardMaterial({ color: '#ffdca4', emissive: '#ffab4d', emissiveIntensity: 1.5, side: THREE.DoubleSide, roughness: 0.9 }));
    pole.position.set(LAMP[0], 0.9, LAMP[2]);
    foot.position.set(LAMP[0], 0.015, LAMP[2]);
    shade.position.set(...LAMP);

    const reading = new THREE.SpotLight('#ffcf9a', 15, 6, 0.95, 0.75, 1.7), spill = new THREE.PointLight('#ffa860', 2.1, 5, 1.7), moon = new THREE.SpotLight('#7f9fe0', 5, 6, 0.6, 0.9, 1.4);
    reading.position.set(-0.52, 2.12, 1.5);
    reading.target.position.set(0.42, 1.2, 0);
    reading.castShadow = true;
    reading.shadow.mapSize.set(1024, 1024);
    reading.shadow.bias = -0.0006;
    reading.shadow.normalBias = 0.012;
    spill.position.set(LAMP[0], LAMP[1] - 0.02, LAMP[2] + 0.05);
    moon.position.set(-1.62, 2.5, 0.2);
    moon.target.position.set(-1.1, 0, 2);

    const desklight = new THREE.PointLight('#ffbf80', 0, 3.4, 1.5);
    desklight.position.set(-0.9, 1.75, 1.05);
    scene.add(desklight);

    const halo_ = glow('#ffb45e', 1.5, 0.42);
    halo_.position.set(LAMP[0], LAMP[1], LAMP[2] + 0.02);
    scene.add(pole, foot, shade, reading, reading.target, spill, moon, moon.target, halo_, new THREE.HemisphereLight('#7d8cc4', '#4a2c1c', 0.95));

    // Dust, where the light catches it.
    const motes = new THREE.BufferGeometry(), dust = [];
    for (let i = 0; i < 90; i++) dust.push((roll() - 0.45) * 2.6, 0.7 + roll() * 1.7, 0.4 + roll() * 1.3);
    motes.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    const specks = new THREE.Points(motes, new THREE.PointsMaterial({ color: '#ffd9a0', size: 0.007, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(specks);

    /* ---------------- what changes ---------------- */

    let tired = 0, ringing = 0, hover = -1, taken = -1, near = 0, dim = 0, start = 0, tip = 0, tipping = 0, pacing = 0, tall = false, view_ = 'shelf', pace = 2.2;
    const base = new THREE.Vector3(0, 1.4, 3), aim = new THREE.Vector3(), to = new THREE.Vector3(), towards = new THREE.Vector3(), live = { wilt: 0 }, fresh = new THREE.Color('#4f8f4a'), dry = new THREE.Color('#8a6a34');
    const all = [...books, strange];
    all.forEach((book) => { book.userData.out = book.userData.gone = 0; book.userData.shade = 1; });

    function set(state) {
        const read = state.shelf.filter(Boolean).length;
        tired = read / state.shelf.length;
        state.shelf.forEach((done, i) => { books[i].userData.done = done; });
        strange.visible = read === state.shelf.length;

        street.set(read);

        dinner.visible = state.speed >= 1;
        frame.rotation.x = state.speed >= 2 ? -1.5 : -0.12;          // laid on its face, out of the way
        frame.position.y = state.speed >= 2 ? ROW + 0.012 : ROW + 0.09;
        picture.visible = state.speed < 2;
        phone.rotation.z = state.speed >= 3 ? Math.PI : 0;
        mugs[1].visible = state.speed >= 4;
        mugs[2].visible = state.speed >= 4;
    }

    /* Where your eyes are, what they are on, and how far your head is over. */
    const POSES = {
        asleep: [[-1.75, 0.872, 0.53], [-1.05, 0.845, 0.36], 1.12],
        up:     [[-1.62, 1.2, 0.98], [-1.6, 0.98, 0.1], 0],
        window: [[-1.44, 1.52, 0.62], [-1.62, 1.66, -8], 0],
    };

    function where() {
        if (view_ !== 'shelf') { const [a, b, c] = POSES[view_]; to.set(...a); towards.set(...b); tipping = c; return; }

        tipping = 0;
        to.set(tall ? 0.42 : 0.16, tall ? 1.5 : 1.44, tall ? 2.95 : Math.max(2.75, 4.1 - camera.aspect * 0.72));
        towards.set(tall ? 0.42 : 0.06, tall ? 1.32 : 1.33, 0);
    }

    return {
        scene, camera, set, exposure: 1.12,

        /* `asleep` puts you at the desk. Otherwise you are the one looking. */
        begin(asleep) {
            you.visible = asleep;
            chair.position.set(asleep ? -1.62 : -1.5, 0, asleep ? 1.18 : 1.5);
            chair.rotation.y = asleep ? 0 : 0.7;
            view_ = asleep ? 'asleep' : 'shelf';
            where();
            base.copy(to);
            aim.copy(towards);
            tip = tipping;
        },

        cue(name) {
            if (name === 'look up') { view_ = 'up'; pace = 2; }
            if (name === 'window') { view_ = 'window'; pace = 1.35; }
            if (name === 'panic') start = 1;
            if (name === 'shelf') { view_ = 'shelf'; pace = 1.5; pacing = 1.9; chair.position.set(-1.5, 0, 1.5); chair.rotation.y = 0.7; setTimeout(() => { you.visible = false; }, 260); }

            where();
        },

        hover: (i) => { hover = i; },
        take: (i) => { taken = i; },                                  // -1 puts it back
        ring: () => { ringing = 2.6; },

        resize(width, height) {
            tall = width / height < 0.8;
            camera.fov = tall ? 47 : 40;
            where();
        },

        step(dt, time) {
            near = ease(near, taken >= 0 ? 1 : 0, 3.2, dt);
            dim = ease(dim, taken >= 0 ? 1 : 0, 3, dt);
            start = Math.max(0, start - dt * 1.4);

            for (const axis of ['x', 'y', 'z']) { base[axis] = ease(base[axis], to[axis], pace, dt); aim[axis] = ease(aim[axis], towards[axis], pace, dt); }

            // Your heart, when you see the time, and your feet on the way over.
            tip = ease(tip, tipping, 2.2, dt);
            pacing = Math.max(0, pacing - dt);
            const jolt = start * start * 0.02, steps = Math.min(1, pacing), asleep = view_ === 'asleep' ? 1 : 0;
            camera.position.set(base.x + Math.sin(time * 0.17) * 0.02 + Math.sin(time * 41) * jolt, base.y + Math.sin(time * (asleep ? 1.5 : 0.23)) * (asleep ? 0.004 : 0.012) + Math.abs(Math.sin(time * 7)) * 0.035 * steps + Math.cos(time * 53) * jolt, base.z - near * 0.42);
            camera.up.set(Math.sin(tip), Math.cos(tip), 0);
            camera.lookAt(aim.x + near * 0.2, aim.y, aim.z);

            desklight.intensity = ease(desklight.intensity, view_ === 'shelf' ? 0 : 3, 2.4, dt);
            street.step(dt, time);

            if (you.visible) for (const { way, upper, lower, hand, elbow, wrist } of limbs) {
                from.set(way * 0.2, base.y - 0.27, base.z + 0.1);
                reach(upper, from, elbow);
                reach(lower, elbow, wrist);
                hand.position.copy(wrist).add(along_.set(-way * 0.02, -0.004, -0.045));
                hand.rotation.y = way * 0.42;
            }

            all.forEach((book, i) => {
                const { home: rest, tints } = book.userData, data = book.userData;
                data.out = ease(data.out, i === hover && taken < 0 && !data.done ? 1 : 0, 11, dt);
                data.gone = ease(data.gone, i === taken ? 1 : 0, 6, dt);
                data.shade = ease(data.shade, data.done ? 0.34 : 1, 3, dt);
                book.position.set(rest.x, rest.y + data.gone * 0.06, rest.z + data.out * 0.07 + data.gone * 0.85 - (1 - data.shade) * 0.075);
                book.rotation.set(data.gone * -0.2, data.gone * 1.35, 0);
                book.scale.setScalar(Math.max(0.001, 1 - Math.max(0, data.gone - 0.55) * 2.2));
                if (book === strange) return;

                tints.forEach((tint) => tint.color.setScalar(data.shade));

                tints[0].color.set(LOOKS[i].cover).multiplyScalar(data.shade);
            });

            // The one that should not be there.
            const pull = strange.visible ? 0.62 + Math.sin(time * 1.7) * 0.38 : 0;
            calling.intensity = pull * 0.9;
            gleam.material.opacity = pull * 0.5;
            strange.userData.tints[0].emissiveIntensity = strange.userData.tints[1].emissiveIntensity = pull * 0.16;

            // The lamp is not what it was, by the end.
            const flicker = tired > 0.9 && Math.sin(time * 1.3) > 0.94 ? 0.55 + Math.random() * 0.3 : 1;
            reading.intensity = 15 * flicker * (1 - dim * 0.35);
            spill.intensity = 2.1 * flicker;
            shade.material.emissiveIntensity = 1.5 * flicker;

            live.wilt = ease(live.wilt, tired, 0.8, dt);
            leaf.color.copy(fresh).lerp(dry, live.wilt);
            stalks.forEach((one, i) => { one.rotation.x = one.userData.lean + live.wilt * (1.15 + (i % 3) * 0.3) + Math.sin(time * 0.8 + i) * 0.012; });

            ringing = Math.max(0, ringing - dt);
            const on = ringing > 0 && phone.rotation.z === 0 ? Math.min(1, ringing * 2) : 0;
            lit.emissiveIntensity = on * 1.4;
            buzz.intensity = on * 0.5;
            specks.position.set(Math.sin(time * 0.11) * 0.08, Math.sin(time * 0.07) * 0.06, 0);
        },

        /* Where each book is on the screen: left, top, width, height. */
        spots(width, height) {
            const corner = new THREE.Vector3();
            camera.updateMatrixWorld();

            return all.map((book) => {
                const { thick, tall, deep, home: rest } = book.userData;
                const end = (x, y) => { corner.set(rest.x + x, rest.y + y, rest.z + deep / 2).add(shelf.position).project(camera); return [(corner.x + 1) / 2 * width, (1 - corner.y) / 2 * height]; };
                const [left, top] = end(-thick / 2 - 0.005, tall / 2), [right, bottom] = end(thick / 2 + 0.005, -tall / 2);
                return [left, top, right - left, bottom - top];
            });
        },
    };
}
