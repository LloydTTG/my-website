/* ============================================================
   The blessing. A dark chapel, twelve people with a candle each, and a word
   over every head that you can see. Light only spreads to whoever is sitting
   next to somebody lit, and none of the candles lasts for long, so what you
   have to choose is where to go next. Nobody can lose at this.
   ============================================================ */

export const ACROSS = 4, ROWS = 3, SEATS = ACROSS * ROWS;

const beside = (i) => { const x = i % ACROSS, y = Math.floor(i / ACROSS); return [x > 0 && i - 1, x < ACROSS - 1 && i + 1, y > 0 && i - ACROSS, y < ROWS - 1 && i + ACROSS].filter((one) => one !== false); };

const GOING = 0.3;                                // when a candle starts to gutter

/* One of each first letter, so that the first one you press is enough. `first`
   is what the people who came with you want, and they sit at the front. */
function handed(words, seed, first = []) {
    const picked = [];
    for (const word of first) if (word && !picked.some((one) => one[0] === word[0])) picked.push(word);
    for (let i = 0; i < words.length && picked.length < SEATS; i++) { const word = words[(i * 5 + seed * 3) % words.length]; if (!picked.some((one) => one[0] === word[0])) picked.push(word); }
    for (const word of words) if (picked.length < SEATS && !picked.some((one) => one[0] === word[0])) picked.push(word);

    // However short the list is, everybody has something.
    for (const word of 'quiet vowel jar under xylophone zebra otter yes inkwell guest rain cloud'.split(' ')) if (picked.length < SEATS && !picked.some((one) => one[0] === word[0])) picked.push(word);

    return picked;
}

export class Vigil {
    /* `spots()` gives back where each of them is on the screen. */
    constructor(box, { ease, words, spots, onLit, onFeel, onWin }) {
        Object.assign(this, { box, ease, words, spots, onLit, onFeel, onWin });
        this.how = box.querySelector('.how b');
        this.note = box.querySelector('.how span');
        this.key = box.querySelector('input');
        this.on = false;

        this.wishes = Array.from({ length: SEATS }, () => {
            const el = document.createElement('p');
            el.innerHTML = '<span></span><i></i>';
            box.querySelector('.wishes').append(el);
            return { el, text: el.firstElementChild, wick: el.lastElementChild, flame: 0, word: '', typed: 0 };
        });

        box.addEventListener('pointerdown', (event) => { if (!event.target.closest('button')) { event.preventDefault(); this.focus(); } });
        this.key.addEventListener('input', () => { for (const letter of this.key.value.toLowerCase()) this.press(letter); this.key.value = ''; });
        this.key.addEventListener('keydown', (event) => { if (event.key === 'Backspace' || event.key === 'Escape') this.drop(); });
    }

    focus() { this.key.focus({ preventScroll: true }); }

    /* `pace` is how fast they usually type, in words a minute. */
    start(pace, seed = 0, first = []) {
        const words = handed(this.words, seed, first), letters = words.join('').length, each = 60 / (Math.max(14, pace || 34) * 5);

        // Long enough to get round everybody, with time to look up in between.
        this.lasts = (letters * each + SEATS * 1.5) * 1.45;
        this.wishes.forEach((one, i) => { one.word = words[i]; one.flame = one.typed = 0; one.shown = null; });
        this.at = -1;
        this.time = 0;
        this.over = 0;
        this.on = true;
        this.box.hidden = false;
        this.box.classList.remove('done');
        this.focus();
        this.draw();
    }

    stop() { this.on = false; this.box.hidden = true; }

    lit() { return this.wishes.filter((one) => one.flame > 0).length; }

    /* Yours lights the front row. After that they light each other. */
    near(i) { return i < ACROSS || beside(i).some((n) => this.wishes[n].flame > 0); }

    /* Whether there is any point in writing it. */
    open(i) { const { flame } = this.wishes[i]; return flame > 0 ? flame < GOING : this.near(i); }

    drop() { if (this.at >= 0) this.wishes[this.at].typed = 0; this.at = -1; this.draw(); }

    press(letter) {
        if (!this.on || this.over || letter === ' ') return;

        if (this.at < 0) this.at = this.wishes.findIndex((one, i) => one.word[0] === letter && this.open(i));
        if (this.at < 0) return;

        const one = this.wishes[this.at];

        if (one.word[one.typed] !== letter) {
            // Somebody else, perhaps, if they have only just begun.
            const other = one.typed < 2 ? this.wishes.findIndex((next, i) => next.word[0] === letter && this.open(i)) : -1;
            one.el.classList.remove('slip');
            void one.el.offsetWidth;
            one.el.classList.add('slip');
            if (other >= 0) { one.typed = 0; this.at = other; this.wishes[other].typed = 1; this.draw(); }
            return;
        }

        one.typed += 1;

        if (one.typed === one.word.length) {
            const fresh = one.flame <= 0, i = this.at;
            one.flame = 1;
            one.typed = 0;
            this.at = -1;

            // The people beside them hold theirs a little closer.
            for (const n of beside(i)) if (this.wishes[n].flame > 0) this.wishes[n].flame = Math.min(1, this.wishes[n].flame + 0.3);

            this.onLit(i, one.word, fresh);
            if (this.lit() === SEATS) { this.over = 2.2; this.box.classList.add('done'); }
        }

        this.draw();
    }

    step(dt) {
        if (!this.on) return;

        if (this.over) {
            this.over -= dt;
            this.onFeel(1);
            if (this.over <= 0) { this.stop(); this.onWin(this.time); }
            return;
        }

        // Nothing burns down until somebody has been lit, and it gets kinder as it goes on.
        if (this.lit()) this.time += dt;
        const slow = this.lasts * (1 + Math.max(0, this.time - this.lasts * 1.2) / 60);
        for (const one of this.wishes) one.flame = Math.max(0, one.flame - dt / slow);
        if (this.at >= 0 && !this.open(this.at)) this.drop();

        this.onFeel(this.lit() / SEATS);
        this.draw();
    }

    draw() {
        const places = this.spots(), many = this.lit();

        this.wishes.forEach((one, i) => {
            const { el, text, wick, word, typed, flame } = one, open = this.open(i), [x, y] = places[i] ?? [0, 0], key = `${word} ${typed} ${open}`;
            const room = el.offsetWidth / 2 + 8, at = Math.min(window.innerWidth - room, Math.max(room, x));
            el.style.transform = `translate(${at.toFixed(1)}px, ${y.toFixed(1)}px)`;
            el.className = `${open ? 'open' : ''} ${flame > 0 ? 'lit' : ''} ${flame > 0 && flame < GOING ? 'going' : ''} ${i === this.at ? 'at' : ''} ${el.classList.contains('slip') ? 'slip' : ''}`;
            wick.style.transform = `scaleX(${flame.toFixed(3)})`;
            if (one.shown === key) return;

            one.shown = key;
            text.replaceChildren(...[...word].map((letter, n) => Object.assign(document.createElement(n < typed ? 'b' : 'span'), { textContent: letter })));
        });

        this.how.textContent = `${many} of ${SEATS}`;
        this.note.textContent = many === SEATS ? 'all at once' : many ? 'are burning. Light the rest before those go out' : 'Type the word over anybody at the front';
    }
}
