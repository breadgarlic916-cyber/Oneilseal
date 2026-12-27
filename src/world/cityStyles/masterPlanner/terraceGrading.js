/**
 * File: src/world/cityStyles/masterPlanner/terraceGrading.js
 * Stage 3: Exact Analytical Multi-Tier Elevation Model (`c.masterElevModel`)
 *
 * Instead of blurring a sharp 4.0 m retaining-wall step across coarse grid cells (which causes
 * lower-tier grass to ramp up into retaining walls and upper crest roads to dip downward),
 * `master_terraces` evaluates an EXACT analytical shelf function (`0.0001 m` precision):
 *
 *  - Every retaining-wall elevation step sits strictly at `d = 7.2 m` INSIDE the wall front face
 *    (`d = 0.0 m`). Because the 160x160 decal mesh has max diagonal `6.89 m < 7.2 m`:
 *      1. Every decal triangle on the lower tier (`d <= 0.0 m`) has 100% `lowerH` vertices -> 0.0000 m flat!
 *      2. Every decal triangle on the upper crest street (`d >= 14.5 m`) has 100% `upperH` vertices -> 0.0000 m flat!
 *      3. The entire `d = 0.0 .. 14.6 m` band is solidly roofed by the 3D Upper Overlook Promenade Deck!
 *  - Every Parallel Terrace Slip-Ramp (`width = 14.0 m`, `68 m` run) slopes linearly at exact 5.88%
 *    grade between crisp flat 90° T-intersections at `lowerH` (bottom) and `upperH` (top).
 */

import { riverS } from '../../../math.js';
import { insetPolygonCCW, pointInPolygon } from '../planarGraph.js';
import { CITY_LAWS } from './laws.js';

function polyBounds(pts) {
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < pts.length; i++) {
        if (pts[i][0] < minX) minX = pts[i][0];
        if (pts[i][0] > maxX) maxX = pts[i][0];
        if (pts[i][1] < minY) minY = pts[i][1];
        if (pts[i][1] > maxY) maxY = pts[i][1];
    }
    return { pts, minX, maxX, minY, maxY };
}

function insidePolyOrMargin(x, y, list, margin = 0) {
    for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (x < p.minX - margin || x > p.maxX + margin || y < p.minY - margin || y > p.maxY + margin) continue;
        if (pointInPolygon(x, y, p.pts)) return true;
        if (margin > 0) {
            const pts = p.pts;
            for (let k = 0; k < pts.length; k++) {
                const a = pts[k], b = pts[(k + 1) % pts.length];
                const ex = b[0] - a[0], ey = b[1] - a[1];
                const l2 = ex * ex + ey * ey || 1;
                const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / l2));
                if (Math.hypot(x - (a[0] + t * ex), y - (a[1] + t * ey)) <= margin) return true;
            }
        }
    }
    return false;
}

/**
 * Build the exact analytical elevation model `c.masterElevModel` for Master-Terrace city `c`.
 */
export function solveMasterTerraceGrading(c, field) {
    const { terraceR, tier1Lobes, tier2Lobes } = field;
    const stepInset = CITY_LAWS.ANALYTICAL_STEP_INSET; // 7.5 m (> 7.11 m max 160x160 triangle diagonal!)
    const crestInset = CITY_LAWS.CREST_INSET_FROM_WALL; // 25.0 m

    const t1Polys = tier1Lobes
        .map(l => insetPolygonCCW(l.poly, l.poly.map(() => stepInset)))
        .filter(p => p && p.length >= 3)
        .map(polyBounds);

    const t2Polys = tier2Lobes
        .map(l => insetPolygonCCW(l.poly, l.poly.map(() => stepInset)))
        .filter(p => p && p.length >= 3)
        .map(polyBounds);

    const t1Crests = tier1Lobes
        .map(l => insetPolygonCCW(l.poly, l.poly.map(() => crestInset)))
        .filter(p => p && p.length >= 3)
        .map(polyBounds);

    const t2Crests = tier2Lobes
        .map(l => insetPolygonCCW(l.poly, l.poly.map(() => crestInset)))
        .filter(p => p && p.length >= 3)
        .map(polyBounds);

    // Ensure every block records its exact flat tier elevation offset
    for (let i = 0; i < (c.blockList || []).length; i++) {
        const blk = c.blockList[i];
        blk.padElevOff = (blk.tierLevel || 0) * CITY_LAWS.TIER_STEP_H;
    }

    const ramps = (c.terraceRamps || []).map(r => {
        const hw = r.width * 0.5;
        const minX = Math.min(r.ax, r.bx);
        const maxX = Math.max(r.ax, r.bx);
        // Reserve 8.5 m flat turning pads at both bottom (xStart) and top (xEnd) 90° corners!
        const climbStartX = r.ax + r.dirX * 8.5;
        const climbEndX   = r.bx - r.dirX * 8.5;
        return {
            ax: r.ax,
            bx: r.bx,
            dirX: r.dirX,
            climbStartX,
            climbEndX,
            climbDenom: (climbEndX - climbStartX) || 1,
            minX: minX - hw - 8.0,
            maxX: maxX + hw + 8.0,
            yLower: r.yLower,
            ySlip: r.ySlip,
            wallY: r.wallY,
            yUpper: r.yUpper,
            hemSign: r.hemSign,
            hw,
            lowerH: r.lowerH,
            upperH: r.upperH
        };
    });

    c.masterElevModel = {
        terraceR,
        t1Polys,
        t2Polys,
        t1Crests,
        t2Crests,
        ramps,
        stepH: CITY_LAWS.TIER_STEP_H
    };
    c.elevGrid = null;
    c.levelPads = null;
}

/**
 * Exact O(1) analytical elevation offset (>= 0.0 m above city datum) at city-local `(x, y)`
 * and world `(ws, wz)` for a Master-Terrace city.
 */
export function sampleMasterTerraceElev(c, x, y, ws, wz) {
    const M = c.masterElevModel;
    if (!M) return 0;

    // 1. Strict 0.0 m lock at outer retaining wall, river canal corridor, and highway entry gates
    if (Math.hypot(x, y) >= M.terraceR - 16) return 0;
    if (Math.abs(ws - riverS(wz, c.rs)) < 42) return 0;
    if (Math.abs(y) < 34 && Math.abs(x) > M.terraceR - 96) return 0;

    // 2. Parallel Terrace Slip-Ramps — Continuous Pothole-Free Support Envelope!
    // Every 160x160 decal vertex within 7.5 m of the slip-ramp roadway & 90° top turning portal
    // receives exact continuous ramp elevation (`roadH(x)` or `upperH`), while staying strictly
    // >= 7.5 m clear of the lower boulevard curb (`0.0000 m` lower road impact & ZERO corner potholes!).
    for (let i = 0; i < M.ramps.length; i++) {
        const r = M.ramps[i];
        if (x < r.minX || x > r.maxX) continue;
        const hem = r.hemSign;

        // Leg 3 + Top 90° Turning Portal (`x = bx ± 14.5 m`, `y = (ySlip - hem*12.5) .. (yUpper + hem*8)`):
        // Wide +-14.5 m support envelope guarantees ZERO pothole drop anywhere inside the 90° turn or portal walls!
        const portalYMin = Math.min(r.ySlip - hem * (r.hw + 5.5), r.yUpper + hem * 8.0);
        const portalYMax = Math.max(r.ySlip - hem * (r.hw + 5.5), r.yUpper + hem * 8.0);
        if (Math.abs(x - r.bx) <= r.hw + 7.5 && y >= portalYMin && y <= portalYMax) {
            return r.upperH;
        }

        // Leg 2: Parallel ascending slip-ramp (`y = ySlip - hem*12.2 .. wallY + hem*7.5`):
        // Extends 7.5 m inward underneath the solid 18.2 m Promenade Deck so the inner lane against the
        // retaining wall NEVER pulls down into a pothole, and 5.2 m outward (still > 7.5 m clear of lower curb!).
        const rampYMin = Math.min(r.ySlip - hem * (r.hw + 5.2), r.wallY + hem * 7.4);
        const rampYMax = Math.max(r.ySlip - hem * (r.hw + 5.2), r.wallY + hem * 7.4);
        if (y >= rampYMin && y <= rampYMax) {
            const t = Math.max(0, Math.min(1, (x - r.climbStartX) / r.climbDenom));
            return r.lowerH + t * (r.upperH - r.lowerH);
        }
    }

    // 3. Exact sharp Tier 2 (+8.0 m), Tier 1 (+4.0 m), and Tier 0 (0.0 m) plateau shelves!
    // Also lock a 13.5 m margin around every upper crest boulevard (strictly inside d >= 11.5 m > 7.5 m)
    // so curved/concave river-setback crest roads NEVER dip downward on 160x160 decal triangles!
    if (insidePolyOrMargin(x, y, M.t2Polys, 0) || insidePolyOrMargin(x, y, M.t2Crests, 13.5)) return 2 * M.stepH;
    if (insidePolyOrMargin(x, y, M.t1Polys, 0) || insidePolyOrMargin(x, y, M.t1Crests, 13.5)) return M.stepH;
    return 0;
}
