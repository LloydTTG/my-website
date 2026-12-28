/* ============================================================
   Markers: a label with a glowing diamond under it, pinned to a
   place in the 3D room.

   They are real buttons, so they work with a mouse, a finger or
   the Tab key. One that is out of view waits at the edge of the
   screen and points the way.
   ============================================================ */

import * as THREE from 'three';

const place = new THREE.Vector3();

export class Markers {
    /* list: [{ key, label, at: Vector3 }] */
    constructor(layer, list, onPick, verb = 'Look at') {
        this.items = list.map((one) => {
            const el = document.createElement('button');
            el.type = 'button';
            el.className = ['marker', one.quiet && 'quiet', one.left && 'left'].filter(Boolean).join(' ');
            el.innerHTML = '<span></span><i></i><kbd>E</kbd>';
            el.firstElementChild.textContent = one.label;
            el.setAttribute('aria-label', `${verb} ${one.label.toLowerCase()}`);
            el.addEventListener('click', () => onPick(one.key));
            layer.appendChild(el);
            return { ...one, el, shown: false };
        });
        this.near = null;
    }

    /* visible: a yes or no for all, or a function of the key. With
       `apart`, markers that would overlap are moved up out of
       the way. hold: wait at the edge when out of view, or just leave. */
    update(camera, width, height, visible, reach, apart = 0, hold = true) {
        const edge = { x: width < 700 ? 76 : 90, top: 96, bottom: 150 };
        let closest = null, least = reach;
        const spots = [];

        for (const item of this.items) {
            const show = typeof visible === 'function' ? visible(item.key) : visible;
            if (show !== item.shown) {
                item.shown = show;
                item.el.classList.toggle('on', show);
            }
            if (!show) continue;

            place.copy(item.at).applyMatrix4(camera.matrixWorldInverse);
            const behind = place.z > -0.2, right = place.x;
            const far = item.at.distanceTo(camera.position);
            place.copy(item.at).project(camera);

            let x = (place.x + 1) / 2 * width, y = (1 - place.y) / 2 * height;
            if (behind) { x = right > 0 ? width : 0; y = height * 0.5; }

            const off = behind || x < edge.x || x > width - edge.x;
            const gone = !hold && (behind || x < 24 || x > width - 24 || y < 80 || y > height - 40);
            item.el.classList.toggle('gone', gone);
            if (gone) continue;

            if (hold) x = Math.min(width - edge.x, Math.max(edge.x, x));
            if (hold) y = Math.min(height - edge.bottom, Math.max(edge.top, y));

            item.el.classList.toggle('off', off);
            spots.push({ item, x, y });

            if (!off && far < least) { least = far; closest = item; }
        }

        // Lowest first, then each one above clears those already placed.
        spots.sort((a, b) => b.y - a.y).forEach((one, i) => {
            for (let k = 0; apart && k < i; k++) {
                const other = spots[k];
                if (Math.abs(one.x - other.x) < 40 && other.y - one.y < apart) one.y = other.y - apart;
            }
            one.item.el.style.transform = `translate(${one.x.toFixed(1)}px, ${one.y.toFixed(1)}px)`;
        });

        if (closest !== this.near) {
            this.near?.el.classList.remove('near');
            closest?.el.classList.add('near');
            this.near = closest;
        }
    }
}
