/* ============================================================
   What it sounds like. Nothing is played from a file: each sound is made
   out of a few waves when it is wanted. Every nation has a note of its own,
   and the notes go together, so that a crate that is sorted quickly and
   without a mistake comes out as something like a tune.
   ============================================================ */

const KEY = 'nexus-sound', NOTES = [0, 4, 7, 9, 2, 11, 5, 12];       // in the order of the nations, and then what you keep

let air = null, out = null, hiss = null, on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();

/* A browser will not let a page make a sound until somebody has touched it. */
function wake() {
    if (!on) return false;

    if (!air) {
        const Air = window.AudioContext ?? window.webkitAudioContext;
        if (!Air) return false;

        air = new Air();
        out = air.createGain();
        out.gain.value = 0.34;

        // A large stone room, with a lot of books in it.
        const room = air.createConvolver(), long = Math.floor(air.sampleRate * 1.7), walls = air.createBuffer(2, long, air.sampleRate), wet = air.createGain();
        for (let side = 0; side < 2; side++) { const data = walls.getChannelData(side); for (let i = 0; i < long; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / long) ** 3.2; }
        room.buffer = walls;
        wet.gain.value = 0.24;
        out.connect(air.destination);
        out.connect(room).connect(wet).connect(air.destination);

        hiss = air.createBuffer(1, air.sampleRate, air.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }

    if (air.state === 'suspended') air.resume();
    return true;
}

/* One note: how high, how loud, how long, and what sort. */
function note(high, { loud = 0.3, long = 0.6, kind = 'sine', wait = 0, to = high, soft = 0.006 } = {}) {
    const at = air.currentTime + wait, wave = air.createOscillator(), much = air.createGain();
    wave.type = kind;
    wave.frequency.setValueAtTime(high, at);
    if (to !== high) wave.frequency.exponentialRampToValueAtTime(to, at + long);
    much.gain.setValueAtTime(0, at);
    much.gain.linearRampToValueAtTime(loud, at + soft);
    much.gain.exponentialRampToValueAtTime(0.0001, at + long);
    wave.connect(much).connect(out);
    wave.start(at);
    wave.stop(at + long + 0.05);
}

/* Air moving: paper, cloth, straw. */
function rush(from, to, { loud = 0.2, long = 0.25, wait = 0, tight = 1.2 } = {}) {
    const at = air.currentTime + wait, source = air.createBufferSource(), gate = air.createBiquadFilter(), much = air.createGain();
    source.buffer = hiss;
    source.loop = true;
    gate.type = 'bandpass';
    gate.Q.value = tight;
    gate.frequency.setValueAtTime(from, at);
    gate.frequency.exponentialRampToValueAtTime(to, at + long);
    much.gain.setValueAtTime(0, at);
    much.gain.linearRampToValueAtTime(loud, at + long * 0.25);
    much.gain.exponentialRampToValueAtTime(0.0001, at + long);
    source.connect(gate).connect(much).connect(out);
    source.start(at, Math.random() * 0.5);
    source.stop(at + long + 0.05);
}

const pitch = (steps) => 261.63 * 2 ** (steps / 12);

const SOUNDS = {
    /* The film. A machine that has made up its mind, and somebody who has not. */
    verdict() { note(55, { loud: 0.5, long: 3.6, kind: 'sawtooth', to: 82, soft: 1.2 }); note(110, { loud: 0.22, long: 3.4, kind: 'square', to: 166, soft: 1.4 }); rush(300, 2600, { loud: 0.3, long: 3.4, tight: 0.8 }); for (let i = 0; i < 9; i++) note(880, { loud: 0.05, long: 0.07, kind: 'square', wait: 0.4 + i * 0.18 }); },
    hearth() { [0, 7, 12, 16].forEach((step, i) => note(pitch(step), { loud: 0.16, long: 2.4, wait: i * 0.28, soft: 0.5 })); rush(1800, 5200, { loud: 0.07, long: 1.8 }); },
    clash() { note(70, { loud: 0.9, long: 0.9, to: 34 }); rush(3800, 300, { loud: 0.55, long: 0.7, tight: 0.7 }); rush(900, 1900, { loud: 0.24, long: 2.6, wait: 0.3, tight: 2 }); [12, 16, 19].forEach((step, i) => note(pitch(step), { loud: 0.11, long: 2.6, wait: 0.9 + i * 0.3, to: pitch(step + 12), soft: 0.4 })); },
    bloom() { [0, 4, 7, 11, 14, 16, 19, 23].forEach((step, i) => note(pitch(step + 12), { loud: 0.13, long: 1.6, wait: i * 0.13 })); note(pitch(-12), { loud: 0.3, long: 2.6, soft: 0.3 }); },
    burst() { note(52, { loud: 0.9, long: 1.8, to: 30 }); rush(260, 5200, { loud: 0.4, long: 1.3, tight: 0.6 }); rush(5200, 1500, { loud: 0.16, long: 4, wait: 0.9 }); [0, 4, 7, 12, 16, 19, 24, 28].forEach((step, i) => note(pitch(step), { loud: 0.17, long: 3.6, wait: 0.1 + i * 0.07, soft: 0.05 })); [24, 28, 31, 36, 40].forEach((step, i) => note(pitch(step), { loud: 0.06, long: 1.6, wait: 1.3 + i * 0.3 })); },
    crate() { note(92, { loud: 0.7, long: 0.3, to: 44 }); rush(900, 220, { loud: 0.3, long: 0.28 }); },
    pick() { rush(700, 2600, { loud: 0.13, long: 0.24 }); note(196, { loud: 0.07, long: 0.14, to: 294 }); },
    set() { note(150, { loud: 0.5, long: 0.16, to: 72 }); rush(1800, 500, { loud: 0.16, long: 0.1 }); note(523, { loud: 0.05, long: 0.5, kind: 'triangle', wait: 0.04, to: 1046 }); rush(2200, 5200, { loud: 0.05, long: 0.34, wait: 0.05, tight: 5 }); },

    /* `n` is whose it was, and `streak` how many in a row. */
    right(n = 0, streak = 0) { const up = pitch(NOTES[n] ?? 0); note(up, { loud: 0.2, long: 0.9, kind: 'triangle', wait: 0.04 }); note(up * 2, { loud: 0.11, long: 1.2, wait: 0.09 }); note(up * 3, { loud: 0.035, long: 0.7, wait: 0.12 }); if (streak >= 5) note(up * 4, { loud: 0.05, long: 1.4, wait: 0.17 }); },
    home() { rush(2600, 7200, { loud: 0.07, long: 0.5, tight: 2.5 }); },
    wrong() { note(165, { loud: 0.2, long: 0.3, kind: 'sawtooth', to: 118 }); note(174, { loud: 0.14, long: 0.3, kind: 'square', to: 110, wait: 0.03 }); rush(400, 180, { loud: 0.2, long: 0.2 }); },
    clean() { [0, 4, 7, 12, 16].forEach((step, i) => note(pitch(step), { loud: 0.14, long: 1.5, kind: 'triangle', wait: i * 0.085 })); },
};

export const chime = {
    get on() { return on; },

    set(yes) { on = yes; try { localStorage.setItem(KEY, yes ? 'on' : 'off'); } catch { /* until next time, then */ } if (yes) quietly(() => SOUNDS.right(0)); else air?.suspend(); },

    play(name, ...how) { quietly(() => SOUNDS[name]?.(...how)); },
};

/* A game that cannot make a noise is still a game. */
function quietly(play) { try { if (wake()) play(); } catch { /* quiet, then */ } }
