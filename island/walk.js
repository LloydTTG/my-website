/* ============================================================
   Walking around the gym field in first person.

   Keys: W A S D or the arrows, Shift to run, E for a closer look, Escape to
   leave. Drag to look. On a touch screen, the left pad walks.
   ============================================================ */

import * as THREE from 'three';

const EYE = 2.9, BODY = 0.75;

export class Walker {
    /* room: { x, z, floor, blocks, field: { x0, x1, z0, z1 }, inside(x, z), heightAt(x, z) } */
    constructor(canvas, pad, room) {
        Object.assign(this, { canvas, pad, room, on: false, paused: false, x: 0, z: 0, y: 0, yaw: 0, pitch: 0, step: 0, stick: { x: 0, y: 0 } });
        this.keys = new Set();
        this.speed = new THREE.Vector2();
        this.onLeave = () => {};

        window.addEventListener('keydown', (event) => {
            if (!this.on || this.paused || event.ctrlKey || event.metaKey || event.altKey) return;
            if (event.code === 'Escape') { this.leave(); return; }

            if (/^(Key[WASDQE]|Arrow|Shift)/.test(event.code)) {
                this.keys.add(event.code);
                event.preventDefault();
            }
        });

        window.addEventListener('keyup', (event) => this.keys.delete(event.code));
        window.addEventListener('blur', () => this.keys.clear());

        let look = null;
        canvas.addEventListener('pointerdown', (event) => {
            if (!this.on || this.paused) return;
            look = { id: event.pointerId, x: event.clientX, y: event.clientY };
            canvas.setPointerCapture(event.pointerId);
        });
        canvas.addEventListener('pointermove', (event) => {
            if (!this.on || look?.id !== event.pointerId) return;
            this.yaw += (event.clientX - look.x) * 0.0042;
            this.pitch = THREE.MathUtils.clamp(this.pitch + (event.clientY - look.y) * 0.0036, -1.1, 1.1);
            look.x = event.clientX;
            look.y = event.clientY;
        });
        for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => { look = null; });

        const knob = pad.firstElementChild;
        let hold = null;
        const slide = (event) => {
            if (hold !== event.pointerId) return;
            const box = pad.getBoundingClientRect(), r = box.width / 2;
            let x = (event.clientX - box.left - r) / r, y = (event.clientY - box.top - r) / r;
            const far = Math.max(1, Math.hypot(x, y));
            x /= far;
            y /= far;
            this.stick = { x, y };
            knob.style.transform = `translate(${x * r * 0.55}px, ${y * r * 0.55}px)`;
        };
        pad.addEventListener('pointerdown', (event) => { hold = event.pointerId; pad.setPointerCapture(hold); slide(event); });
        pad.addEventListener('pointermove', slide);
        for (const name of ['pointerup', 'pointercancel']) {
            pad.addEventListener(name, () => { hold = null; this.stick = { x: 0, y: 0 }; knob.style.transform = ''; });
        }
    }

    /* Begin where the tour camera is, unless that is outside or inside something. */
    enter(from, yaw) {
        const { room } = this;
        const lost = from.y > room.floor + 6 || !this.free(from.x, from.z);
        this.x = lost ? room.x : from.x;
        this.z = lost ? room.z + 9 : from.z;
        this.yaw = lost ? 0 : yaw;
        this.pitch = 0;
        this.y = this.ground() + EYE;
        this.speed.set(0, 0);
        this.paused = false;
        this.on = true;
    }

    leave() {
        if (!this.on) return;
        this.on = false;
        this.keys.clear();
        this.onLeave();
    }

    ground() {
        const { room } = this;
        return room.inside(this.x, this.z) ? room.floor : room.heightAt(this.x, this.z);
    }

    free(x, z) {
        const { field, blocks, heightAt, inside } = this.room;
        if (x < field.x0 || x > field.x1 || z < field.z0 || z > field.z1) return false;
        if (!inside(x, z) && heightAt(x, z) < 0.5) return false;   // the river and the sea
        return !blocks.some(([bx, bz, w, d]) => Math.abs(x - this.room.x - bx) < w + BODY && Math.abs(z - this.room.z - bz) < d + BODY);
    }

    update(dt) {
        const down = (...names) => names.some((name) => this.keys.has(name)) ? 1 : 0;

        this.yaw += (down('ArrowRight', 'KeyE') - down('ArrowLeft', 'KeyQ')) * 1.9 * dt;
        const ahead = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') - this.stick.y;
        const side = down('KeyD') - down('KeyA') + this.stick.x;

        const push = Math.max(1, Math.hypot(ahead, side)), pace = down('ShiftLeft', 'ShiftRight') ? 14 : 8;
        const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), ease = 1 - Math.exp(-dt * 10);
        this.speed.x += ((sin * ahead + cos * side) / push * pace - this.speed.x) * ease;
        this.speed.y += ((-cos * ahead + sin * side) / push * pace - this.speed.y) * ease;

        // Each axis on its own, so walls are slid along rather than stuck to.
        const x = this.x + this.speed.x * dt, z = this.z + this.speed.y * dt;
        if (this.free(x, this.z)) this.x = x; else this.speed.x = 0;
        if (this.free(this.x, z)) this.z = z; else this.speed.y = 0;

        this.step += this.speed.length() * dt;
        this.y += (this.ground() + EYE - this.y) * (1 - Math.exp(-dt * 9));
    }

    place(spot, aim) {
        spot.set(this.x, this.y + Math.sin(this.step * 1.35) * 0.055, this.z);
        aim.set(spot.x + Math.sin(this.yaw) * Math.cos(this.pitch), spot.y - Math.sin(this.pitch), spot.z - Math.cos(this.yaw) * Math.cos(this.pitch));
    }
}
