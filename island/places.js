/* ============================================================
   What stands where on the island. Start here to add or move a
   place; README.md has the steps.

   North is -z. One unit is one metre. The chip is drawn at ten
   million times its real size.
   ============================================================ */

export const PHONE = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;

export const QUALITY = PHONE
    ? { pixels: 1.5, step: 2.6, trees: 2000, palms: 120, grass: 7000, ferns: 700, shadow: 1024, mirror: 256, air: false }
    : { pixels: 1.5, step: 1.6, trees: 6200, palms: 260, grass: 46000, ferns: 5200, shadow: 4096, mirror: 768, air: true };

export const CHIP   = { x: 66, y: 2.4, z: 0, scale: 10 };
export const LAKE   = { x: 8, z: -160, r: 50 };
export const PIANO  = { x: 8, y: 1.4, z: -160, scale: 8, turn: 2.45 };
export const CABIN  = { x: 66, z: -172, turn: -0.95 };
export const FRAME  = { x: -72, y: 13, z: -82, w: 32, h: 20, turn: 0.17 };
export const GYM    = { x: -90, z: 98, floor: 3.5 };
export const LETTER = { z: 214, size: 16.5, gap: 10 };

/* Positions given from the middle of a place, so that a place can be
   moved without redrawing the flight around it. */
const around  = (at) => (x, y, z) => [at.x + x, y, at.z + z];
export const byGym   = around(GYM);
export const byChip  = around(CHIP);
export const byFrame = (side, y, on) => [
    FRAME.x + Math.cos(FRAME.turn) * side + Math.sin(FRAME.turn) * on, y,
    FRAME.z + Math.sin(FRAME.turn) * side - Math.cos(FRAME.turn) * on,
];

/* Where the show is watched from. Upright screens stand further back,
   so that the places on both sides still fit. */
export const PORTRAIT = window.innerWidth < window.innerHeight;


/* The ringed planet, seen from the seat across the island. Degrees round
   from north and up from the horizon, and its size in the sky. It is the
   door to the game, so its diamond hangs beside it. */
export const PLANET = { round: PORTRAIT ? 179 : 182.5, up: PORTRAIT ? 4 : 5.8, size: 0.105, label: 'Nexus', href: 'nexus.html' };


/* Level, open ground with a clear view, kept for later. `left` puts
   the name on the left of the diamond, where it has more room. */
export const PLOTS = {
    meadow: { x:  14, z: -52, left: PORTRAIT },
    ridge:  { x:  88, z: -78, left: !PORTRAIT },
};

/* A finished entry for a new place on one of the plots.

     label   its name on the map
     href    the page it opens
     model   a .glb in this folder, or a function that returns an object
     height  how tall the model should stand, in metres */
export const onPlot = (plot, { label, href, model, height = 14 }) => ({
    at: [plot.x, 4, plot.z], from: [plot.x + 18, 150, plot.z - 62], size: 26, wide: 1, power: 2.6,
    mark: [plot.x, height + 12, plot.z], left: plot.left, label, href, model, height,
});


/* The places. To add one, add a line such as

     robots: onPlot(PLOTS.meadow, { label: 'Robots', href: 'robots.html', model: 'robot.glb' }),

   and the island clears the view, lights it and gives it a diamond.

     on           the progress at which the show finds it. Leave it out
                  and it lights up with the rest of the island
     at, from     where its spotlight lands, and where it hangs
     size, wide   the radius of the light, and how far it is stretched
     power        how bright the light is
     mark         where the diamond floats
     go           the stop on the tour that the diamond leads to
     clear, view  open ground around it, and half the width of the view
                  kept open from across the island */
const byLake  = around(PIANO);
const byCabin = around(CABIN);

export const PLACES = {
    name:  { on: null,  at: [2, 10, 214],      from: [2, 200, 168],          size: 44, wide: 2.3, power: 3.0, clear: 96, view: 74 },
    gym:   { on: -0.83, at: byGym(0, 4, 0),    from: byGym(22, 150, -68),    size: 34, wide: 1.0, power: 3.0, clear: 50, view: 42, mark: byGym(0, 27, 0),   go: 0.268, label: 'Gym' },
    chip:  { on: -0.69, at: byChip(0, 4, 0),   from: byChip(-26, 150, -66),  size: 46, wide: 0.9, power: 1.7, clear: 54, view: 40, mark: byChip(0, 33, 0),  go: 0.420, label: 'Chip', left: true },
    frame: { on: -0.55, at: byFrame(0, 10, 0), from: byFrame(21, 150, 68),   size: 31, wide: 1.0, power: 2.4, clear: 32, view: 32, mark: byFrame(0, 34, 0), go: 0.640, label: 'Photographs', left: PORTRAIT },
    piano: { on: -0.41, at: byLake(0, 2, 0),   from: byLake(-24, 150, -54),  size: 30, wide: 1.0, power: 3.2, clear: 54, view: 44, mark: byLake(0, 23, 0),  go: 0.790, label: 'Piano' },
    cabin: { on: -0.27, at: byCabin(0, 8, 0),  from: byCabin(-16, 150, -64), size: 24, wide: 1.0, power: 3.4, clear: 24, view: 27, mark: byCabin(0, 23, 0), go: 0.905, label: 'Journal' },
};
