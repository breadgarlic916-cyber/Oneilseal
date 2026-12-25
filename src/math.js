/**
 * Pure Deterministic Math, Seeded PRNG, Value Noise & Highway Spline Interpolation
 *
 * Terrain height and vertical datum queries live in `./world/terrain.js` and are
 * re-exported here for 100% backwards compatibility across all modules.
 */

import { CONFIG } from './config.js';
import { player } from './state.js';

export {
    DATUM,
    terrainH,
    groundAt,
    getHighwayElevation,
    getRiverSurfaceAt,
    getRiverBedAt,
    getReachAtZ
} from './world/terrain.js';

export function wrapAngle(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
}

export function mulberry(a) {
    return function () {
        a |= 0;
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const hash2 = (i, j, s) =>
    mulberry((i * 73856093) ^ (j * 19349663) ^ (s * 83492791))();

export const riverS = (z, rs) =>
    430 * Math.sin(z / 2300 + rs) + 150 * Math.cos(z / 830 + rs * 2.1);

export const sstep = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

export const segDist = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax;
    const dz = bz - az;
    const d2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / d2));
    return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};

export const h2 = (ix, iy, s) => {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function vnoise(x, y, sd) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const w = fy * fy * (3 - 2 * fy);
    const a = h2(ix, iy, sd);
    const b = h2(ix + 1, iy, sd);
    const c = h2(ix, iy + 1, sd);
    const d = h2(ix + 1, iy + 1, sd);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}

export function facToWorld(fac, lx, lz) {
    const cs = Math.cos(fac.head);
    const sn = Math.sin(fac.head);
    return [fac.s + lx * cs - lz * sn, fac.z + lx * sn + lz * cs];
}

export function segAt(sg, t, lat) {
    const c = sg.cum;
    t = Math.max(0, Math.min(sg.L, t));
    let lo = 0;
    let hi = c.length - 1;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (c[mid] <= t) lo = mid;
        else hi = mid;
    }
    const f = (t - c[lo]) / (c[hi] - c[lo] || 1);
    const a = sg.pts[lo];
    const b = sg.pts[hi];
    const dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ux = (b[0] - a[0]) / dl;
    const uz = (b[1] - a[1]) / dl;
    return [a[0] + (b[0] - a[0]) * f - uz * lat, a[1] + (b[1] - a[1]) * f + ux * lat, Math.atan2(uz, ux)];
}

export function corridorDist(V, s, z) {
    let best = 1e9;
    for (let k = 0; k < V.segs.length; k++) {
        const g = V.segs[k];
        if (s < g.bb[0] - 120 || s > g.bb[2] + 120 || z < g.bb[1] - 120 || z > g.bb[3] + 120) continue;
        for (let i = 0; i < g.pc.length - 1; i++) {
            const d = segDist(s, z, g.pc[i][0], g.pc[i][1], g.pc[i + 1][0], g.pc[i + 1][1]);
            if (d < best) best = d;
        }
    }
    return best;
}

export const forestD = (rs, s, z) =>
    vnoise(s / 300, z / 380, rs + 11) * 0.65 + vnoise(s / 90, z / 120, rs + 17) * 0.35;

export function posDist3(thv, s, z, px, py) {
    const th = thv + s / CONFIG.RADIUS;
    return Math.hypot(Math.sin(th) * CONFIG.RADIUS - px, -Math.cos(th) * CONFIG.RADIUS - py, z - player.z);
}

export function segDist3(sg, px, py) {
    const th = sg.thv + (sg.A.sc + sg.B.sc) / 2 / CONFIG.RADIUS;
    return Math.hypot(
        Math.sin(th) * CONFIG.RADIUS - px,
        -Math.cos(th) * CONFIG.RADIUS - py,
        (sg.A.zc + sg.B.zc) / 2 - player.z
    ) - sg.L / 2;
}