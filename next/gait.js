/* ============================================================
   How people get about. Nobody is told to play a walk: this looks at how far
   somebody has really gone since the last picture, and takes that many steps,
   so a foot never slides. Standing still is a walk with no steps in it.
   ============================================================ */

import { ease } from './stage.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, near = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn));

/* `group` is who it is, and `tall` how tall, in metres. */
export function gait(group, tall) {
    let goal = null, speed = 0, had = null, faced = 0, round = Math.random() * TAU, much = 0, fast = 0, way = 0;

    /* What the body is doing, for whoever has to draw it. */
    const now = { much: 0, hurry: 0, thigh: [0, 0], knee: [0, 0], foot: [0, 0], arm: [0, 0], hips: 0, lean: 0, rise: 0, side: 0, round: 0, wind: 0 };

    /* Turn towards it, set off, and slow down before you get there. */
    function travel(dt) {
        const { position, rotation } = group, dx = goal.x - position.x, dz = goal.z - position.z, far = Math.hypot(dx, dz);

        if (far > 0.02 && !goal.there) {
            const off = near(Math.atan2(dx, dz) - rotation.y), close = Math.min(1, far / 0.35), want = Math.min(goal.pace, Math.sqrt(2 * Math.max(2.1, goal.pace * 1.6) * far)) * Math.max(0, Math.cos(off)) ** 1.5;
            // The last half a step is not worth turning round for.
            rotation.y += off * (1 - Math.exp(-7 * close * dt));
            speed += Math.max(-5 * dt, Math.min(Math.max(2.6, goal.pace * 2.4) * dt, want - speed));
            const step = Math.min(far, Math.max(speed, close < 1 ? 0.16 : 0.02) * dt);
            position.x += dx / far * step;
            position.z += dz / far * step;
            return;
        }

        goal.there = true;
        speed = 0;
        position.x = goal.x;
        position.z = goal.z;

        const off = goal.turn === null ? 0 : near(goal.turn - rotation.y);
        rotation.y += off * (1 - Math.exp(-5 * dt));
        if (Math.abs(off) > 0.03) return;

        const { then } = goal;
        goal = null;
        then?.();
    }

    return {
        now,
        get walking() { return goal !== null && !goal.there; },
        get going() { return goal !== null; },

        /* `turn` is which way to face after that, and `pace` is in metres a second. */
        to(x, z, { turn = null, pace = 1.15, then = null } = {}) {
            if (goal && Math.hypot(goal.x - x, goal.z - z) < 0.01) { Object.assign(goal, { turn, pace, then }); return; }

            goal = { x, z, turn, pace, then, there: false };
        },
        stop() { goal = null; speed = 0; },

        step(dt) {
            if (goal) travel(dt);

            const { x, z } = group.position, yaw = group.rotation.y;
            had ??= [x, z];
            let gone = Math.hypot(x - had[0], z - had[1]);
            if (gone > 1.2) gone = 0;                                   // put there, rather than walked there
            const spun = Math.min(0.4, Math.abs(near(yaw - faced)));
            had = [x, z];
            faced = yaw;

            const size = tall / 1.66, quick = gone / Math.max(dt, 0.001), shuffle = Math.min(0.42, spun / Math.max(dt, 0.001) * 0.24);
            fast = ease(fast, quick, 9, dt);
            way = Math.max(Math.min(1, fast / 0.75), shuffle);
            much = ease(much, way < 0.04 ? 0 : way, way > much ? 9 : 5, dt);

            // Longer steps when they hurry, and not only more of them.
            const stride = (0.78 + 0.42 * Math.min(2.4, Math.max(0.5, fast))) * size;
            round = (round + gone / stride * TAU + (quick < 0.15 ? spun * 2.6 : 0)) % TAU;

            const hurry = Math.max(0, Math.min(1, (fast - 1.3) / 1.4)), swing = mix(0.3, 0.52, hurry) * much;
            now.much = much;
            now.round = round;
            now.hurry = hurry * much;
            now.rise = (Math.cos(round * 2) * 0.5 - 0.5) * mix(0.022, 0.042, hurry) * much * size;
            now.side = -Math.cos(round) * 0.016 * much * (1 - hurry * 0.5) * size;
            now.hips = -Math.sin(round) * 0.1 * much;
            now.lean = mix(0.025, 0.1, hurry) * much;

            for (const k of [0, 1]) {
                const at = round + k * Math.PI, out = Math.sin(at), lifting = Math.max(0, Math.cos(at - 0.35));
                now.thigh[k] = out * swing + lifting * 0.1 * much;
                now.knee[k] = (0.06 + lifting ** 1.4 * mix(0.62, 1.05, hurry)) * much;
                now.foot[k] = (Math.max(0, out) * 0.24 - Math.max(0, -out) ** 2 * 0.34) * much;
                now.arm[k] = -Math.sin(at - 0.12) * mix(0.26, 0.5, hurry) * much;
            }
        },
    };
}
