/* ============================================================
   Everything that is said comes up from the bottom of the screen. A
   scene waits for you. An aside is said while you get on with things,
   and goes away by itself.
   ============================================================ */

const LETTERS = 52;                      // a second

/* Some people choose their words. They are slower, and they stop where
   the sentence does. In letters a second, and in seconds. */
const CAREFUL = { names: ['somebody', 'veritasan'], letters: 36, comma: 0.2, stop: 0.55 };

export class Talk {
    /* `box` holds the name, the words and the way to skip. */
    constructor(box, still) {
        this.box = box;
        this.name = box.querySelector('.name');
        this.words = box.querySelector('.words-said');
        this.skip = box.querySelector('.skip');
        this.still = still;
        this.waiting = [];
        this.scene = null;

        box.addEventListener('click', (event) => { if (this.scene && !event.target.closest('.skip')) this.scene.next(); });
        this.skip.addEventListener('click', () => this.scene?.end());

        window.addEventListener('keydown', (event) => {
            if (!this.scene || event.repeat || !['Enter', ' ', 'ArrowRight'].includes(event.key) || event.target.closest?.('.skip')) return;

            event.preventDefault();
            this.scene.next();
        });
    }

    /* Puts a line up, a letter at a time. `whole` is how much of it comes
       through, for somebody who is losing words. */
    put(who, text, whole = 1) {
        clearInterval(this.typing);
        this.box.dataset.who = who.toLowerCase().replace(/[^a-z]/g, '') || (who ? 'somebody' : 'narrator');
        this.name.textContent = who.toLowerCase() === 'narrator' ? '' : who;
        this.box.classList.toggle('whisper', text.startsWith('('));

        const letters = [];

        this.words.replaceChildren(...text.split(' ').flatMap((word, i) => {
            const piece = document.createElement('span');

            // The same words go missing each time.
            if (whole < 1 && ((i * 37 + word.length * 11 + 5) % 100) / 100 >= whole) { piece.className = 'gone'; piece.textContent = word; piece.setAttribute('aria-label', 'a missing word'); letters.push(piece); }
            else for (const letter of word) { const one = document.createElement('i'); one.textContent = letter; piece.append(one); letters.push(one); }

            return [piece, ' '];
        }));

        this.box.hidden = false;
        void this.box.offsetWidth;
        this.box.classList.add('up');

        let shown = 0;
        const start = performance.now();
        const all = () => { clearInterval(this.typing); this.typing = 0; letters.forEach((one) => one.classList.add('on')); this.box.classList.add('said'); };
        this.box.classList.remove('said');
        this.finish = all;

        if (this.still) { this.takes = 0; all(); return letters.length; }

        // When each letter is due, counted from the first.
        const careful = CAREFUL.names.includes(this.box.dataset.who), due = [];
        let at = 0;

        for (const letter of letters) {
            due.push(at);
            at += 1 / (careful ? CAREFUL.letters : LETTERS);
            if (careful && /[.?!]/.test(letter.textContent)) at += CAREFUL.stop;
            if (careful && letter.textContent === ',') at += CAREFUL.comma;
        }

        this.typing = setInterval(() => {
            const now = (performance.now() - start) / 1000;
            while (shown < letters.length && due[shown] <= now) { letters[shown].classList.add('on'); shown += 1; }

            if (shown >= letters.length) all();
        }, 25);

        this.takes = at;
        return letters.length;
    }

    /* Nothing is being typed out any more. */
    quiet() {
        clearInterval(this.typing);
        this.typing = 0;
    }

    /* Whether somebody can see what is being said. */
    get shown() { return !this.box.hidden && this.box.classList.contains('up'); }

    down() {
        this.box.classList.remove('up');
        clearTimeout(this.leaving);
        this.leaving = setTimeout(() => { if (!this.box.classList.contains('up')) this.box.hidden = true; }, 450);
    }

    /* Plays a list of lines and cues. `cue` may give back something to wait
       for. Skipping still runs every cue, so nothing is left undone. */
    play(lines, { cue = () => {}, canSkip = true } = {}) {
        // There is only ever one scene, and it starts with nothing half said.
        this.scene?.end();
        this.hush();
        this.quiet();

        // Something going wrong with a picture is no reason to stop talking.
        const act = async (name, skipped) => { try { await cue(name, skipped); } catch (error) { console.warn(`The cue ${name} did not work:`, error); } };

        return new Promise((done) => {
            let i = -1, over = false, busy = false;

            const end = async () => {
                if (over) return;

                over = true;
                this.scene = null;
                this.quiet();
                for (const line of lines.slice(i + 1)) if (line.cue) act(line.cue, true);

                this.box.classList.remove('scene');
                this.down();
                done();
            };

            const next = async () => {
                if (over || busy) return;
                if (this.typing) { this.finish(); return; }

                i += 1;

                while (!over && i < lines.length && lines[i].cue) {
                    busy = true;
                    await act(lines[i].cue, false);
                    busy = false;
                    i += 1;
                }

                if (over) return;
                if (i >= lines.length) { i = lines.length - 1; end(); return; }

                this.put(lines[i].who, lines[i].text);
            };

            this.scene = { next, end };
            this.box.classList.add('scene');
            this.skip.hidden = !canSkip;
            next();
        });
    }

    /* Said in passing. A second one waits for the first. */
    aside(who, text, whole = 1) {
        if (this.waiting.length > 1) this.waiting.shift();

        this.waiting.push([who, text, whole]);
        if (!this.speaking && !this.scene) this.speak();
    }

    speak() {
        const line = this.waiting.shift();
        if (!line || this.scene) { this.speaking = 0; return; }

        clearTimeout(this.speaking);
        const long = this.put(...line);

        this.speaking = setTimeout(() => {
            this.down();
            this.speaking = setTimeout(() => { this.speaking = 0; this.speak(); }, this.waiting.length ? 350 : 0);
        }, 2600 + long * 48 + Math.max(0, (this.takes ?? 0) - long / LETTERS) * 1000);
    }

    /* Drops whatever was about to be said. */
    hush() {
        this.waiting = [];
        clearTimeout(this.speaking);
        this.speaking = 0;
        if (!this.scene) this.down();
    }
}
