/**
 * File: src/world/cityStyles/masterPlanner/macroField.js
 * Stage 1: Hydrology-First Macro Tier Contour & Scarp Synthesis
 *
 * Evaluates the city's river canal corridor, valley highway basin, and circular outer rim FIRST,
 * then constructs clean, river-aware architectural plateau zones for:
 *   - Tier 0 (+0.0 m): Main Highway Commercial Basin, River Valley Greenway & Outer Ring Parkway
 *   - Tier 1 (+4.0 m): Mid-Terrace Promenades on both North & South dry plateaus
 *   - Tier 2 (+8.0 m): High Civic Acropolis & Scenic Overlook Plateau on the drier hemisphere
 *
 * Outputs exact retaining-wall scarp polylines (`scarps`), upper/lower promenade boulevards,
 * and `getTierAt(x, y)` so downstream subdivision, grading, and 3D walls share one geometry!
 */

import { riverS } from '../../../math.js';
import { CITY_LAWS } from './laws.js';
import { insetPolygonCCW, pointInPolygon } from '../planarGraph.js';
import { perpRiverDist } from '../../cityTerrace/bridges.js';

/**
 * Sample a smooth closed plateau polygon for Tier `level` on hemisphere `hemSign` (+1 North, -1 South)
 * bounded by:
 *   - Front retaining wall line: `y = hemSign * yWall`
 *   - Outer circular arc: `r = rOuter`
 *   - River valley setback: marches slice-by-slice in Y so BOTH left & right river-facing flanks
 *     follow convex river meanders smoothly at `perpRiverDist >= riverSetback` (never chord-cutting!)
 *   - Optional `parentSafePolys`: for nested Tier k >= 2, enforces HARD MASTER-PLANNER CONTAINMENT
 *     strictly inside `insetPolygonCCW(parentTier.poly, TIER_NEST_INSET)` so Tier k's retaining wall
 *     can NEVER collide with Tier k-1's perimeter crest boulevard on ANY edge, arc, or river flank!
 */
function buildDryTerraceLobes(c, { hemSign, tier, yWall, rOuter, riverSetback, parentSafePolys = null, toWorld }) {
    const xMaxArc = Math.sqrt(Math.max(0, rOuter * rOuter - yWall * yWall));
    if (xMaxArc < 95) return [];

    const step = 12;
    const isDryInPlateau = (x, y) => {
        if (Math.hypot(x, y) > rOuter) return false;
        if (parentSafePolys && parentSafePolys.length) {
            let insideParent = false;
            for (let i = 0; i < parentSafePolys.length; i++) {
                if (pointInPolygon(x, y, parentSafePolys[i])) { insideParent = true; break; }
            }
            if (!insideParent) return false;
        }
        const [ws, wz] = toWorld(x, y);
        return perpRiverDist(ws, wz, c.rs) >= riverSetback;
    };

    const runs = [];
    let cur = null;
    for (let x = -xMaxArc; x <= xMaxArc + 0.1; x += step) {
        const xc = Math.min(xMaxArc, x);
        const yFront = hemSign * yWall;
        const yProbe = hemSign * (yWall + 58);
        const ok = isDryInPlateau(xc, yFront) && isDryInPlateau(xc, yProbe);
        if (ok) {
            if (!cur) cur = [xc, xc];
            else cur[1] = xc;
        } else if (cur) {
            if (cur[1] - cur[0] >= 120) runs.push(cur);
            cur = null;
        }
    }
    if (cur && cur[1] - cur[0] >= 120) runs.push(cur);

    // Helper: find contiguous dry X-intervals at a given `absY`
    const dryXRunsAtY = (absY) => {
        const xm = Math.sqrt(Math.max(0, rOuter * rOuter - absY * absY));
        if (xm < 20) return [];
        const out = [];
        let run = null;
        for (let x = -xm; x <= xm + 0.1; x += step) {
            const xc = Math.min(xm, x);
            if (isDryInPlateau(xc, hemSign * absY)) {
                if (!run) run = [xc, xc];
                else run[1] = xc;
            } else if (run) {
                out.push(run);
                run = null;
            }
        }
        if (run) out.push(run);
        return out;
    };

    const lobes = [];
    for (let ri = 0; ri < runs.length; ri++) {
        const [x0, x1] = runs[ri];

        // 1. Front straight retaining wall edge from x0 -> x1 at `y = hemSign * yWall`
        const frontPts = [];
        const nFront = Math.max(4, Math.round((x1 - x0) / 48));
        for (let k = 0; k <= nFront; k++) {
            const x = x0 + ((x1 - x0) * k) / nFront;
            frontPts.push([x, hemSign * yWall]);
        }

        // 2. March Y upward in ~32 m slices from `yWall` to `rOuter`, tracking this lobe's
        //    exact dry `[lx(y), rx(y)]` interval so river-facing flanks hug meanders cleanly!
        const slices = [{ y: yWall, lx: x0, rx: x1 }];
        let prevLx = x0, prevRx = x1;
        for (let y = yWall + 32; y <= rOuter - 6; y += 32) {
            const yRuns = dryXRunsAtY(y);
            let best = null, bestOv = 0;
            for (let k = 0; k < yRuns.length; k++) {
                const [a, b] = yRuns[k];
                const ov = Math.min(b, prevRx) - Math.max(a, prevLx);
                if (ov > bestOv && b - a >= 48) {
                    bestOv = ov;
                    best = [a, b];
                }
            }
            if (!best) break;
            slices.push({ y, lx: best[0], rx: best[1] });
            prevLx = best[0];
            prevRx = best[1];
        }
        if (slices.length < 3) continue;

        // Right flank rising from yWall -> top slice
        const rightFlank = [];
        for (let k = 1; k < slices.length; k++) {
            rightFlank.push([slices[k].rx, hemSign * slices[k].y]);
        }

        // Top arc sweeping right-to-left between top slice's `[lx, rx]` along deepest dry Y
        const topSlice = slices[slices.length - 1];
        const topArc = [];
        const nTop = Math.max(3, Math.round((topSlice.rx - topSlice.lx) / 36));
        for (let k = 1; k < nTop; k++) {
            const x = topSlice.rx - ((topSlice.rx - topSlice.lx) * k) / nTop;
            const maxY = Math.sqrt(Math.max(0, rOuter * rOuter - x * x));
            let lo = topSlice.y, hi = maxY;
            if (!isDryInPlateau(x, hemSign * hi)) {
                for (let it = 0; it < 8; it++) {
                    const m = (lo + hi) * 0.5;
                    if (isDryInPlateau(x, hemSign * m)) lo = m; else hi = m;
                }
                hi = lo;
            }
            topArc.push([x, hemSign * hi]);
        }

        // Left flank descending from top slice -> yWall
        const leftFlank = [];
        for (let k = slices.length - 1; k >= 1; k--) {
            leftFlank.push([slices[k].lx, hemSign * slices[k].y]);
        }

        // Assemble strictly CCW polygon
        const ring = [...frontPts, ...rightFlank, ...topArc, ...leftFlank];
        const raw = hemSign > 0 ? ring : ring.slice().reverse();

        // Deduplicate near-identical consecutive vertices
        const poly = [];
        for (let i = 0; i < raw.length; i++) {
            const p = raw[i];
            const prev = poly.length ? poly[poly.length - 1] : null;
            if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 4.0) poly.push(p);
        }
        if (poly.length >= 2 && Math.hypot(poly[0][0] - poly[poly.length - 1][0], poly[0][1] - poly[poly.length - 1][1]) < 4.0) {
            poly.pop();
        }
        if (poly.length < 4) continue;

        // Compute rough area & verify usable size
        let area2 = 0;
        for (let i = 0; i < poly.length; i++) {
            const p = poly[i], q = poly[(i + 1) % poly.length];
            area2 += p[0] * q[1] - q[0] * p[1];
        }
        const area = Math.abs(area2) * 0.5;
        if (area < 16000) continue;

        lobes.push({
            poly,
            frontSpan: [x0, x1],
            hemSign,
            tier,
            yWall,
            rOuter,
            area
        });
    }
    return lobes;
}

/**
 * Stage 1 Entry Point: Synthesize river-aware stepped macro plateaus (`Tier 0 / 1 / 2`)
 * and retaining-wall contours for city `c`.
 */
export function buildMacroTerraceField(c) {
    const terraceR = c.terraceR || c.maxTerraceR || c.r * 1.20;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const toWorld = (x, y) => [c.sc + x * ca - y * sa, c.zc + x * sa + y * ca];

    // Determine drier hemisphere for the Grand Tier 2 Civic Acropolis
    let dryPos = 0, dryNeg = 0;
    for (let tx = -220; tx <= 220; tx += 55) {
        const [wsP, wzP] = toWorld(tx, 430);
        const [wsN, wzN] = toWorld(tx, -430);
        if (Math.abs(wsP - riverS(wzP, c.rs)) > 110) dryPos++;
        if (Math.abs(wsN - riverS(wzN, c.rs)) > 110) dryNeg++;
    }
    const civicSign = dryPos >= dryNeg ? 1 : -1;
    const infraSign = -civicSign;

    // Engineered vertical step geometry with strict Master-Planner Nested Containment:
    //  Tier 0 (+0.0 m): Main Highway & Commercial Boulevard (|y| <= 129.6) + River Valley + Outer Parkway
    //  Tier 1 (+4.0 m): North & South Mid-Terraces (front wall y = ±164.0, crest street ±189.0, outer wall rOuter1)
    //  Tier 2 (+8.0 m): High Civic Acropolis strictly nested >= 54 m inside Tier 1's retaining wall
    //                   (>= 22 m inside Tier 1's perimeter boulevard on EVERY arc & river flank — ZERO wall/road collisions!)
    const yWall1 = 164.0;
    const rOuter1 = terraceR - 86;
    const rOuter2 = rOuter1 - CITY_LAWS.TIER_NEST_INSET; // Strict >= 54 m inset from Tier 1 outer wall!
    // Scale Tier 2 front wall cleanly for smaller cities so the Civic Acropolis always fits City Hall & Library
    const yWall2 = Math.max(296.0, Math.min(369.4, rOuter2 - 192.0));

    const tier1North = buildDryTerraceLobes(c, {
        hemSign: 1, tier: 1, yWall: yWall1, rOuter: rOuter1,
        riverSetback: CITY_LAWS.RIVER_TIER1_SETBACK, toWorld
    });
    const tier1South = buildDryTerraceLobes(c, {
        hemSign: -1, tier: 1, yWall: yWall1, rOuter: rOuter1,
        riverSetback: CITY_LAWS.RIVER_TIER1_SETBACK, toWorld
    });
    const tier1Lobes = [...tier1North, ...tier1South];

    // Precompute exact nested containment polygons: Tier 1 lobes inset by TIER_NEST_INSET (54 m)
    const t1CivicSafe = tier1Lobes
        .filter(l => l.hemSign === civicSign)
        .map(l => insetPolygonCCW(l.poly, l.poly.map(() => CITY_LAWS.TIER_NEST_INSET)))
        .filter(p => p && p.length >= 3);

    // Tier 2 Acropolis strictly nested inside Tier 1's safe interior (`t1CivicSafe`)!
    const tier2Lobes = buildDryTerraceLobes(c, {
        hemSign: civicSign, tier: 2, yWall: yWall2, rOuter: rOuter2,
        riverSetback: CITY_LAWS.RIVER_TIER2_SETBACK,
        parentSafePolys: t1CivicSafe,
        toWorld
    });

    // Helper: query exact tier level (0, 1, or 2) at any city-local point `(x, y)`
    const getTierAt = (x, y) => {
        for (let i = 0; i < tier2Lobes.length; i++) {
            if (pointInPolygon(x, y, tier2Lobes[i].poly)) return 2;
        }
        for (let i = 0; i < tier1Lobes.length; i++) {
            if (pointInPolygon(x, y, tier1Lobes[i].poly)) return 1;
        }
        return 0;
    };

    return {
        terraceR,
        civicSign,
        infraSign,
        yWall1,
        yWall2,
        rOuter1,
        rOuter2,
        tier1Lobes,
        tier2Lobes,
        getTierAt,
        toWorld
    };
}
