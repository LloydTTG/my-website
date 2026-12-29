/* ============================================================
   The seven trials. Each is a few lines to type, with one thing made
   harder: letters gone, no light, no mistakes, something behind you.

   Speeds here are gentle. They are meant to be felt, and not to need
   anybody to type like Randy.
   ============================================================ */

import { Line } from './typing.js';

const LETTERS = (wpm) => wpm * 5 / 60;            // words a minute, as letters a second

/* What each trial is made of. `lines` and `short` say how many, and from
   which list. The rest are the rules, which can be put together. */
const MADE = {
    medic:     [{ lines: 3, gaps: 0.24 }],
    resource:  [{ words: 14, quick: [4.6, 2.7] }],
    priestess: [{ lines: 3, candle: 1.7 }],
    law:       [{ lines: 3, strict: true }],
    guardian:  [{ short: 3, shut: true }],
    warrior:   [{ lines: 3, chase: [20, 25, 30] }],
    leader:    [{ lines: 1, chase: [22], gaps: 0.2 }, { lines: 1, candle: 1.7 }, { short: 1, shut: true }, { words: 5, quick: [3.4, 2.7] }],
};


/* Not a trial. This is them putting you out, and you writing back. */
MADE.outcast = [{ defy: 3, chase: [11, 13, 15] }];

const LIVES = { resource: 3, law: 5, guardian: 6, leader: 6 };

export class Trial {
    constructor(box, { ease, words, onWin, onLose, onFeel = () => {} }) {
        this.box = box;
        this.ease = ease;
        this.words = words;
        this.usual = { onWin, onLose };
        this.onFeel = onFeel;
        this.bar = box.querySelector('.measure i');
        this.left = box.querySelector('.left-over');
        this.on = false;

        this.line = new Line(box.querySelector('.slate'), {
            onLetter: (far, more) => { this.light = Math.min(12, this.light + more * 0.95); },
            onDone: () => this.next(),
            onSlip: () => this.slip(),
        });
    }

    start(kind, seed = 0, ends = this.usual) {
        this.kind = kind;
        this.ends = ends;
        this.lives = LIVES[kind] ?? Infinity;
        this.rounds = [];
        let at = seed * 5;

        for (const { lines = 0, short = 0, words = 0, defy = 0, ...rules } of MADE[kind]) {
            const from = defy ? this.words.defy : lines ? this.words.torn : short ? this.words.short : this.words.single, many = defy || lines || short || words;
            for (let i = 0; i < many; i++) { this.rounds.push({ text: from[at % from.length], rules, i, of: many }); at += 1; }
        }

        this.round = -1;
        this.on = true;
        this.next();
    }

    stop() {
        this.on = false;
        this.line.clear();
    }

    next() {
        if (!this.on) return;

        this.round += 1;
        if (this.round >= this.rounds.length) { this.stop(); this.ends.onWin(); return; }

        this.begin();
    }

    begin() {
        const { text, rules, i, of } = this.rounds[this.round];
        this.line.start(text);
        this.line.focus();
        this.box.dataset.rule = rules.quick ? 'word' : 'line';
        this.time = 0;
        this.light = 10;
        this.behind = -13;                        // how far along the line the Ink is
        this.shown = rules.shut ? 1.4 + text.length * 0.085 / this.ease : 0;
        this.peek = 0;
        this.pace = rules.chase ? LETTERS(rules.chase[i % rules.chase.length]) * this.ease : 0;
        this.ripe = rules.quick ? (rules.quick[0] + (rules.quick[1] - rules.quick[0]) * i / Math.max(1, of - 1)) / this.ease : 0;

        // Which letters are gone. Never the first of a word, so there is a way in.
        this.gone = [...text].map((letter, n) => Boolean(rules.gaps) && letter !== ' ' && n > 0 && text[n - 1] !== ' ' && ((n * 7919 + this.round * 104729) % 1000) / 1000 < rules.gaps);
        this.draw();
    }

    slip() {
        const { rules } = this.rounds[this.round];
        if (rules.shut) this.peek = 0.8;
        if (!rules.strict && !rules.shut) return;

        this.lives -= 1;
        if (this.lives < 0) { this.lose(); return; }
        if (rules.strict) this.line.start(this.rounds[this.round].text);
    }

    lose() {
        this.stop();
        this.ends.onLose();
    }

    step(dt) {
        if (!this.on) return;

        const { rules } = this.rounds[this.round];
        this.time += dt;
        this.peek = Math.max(0, this.peek - dt);

        // Nothing presses you until you have begun.
        const begun = this.line.typed > 0;
        if (rules.candle && begun) { this.light -= rules.candle * this.ease * dt; if (this.light <= 0) { this.lose(); return; } }
        if (rules.chase && begun) { this.behind += this.pace * dt; if (this.behind >= this.line.typed) { this.lose(); return; } }

        if (rules.quick && this.time > this.ripe) {
            this.lives -= 1;
            if (this.lives < 0) { this.lose(); return; }

            this.next();
            return;
        }

        this.draw();
    }

    draw() {
        const { rules, i, of } = this.rounds[this.round], { typed, letters } = this.line, hidden = Boolean(rules.shut) && this.time > this.shown;

        letters.forEach((letter, n) => {
            const ahead = n - typed;
            letter.toggleAttribute('data-gone', this.gone[n] && ahead >= 0);
            letter.toggleAttribute('data-dark', (Boolean(rules.candle) && ahead > this.light) || (hidden && ahead >= 0 && !(this.peek > 0 && ahead < 5)));
            letter.toggleAttribute('data-sunk', Boolean(rules.chase) && n < this.behind);
        });

        const measure = rules.quick ? 1 - this.time / this.ripe : rules.candle ? this.light / 12 : rules.chase ? Math.min(1, (typed - this.behind) / 22) : rules.shut && !hidden ? 1 - this.time / this.shown : (typed + this.round * 40) / (this.rounds.length * 40);
        this.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, measure)).toFixed(3)})`;
        const close = 1 - Math.max(0, Math.min(1, measure));
        this.onFeel((this.round + typed / letters.length) / this.rounds.length, rules.quick || rules.candle || rules.chase ? close : 0);
        this.box.classList.toggle('near-end', Boolean(rules.quick || rules.candle || rules.chase) && measure < 0.3);

        const lives = Number.isFinite(this.lives) ? `, ${this.lives} ${this.lives === 1 ? 'mistake' : 'mistakes'} left` : '';
        this.left.textContent = `${rules.quick ? 'Word' : 'Line'} ${i + 1} of ${of}${MADE[this.kind].length > 1 ? `, part ${MADE[this.kind].findIndex((one) => one.quick === rules.quick && one.shut === rules.shut && one.candle === rules.candle) + 1} of ${MADE[this.kind].length}` : ''}${lives}`;
    }
}
