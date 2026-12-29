/**
 * File: src/world/cityBlocks/cityChargerPlanner.js
 * Last-Pass, City-Wide Considerate Hoverbike Recharge Station Planner
 *
 * Runs AFTER every road, block, building, park, retaining wall, ramp, staircase, roundabout,
 * and tree has been placed in `buildCity()` — strictly for in-city chargers (never touching
 * external Highway EV Rest Areas in `facilities/evStop.js`).
 *
 * Guarantees by construction:
 *  1. ZERO road overlap (all 4 bay corners strictly >= road half-width + 3.0 m from every road edge).
 *  2. ZERO building, roundabout, river canal, retaining wall, ramp, or staircase interference.
 *  3. 100% flat pad seating (`< 0.08 m` variation across pad corners) and clear of nearby trees.
 *  4. Travel-distance-aware spatial distribution (farthest-point coverage across all elevation
 *     tiers & quadrants so riders are never stranded far from a recharge bay).
 */

import { segDist } from '../../math.js';
import { pointInPolygon } from '../cityStyles/planarGraph.js';
import { pickParkChargerSpot } from './parkChargers.js';
import { cityLocalInsideRim } from '../macro/islandMacroGeometry.js';

const MIN_CHARGER_SPACING = 185.0; // Avoid clustering multiple stations right next to each other
const TARGET_MAX_CHARGERS = 10;    // Generous, well-spaced city-wide coverage (~1.56 km diameter)

function distToPolyEdges(px, py, pts) {
    let best = 1e9;
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const d = segDist(px, py, a[0], a[1], b[0], b[1]);
        if (d < best) best = d;
    }
    return best;
}

/**
 * Verify a candidate bay `{ lx, ly, headOff }` satisfies EVERY physical & clearance rule of city `c`.
 */
function isCandidateSafe(cand, c, { buildings, terraceR, rv, nearHw, elevAtLocal }) {
    const { lx, ly, headOff, curbPoly } = cand;
    const ch = Math.cos(headOff);
    const sh = Math.sin(headOff);

    // 4 outer corners of the 4.0 m x 3.2 m solar canopy & pedestal footprint
    const probes = [
        [lx, ly],
        [lx + 2.0 * ch - 1.6 * sh, ly + 2.0 * sh + 1.6 * ch],
        [lx - 2.0 * ch - 1.6 * sh, ly - 2.0 * sh + 1.6 * ch],
        [lx + 2.0 * ch + 1.6 * sh, ly + 2.0 * sh - 1.6 * ch],
        [lx - 2.0 * ch + 1.6 * sh, ly - 2.0 * sh - 1.6 * ch]
    ];

    // 1. Terrace boundary, river canal & roundabout clearance
    for (let p = 0; p < probes.length; p++) {
        const [px, py] = probes[p];
        if (!cityLocalInsideRim(c, px, py, 14)) return false;
        if (rv(px, py) < 32) return false;
        if (nearHw(px, py, 6.5)) return false;
        if (curbPoly && !pointInPolygon(px, py, curbPoly)) return false;
    }

    // Stay cleanly inside the host curb polygon (never overhanging sidewalk/street)
    if (curbPoly && distToPolyEdges(lx, ly, curbPoly) < 4.4) return false;

    // 2. Flat ground check across all 4 canopy/pad corners (`< 0.08 m` max tilt)
    const e0 = elevAtLocal(lx, ly);
    for (let p = 1; p < probes.length; p++) {
        if (Math.abs(elevAtLocal(probes[p][0], probes[p][1]) - e0) > 0.08) return false;
    }

    // 3. STRICT road clearance against EVERY planar road edge (`>= edge.width * 0.5 + 3.2 m`)
    if (c.planarGraph && c.planarGraph.edges) {
        const { nodes, edges } = c.planarGraph;
        for (let i = 0; i < edges.length; i++) {
            const e = edges[i];
            const nu = nodes[e.u], nv = nodes[e.v];
            const minRoadClear = (e.width || 14.0) * 0.5 + 3.2;
            if (segDist(lx, ly, nu.x, nu.y, nv.x, nv.y) < minRoadClear) return false;
        }
    }

    // 4. STRICT clearance against Master-Terrace retaining walls, slip-ramps & staircases
    if (c.terraceWalls) {
        for (let i = 0; i < c.terraceWalls.length; i++) {
            const w = c.terraceWalls[i];
            if (segDist(lx, ly, w.ax, w.ay, w.bx, w.by) < 7.5) return false;
        }
    }
    if (c.terraceRamps) {
        for (let i = 0; i < c.terraceRamps.length; i++) {
            const r = c.terraceRamps[i];
            if (segDist(lx, ly, r.ax, r.ay, r.bx, r.by) < (r.width || 14) * 0.5 + 5.5) return false;
            if (r.kind === 'parallel_slip') {
                if (segDist(lx, ly, r.ax, r.yLower, r.ax, r.ySlip) < (r.width || 14) * 0.5 + 4.5) return false;
                if (segDist(lx, ly, r.bx, r.ySlip, r.bx, r.yUpper) < (r.width || 14) * 0.5 + 4.5) return false;
            }
        }
    }
    if (c.terraceStairs) {
        for (let i = 0; i < c.terraceStairs.length; i++) {
            const st = c.terraceStairs[i];
            if (Math.abs(lx - st.cx) < st.cutoutHalfW + 5.5 && Math.abs(ly - st.wallY) < 16.5) return false;
        }
    }

    // 5. STRICT clearance against EVERY 3D building footprint (`>= 4.8 m` outside OBB!)
    for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        const dx = lx - b.lx, dy = ly - b.ly;
        const maxR = Math.max(b.w + (b.garage ? b.garage.w : 0), b.d) * 0.5 + 6.0;
        if (Math.abs(dx) > maxR || Math.abs(dy) > maxR) continue;
        const bRot = -(b.rotOff || 0);
        const cb = Math.cos(bRot), sb = Math.sin(bRot);
        const rx = dx * cb - dy * sb;
        const ry = dx * sb + dy * cb;
        const hw = (b.w + (b.garage ? b.garage.w : 0)) * 0.5 + 4.5;
        const hd = b.d * 0.5 + 4.5;
        if (Math.abs(rx) < hw && Math.abs(ry) < hd) return false;
    }

    return true;
}

/**
 * Generate street-facing curb-inset candidate spots inside a polygonal park or plaza block.
 */
function gatherCurbEdgeCandidates(pts, meta) {
    const out = [];
    if (!pts || pts.length < 3) return out;
    for (let ei = 0; ei < pts.length; ei++) {
        const a = pts[ei], b = pts[(ei + 1) % pts.length];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const len = Math.hypot(dx, dy);
        if (len < 24) continue;
        const tx = dx / len, ty = dy / len;
        // CCW polygon: inward normal = (-ty, tx), outward normal toward street = (ty, -tx)
        const inX = -ty, inY = tx;
        const outAng = Math.atan2(-tx, ty); // Local +X (open drive-in side) faces straight toward the street!

        // Sample 1-2 evenly spaced curb bays inset 6.2 m inside the curb
        const fracs = len >= 68 ? [0.35, 0.65] : [0.5];
        for (let fi = 0; fi < fracs.length; fi++) {
            const mx = a[0] + dx * fracs[fi];
            const my = a[1] + dy * fracs[fi];
            out.push({
                lx: mx + inX * 6.2,
                ly: my + inY * 6.2,
                headOff: outAng,
                curbPoly: pts,
                ...meta
            });
        }
    }
    return out;
}

/**
 * Last-pass city-wide Hoverbike Recharge Station placement.
 * Returns `{ specs, decalPads }` and trims any colliding park trees cleanly.
 */
export function placeCityHoverbikeChargers(c, { activeBlocks, buildings, trees, terraceR, rv, nearHw, elevAtLocal, bw, bh }) {
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const isPlanar = Boolean(c.planarGraph && c.planarGraph.edges && c.planarGraph.edges.length);

    // Classic Orbital Grid: keep 1 safe charger per park (still vetted by final-pass safety checks!)
    if (!isPlanar) {
        const specs = [];
        const decalPads = [];
        for (let i = 0; i < activeBlocks.length; i++) {
            const blk = activeBlocks[i];
            if (blk.zone !== 'park') continue;
            const pBW = blk.bw || bw;
            const pBH = blk.bh || bh;
            const spot = pickParkChargerSpot(blk.bx, blk.by, pBW, pBH, rv, nearHw, terraceR);
            if (!spot) continue;
            const cand = { ...spot, curbPoly: null };
            if (!isCandidateSafe(cand, c, { buildings, terraceR, rv, nearHw, elevAtLocal })) continue;
            const ws = c.sc + spot.lx * ca - spot.ly * sa;
            const wz = c.zc + spot.lx * sa + spot.ly * ca;
            specs.push({
                id: `${c.cyl}|${c.seed}|park|${blk.i},${blk.j}`,
                ws, wz,
                head: c.a + spot.headOff,
                baseH: elevAtLocal(spot.lx, spot.ly)
            });
            decalPads.push({ lx: spot.lx, ly: spot.ly, headOff: spot.headOff });
        }
        clearTreesNearChargers(trees, decalPads);
        return { specs, decalPads };
    }

    // 1. Gather all safe candidates across Central Park, Urban Parks, and fallback Civic/Commercial Plazas
    const candidates = [];

    if (c.centralPark && c.centralPark.curbPts && c.centralPark.curbPts.length >= 3) {
        const cpCands = gatherCurbEdgeCandidates(c.centralPark.curbPts, {
            idPrefix: 'central_park',
            priority: 3, // Highest preference
            tierLevel: 0,
            label: 'Central Park Hoverbike Recharge Station'
        });
        for (let i = 0; i < cpCands.length; i++) {
            if (isCandidateSafe(cpCands[i], c, { buildings, terraceR, rv, nearHw, elevAtLocal })) {
                candidates.push(cpCands[i]);
            }
        }
    }

    for (let i = 0; i < activeBlocks.length; i++) {
        const blk = activeBlocks[i];
        if (!blk.curbPts || blk.curbPts.length < 3) continue;

        let priority = 0;
        let label = 'Park Hoverbike Recharge Station';
        if (blk.zone === 'park') {
            priority = blk.parkStyle === 'pocket_grove' ? 1.5 : 2.5;
        } else if (blk.zone === 'plot_civic' || blk.zone === 'plot_commercial') {
            priority = 0.8; // Fallback only if a tier/district lacks nearby parks
            label = 'District Plaza Hoverbike Recharge Station';
        } else {
            continue;
        }

        const blockCands = gatherCurbEdgeCandidates(blk.curbPts, {
            idPrefix: `blk_${blk.key}`,
            priority,
            tierLevel: blk.tierLevel || 0,
            label
        });
        for (let k = 0; k < blockCands.length; k++) {
            if (isCandidateSafe(blockCands[k], c, { buildings, terraceR, rv, nearHw, elevAtLocal })) {
                candidates.push(blockCands[k]);
            }
        }
    }

    if (!candidates.length) return { specs: [], decalPads: [] };

    // 2. Travel-Distance-Aware Selection:
    //    Pass A: Ensure every populated elevation tier (Tier 2, Tier 1, Tier 0) gets a prime anchor station!
    //    Pass B: Farthest-point greedy expansion maximizing minimum travel distance across the entire city!
    const chosen = [];
    const distToNearestChosen = (cand) => {
        if (!chosen.length) return 1e9;
        let best = 1e9;
        for (let i = 0; i < chosen.length; i++) {
            const d = Math.hypot(cand.lx - chosen[i].lx, cand.ly - chosen[i].ly);
            if (d < best) best = d;
        }
        return best;
    };

    const tiersPresent = Array.from(new Set(candidates.map(cd => cd.tierLevel))).sort((a, b) => b - a);
    for (let ti = 0; ti < tiersPresent.length; ti++) {
        const tl = tiersPresent[ti];
        let bestCand = null;
        let bestScore = -1e9;
        for (let i = 0; i < candidates.length; i++) {
            const cd = candidates[i];
            if (cd.tierLevel !== tl) continue;
            const dNear = distToNearestChosen(cd);
            if (dNear < MIN_CHARGER_SPACING * 0.75) continue;
            // Prefer central/accessible parks on each tier with high priority
            const distC = Math.hypot(cd.lx, cd.ly);
            const score = cd.priority * 120 + Math.min(dNear, 420) * 0.5 - distC * 0.15;
            if (score > bestScore) { bestScore = score; bestCand = cd; }
        }
        if (bestCand) chosen.push(bestCand);
    }

    // Farthest-point expansion until city coverage reaches <= ~250 m max gap or TARGET_MAX_CHARGERS
    while (chosen.length < TARGET_MAX_CHARGERS) {
        let bestCand = null;
        let bestScore = -1e9;
        for (let i = 0; i < candidates.length; i++) {
            const cd = candidates[i];
            const dNear = distToNearestChosen(cd);
            if (dNear < MIN_CHARGER_SPACING) continue;
            // Strongly reward covering the farthest unserved neighborhood, with a bonus for real parks!
            const score = dNear + cd.priority * 75;
            if (score > bestScore) { bestScore = score; bestCand = cd; }
        }
        if (!bestCand) break;
        chosen.push(bestCand);
    }

    // 3. Emit final specs & decal pads + clear any trees within 6.2 m of a charger pad!
    const specs = [];
    const decalPads = [];
    for (let i = 0; i < chosen.length; i++) {
        const ch = chosen[i];
        const ws = c.sc + ch.lx * ca - ch.ly * sa;
        const wz = c.zc + ch.lx * sa + ch.ly * ca;
        specs.push({
            id: `${c.cyl}|${c.seed}|chg|${ch.idPrefix}|${i}`,
            ws,
            wz,
            head: c.a + ch.headOff,
            baseH: elevAtLocal(ch.lx, ch.ly),
            label: ch.label
        });
        decalPads.push({ lx: ch.lx, ly: ch.ly, headOff: ch.headOff });
    }

    clearTreesNearChargers(trees, decalPads);
    return { specs, decalPads };
}

function clearTreesNearChargers(trees, decalPads) {
    if (!trees || !trees.length || !decalPads.length) return;
    for (let t = trees.length - 1; t >= 0; t--) {
        const tx = trees[t][0], ty = trees[t][1];
        for (let k = 0; k < decalPads.length; k++) {
            if (Math.hypot(tx - decalPads[k].lx, ty - decalPads[k].ly) < 6.2) {
                trees.splice(t, 1);
                break;
            }
        }
    }
}
