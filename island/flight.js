/* ============================================================
   Where the camera is, and what time of day it is.

   A single number, `progress`, says how far along we are. From -1
   to 0 the island lies in the dark and lights up one place at a time. From 0 to 1 is
   the tour, from dawn round to night again.
   ============================================================ */

import * as THREE from 'three';
import { clamp, mix, smooth } from './maths.js';
import { byChip, byFrame, byGym, PORTRAIT } from './places.js';


export const SEAT     = PORTRAIT ? [-4, 150, -455] : [-4, 84, -340];
const TILT     = PORTRAIT ? [9.6, 11.4, 13.0, 14.0, 14.5, 14.0] : [7.4, 8.6, 10.0, 11.0, 11.0, 9.0];
const seen     = (tilt, z = 214) => [SEAT[0] + (z - SEAT[2]) * 0.01, SEAT[1] - (z - SEAT[2]) * Math.tan(tilt * Math.PI / 180), z];

/* Where the camera is and what it looks at, by progress. */
const FLIGHT = [
    // The show: the camera never moves, it only opens up (see ZOOM).
    [-1.000, SEAT, seen(TILT[0])],
    [-0.860, SEAT, seen(TILT[0])],
    [-0.740, SEAT, seen(TILT[1])],
    [-0.600, SEAT, seen(TILT[2])],
    [-0.460, SEAT, seen(TILT[3])],
    [-0.330, SEAT, seen(TILT[4])],
    [-0.200, SEAT, seen(TILT[5])],
    [-0.031, SEAT, seen(TILT[5])],
    // A cut, hidden by the veil, to the sea at first light.
    [-0.030, [  9,  9, 360], [  9, 21, 200]],
    [0.000, [  9,  8, 352], [  9, 21, 200]],
    [0.080, [ 13,  8, 286], [ 10, 17, 150]],
    [0.140, [ 16, 10, 216], [-34, 11, 140]],
    [0.172, [-34, 11, 184], byGym(2, 9, 0)],
    [0.200, byGym(2, 8, 40), byGym(0, 8, 0)],
    [0.222, byGym(0, 6.8, 19), byGym(0, 6.8, -14)],
    [0.246, byGym(0, 7.3, 12.2), byGym(0, 6.9, -14)],
    [0.290, byGym(0, 7.3, 11.2), byGym(0, 6.9, -14)],
    [0.324, byGym(0, 8.6, -10), byGym(1, 8.2, -42)],
    [0.348, byGym(6, 17, -30), byGym(74, 8, -62)],
    [0.385, byChip(-70, 36, 76), byChip(-4, 5, 4)],
    [0.440, byChip(-4, 25, 64), byChip(1, 9, 10)],
    [0.490, byChip(1.4, 9.7, 38), byChip(1.4, 9.6, 0)],
    [0.540, byChip(1.4, 9.7, 17), byChip(1.4, 13, -20)],
    [0.575, byChip(1.4, 25, 3), byChip(-44, 18, -46)],
    [0.605, [  0, 27, -14], byFrame(0, 14, 0)],
    [0.640, byFrame(4, 17, -46), byFrame(0, 13.5, 0)],
    [0.690, byFrame(0, 13, -12), byFrame(16, 11, 50)],
    [0.730, byFrame(1, 13, 15), [  7,  8, -160]],
    [0.780, [-22, 11, -128], [ 7,  8, -160]],
    [0.830, [-10,  9, -137], [ 9,  8, -160]],
    [0.880, [ 22, 10, -140], [52, 12, -174]],
    [0.920, [ 33, 10, -146], [55, 12, -176]],
    [0.960, [ 16, 50, -246], [ 5,  8, -110]],
    [1.000, SEAT, seen(TILT[5], -96)],
];

/* How far the lens is open during the show, as a share of the usual
   angle. It starts tight on the name and ends on the whole island. */
const ZOOM = PORTRAIT
    ? [[-0.90, 0.40], [-0.76, 0.76], [-0.62, 0.80], [-0.48, 1], [-0.34, 1], [-0.20, 1]]
    : [[-0.90, 0.34], [-0.76, 0.48], [-0.62, 0.52], [-0.48, 0.68], [-0.34, 0.94], [-0.20, 1]];

export function zoomAt(p) {
    if (p <= ZOOM[0][0]) return ZOOM[0][1];
    for (let i = 1; i < ZOOM.length; i++) {
        const [a, from] = ZOOM[i - 1], [b, to] = ZOOM[i];
        if (p < b) { const t = (p - a) / (b - a); return from + (to - from) * t * t * (3 - 2 * t); }
    }
    return 1;
}


/* The day. Sun angles are compass bearing and height in degrees. */
export const DAY = [
    { p: -1.00, top: '#000003', low: '#010206', sun: '#a9c0ff', power: 0.00, fill: 0.010, sky: '#7f8fc8', soil: '#2a2e48', sea: '#01030a', at: [120, 42], haze: 0.0008, night: 1 },
    { p: -0.55, top: '#010207', low: '#02040c', sun: '#a9c0ff', power: 0.02, fill: 0.025, sky: '#7f8fc8', soil: '#2a2e48', sea: '#02050f', at: [120, 42], haze: 0.0008, night: 1 },
    { p: -0.22, top: '#02040f', low: '#060b1c', sun: '#a9c0ff', power: 0.10, fill: 0.075, sky: '#7f8fc8', soil: '#2a2e48', sea: '#040a1a', at: [120, 42], haze: 0.0010, night: 1 },
    { p: -0.13, top: '#070d2c', low: '#2a3d74', sun: '#a9c0ff', power: 3.8, fill: 1.90, sky: '#8fa0d8', soil: '#3a3f5c', sea: '#0b1838', at: [120, 42], haze: 0.0016, night: 1 },
    { p: -0.031, top: '#070d2c', low: '#2a3d74', sun: '#a9c0ff', power: 3.8, fill: 1.90, sky: '#8fa0d8', soil: '#3a3f5c', sea: '#0b1838', at: [120, 42], haze: 0.0016, night: 1 },
    { p: -0.030, top: '#26408c', low: '#c98a8c', sun: '#ff9a78', power: 1.2, fill: 1.15, sky: '#a5a8e0', soil: '#7a5a5c', sea: '#1a3c5c', at: [ 17,  1], haze: 0.0024, night: 0.3 },
    { p: 0.00, top: '#3f74c8', low: '#fcc4a4', sun: '#ffbd8a', power: 5.2, fill: 1.47, sky: '#c9d2ff', soil: '#a8705c', sea: '#1b5f74', at: [ 17,  9], haze: 0.0026, night: 0 },
    { p: 0.20, top: '#3a8bd0', low: '#d9ebee', sun: '#fff0d0', power: 5.2, fill: 1.18, sky: '#bfe0ff', soil: '#7a7a58', sea: '#13646b', at: [126, 36], haze: 0.0022, night: 0 },
    { p: 0.42, top: '#2478cf', low: '#c9e7f3', sun: '#fffaf0', power: 5.4, fill: 1.24, sky: '#c6e4ff', soil: '#7d8058', sea: '#0f6a70', at: [140, 50], haze: 0.0018, night: 0 },
    { p: 0.56, top: '#3c83c4', low: '#f3e0b8', sun: '#ffe0a6', power: 5.4, fill: 1.24, sky: '#c4dcf5', soil: '#8a7450', sea: '#1a626b', at: [235, 38], haze: 0.0020, night: 0 },
    { p: 0.67, top: '#4b74a8', low: '#ffd39a', sun: '#ffb566', power: 5.8, fill: 1.24, sky: '#b7c3e6', soil: '#93643e', sea: '#2a5564', at: [318, 15], haze: 0.0026, night: 0 },
    { p: 0.79, top: '#39407c', low: '#f5a98c', sun: '#ff9c6c', power: 4.4, fill: 1.36, sky: '#a9a4dc', soil: '#8a5a58', sea: '#2d3b60', at: [340,  5], haze: 0.0030, night: 0.25 },
    { p: 0.85, top: '#1c2352', low: '#b0607a', sun: '#ff7b58', power: 0.2, fill: 1.00, sky: '#6a74bd', soil: '#46385a', sea: '#1c2950', at: [344, -4], haze: 0.0030, night: 0.7 },
    { p: 0.851, top: '#1c2352', low: '#b0607a', sun: '#a9c0ff', power: 0.2, fill: 1.00, sky: '#6a74bd', soil: '#46385a', sea: '#1c2950', at: [140, 38], haze: 0.0030, night: 0.7 },
    { p: 0.91, top: '#0a1238', low: '#33467e', sun: '#a9c0ff', power: 3.0, fill: 1.77, sky: '#7f8fc8', soil: '#3a3f5c', sea: '#0e1d42', at: [130, 40], haze: 0.0024, night: 1 },
    { p: 1.00, top: '#070d2c', low: '#2a3d74', sun: '#a9c0ff', power: 4.2, fill: 2.12, sky: '#8fa0d8', soil: '#3a3f5c', sea: '#0b1838', at: [120, 42], haze: 0.0016, night: 1 },
].map((key) => ({ ...key, top: new THREE.Color(key.top), low: new THREE.Color(key.low), sun: new THREE.Color(key.sun),
                  sky: new THREE.Color(key.sky), soil: new THREE.Color(key.soil), sea: new THREE.Color(key.sea) }));


/* A smooth curve through the flight keys that never overshoots much. */
export function flightAt(p, part, out) {
    let i = 0;
    while (i < FLIGHT.length - 2 && p > FLIGHT[i + 1][0]) i++;

    const span = FLIGHT[i + 1][0] - FLIGHT[i][0];
    const t = clamp((p - FLIGHT[i][0]) / span), t2 = t * t, t3 = t2 * t;

    const slope = (k, axis) => {
        const a = FLIGHT[Math.max(0, k - 1)], c = FLIGHT[k], b = FLIGHT[Math.min(FLIGHT.length - 1, k + 1)];
        const even = (b[part][axis] - a[part][axis]) / (b[0] - a[0]) * span;
        if (c[0] > 0 || a === c || b === c) return even;

        // Up to the start of the tour, turn exactly at the keys. Swinging
        // past one of them here would put the camera under the sea.
        const before = (c[part][axis] - a[part][axis]) / (c[0] - a[0]) * span, after = (b[part][axis] - c[part][axis]) / (b[0] - c[0]) * span;
        return before * after <= 0 ? 0 : Math.sign(even) * Math.min(Math.abs(even), 3 * Math.abs(before), 3 * Math.abs(after));
    };

    const v = [0, 1, 2].map((axis) =>
        (2 * t3 - 3 * t2 + 1) * FLIGHT[i][part][axis] + (t3 - 2 * t2 + t) * slope(i, axis)
        + (3 * t2 - 2 * t3) * FLIGHT[i + 1][part][axis] + (t3 - t2) * slope(i + 1, axis));

    return out.set(...v);
}

/* Narrow screens fly over the stacked name, and stand further back
   from the wide things so that they fit. */
export function widen(p, spot, aim) {
    spot.y += 54 * smooth(0.02, 0.10, p) * (1 - smooth(0.13, 0.172, p));

    const back = 0.5 * smooth(0.72, 0.77, p) * (1 - smooth(0.93, 0.96, p));
    spot.set(mix(spot.x, 2 * spot.x - aim.x, back), mix(spot.y, 2 * spot.y - aim.y, back), mix(spot.z, 2 * spot.z - aim.z, back));
}

/* Every place the camera will be, so that nothing grows in its way. */
export const route = Array.from({ length: 260 }, (_, i) => {
    const spot = flightAt(i / 259, 1, new THREE.Vector3());
    if (PORTRAIT) widen(i / 259, spot, flightAt(i / 259, 2, new THREE.Vector3()));
    return spot;
});
