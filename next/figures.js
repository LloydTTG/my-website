/* ============================================================
   The drawings in the books. Each is a list of strokes and labels that
   appear in order, so a drawing finishes itself as you read.

   script.txt picks the ones in Sagacity by name. The books at home have
   two each: the first page gets `a`, and the second gets `b`.
   ============================================================ */

/* A stroke, a thin stroke, a shape filled in, and a label. */
const p = (d) => ['p', d], thin = (d) => ['thin', d], fill = (d) => ['fill', d], t = (x, y, text, at = 'middle') => ['t', x, y, text, at];

const round = (n) => Math.round(n * 10) / 10;
const ring = (x, y, r, squash = 1) => `M${round(x + r)} ${y}A${r} ${round(r * squash)} 0 1 1 ${round(x - r)} ${y}A${r} ${round(r * squash)} 0 1 1 ${round(x + r)} ${y}`;
const curve = (from, to, steps, at) => Array.from({ length: steps + 1 }, (_, i) => at(from + (to - from) * i / steps)).map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join('');
const arrow = (x1, y1, x2, y2, size = 6) => { const a = Math.atan2(y2 - y1, x2 - x1), end = (b) => `L${round(x2 - Math.cos(a + b) * size)} ${round(y2 - Math.sin(a + b) * size)}`; return `M${x1} ${y1}L${x2} ${y2}${end(0.5)}M${x2} ${y2}${end(-0.5)}`; };
const axes = (x, y) => [p(arrow(26, 162, 26, 18)), p(arrow(26, 162, 186, 162)), t(32, 24, y, 'start'), t(184, 178, x, 'end')];
const star = (x, y, r = 4) => fill(`M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`);

const cloud = (x, y, s = 1) => `M${x - 34 * s} ${y + 12 * s}a${13 * s} ${13 * s} 0 0 1 ${3 * s} ${-25 * s}a${19 * s} ${19 * s} 0 0 1 ${36 * s} ${-7 * s}a${15 * s} ${15 * s} 0 0 1 ${22 * s} ${13 * s}a${10 * s} ${10 * s} 0 0 1 ${2 * s} ${19 * s}Z`;

export const FIGURES = {
    /* ---------------- the books at home ---------------- */

    // Forgetting, and what reading it again does.
    revisea: () => {
        const drop = (x0, x1, rate) => curve(x0, x1, 24, (x) => [x, 40 + 112 * (1 - Math.exp(-(x - x0) * rate))]);
        return [...axes('days', 'what you remember'), p(drop(26, 62, 0.05)), thin('M62 135V40'), p(drop(62, 106, 0.022)), thin('M106 109V40'), p(drop(106, 180, 0.007)), t(62, 176, '1'), t(106, 176, '3'), thin(`M62 135Q84 150 178 151`)];
    },

    // A week. Saturday had something in it.
    reviseb: () => {
        const parts = [];
        ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((day, i) => parts.push(t(33 + i * 23, 28, day)));
        parts.push(thin('M20 36H182M20 66H182M20 96H182M20 126H182M20 156H182'), thin(Array.from({ length: 8 }, (_, i) => `M${20 + i * 23.1} 36V156`).join('')));
        for (let i = 0; i < 7; i++) parts.push(p(`M${25 + i * 23.1} ${46 + (i % 3) * 3}h13M${25 + i * 23.1} ${56 + (i % 2) * 2}h9M${25 + i * 23.1} 78h13M${25 + i * 23.1} 108h${8 + (i % 3) * 2}M${25 + i * 23.1} 138h12`));
        return [...parts, p(ring(146, 141, 12)), p('M136 131L156 151M156 131L136 151'), t(146, 174, 'later')];
    },

    cellsa: () => [
        p('M100 20C150 16 182 50 178 94C176 140 142 168 98 164C50 162 18 134 22 88C26 46 56 22 100 20Z'), thin('M100 27C146 23 175 54 171 94C169 135 138 161 98 157C54 155 25 130 29 89C33 51 60 29 100 27Z'),
        p(ring(92, 88, 27)), fill(ring(98, 84, 8)), thin('M126 66q10 8 6 20t4 22M134 62q12 10 8 24t4 24M142 60q12 12 10 26t2 22'),
        p('M46 122c-4-10 8-18 22-14s16 16 6 20s-24 4-28-6Z'), thin('M50 118l6 6l5-10l6 12l6-10'), p('M108 132c2-9 16-12 26-6s8 17-4 18s-24-2-22-12Z'), thin('M112 134l6-5l4 9l7-10l5 9'),
        thin('M92 61V8'), t(92, 6, 'nucleus'), thin('M60 128V178'), t(60, 188, 'mitochondrion'), thin('M168 118L186 134'), t(198, 146, 'membrane', 'end'),
    ],

    cellsb: () => [
        p(ring(30, 92, 20)), fill(ring(30, 92, 6)), p(arrow(56, 92, 72, 92)), p(ring(96, 74, 17)), p(ring(96, 108, 17)), fill(ring(96, 74, 5)), fill(ring(96, 108, 5)), p(arrow(120, 92, 136, 92)),
        p(ring(158, 58, 11)), p(ring(158, 82, 11)), p(ring(158, 106, 11)), p(ring(158, 130, 11)), ...[58, 82, 106, 130].map((y) => fill(ring(158, y, 4))), t(30, 136, 'one'), t(96, 148, 'two'), t(158, 166, 'four'),
    ],

    bridgesa: () => {
        const parts = [p('M8 158H36M164 158H192'), p(curve(Math.PI, 2 * Math.PI, 40, (a) => [100 + Math.cos(a) * 64, 158 + Math.sin(a) * 64])), p(curve(Math.PI, 2 * Math.PI, 40, (a) => [100 + Math.cos(a) * 90, 158 + Math.sin(a) * 90]))];
        for (let i = 0; i <= 11; i++) { const a = Math.PI + (i / 11) * Math.PI; parts.push(thin(`M${round(100 + Math.cos(a) * 64)} ${round(158 + Math.sin(a) * 64)}L${round(100 + Math.cos(a) * 90)} ${round(158 + Math.sin(a) * 90)}`)); }
        return [...parts, fill('M91.2 94.6L87.2 68.9A90 90 0 0 1 112.8 68.9L108.8 94.6A64 64 0 0 0 91.2 94.6Z'), t(100, 42, 'keystone'), thin('M100 46V66'), p(arrow(100, 112, 100, 144)), p(arrow(48, 172, 20, 172)), p(arrow(152, 172, 180, 172)), t(100, 178, 'push')];
    },

    bridgesb: () => {
        const cable = (x) => 44 + 62 * (1 - ((x - 100) / 46) ** 2), parts = [p('M6 122H194M6 128H194'), p('M54 150V40M146 150V40M50 40H58M142 40H150'), p(curve(54, 146, 30, (x) => [x, cable(x)])), p('M54 44L8 122M146 44L192 122')];
        parts.push(thin(Array.from({ length: 9 }, (_, i) => 62 + i * 9.5).map((x) => `M${round(x)} ${round(cable(x))}V122`).join('')), thin('M8 150q10-6 20 0t20 0M152 150q10-6 20 0t20 0M64 158q10-6 20 0t20 0t20 0'));
        return [...parts, p(arrow(82, 78, 66, 58)), t(104, 70, 'pull'), p(arrow(54, 34, 54, 16)), t(64, 24, 'push', 'start')];
    },

    // A battery, a switch, a resistor and a capacitor, in one loop.
    circuitsa: () => [
        p('M32 78V40H62'), fill(ring(64, 40, 2.6)), p('M64 40L86 27'), fill(ring(90, 40, 2.6)), p('M90 40H104L107.500 32L114.500 48L121.500 32L128.500 48L135.500 32L142.500 48L146 40H168V84'),
        p('M152 84H184M152 94H184'), p('M168 94V150H32V100'), p('M18 78H46'), p('M25 87H39'), p('M18 95H46M25 103H39'), thin('M32 87V95'),
        t(10, 94, 'V'), t(76, 20, 'S'), t(125, 24, 'R'), t(194, 93, 'C'), t(50, 74, '+', 'start'), p(arrow(74, 60, 106, 60)), t(90, 74, 'i'), p(arrow(116, 140, 84, 140)),
    ],

    // V = V0 e^(-t/RC), drawn to scale, with one RC marked.
    circuitsb: () => {
        const at = (n) => 28 + n * 40, high = (n) => 162 - 118 * Math.exp(-n);
        return [...axes('t', 'v'), p(curve(0, 3.7, 50, (n) => [at(n), high(n)])), thin(`M26 ${round(high(1))}H${at(1)}V162`), fill(ring(at(1), round(high(1)), 3)), t(at(1) + 7, high(1) - 5, '37%', 'start'), t(at(1), 177, 'RC'), t(at(2), 177, '2RC'), t(at(3), 177, '3RC'), t(188, 60, 'v = V e^(\u2212t / RC)', 'end')];
    },

    weathera: () => [
        p('M4 148q12-8 24 0t24 0t24 0t24 0'), thin('M4 160q12-8 24 0t24 0t24 0t24 0M4 172q12-8 24 0t24 0t24 0t24 0t24 0'), p('M100 148C124 146 132 108 150 98C164 92 172 118 194 122'), thin('M136 116l8 6l8-10l7 8l9-6'),
        p(arrow(26, 134, 26, 88)), p(arrow(50, 134, 50, 80)), p(arrow(74, 134, 74, 88)), p(cloud(66, 46, 1.05)), p(arrow(104, 40, 122, 40)), p(cloud(158, 40, 0.86)),
        thin('M134 62l-5 14M148 62l-5 14M162 62l-5 14M176 62l-5 14M141 80l-4 10M170 80l-4 10'), p('M150 122q-10 8-6 16t-20 16'), t(30, 74, 'up'), t(186, 82, 'down'),
    ],

    weatherb: () => [
        p('M100 70C118 68 128 82 124 98C120 112 100 116 88 108C74 98 80 72 100 70Z'), p('M102 48C134 46 150 74 144 104C136 132 100 140 74 126C48 108 60 52 102 48Z'), p('M104 26C154 24 176 66 168 110C156 154 96 164 58 144C22 116 36 34 104 26Z'), t(99, 95, 'L'),
        t(134, 92, '996', 'start'), t(152, 128, '1000', 'start'), t(52, 162, '1004'), p(arrow(172, 40, 150, 34)), p(arrow(24, 92, 40, 112)), p(arrow(128, 170, 134, 148)), thin('M107 108L118 156L130 188M112 98L160 116'),
        fill('M104.500 108L116 108L108.500 122ZM111 131L123 132L115 145Z'), fill('M116 98.500A6 6 0 0 1 128 103ZM136 106.500A6 6 0 0 1 148 111Z'),
    ],

    starsa: () => [
        star(62, 46, 8), star(132, 54, 6), star(86, 100, 5), star(98, 94, 5), star(110, 88, 5), star(74, 154, 5.500), star(140, 146, 8), star(98, 24, 3.500),
        thin('M62 46L86 100L74 154'), thin('M132 54L110 88L140 146'), thin('M86 100L98 94L110 88'), thin('M62 46L98 24L132 54'), thin('M74 154L140 146'), thin('M62 46L40 20L46 4M132 54L160 44L166 70L158 94'),
        t(30, 66, 'Betelgeuse'), t(154, 164, 'Rigel'), t(122, 100, 'the belt', 'start'), ...[[20, 100], [180, 20], [186, 120], [24, 168], [118, 178], [30, 40]].map(([x, y]) => star(x, y, 2)),
    ],

    // Bright at the top, and hot on the left, as astronomers will have it.
    starsb: () => [
        ...axes('cooler', 'brighter'), p('M36 34C60 60 84 82 112 98C136 112 156 130 178 152'), ...[[42, 38], [54, 54], [68, 64], [82, 80], [98, 88], [130, 110], [146, 122], [162, 138], [174, 148]].map(([x, y], i) => star(x, y, 5 - i * 0.3)),
        fill(ring(112, 98, 4.500)), t(118, 94, 'the Sun', 'start'), p(ring(154, 58, 13)), p(ring(132, 44, 9)), t(150, 32, 'giants'), fill(ring(52, 132, 2.500)), fill(ring(64, 140, 2.500)), fill(ring(76, 146, 2.500)), t(90, 156, 'embers'),
    ],

    hearta: () => [
        p('M100 178C56 152 24 120 26 84C28 58 52 46 74 52C86 54 96 62 100 70C106 58 122 48 142 52C168 58 178 82 172 106C164 138 136 160 100 178Z'), p('M100 70C96 104 98 140 100 178'), thin('M27 92C48 98 72 100 98 96'), thin('M100 96C126 100 152 98 173 92'),
        p('M58 52C56 34 60 22 60 12M74 52C74 36 76 24 74 12'), p('M92 62C88 40 96 20 118 20C136 20 140 30 140 42M106 62C104 46 108 34 120 34C126 34 128 38 128 48'), t(62, 78, 'RA'), t(136, 78, 'LA'), t(68, 124, 'RV'), t(132, 124, 'LV'), p(arrow(74, 90, 76, 108)), p(arrow(130, 90, 128, 108)),
    ],

    heartb: () => {
        const beat = (x) => `L${x} 104q5-12 10 0L${x + 18} 104L${x + 22} 112L${x + 28} 34L${x + 35} 134L${x + 40} 104L${x + 50} 104q9-22 18 0`;
        return [thin(Array.from({ length: 9 }, (_, i) => `M${20 + i * 20} 20V160`).join('')), thin(Array.from({ length: 8 }, (_, i) => `M20 ${20 + i * 20}H180`).join('')), p(`M20 104${beat(24)}L102 104${beat(106)}L180 104`), t(29, 90, 'P'), t(52, 28, 'R'), t(83, 84, 'T'), t(138, 178, 'and again')];
    },

    strangea: () => [p('M64 176V104M108 176V126M64 126H108M64 126L108 126M64 104V52C64 44 72 40 80 42L100 48C106 50 108 54 108 60V126'), thin('M72 60V116M80 58V118M90 60V120M99 62V122'), p('M150 176V72M136 176H164'), p('M132 72L142 38H160L168 72Z'), thin('M128 84L112 112M150 88V118M172 84L186 110'), thin('M16 176H190')],

    strangeb: () => [p('M52 178V22H148V178'), p('M52 22L104 40V190L52 178'), fill(ring(95, 112, 3)), thin('M148 178H190M10 178H52'), thin('M112 40H140M112 60H140M112 80H140M112 100H140M112 120H140M112 140H140M112 160H140'), thin('M148 178L186 192M112 190L128 198')],

    /* ---------------- Sagacity ---------------- */

    door: () => [p('M62 172V60C62 34 80 22 100 22S138 34 138 60V172'), p('M74 172V64C74 46 86 36 100 36S126 46 126 64V172'), thin('M100 36V172M74 84H126M74 128H126'), fill(ring(108, 108, 3)), thin('M46 172H154M36 182H164'), star(100, 60, 5)],
    rain: () => [p(cloud(100, 58, 1.5)), thin('M62 92l-8 24M84 92l-8 24M106 92l-8 24M128 92l-8 24M72 126l-6 18M94 126l-6 18M116 126l-6 18'), p('M44 172q14-8 28 0t28 0t28 0t28 0')],
    clock: () => [p(ring(100, 92, 66)), thin(ring(100, 92, 58)), thin(Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `M${round(100 + Math.cos(a) * 50)} ${round(92 + Math.sin(a) * 50)}L${round(100 + Math.cos(a) * 57)} ${round(92 + Math.sin(a) * 57)}`; }).join('')), p('M100 92L101.500 58'), p('M100 92L118 46'), fill(ring(100, 92, 3.500)), thin('M78 164L70 182M122 164L130 182')],
    bread: () => [p('M34 128C22 96 58 66 100 66S178 96 166 128C162 146 38 146 34 128Z'), thin('M64 80q14 16 6 40M94 74q14 18 6 48M124 78q14 16 6 42'), thin('M70 52q-8-10 0-20t0-18M100 48q-8-10 0-20t0-18M130 52q-8-10 0-20t0-18'), thin('M24 156H176')],
    hat: () => [p('M58 132C62 84 72 40 100 34C130 28 128 60 146 132'), p('M22 136C54 118 146 118 178 136C150 160 50 160 22 136Z'), thin('M61 112C84 122 118 122 141 110'), star(96, 74, 7), star(112, 94, 4), star(86, 98, 3)],
    twins: () => [p(ring(68, 74, 30)), thin(Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `M${round(68 + Math.cos(a) * 36)} ${round(74 + Math.sin(a) * 36)}L${round(68 + Math.cos(a) * 46)} ${round(74 + Math.sin(a) * 46)}`; }).join('')), p('M148 46A32 32 0 1 0 164 104A40 40 0 0 1 148 46Z'), p('M16 146C60 128 140 128 184 146'), thin('M30 160C70 146 130 146 170 160'), star(168, 60, 5), star(180, 84, 3)],
    hill: () => [p('M8 160C46 156 58 84 100 82S156 156 192 160'), thin('M40 146C64 138 74 104 100 102S138 138 162 146'), p('M100 82V50'), p('M100 50C80 52 76 34 88 28C88 12 112 12 112 28C126 34 120 52 100 50Z'), thin('M136 74q6-6 0-10M146 64q8-8 0-14M158 52q10-10 0-18')],
    letter: () => [p('M32 56H168V146H32Z'), p('M32 56L100 108L168 56'), thin('M32 146L82 96M168 146L118 96'), fill(ring(100, 110, 9)), thin('M12 84H26M6 100H26M14 116H26')],
    names: () => [p('M44 20H156V176H44Z'), ...Array.from({ length: 11 }, (_, i) => thin(`M56 ${36 + i * 12}h${34 + (i * 17) % 30}M${100 + (i * 7) % 8} ${36 + i * 12}h${22 + (i * 13) % 20}`)), p('M56 168h20')],
    soup: () => [p('M30 88H170C170 128 142 150 100 150S30 128 30 88Z'), p('M74 150V162H126V150'), thin(ring(100, 88, 70, 0.14)), p('M128 86L172 38'), thin('M72 70q-8-10 0-20t0-18M100 68q-8-10 0-20t0-18')],
    river: () => [p('M94 16C138 42 52 66 92 96S150 142 96 184'), p('M114 16C162 44 82 66 118 94S186 146 136 184'), thin('M106 40q6 4 10 0M94 70q7 4 12 0M118 108q8 4 14 0M126 140q8 4 14 0M112 168q8 4 14 0'), p('M28 122V96M28 96l-14 18h28ZM28 82l-11 16h22ZM168 74V54M168 54l-12 16h24ZM168 42l-9 14h18Z')],
    chair: () => [p('M62 178V28C62 20 72 18 80 20L112 28C120 30 122 36 122 44V110'), p('M62 110H122L142 124V178M122 110V178M62 124H82L84 178M62 110L82 124H142'), thin('M74 38V100M86 38V100M98 40V100M110 42V100')],
    crown: () => [p('M34 138L24 58L66 92L100 38L134 92L176 58L166 138Z'), p('M36 150H164'), star(100, 30, 6), star(22, 50, 5), star(178, 50, 5), fill(ring(100, 116, 6)), fill(ring(66, 118, 4)), fill(ring(134, 118, 4))],
    stairs: () => [p('M20 180H52V152H84V124H116V96H148V68H180V40'), thin('M20 150L180 10'), thin('M36 180V138M68 152V110M100 124V82M132 96V54M164 68V26'), star(186, 22, 5)],
    lamp: () => [p('M78 60H122L134 142H66Z'), p('M72 150H128V160H72Z'), p('M84 60C84 44 116 44 116 60M100 44V34'), p(ring(100, 26, 8)), fill('M100 78C112 96 114 110 100 126C86 110 88 96 100 78Z'), thin('M46 92L30 86M44 112H26M154 92L170 86M156 112H174M50 72L38 60M150 72L162 60')],
    tree: () => [p('M100 180V108M100 140L70 108M100 126L132 96M100 108L84 74M100 108L118 70'), p('M100 20C140 14 172 48 158 84C168 112 130 122 116 104C104 120 80 118 76 104C50 116 28 92 42 72C32 40 64 18 100 20Z'), thin('M70 180H130'), fill(ring(150, 134, 3)), fill(ring(40, 142, 3)), fill(ring(166, 160, 3))],
    key: () => [p(ring(62, 92, 30)), p(ring(62, 92, 15)), p('M92 86H176V98H92'), p('M146 98V118H156V98M162 98V126H172V98'), star(40, 40, 5), star(152, 58, 4)],
    compass: () => [p(ring(100, 96, 68)), thin(ring(100, 96, 58)), fill('M100 46L110 96H90Z'), p('M100 146L110 96H90Z'), p('M50 96L100 88V104Z'), p('M150 96L100 88V104Z'), t(100, 22, 'N')],
    lighthouse: () => [p('M80 160L88 62H112L120 160Z'), p('M84 62V42H116V62M80 62H120M84 42L100 26L116 42'), thin('M87 86H113M85 112H115M82 138H118'), fill(ring(100, 52, 5)), thin('M78 50L22 34M78 56L22 66M122 50L178 34M122 56L178 66'), p('M20 170q14-10 28 0t28 0t28 0t28 0t28 0')],
    moon: () => [p('M122 24A70 70 0 1 0 166 128A58 58 0 1 1 122 24Z'), thin(ring(66, 84, 8)), thin(ring(82, 122, 6)), thin(ring(60, 112, 4)), star(142, 72, 7), star(170, 48, 4), star(158, 96, 3)],
    quill: () => [p('M52 176C70 120 108 56 168 18C166 72 138 118 78 142'), p('M52 176L78 142'), thin('M78 142C104 104 130 66 168 18M96 114L94 94M112 92L112 70M128 72L130 48M100 112L124 110M116 90L142 88M132 70L156 64'), thin('M30 180q24-8 44 0t44 0t40-2')],
    flower: () => [p('M100 180C98 146 104 120 100 92'), ...Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return p(`M${round(100 + Math.cos(a) * 9)} ${round(72 + Math.sin(a) * 9)}C${round(100 + Math.cos(a - 0.5) * 44)} ${round(72 + Math.sin(a - 0.5) * 44)} ${round(100 + Math.cos(a + 0.5) * 44)} ${round(72 + Math.sin(a + 0.5) * 44)} ${round(100 + Math.cos(a) * 9)} ${round(72 + Math.sin(a) * 9)}`); }), fill(ring(100, 72, 8)), p('M100 148C76 146 64 130 62 114C84 116 98 128 100 148Z'), p('M101 134C122 130 132 116 134 102C114 104 102 116 101 134Z')],
};

/* The drawing as SVG. How much of it shows is `--drawn`, from 0 to 1. */
export function figure(name) {
    const parts = (FIGURES[name] ?? FIGURES.quill)(), many = parts.length;

    const drawn = parts.map(([kind, ...rest], i) => {
        const when = `style="--at:${(i / many).toFixed(3)};--for:${many}"`;
        if (kind === 't') { const [x, y, text, at] = rest; return `<text class="t" x="${x}" y="${y}" text-anchor="${at}" ${when}>${text}</text>`; }

        return `<path class="${kind}" d="${rest[0]}" pathLength="1" ${when}/>`;
    });

    return `<svg class="fig" viewBox="0 0 200 200" aria-hidden="true">${drawn.join('')}</svg>`;
}
