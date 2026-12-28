/* ============================================================
   One tap, one scene. The camera travels between stops by itself,
   at an even, unhurried pace.

   Every leg is measured first: metres flown, how far the head
   turns, and how much the light changes. That sets how long it
   takes, and keeps the speed steady along the way however the
   camera keys happen to be spaced.
   ============================================================ */

import * as THREE from 'three';
import { clamp, smooth } from './maths.js';
import { flightAt, widen } from './flight.js';
import { PORTRAIT } from './places.js';

/* Where the camera rests, by progress, and what the button there says.
   `tap` is replaced with "Tap" or "Click" to suit the device. */
export const STOPS = [
    { at: -1.00, next: 'tap anywhere to begin' },
    { at: -0.76, next: 'tap to continue' },
    { at: -0.62, next: 'tap to continue' },
    { at: -0.48, next: 'tap to continue' },
    { at: -0.34, next: 'tap to continue' },
    { at: -0.22, next: 'Light the island' },
    { at: -0.09, next: 'Start the tour' },
    { at:  0.02, next: 'Next: Gym' },
    { at:  0.18, next: 'Go inside' },
    { at:  0.268, next: 'Next: Chip' },
    { at:  0.42, next: 'Go inside the chip' },
    { at:  0.53, next: 'Next: Photographs' },
    { at:  0.64, next: 'Next: Piano' },
    { at:  0.79, next: 'Next: Journal' },
    { at:  0.905, next: 'See the whole island' },
    { at:  1.00, next: null },
];

/* Cruising speed: metres a second and radians a second. Indoors, and
   between the walls of the chip, everything is close, so go slower.
   High above the trees everything is far, so go faster. */
const SPEED = 18, TURN = 0.6;
const close = (p, a, b) => smooth(a - 0.03, a + 0.01, p) * (1 - smooth(b - 0.01, b + 0.03, p));
const speed = (p, height) => SPEED * (1 - 0.5 * Math.max(close(p, 0.205, 0.33), close(p, 0.46, 0.575))) * (1 + 1.8 * smooth(14, 60, height));

/* Seconds for a full unit of progress, where the light is what changes. */
const light = (p) => p < -0.23 ? 9 : p < 0.02 ? 24 : 6;

const STEPS = 240, RAMP = 0.24;

/* Eases away, cruises, and eases to rest. 0 to 1 in, 0 to 1 out. */
function cruise(t) {
    const rise = (u) => RAMP * (u * u * u - u * u * u * u / 2);
    const far = t < RAMP ? rise(t / RAMP) : t > 1 - RAMP ? 1 - RAMP - rise((1 - t) / RAMP) : t - RAMP / 2;
    return far / (1 - RAMP);
}

export class Glide {
    constructor() {
        this.moving = false;
        this.goal = 0;
        this.rate = this.wish = 1;
    }

    /* Measure the way from one progress to another. */
    start(from, goal) {
        const spot = new THREE.Vector3(), aim = new THREE.Vector3(), was = new THREE.Vector3(), looked = new THREE.Vector3();
        this.from = from;
        this.goal = goal;
        this.table = [0];

        for (let i = 0; i <= STEPS; i++) {
            const p = from + (goal - from) * i / STEPS;
            flightAt(p, 1, spot);
            flightAt(p, 2, aim);
            if (PORTRAIT) widen(p, spot, aim);
            aim.sub(spot).normalize();

            if (i) {
                const before = from + (goal - from) * (i - 1) / STEPS;
                const cut = Math.max(before, p) > -0.032 && Math.min(before, p) < -0.029;   // the jump to the sea happens in the dark
                const flown = cut ? 0 : was.distanceTo(spot) / speed(p, spot.y) + looked.angleTo(aim) / TURN;
                this.table.push(this.table[i - 1] + flown + Math.abs(p - before) * light(p));
            }
            was.copy(spot);
            looked.copy(aim);
        }

        this.whole = this.table[STEPS];
        this.time = Math.max(1.6, this.whole / (1 - RAMP));
        this.at = 0;
        this.rate = this.wish = 1;
        this.moving = this.whole > 0;
        return this;
    }

    /* A tap on the way is a hint to get on with it. */
    hurry() { this.wish = 3; }

    stop() { this.moving = false; }

    /* The progress after another dt seconds. */
    step(dt) {
        this.rate += (this.wish - this.rate) * (1 - Math.exp(-dt * 4));
        this.at = Math.min(1, this.at + dt * this.rate / this.time);
        if (this.at === 1) { this.moving = false; return this.goal; }

        const far = cruise(this.at) * this.whole, { table } = this;
        let low = 0, high = STEPS;
        while (high - low > 1) { const mid = (low + high) >> 1; if (table[mid] <= far) low = mid; else high = mid; }
        const part = clamp((far - table[low]) / (table[high] - table[low] || 1));
        return this.from + (this.goal - this.from) * (low + part) / STEPS;
    }
}


/* Taps, swipes, the wheel and the keyboard, all as "on" or "back". */
export function listen(stage, { busy, go }) {
    const control = 'a, button, .card, .pad, .hud';
    let down = null;

    stage.addEventListener('pointerdown', (event) => {
        down = event.isPrimary && event.button === 0 && !event.target.closest(control) ? { x: event.clientX, y: event.clientY, time: event.timeStamp } : null;
    });
    stage.addEventListener('pointercancel', () => { down = null; });
    stage.addEventListener('pointerup', (event) => {
        if (!down || !event.isPrimary || busy()) { down = null; return; }
        const x = event.clientX - down.x, y = event.clientY - down.y, held = event.timeStamp - down.time;
        down = null;

        if (Math.hypot(x, y) < 10 && held < 600) go(1);
        else if (event.pointerType !== 'mouse' && Math.abs(y) > 50 && Math.abs(y) > Math.abs(x) * 1.5) go(y < 0 ? 1 : -1);
    });

    // One flick of the wheel is one step, however long it spins on for.
    let turned = 0, last = -Infinity, spent = false;
    window.addEventListener('wheel', (event) => {
        if (event.ctrlKey) return;
        if (event.timeStamp - last > 180) { turned = 0; spent = false; }
        last = event.timeStamp;
        turned += event.deltaY * (event.deltaMode ? 30 : 1);
        if (spent || Math.abs(turned) < 24) return;
        spent = true;
        if (!busy()) go(turned > 0 ? 1 : -1, true);
    }, { passive: true });

    window.addEventListener('keydown', (event) => {
        if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey || busy()) return;
        const press = (event.code === 'Space' || event.code === 'Enter') && !event.target.closest?.('a, button');
        const by = press || ['ArrowRight', 'ArrowDown', 'PageDown'].includes(event.code) ? 1 : ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.code) ? -1 : 0;
        if (!by) return;
        event.preventDefault();
        go(by);
    });
}
