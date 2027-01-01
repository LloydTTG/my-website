/* ============================================================
   How much there is to draw. It is guessed once from the machine, turned
   down if the picture falls behind, and can be set by hand in the menu.
   ============================================================ */

const KEY = 'nexus-picture', ORDER = ['low', 'medium', 'high'];

const LEVELS = {
    low:    { sharp: 0.85, smooth: false, shadow: 0,    many: 0.3,  land: 120, name: 'Light' },
    medium: { sharp: 1.25, smooth: true,  shadow: 1024, many: 0.6,  land: 170, name: 'Middling' },
    high:   { sharp: 1.75, smooth: true,  shadow: 2048, many: 1,    land: 220, name: 'Everything' },
};

/* What sort of machine this is, as far as a page is told. */
function guess() {
    const cores = navigator.hardwareConcurrency || 4, memory = navigator.deviceMemory || 8, thumb = window.matchMedia('(pointer: coarse)').matches;
    let card = '';

    try {
        const gl = document.createElement('canvas').getContext('webgl'), more = gl?.getExtension('WEBGL_debug_renderer_info');
        card = String(more ? gl.getParameter(more.UNMASKED_RENDERER_WEBGL) : '');
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { /* no telling */ }

    if (/swiftshader|llvmpipe|software|basic render/i.test(card) || cores <= 2 || memory <= 2) return 'low';
    if (thumb) return cores >= 8 && memory >= 6 ? 'medium' : 'low';
    if (/intel|uhd|iris|mali|adreno|radeon\(tm\) graphics|vega 8/i.test(card) || cores <= 4 || memory <= 4) return 'medium';

    return 'high';
}

const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();

export const quality = {
    level: ORDER.includes(kept.level) ? kept.level : guess(),

    /* Chosen by somebody, so it is not to be argued with. */
    chosen: kept.chosen === true,

    get now() { return LEVELS[this.level]; },
    get names() { return ORDER.map((level) => ({ level, name: LEVELS[level].name })); },

    /* How many of something there should be. */
    many(count) { return Math.max(1, Math.round(count * this.now.many)); },

    set(level, chosen = true) {
        this.level = level;
        this.chosen = chosen;
        try { localStorage.setItem(KEY, JSON.stringify({ level, chosen })); } catch { /* until next time, then */ }
    },

    /* One step down. False when there is nowhere left to go. */
    lower() {
        const i = ORDER.indexOf(this.level);
        if (this.chosen || i <= 0) return false;

        this.set(ORDER[i - 1], false);
        return true;
    },
};
