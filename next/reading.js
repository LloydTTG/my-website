/* ============================================================
   A book in your hands. A press starts a line, and pressing again
   hurries it along. Keep going without a stop and you find a flow, which
   is quicker still. The drawing finishes itself as you read.
   ============================================================ */

import { figure } from './figures.js';
import { FLOW_MOST } from './game.js';
import { wrap } from './words.js';

const HURRY = 0.26, QUICKEST = 0.07;     // how much of a line one press is worth, and the least a line can take
const REST = 0.9;                        // seconds without reading before the flow begins to go

export class Reading {
    /* `seconds` says how long a line takes at a given flow. `onLine` is
       called with the line that has been read, and `onEnd` after the last. */
    constructor(book, { seconds, onLine, onEnd }) {
        this.book = book;
        this.sides = [book.querySelector('.left'), book.querySelector('.right')];
        this.leaf = book.querySelector('.leaf');
        this.front = this.leaf.querySelector('.front');
        this.seconds = seconds;
        this.onLine = onLine;
        this.onEnd = onEnd;
        this.pages = null;
        this.flow = this.idle = 0;

        book.addEventListener('pointerdown', (event) => {
            if (event.button !== 0) return;

            this.held = true;
            this.press();
        });

        const stop = () => { this.held = false; };
        for (const name of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(name, stop);

        book.addEventListener('contextmenu', (event) => event.preventDefault());

        // Enter and Space come through as clicks without a pointer.
        book.addEventListener('click', (event) => { if (event.detail === 0) this.press(); });
    }

    /* `from` is how many lines have been read already. */
    open({ title, pages }, from = 0) {
        clearTimeout(this.timer);
        this.title = title;
        this.pages = pages;
        this.total = pages.reduce((sum, page) => sum + wrap(page.text).length, 0);
        this.count = 0;
        this.at = 0;
        this.reading = this.turning = this.held = false;
        this.spent = 0;
        this.leaf.classList.remove('turn');

        // Back to the page you were on.
        while (this.at + 1 < pages.length && this.count + wrap(pages[this.at].text).length <= from) { this.count += wrap(pages[this.at].text).length; this.at += 1; }

        this.fill();

        while (this.count < Math.min(from, this.total - 1)) {
            this.lines[this.next].style.setProperty('--read', '100%');
            this.next += 1;
            this.count += 1;
        }

        this.show();
    }

    close() {
        clearTimeout(this.timer);
        this.pages = null;
        this.reading = this.turning = this.held = false;
        this.flow = 0;
    }

    fill() {
        const { figure: name, text } = this.pages[this.at], [left, right] = this.sides;

        left.innerHTML = `${this.at === 0 ? '<strong></strong>' : ''}${figure(name)}`;
        if (this.at === 0) left.querySelector('strong').textContent = this.title;

        this.lines = wrap(text).map((words) => {
            const row = document.createElement('span');
            row.className = 'ln';
            row.dataset.text = row.textContent = words;
            return row;
        });

        right.replaceChildren(...this.lines);
        this.next = 0;
        this.part = 0;
    }

    /* Where you are, and how much of the drawing there is. */
    show() {
        this.lines.forEach((row, i) => row.classList.toggle('here', i === this.next));
        this.sides[0].style.setProperty('--drawn', Math.min(1, (this.next + this.part) / this.lines.length * 1.04).toFixed(3));
    }

    press() {
        if (!this.pages || this.turning) return;

        if (this.reading) this.part += HURRY;
        else this.reading = true;
    }

    /* Called on every frame. */
    step(dt) {
        if (!this.pages || this.turning) return;

        if (!this.reading && this.held) this.reading = true;

        if (!this.reading) {
            this.idle += dt;
            if (this.idle > REST && this.flow > 0) this.flow = Math.max(0, this.flow - dt * 8);
            return;
        }

        this.idle = 0;
        this.spent += dt;
        this.part = Math.min(1, this.part + dt / this.seconds(this.flow));
        const row = this.lines[this.next];
        row.style.setProperty('--read', `${(this.part * 100).toFixed(1)}%`);

        // However hard you press, your eyes still have to cross the page.
        if (this.part < 1 || this.spent < QUICKEST) { this.show(); return; }

        this.part = this.spent = 0;
        this.next += 1;
        this.count += 1;
        this.flow = Math.min(FLOW_MOST, this.flow + 1);
        this.reading = this.held;
        this.show();
        this.onLine(row);

        if (!this.pages) return;

        if (this.count >= this.total) { this.pages = null; this.reading = this.held = false; this.onEnd(this.total); }
        else if (this.next >= this.lines.length) this.turn();
    }

    /* The leaf carries the page you have finished. Both sides stay blank
       until it lies flat, and only then do the new words come up. */
    turn() {
        const [left, right] = this.sides, takes = 0.42 - 0.16 * this.flow / FLOW_MOST;
        this.turning = true;
        this.front.replaceChildren(...right.childNodes);
        this.leaf.style.setProperty('--takes', `${takes}s`);
        this.leaf.classList.add('turn');
        this.at += 1;

        this.timer = setTimeout(() => {
            this.fill();
            this.leaf.classList.remove('turn');
            this.front.replaceChildren();

            for (const side of [left, right]) {
                side.classList.remove('fresh');
                void side.offsetWidth;
                side.classList.add('fresh');
            }

            this.turning = false;
            this.reading = this.held;
            this.show();
        }, takes * 1000);
    }
}
