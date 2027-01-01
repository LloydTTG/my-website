/* ============================================================
   One torn line, and the typing of it.

   A real text box sits unseen on the page, so that phones bring up
   their keyboard and every kind of keyboard works. Whatever is in the
   box is compared with the line. Only letters that match count.
   ============================================================ */

import { speedOf } from './game.js';

export class Line {
    constructor(paper, { onLetter, onDone, onSlip = () => {} }) {
        this.paper = paper;
        this.words = paper.querySelector('.words');
        this.box = paper.querySelector('input');
        this.onLetter = onLetter;
        this.onDone = onDone;
        this.onSlip = onSlip;
        this.text = '';
        this.typed = 0;

        paper.addEventListener('pointerdown', (event) => {
            if (event.target.closest('button')) return;

            event.preventDefault();
            this.focus();
        });

        // Pasting would rather miss the point.
        for (const name of ['paste', 'drop']) this.box.addEventListener(name, (event) => event.preventDefault());

        this.box.addEventListener('input', () => this.read());
        this.box.addEventListener('focus', () => paper.classList.add('ready'));
        this.box.addEventListener('blur', () => paper.classList.remove('ready'));
    }

    get busy() { return this.text !== '' && this.typed < this.text.length; }

    get speed() { return this.typed > 1 ? speedOf(this.typed, (performance.now() - this.began) / 1000) : 0; }

    /* `only` picks out some of the words by number. The others are there to be
       read, and do not have to be typed. `under` are the ones with Ink on. */
    start(text, only = null, under = only ?? []) {
        const words = text.split(' '), asked = (i) => !only || only.includes(i), last = only ? Math.max(...only) : words.length - 1;
        text = words.filter((_, i) => asked(i)).join(' ');
        this.text = text;
        this.typed = this.slips = 0;
        this.began = 0;
        this.box.value = '';
        this.box.maxLength = text.length + 8;
        this.box.setAttribute('aria-label', `Type ${only ? 'these words' : 'this line'}: ${text}`);

        // Each word stays in one piece when the line wraps.
        this.words.replaceChildren(...words.flatMap((word, i) => {
            const whole = document.createElement('span');
            whole.className = asked(i) ? under.includes(i) ? 'word taken' : 'word' : 'word safe';
            if (!asked(i)) { whole.textContent = `${word}\u00a0`; return [whole, document.createTextNode('\u200b')]; }

            whole.append(...[...word, ...(i < last ? [' '] : [])].map((letter) => Object.assign(document.createElement('i'), { textContent: letter === ' ' ? '\u00a0' : letter })));
            return [whole, document.createTextNode(i === last && i < words.length - 1 ? ' ' : '\u200b')];
        }));

        this.letters = [...this.words.querySelectorAll('i')];
        this.mark();
    }

    clear() {
        this.text = '';
        this.box.value = '';
        this.words.replaceChildren();
    }

    /* Where the next letter is, for whoever is following along. */
    spot() { return (this.letters[this.typed] ?? this.letters.at(-1))?.getBoundingClientRect() ?? null; }

    focus() { this.box.focus({ preventScroll: true }); }

    read() {
        if (!this.busy) { this.box.value = ''; return; }

        // Straight quotes, no capitals: nobody should lose to a phone.
        const given = this.box.value.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\u00a0/g, ' ');
        let same = 0;
        while (same < given.length && same < this.text.length && given[same] === this.text[same]) same += 1;

        // What has been typed right stays right.
        const now = Math.max(this.typed, same), slip = same < given.length || given.length < this.typed;
        if (this.typed === 0 && now > 0) this.began = performance.now();

        const more = now - this.typed;
        this.typed = now;

        if (slip) {
            this.box.value = this.text.slice(0, now);

            if (more === 0 && given.length > now) {
                this.slips += 1;
                this.paper.classList.remove('slip');
                void this.paper.offsetWidth;
                this.paper.classList.add('slip');
                this.onSlip(this.slips);
                if (this.text === '' || this.typed !== now) return;       // somebody began the line again
            }
        }

        this.mark();
        if (more > 0) this.onLetter(now / this.text.length, more);

        if (now === this.text.length) {
            const seconds = (performance.now() - this.began) / 1000;
            this.onDone(speedOf(this.text.length, Math.max(0.05, seconds)), this.slips);
        }
    }

    mark() {
        this.letters.forEach((letter, i) => { letter.className = i < this.typed ? 'in' : i === this.typed ? 'now' : ''; });
        for (const word of this.words.querySelectorAll('.taken')) word.classList.toggle('back', word.lastElementChild.className === 'in');
    }
}
